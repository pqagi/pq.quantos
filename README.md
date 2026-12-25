# pq.quantos

Scalable line derived from the QuantOS parcel grammar and the 23 Dec 2026 builds.

## Grammar

Pages are addressed by four base62 segments, in order:

```
/ht_{base62}/he_{base62}/bo_{base62}/fo_{base62}/base.html
```

Alphabet: `0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz`. Separator: `_` (legacy `+` still accepted by the adapter). See `url.md`.

If any `ht` field value contains `data-qos="blob"`, `adapter/adapter.go` returns `application/json` `{"ht","he","bo","fo"}` with segments still base62. Otherwise it returns HTML.

## Layout

- `Base/` — ht / he / bo / fo template parts
- `url.html`, `url.md` — composer and schema
- `adapter/` — page or blob-feed switch
- `Friends/PQ/Heart/Engines/LittleJS/` — vendored engine used by today's controls
- `today/controls/` — 2D synthetic splat controls confirmed on the phone
- `today/world-within/` — world view within world view
- `today/return-channel/` — nested view writes `#qos-ret` size
- `today/synth-blobs/` — synthetic blob and image-matrix addressing
- `today/engine-offload/` — engine offload test case (`index.html` loads `pq-engine.js`)
- `start/` — exteriors / sharedWith / interiors wires

## Channels

Down: parent sets iframe width and height; child reads integer `innerWidth` / `innerHeight`.

Up: nested view writes the size of the top page's hidden iframe `#qos-ret`.

No `postMessage`. Encoding:

- width = 1000 + place×2000 + round(x×10), x in [0, 100]
- height = 1000 + round((y+33)×10), y in [-33, 183]
- place: 0 voice-intent, 1 drive, 2 garage/property, 3 street, 4 forest

## Start

`start/world.html` uses one set of wires for three realities:

- exteriors: street frames for buildings, road, and interactive assets in a frame, overlaying a frame, or on the top page
- sharedWith: touching an interactive object opens for me / with them / for them
- interiors: the same wires with room assets

`data-streets` and `data-rooms` on the html element are owner parcel parameters. The personal memory swarm stays with its owner. Other teams extend it through one text field, `data-qos-ext`, the quantOS URL payload in ht-type segments.

## Run

```
go test ./adapter
QOS_ADDR=127.0.0.1:8794 go run ./adapter
python3 -m http.server 8080
```
