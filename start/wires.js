// Shared wires for exteriors, sharedWith, and interiors.
// Size channel down: parent sets iframe width/height; child reads integer innerWidth/innerHeight.
// Return channel up: nested view writes the size of top-page iframe #qos-ret.
// No postMessage. Communication between frames is iframe width/height and layout.
//
// Measured encoding (CSS px, integers):
//   width  = BASE + place * STEP + round(x * SCALE)     x in [0, 100]
//   height = BASE + round((y + 33) * SCALE)             y in [-33, 183]
//   BASE = 1000, STEP = 2000, SCALE = 10
//   place: 0 voice-intent, 1 drive, 2 garage/property, 3 street, 4 forest

(function (root) {
  "use strict";

  var BASE = 1000;
  var STEP = 2000;
  var SCALE = 10;
  var PLACES = ["voice-intent", "drive", "garage/property", "street", "forest"];

  // encodeSize packs place and world position into iframe width and height.
  // Input: place integer 0..4, x in [0,100], y in [-33,183].
  // Output: { w, h } integer CSS px, each >= BASE.
  function encodeSize(place, x, y) {
    var p = Math.max(0, Math.min(4, place | 0));
    var cx = Math.max(0, Math.min(100, x));
    var cy = Math.max(-33, Math.min(183, y));
    return {
      w: BASE + p * STEP + Math.round(cx * SCALE),
      h: BASE + Math.round((cy + 33) * SCALE)
    };
  }

  // decodeSize unpacks iframe integer innerWidth/innerHeight.
  // Input: w, h integer CSS px.
  // Output: { ok, place, placeName, x, y }. ok is false when w or h < BASE.
  function decodeSize(w, h) {
    if (!(w >= BASE) || !(h >= BASE)) {
      return { ok: false, place: 0, placeName: PLACES[0], x: 50, y: 80 };
    }
    var place = Math.floor((w - BASE) / STEP);
    var x = (w - BASE - place * STEP) / SCALE;
    var y = (h - BASE) / SCALE - 33;
    return {
      ok: true,
      place: place,
      placeName: PLACES[place] || ("place " + place),
      x: x,
      y: y
    };
  }

  // readInnerSize reads this frame's integer viewport.
  // Input: none. Output: [innerWidth, innerHeight] CSS px integers.
  function readInnerSize() {
    return [innerWidth | 0, innerHeight | 0];
  }

  // writeFrameSize sets one iframe's layout size and compensates it to a visual box.
  // Input: frame element, signal w/h (>= BASE), visual vw/vh (> 0), CSS position string.
  // Output: none. Side effect is frame.style width, height, and transform.
  function writeFrameSize(frame, w, h, vw, vh, pos) {
    if (!frame) return;
    var st = frame.style;
    st.position = pos || "absolute";
    st.left = "0px";
    st.top = "0px";
    st.right = "auto";
    st.bottom = "auto";
    st.width = w + "px";
    st.height = h + "px";
    st.transformOrigin = "0 0";
    st.transform = "scale(" + (vw / w) + "," + (vh / h) + ")";
  }

  // findReturn locates the top page's #qos-ret iframe.
  // Input: none. Output: iframe element or null. Cross-origin top yields null.
  function findReturn() {
    try {
      if (top && top !== window) return top.document.getElementById("qos-ret");
    } catch (e) {}
    return document.getElementById("qos-ret");
  }

  // writeReturn writes place and position into #qos-ret width and height.
  // Input: place 0..4, x in [0,100], y in [-33,183].
  // Output: { w, h } written, or null if #qos-ret is missing.
  function writeReturn(place, x, y) {
    var el = findReturn();
    if (!el) return null;
    var size = encodeSize(place, x, y);
    el.style.width = size.w + "px";
    el.style.height = size.h + "px";
    return size;
  }

  // readReturn reads #qos-ret contentWindow integer size and decodes it.
  // Input: optional iframe element; default #qos-ret on this document.
  // Output: decodeSize result, plus retSize [w,h].
  function readReturn(frame) {
    var el = frame || document.getElementById("qos-ret");
    var w = -1, h = -1;
    try {
      w = el.contentWindow.innerWidth;
      h = el.contentWindow.innerHeight;
    } catch (e) {
      w = el ? el.clientWidth : -1;
      h = el ? el.clientHeight : -1;
    }
    var decoded = decodeSize(w, h);
    decoded.retSize = [w, h];
    return decoded;
  }

  // readParcelParams reads owner parcel parameters from the html element.
  // Input: optional document. Reads data-streets, data-rooms, data-qos-ext, data-reality.
  // data-streets and data-rooms are integers >= 1. data-qos-ext is one text field:
  // the quantOS URL payload other teams use to extend the owner's swarm.
  // Output: { streets, rooms, ext, reality }.
  function readParcelParams(doc) {
    var d = doc || document;
    var html = d.documentElement;
    var streets = parseInt(html.getAttribute("data-streets") || "1", 10);
    var rooms = parseInt(html.getAttribute("data-rooms") || "1", 10);
    if (!(streets >= 1)) streets = 1;
    if (!(rooms >= 1)) rooms = 1;
    return {
      streets: streets,
      rooms: rooms,
      ext: html.getAttribute("data-qos-ext") || "",
      reality: html.getAttribute("data-reality") || "exteriors"
    };
  }

  root.QosWires = {
    BASE: BASE,
    STEP: STEP,
    SCALE: SCALE,
    PLACES: PLACES,
    encodeSize: encodeSize,
    decodeSize: decodeSize,
    readInnerSize: readInnerSize,
    writeFrameSize: writeFrameSize,
    findReturn: findReturn,
    writeReturn: writeReturn,
    readReturn: readReturn,
    readParcelParams: readParcelParams
  };
})(window);
