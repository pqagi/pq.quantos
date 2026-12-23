package main

// Parcel adapter for ht / he / bo / fo base62 segments.
// A request path is four segments in that order, each base62 text.
// unBase62 converts each segment to object text.
// loopFix resolves {{slot}} references between one object's own fields.
// loopAssemble writes the page from fixed rows of values.
// blobMode switches the reply to a JSON envelope when any ht field value
// contains data-qos="blob".

import (
	"bytes"
	"encoding/json"
	"fmt"
	"math/big"
	"net/http"
	"os"
	"strings"
	"sync"
)

// alphabet is the base62 digit set. Range: 62 characters, 0-9 then A-Z then a-z.
const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"

// base62 encodes UTF-8 text as a base62 string.
// Input: text, any Unicode string. Bytes are one big-endian integer.
// Each leading 0x00 byte becomes one leading '0'.
// Output: string using alphabet; empty text encodes as "".
func base62(text string) string {
	data := []byte(text)
	zeros := 0
	for zeros < len(data) && data[zeros] == 0 {
		zeros++
	}
	number := new(big.Int).SetBytes(data)
	base := big.NewInt(62)
	remainder := new(big.Int)
	var out []byte
	for number.Sign() > 0 {
		number.DivMod(number, base, remainder)
		out = append([]byte{alphabet[remainder.Int64()]}, out...)
	}
	return strings.Repeat("0", zeros) + string(out)
}

// unBase62 decodes a base62 string back to the original text.
// Input: segment, characters from alphabet. Any other character yields "".
// Output: decoded UTF-8 text, including restored leading zero bytes.
func unBase62(segment string) string {
	number := new(big.Int)
	base := big.NewInt(62)
	for _, char := range segment {
		digit := strings.IndexRune(alphabet, char)
		if digit < 0 {
			return ""
		}
		number.Mul(number, base)
		number.Add(number, big.NewInt(int64(digit)))
	}
	zeros := 0
	for zeros < len(segment) && segment[zeros] == '0' {
		zeros++
	}
	return string(append(make([]byte, zeros), number.Bytes()...))
}

// convertAll decodes every segment in parallel.
// Input: segments, length 0..n base62 strings.
// Output: decoded texts in the same order and length.
func convertAll(segments []string) []string {
	texts := make([]string, len(segments))
	var wait sync.WaitGroup
	for i, segment := range segments {
		wait.Add(1)
		go func(i int, segment string) {
			defer wait.Done()
			texts[i] = unBase62(segment)
		}(i, segment)
	}
	wait.Wait()
	return texts
}

// field is one name/value pair of an object, in encounter order.
type field struct {
	Name  string
	Value string
}

// objectFields reads a JSON object's fields in the order they appear.
// Input: text, expected to be one JSON object.
// A string value is taken as itself; any other JSON value is compact JSON text.
// Output: fields in order, or nil / a partial list if text is not an object.
func objectFields(text string) []field {
	dec := json.NewDecoder(bytes.NewReader([]byte(text)))
	open, err := dec.Token()
	if err != nil || open != json.Delim('{') {
		return nil
	}
	var fields []field
	for dec.More() {
		key, err := dec.Token()
		if err != nil {
			return fields
		}
		var raw json.RawMessage
		if err := dec.Decode(&raw); err != nil {
			return fields
		}
		value := string(raw)
		var plain string
		if err := json.Unmarshal(raw, &plain); err == nil {
			value = plain
		}
		fields = append(fields, field{Name: key.(string), Value: value})
	}
	return fields
}

// piece is one part of a value: literal text, or a slot name from {{ }}.
type piece struct {
	Text string
	Slot string
}

// splitBraces cuts a value at {{ and }} into literal and slot pieces.
// Input: text, any string.
// Output: pieces covering the whole string. An unclosed {{ becomes a slot of the rest.
func splitBraces(text string) []piece {
	var pieces []piece
	rest := text
	for {
		open := strings.Index(rest, "{{")
		if open < 0 {
			if rest != "" {
				pieces = append(pieces, piece{Text: rest})
			}
			break
		}
		if open > 0 {
			pieces = append(pieces, piece{Text: rest[:open]})
		}
		rest = rest[open+2:]
		end := strings.Index(rest, "}}")
		if end < 0 {
			pieces = append(pieces, piece{Slot: rest})
			break
		}
		pieces = append(pieces, piece{Slot: rest[:end]})
		rest = rest[end+2:]
	}
	return pieces
}

// loopFix resolves every {{slot}} from the same object's fields.
// Input: fields of one object, length 0..n.
// Unknown slot names resolve to empty text. Slots never cross objects.
// Output: fixed values in field order, length equal to fields.
func loopFix(fields []field) []string {
	byName := make(map[string]string, len(fields))
	for _, f := range fields {
		byName[f.Name] = f.Value
	}
	values := make([]string, len(fields))
	for i, f := range fields {
		var fixed strings.Builder
		for _, p := range splitBraces(f.Value) {
			if p.Slot != "" {
				fixed.WriteString(byName[p.Slot])
			} else {
				fixed.WriteString(p.Text)
			}
		}
		values[i] = fixed.String()
	}
	return values
}

// loopAssemble concatenates a page array row by row, value by value.
// Input: rows, each a list of strings.
// Output: one concatenated string.
func loopAssemble(rows [][]string) string {
	var page strings.Builder
	for _, row := range rows {
		for _, value := range row {
			page.WriteString(value)
		}
	}
	return page.String()
}

// pageRows lays four decoded parts into the fixed page frame.
// Input: parts[0]=ht, parts[1]=he, parts[2]=bo, parts[3]=fo value lists.
// ht values join with one space into the opening html tag.
// Output: rows ready for loopAssemble.
func pageRows(parts [][]string) [][]string {
	return [][]string{
		{"<!doctype html><html ", strings.Join(parts[0], " "), "><head>"},
		{"[pq.head]"},
		parts[1],
		{"</head><body>"},
		{"[pq.engine]"},
		parts[2],
		{"[pq.footer]"},
		parts[3],
		{"</body></html>"},
	}
}

// buildPage runs convert, fix, row layout, and assemble for one request.
// Input: segments, length 4, base62 texts for ht, he, bo, fo.
// Output: assembled HTML string.
func buildPage(segments []string) string {
	texts := convertAll(segments)
	parts := make([][]string, 4)
	for i, text := range texts {
		parts[i] = loopFix(objectFields(text))
	}
	return loopAssemble(pageRows(parts))
}

// pathSegments splits a page path into four segments.
// Input: path, with '_' or '+' after each key. Canonical separator is '_'.
// Valid shape: /ht_{b62}/he_{b62}/bo_{b62}/fo_{b62}/base.html
// Output: segments and true, or nil and false for any other path.
func pathSegments(path string) ([]string, bool) {
	path = strings.ReplaceAll(path, "_", "+")
	parts := strings.Split(strings.Trim(path, "/"), "/")
	if len(parts) != 5 || parts[4] != "base.html" {
		return nil, false
	}
	prefixes := []string{"ht+", "he+", "bo+", "fo+"}
	segments := make([]string, 4)
	for i, prefix := range prefixes {
		if !strings.HasPrefix(parts[i], prefix) {
			return nil, false
		}
		segments[i] = strings.TrimPrefix(parts[i], prefix)
	}
	return segments, true
}

// blobMode reports whether any ht field value contains data-qos="blob".
// Input: htText, decoded ht object text.
// Output: true for blob-feed reply, false for HTML page reply.
func blobMode(htText string) bool {
	for _, f := range objectFields(htText) {
		if strings.Contains(f.Value, "data-qos=\"blob\"") {
			return true
		}
	}
	return false
}

// feed is the blob-mode reply body: four segment texts as they arrived.
type feed struct {
	Ht string `json:"ht"`
	He string `json:"he"`
	Bo string `json:"bo"`
	Fo string `json:"fo"`
}

// serveFeed writes the JSON envelope of the four still-encoded segments.
// Input: segments, length 4, base62 texts.
// Output: HTTP 200 application/json, or 500 if marshal fails.
func serveFeed(w http.ResponseWriter, segments []string) {
	body, err := json.Marshal(feed{segments[0], segments[1], segments[2], segments[3]})
	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.Write(body)
}

// serveHTTP answers /health, a parcel path, or 404.
// Input: HTTP request. Parcel path uses ht/he/bo/fo segments.
// Output: "ok", HTML page, JSON blob envelope, or 404.
func serveHTTP(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path == "/health" {
		fmt.Fprint(w, "ok")
		return
	}
	segments, ok := pathSegments(r.URL.Path)
	if !ok {
		http.NotFound(w, r)
		return
	}
	if blobMode(unBase62(segments[0])) {
		serveFeed(w, segments)
		return
	}
	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	fmt.Fprint(w, buildPage(segments))
}

// main serves on QOS_ADDR (default 127.0.0.1:8794).
// Argument "demo" prints the example assembled page and exits.
// Input: optional argv[1]=="demo"; env QOS_ADDR host:port.
// Output: process exit 0 while serving, or 1 on listen failure.
func main() {
	if len(os.Args) > 1 && os.Args[1] == "demo" {
		segments := []string{
			base62(`{"attr":"lang=\"en\""}`),
			base62(`{"title":"<title>QuantOS</title>"}`),
			base62(`{"main":"<p>Hello</p>"}`),
			base62(`{}`),
		}
		fmt.Println(buildPage(segments))
		return
	}
	addr := os.Getenv("QOS_ADDR")
	if addr == "" {
		addr = "127.0.0.1:8794"
	}
	http.HandleFunc("/", serveHTTP)
	if err := http.ListenAndServe(addr, nil); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}
