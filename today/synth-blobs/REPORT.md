# Full-Scale Synthetic Blob & Universal JS QR Simulation Report

**Date:** 23 Dec 2026 (Europe/London, UTC+0)  
**Browser:** Google Chrome 157.0.8103.78 (headless via Playwright, real DOM/layout/Canvas/PNG/iframe measurements)  
**Seed:** `20261223` (Mulberry32 PRNG — fully replayable via `python3 /workspace/synth-blobs/run_all.py`)  
**Scope:** Combined run covering `/workspace/synth-blobs/PROMPT.md` (base16/32/62 synthetic blobs, `em`/`rem` iframe-sizing channel, differential cancellation, channel back without `postMessage`, nesting depth, stress matrix, quantOS URL growth) and the 14:18 Universal JS Image addition (QR upcycling & Reed-Solomon error correction, image-over-image left/right/up/down cropping in containers-over-containers, coordinate maps, image-to-text, QR-to-QR mutation, bidirectional URL shortening reusing `pqagi` Git).

---

## 1. What Breaks First (Ranked by Earliest Real-World Failure)

1. **Synchronous Resize Coalescing on the Iframe Width/Height Channel (Breaks immediately at `n >= 2` back-to-back updates in one tick):**
   - Sending 50 or 200 synchronous width updates in a single JS turn delivered **only 1 `resize` event** (`49/50` and `199/200` intermediate signals dropped; only the final value survived).
   - Pacing updates to `requestAnimationFrame` dropped only 1 edge event (`49/50` and `199/200` received).
   - **Takeaway:** The iframe width/height channel is **state-level (last-write-wins per frame)**, not a lossless synchronous message queue.

2. **Sub-Pixel `em`/`rem` Rounding, Non-Power-of-Two Root Font Sizes, and Zoom < 1.0× (Breaks immediately below `1 CSS px` per step):**
   - `window.innerWidth` / `innerHeight` inside an iframe returns **integers** (CSS px).
   - At `16px` root font-size: `1rem`, `0.5rem`, `0.25rem`, and `0.0625rem` (exact `1px`) were **20/20 exact**.
   - At `0.1rem` (`1.6px`), exactness fell to **4/20** (`maxErr = 0.4px`, though all 20 values stayed distinct).
   - Below `1px` per step (`0.05rem` = `0.8px` → `16/20` distinct; `0.03125rem` = `0.5px` → `11/20` distinct; `0.01rem` → `4/20` distinct; `0.001rem` → `1/20` distinct), distinct signals **collide and are lost**.
   - **Root font-size:** Changing root `font-size` away from multiples of 16px broke `0.0625rem` exactness immediately: `10px` (`3/20` exact, `13/20` distinct), `12px` (`5/20`, `15/20` distinct), `14px` (`3/20`, `18/20` distinct), `17px` (`2/20`), `19px` (`2/20`), `24px` (`10/20`). Only `16px` and `32px` held `20/20` exact.
   - **CSS Zoom < 1.0×:** Zooming out broke integer readback immediately: `0.90×` (`12/20` exact, `18/20` distinct), `0.80×` (`12/20`, `16/20` distinct), `0.75×` (`15/20`, `15/20` distinct), `0.50×` (`10/20`, `11/20` distinct, `maxErr = 1px`). Zoom **≥ 1.0×** (`1.0×` through `3.0×`) held **20/20 exact**.

3. **Same-URL Iframe Recursion (Breaks at depth 2):**
   - Nesting an iframe pointing to the exact same URL (`/frame_c.html?sameUrl=1`) was halted by Chrome's recursion guard at **depth 2** (target 4; `channelBackExact = False`).
   - Using **distinct URLs** per depth (`?d=1, 2, ...`) bypassed the recursion guard and held all the way to **depth 128** (`downExact = True`, `leafEventFired = True`, `channelBackExact = True`, `3,556 ms`), breaking between **depth 128 and 200** (stopped at **depth 150** within the 4.5 s timeout, `leafEventFired = False`, `channelBackExact = False`).

4. **Canvas Premultiplied-Alpha Corruption (Breaks immediately if storing data in RGBA with `A < 255`):**
   - Packing 4 bytes/pixel with `A = 64` corrupted **768 of 1,024 bytes** on PNG round-trip through `<canvas>` premultiplied alpha.
   - Restricting the Universal Image Matrix to **RGB (3 bytes/pixel) with `A = 255`** achieved **100% byte-exact round-trip** across all scales tested.

5. **QR Crop-Offset Misalignment on Image-over-Image Containers (Breaks at `1.5 px` offset error for `4 px` QR modules):**
   - With `4 px` QR modules and center-pixel sampling, cropped overlay containers held **100% exact** at `0 px`, `0.5 px`, and `1.0 px` offset error (`rsFixed = 0`).
   - At **`1.5 px`** offset error (and above: `2, 2.5, 3, 4 px`), bilinear resampling shifted module centers past the 50% threshold and **QR decode failed** (`rsFixed = -1`).

6. **QR Reed-Solomon Error Correction Ceiling (Breaks at `9` corrupted bytes for `ecCount = 16`):**
   - With 64 data bytes + 16 RS ECC bytes (GF(256), QR polynomial `0x11d`), the JS decoder loaded from the Universal JS Image repaired **0 through 8 corrupted bytes** (`100%` exact URL recovery, `fixedCount = 0..8`) and failed cleanly at **9+ corrupted bytes** (matching the theoretical `floor(ecCount / 2) = 8` bound).

7. **Nested quantOS Parcel URL QR-Budget Overflow (Breaks QR 600-char budget at nesting depth 3):**
   - With `pqagi/pq.compiler`'s `600`-char QR budget, a nested quantOS parcel URL held at **depth 1 (225 chars)** and **depth 2 (523 chars)**, and exceeded 600 chars at **depth 3 (924 chars)**, growing to **4,463 chars at depth 7** because each iframe level re-encodes the child URL in base62 (`~1.35×` per depth + wrapper).
   - On live `quantos.one`, HTTP `HEAD` returned **200 OK** up to **126,991 chars (~128 KB)** without hitting 414.

---

## 2. What Held & Up To What Scale

| Capability | Measured Result | Ceiling Tested |
|---|---|---|
| **Suite A: Tree Addressing & Matrix PNG Round-Trip** (`base16`, `base32`, `base62`) | **100% exact** (all HTML/CSS/JS decoded & run, duplicated image overlay aligned `<0.5px`, declarative `onclick` fired) | **16,384 blobs** (`657×657` base16 / `589×589` base32 / `543×543` base62; `416–458 ms`) |
| **Suite B: `em`/`rem` Channel + Differential Cancellation + Channel Back** (no `postMessage`) | **100% exact** across Iframe 1 (perturbed), Iframe 2 (clean), and return iframe | **4,096 surrounding containers** per ring across `base16/32/62` (`130–147 ms`) |
| **Suite C: Distinct-URL Iframe Nesting + Inherited Series Rules** | **100% exact** down-channel, leaf event, and return-channel | **Depth 128** (`3,556 ms`; breaks at depth 150/200) |
| **Suite D: Viewports & DPR** (Desktop 1×/2×, iPhone 390×844 3×, Android 360×800 2.625×) | **20/20 exact** (`maxErr = 0`) at `16px` root font and `0.0625rem` (1px) step | All 4 viewports & DPRs up to `3×` |
| **Suite F: Universal JS Image (`js_universal.png`)** | **8/8 JS nodes** decoded & executed from a **`64×63` px** PNG (`11,921 bytes`) | `100%` lossless |
| **Suite F: Containers-over-Containers Cropped Left/Right/Up/Down** (plain `<div>`s, no iframes) | **100% layout intact** | **1,024 stacked layers** (`17.2 ms`) |
| **Suite F: QR-to-QR Mutation (A → B → C) + Image-to-Text + Bidirectional Shortened URLs** | **100% exact** decode, mutation, and expansion back to 1,772–6,609 char parcel URLs | 62-char shortened URLs (fits 600-char QR budget) |

---

## 3. Universal JS Image for QR Codes & Git Library Reused

- **What the Universal JS Image does for QR codes:** A single `64×63` px RGB PNG (`A=255`) stores 8 addressable JS nodes (`GF_EXP/GF_LOG` tables, `gfMul`, `rsEncode`, `rsCorrect` Berlekamp-Massey/Chien/Forney, `qr_geometry`, `qrPack`, `qrRead`, and `url_bidirectional`). Decoding those nodes from the image gives the browser everything needed to:
  1. **Error-correct damaged QR codes** (repairing up to `floor(ecCount / 2) = 8` corrupted bytes per 80-byte codeword block).
  2. **Upcycle & mutate QR codes into other QR codes** by overlaying a cropped XOR delta tile (shifted via `left`/`right`/`top`/`bottom` inside plain `<div>` containers using a coordinate map) and reading the composite back via image-to-text.
  3. **Shorten & expand quantOS URLs bidirectionally on the fly** so multi-kilobyte parcels shrink to 62-char QR-sized URLs (`<= 600` chars).
- **External HTML/CSS Dictionary (not built here):** Referenced **W3C Webref** (`w3c/webref` — `@webref/elements` and `@webref/css`, `https://github.com/w3c/webref`).
- **`pqagi` Git Libraries Reused (read-only; no repo modified):**
  - `pqagi/QuantOS`: `blobs/*.b62` base62 blob store and `/ht_<b62>/he_<b62>/bo_<b62>/fo_<b62>/base.html` parcel grammar.
  - `pqagi/pq.compiler`: `OVERVIEW.md` & `Compilers/t/001/garage-grid-slices.html` (`<= 200` char segment budget, `<= 600` char conserved QR budget).

---

## 4. Assumptions Made Where the Design Was Open

1. **RGB + `A=255` pixel packing** (3 bytes/pixel) chosen over 4-byte RGBA because Chrome's premultiplied alpha destroys RGB values when `A < 255` (verified: 768/1,024 bytes corrupted at `A=64`).
2. **Channel back without `postMessage`:** Implemented via a dedicated same-origin return `<iframe>` whose `width`/`height` is written in `rem` by Iframe 2 (and leaf frames in Suite C), then read via `innerWidth`/`innerHeight` by the parent.
3. **Custom font matrix:** Modeled as a deterministic `monospace` root `font-size` baseline (`16px`) with `1 CSS px = 0.0625 rem` step quantization.
4. **QR format in Suite F:** Used a deterministic 33×33 (Version 4 size) QR-structured binary matrix (standard 7×7 finder patterns + timing patterns + 64 data bytes + 16 GF(256) `0x11d` Reed-Solomon ECC bytes) to test real RS error correction and XOR overlay mutation without external dependencies.
5. **On-the-fly shortened URL resolution:** Modeled as a local mirror of `pqagi/QuantOS` `blobs/*.b62` keys (`https://quantos.one/q/g:<ht>.g:<he>.g:<bo>.g:<fo>`), reusing the existing `pqagi/QuantOS` base62 segments and `pqagi/pq.compiler` 600-char QR budget.
6. **No invented canon rules:** Did not invent the `A0 B0 expected(D)` flipping-frames rule or settle the four open canon topology rulings.

---

## 5. Replayable Artifacts & Files

- **Harness & Suites:**
  - `/workspace/synth-blobs/run_all.py` — Main Playwright + Chrome 157 runner (`python3 /workspace/synth-blobs/run_all.py`)
  - `/workspace/synth-blobs/server.py` — Local HTTP server
  - `/workspace/synth-blobs/core.js` — Seeded PRNG, base16/32/62 codecs, tree addressing, RGBA matrix pack/unpack
  - `/workspace/synth-blobs/suite_a.html`, `suite_b.html`, `frame_b.html`, `suite_c.html`, `frame_c.html`, `suite_d.html`, `frame_d.html`, `suite_f.html`
- **Results & Report:**
  - `/workspace/synth-blobs/results.json` — Full raw measured JSON for Suites A–F
  - `/workspace/synth-blobs/results_summary.csv` — Tabular summary of all sweeps
  - `/workspace/synth-blobs/REPORT.md` — This report
- **Live Interactive Demo Parcel (HTTP 200 on `quantos.one`, 4,599 chars, title `qOS.🕹️🌉🚗.1.0.x`):**
  - `/workspace/synth-blobs/url_demo.txt`
  - `/workspace/synth-blobs/open_synth_blobs_demo.html` — Phone-friendly button HTML
  - `/workspace/synth-blobs/open_synth_blobs_demo.pdf` — One-page PDF button (PDF `/URI` verified exact character-for-character match to `url_demo.txt`)
