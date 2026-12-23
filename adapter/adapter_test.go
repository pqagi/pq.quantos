package main

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

// TestBase62RoundTrip checks encode then decode.
// Input: sample object texts, including empty object and leading-zero bytes via "{}".
// Output: decoded text equals the original.
func TestBase62RoundTrip(t *testing.T) {
	samples := []string{`{"attr":"lang=\"en\""}`, `{}`, `<p>Hello</p>`}
	for _, s := range samples {
		got := unBase62(base62(s))
		if got != s {
			t.Fatalf("round trip %q -> %q", s, got)
		}
	}
}

// TestPathSegmentsAcceptsUnderscoreAndPlus checks both separators.
// Input: canonical '_' path and legacy '+' path.
// Output: four segments extracted, other shapes rejected.
func TestPathSegmentsAcceptsUnderscoreAndPlus(t *testing.T) {
	ht, he, bo, fo := "Aaa", "Bbb", "Ccc", "8Dt"
	under := "/ht_" + ht + "/he_" + he + "/bo_" + bo + "/fo_" + fo + "/base.html"
	plus := "/ht+" + ht + "/he+" + he + "/bo+" + bo + "/fo+" + fo + "/base.html"
	for _, path := range []string{under, plus} {
		segs, ok := pathSegments(path)
		if !ok || len(segs) != 4 || segs[0] != ht || segs[3] != fo {
			t.Fatalf("path %s -> %v %v", path, segs, ok)
		}
	}
	if _, ok := pathSegments("/nope"); ok {
		t.Fatal("expected reject")
	}
}

// TestBlobModeAndHTML checks the ht-level file-type switch.
// Input: ht with and without data-qos="blob".
// Output: JSON envelope with still-encoded segments, or HTML page.
func TestBlobModeAndHTML(t *testing.T) {
	htmlHt := base62(`{"attr":"lang=\"en\""}`)
	blobHt := base62(`{"attr":"lang=\"en\" data-qos=\"blob\""}`)
	he := base62(`{"title":"<title>QuantOS</title>"}`)
	bo := base62(`{"main":"<p>Hello</p>"}`)
	fo := base62(`{}`)

	htmlPath := "/ht_" + htmlHt + "/he_" + he + "/bo_" + bo + "/fo_" + fo + "/base.html"
	blobPath := "/ht_" + blobHt + "/he_" + he + "/bo_" + bo + "/fo_" + fo + "/base.html"

	htmlRec := httptest.NewRecorder()
	serveHTTP(htmlRec, httptest.NewRequest(http.MethodGet, htmlPath, nil))
	htmlRes := htmlRec.Result()
	htmlBody, _ := io.ReadAll(htmlRes.Body)
	if htmlRes.StatusCode != 200 || !strings.Contains(htmlRes.Header.Get("Content-Type"), "text/html") {
		t.Fatalf("html status/type: %d %s", htmlRes.StatusCode, htmlRes.Header.Get("Content-Type"))
	}
	if !strings.Contains(string(htmlBody), "<p>Hello</p>") {
		t.Fatalf("html body: %s", htmlBody)
	}

	blobRec := httptest.NewRecorder()
	serveHTTP(blobRec, httptest.NewRequest(http.MethodGet, blobPath, nil))
	blobRes := blobRec.Result()
	blobBody, _ := io.ReadAll(blobRes.Body)
	if blobRes.StatusCode != 200 || blobRes.Header.Get("Content-Type") != "application/json" {
		t.Fatalf("blob status/type: %d %s", blobRes.StatusCode, blobRes.Header.Get("Content-Type"))
	}
	var env feed
	if err := json.Unmarshal(blobBody, &env); err != nil {
		t.Fatal(err)
	}
	if env.Ht != blobHt || env.He != he || env.Bo != bo || env.Fo != fo {
		t.Fatalf("envelope %+v", env)
	}
}
