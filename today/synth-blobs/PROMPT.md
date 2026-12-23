# Full-scale synthetic blob simulation (quantOS)

## Purpose
Find out, by deep autonomous simulation, whether the quantOS addressing design survives scale, and report what breaks first. Synthetic blobs stand in for real content so the run needs no scans.

## Design to simulate (Serge, 23 Dec 2026)
1. Tiny base16, base32 and base62 blob segments sit in individual containers surrounding an iframe. Their variation is a controlled perturbation.
2. The perturbation is used through em and rem to manipulate iframe sizing. Iframe width and height are the communication channel. Do not use postMessage.
3. The iframe already holds previous input signals. Repeating the container structure around an additional iframe can cancel out the environment: groups of container variations versus a custom font matrix.
4. The second iframe then gets the clean signal, and there is a channel back.
5. HTML opening syntax and a div are two fields. A duplicated image is overlaid so the div lines up with the tag. The next attribute is event-based. It must work in ordinary browsers when a page loads.
6. The matrix carries HTML, CSS and JavaScript fields: syntax, functions, variables, properties.
7. No commands. Anchor to deterministic browser behaviour the industry relies on not changing (layout, em/rem, resize, events).
8. A JavaScript state machine built from images. One big universal image matrix convertible into any function or rendering payload. A tree addressable with values. Rules inherited for all future development within one series or stack series.
9. quantOS URLs can grow very large. They are meant to grow through iframes. That is the point.

## Run
- Generate blobs from a fixed seed. Vary encoding (base16, base32, base62), container count, nesting depth of iframes, and payload kind (HTML syntax, CSS, JS function/var/property).
- Increase scale step by step: few containers, then hundreds, then thousands, and iframe depth from 1 upward, until something fails or the browser limit is reached. Record the seed, scale and depth of every step so each step can be replayed.
- At each step measure: whether every blob's tree address round-trips to the same value; whether the em/rem size change is read back exactly by the receiving iframe; whether the second iframe recovers the clean signal and the channel back returns it; whether HTML/CSS/JS fields decode and run; whether an event-based attribute fires and re-reads; whether inherited series rules stay consistent across depth.
- Stress: font-size changes, zoom, device pixel ratio, phone viewport versus desktop, repeated resize, rounding at sub-pixel sizes.
- Do not invent rules Serge has not given, including the A0 B0 expected(D) flipping-frames rule. Where the design leaves a choice open, pick the simplest deterministic option, write it down as an assumption, and keep going.
- Work only locally. Do not change the pqagi repos, and do not post or send anything.

## Report
- What breaks first, at what scale, depth and encoding, with the measured values.
- What held, and up to what scale.
- Assumptions made where the design was open.
- A replayable artifact: the harness, seeds, and results table. If a quantOS parcel URL is part of the result, deliver it as a button file or a PDF button, never a placeholder URL, because Serge is on a phone.

## Added 14:18, paired with the run above
- One universal JavaScript image carrying JS syntax, reusable functions, variables and properties as addressable nodes. HTML and CSS dictionaries are outsourced externally.
- Focus the JS on QR codes: upcycling, and error correction.
- An image layered over another image, cropped by simple left, right, up and down offsets. Containers over containers, not necessarily iframes, then image to text.
- Coordinate maps for these layers, so QR codes can be mutated into other QR codes.
- A bidirectional mechanism that creates shortened URLs on the fly, reusing the same library from the pqagi Git.
- Run combined with the blob simulation and report the first failure.
