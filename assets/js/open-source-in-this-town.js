{
  const D = window.TOWN_DATA || {};
  const OS = D.os || [], BIZ = D.biz || [], LINKS = D.links || [], COLLAB = D.collab || {};
  const T = 16, STEP = 8, BX0 = 5, BW = 5, BH = 5;
  const ROW_TOP = 4, ROAD1 = 9, ROW_BOT = 15, ROAD2 = 20, H = 29;
  const G = 0, P = 1, X = 2, WA = 3, B = 4, DR = 5;

  /* ---------- Small helpers ---------- */
  const hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 2246822519); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const vnoise = (x, y, sc, s = 0) => {
    const fx = x / sc, fy = y / sc, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const u = tx * tx * (3 - 2 * tx), v = ty * ty * (3 - 2 * ty);
    const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (x, y) => (BAY[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
  let seed = 20261214;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const RGB = {};
  const rgb = (c) => {
    if (RGB[c]) return RGB[c];
    let o;
    if (c[0] === "#") { const n = parseInt(c.slice(1), 16); o = [n >> 16 & 255, n >> 8 & 255, n & 255, 255]; }
    else { const p = c.match(/[\d.]+/g).map(Number); o = [p[0], p[1], p[2], Math.round((p[3] == null ? 1 : p[3]) * 255)]; }
    return (RGB[c] = o);
  };
  const mix = (a, b, k) => { const A = rgb(a), Bc = rgb(b); return "#" + [0, 1, 2].map((i) => Math.round(A[i] + (Bc[i] - A[i]) * k).toString(16).padStart(2, "0")).join(""); };

  /* A sprite is a grid of colours that becomes a canvas once drawn */
  class Spr {
    constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); }
    set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c; }
    get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : null; }
    rect(x, y, w, h, c) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, c); }
    disc(cx, cy, r, c, test) { for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) { const dd = ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2) / (r * r); if (dd <= 1 && (!test || test(i, j, dd))) this.set(i, j, c); } }
    ellipse(cx, cy, rx, ry, c) { for (let j = Math.floor(cy - ry); j <= cy + ry; j++) for (let i = Math.floor(cx - rx); i <= cx + rx; i++) if (((i + 0.5 - cx) / rx) ** 2 + ((j + 0.5 - cy) / ry) ** 2 <= 1) this.set(i, j, c); }
    outline(c) {
      const add = [];
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1))) add.push(x, y);
      for (let k = 0; k < add.length; k += 2) this.set(add[k], add[k + 1], c);
      return this;
    }
    silhouette(c) { const s = new Spr(this.w, this.h); this.d.forEach((v, i) => { if (v) s.d[i] = c; }); return s; }
    canvas() {
      const cv = document.createElement("canvas"); cv.width = this.w; cv.height = this.h;
      const g = cv.getContext("2d"), img = g.createImageData(this.w, this.h);
      this.d.forEach((c, i) => { if (!c) return; const v = rgb(c); img.data[i * 4] = v[0]; img.data[i * 4 + 1] = v[1]; img.data[i * 4 + 2] = v[2]; img.data[i * 4 + 3] = v[3]; });
      g.putImageData(img, 0, 0);
      return cv;
    }
  }

  /* ---------- Palette: warm late-afternoon light from the top left ---------- */
  const OL = "#2a2030";
  const GRASS = ["#4f7a3c", "#5f8a43", "#6f9a4b", "#86ad57"];
  const STONE = ["#c7b28c", "#bba57f", "#d2bf99"], STONE_HI = "#e2d3b1", STONE_LO = "#9f8a68", MORTAR = "#8c7a5d";
  const SLAB = ["#d8ccb2", "#cfc2a6", "#ddd2bb"], SLAB_LINE = "#b2a487", SLAB_EDGE = "#a8977a";
  const WATER = { deep: "#3a6894", mid: "#4a7fae", light: "#6ea2cb", shine: "#bfe0f0", bank: "#2d5072", rim: "#a39373", rimLo: "#857760" };
  const SHADOW = "rgba(38,24,58,0.3)";
  const ROOFS = [["#b65a4b", "#8c4038", "#cf7a62"], ["#5d8878", "#45695c", "#7fa695"], ["#59698c", "#434f6e", "#7787a8"], ["#8a5c7c", "#6a4460", "#a87b9b"], ["#c48f45", "#986a2c", "#dcae66"]];
  const AWNINGS = ["#b65a4b", "#5d8878", "#8a5c7c", "#59698c"];
  const STUDIO_ROOF = ["#5a4aa0", "#3f3378", "#7a6ac4"];
  // 3x5 pixel glyphs for signs
  const GLYPH = { "?": ["111", "001", "011", "000", "010"], "$": ["011", "110", "010", "011", "110"], "5": ["111", "100", "111", "001", "111"], "3": ["111", "001", "011", "001", "111"], "x": ["000", "101", "010", "101", "000"] };
  const glyph = (put, text, x, y, k, c) => { [...text].forEach((ch, n) => (GLYPH[ch] || []).forEach((row, j) => [...row].forEach((v, i) => { if (v === "1") for (let a = 0; a < k; a++) for (let b2 = 0; b2 < k; b2++) put(x + n * 4 * k + i * k + a, y + j * k + b2, c); }))); };

  /* ---------- Layout ---------- */
  const studioTop = OS.length <= BIZ.length;
  const topRow = OS.map((ep) => ({ kind: "house", ep })).concat(studioTop ? [{ kind: "ask" }] : []);
  const botRow = BIZ.map((ep) => ({ kind: "shop", ep })).concat(studioTop ? [] : [{ kind: "ask" }]);
  const N = Math.max(topRow.length, botRow.length, 3);
  const W = Math.max(34, BX0 + N * STEP + 5);

  const map = Array.from({ length: H }, () => new Array(W).fill(G));
  const fill = (x0, y0, w, h, v) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (y >= 0 && y < H && x >= 0 && x < W) map[y][x] = v; };
  const at = (x, y) => (y >= 0 && y < H && x >= 0 && x < W ? map[y][x] : X);

  fill(2, ROAD1, W - 4, 2, P); fill(2, ROAD2, W - 4, 2, P); fill(2, ROAD1, 2, ROAD2 - ROAD1 + 2, P); fill(W - 4, ROAD1, 2, ROAD2 - ROAD1 + 2, P);

  // Plaza with a fountain, between the two streets
  const PCX = Math.round(W / 2) * T, PCY = 13 * T, PRX = 4.6 * T, PRY = 2.5 * T;
  const inPlaza = (x, y) => ((x - PCX) / PRX) ** 2 + ((y - PCY) / PRY) ** 2 < 1;
  for (let y = ROAD1 + 2; y < ROW_BOT; y++) for (let x = 2; x < W - 2; x++) if (inPlaza(x * T + 8, y * T + 8)) map[y][x] = P;

  const buildings = [];
  const place = (row, list) => list.forEach((b, i) => {
    const x = BX0 + i * STEP;
    fill(x, row, BW, BH, B);
    const door = { x: x + 2, y: row + BH - 1 };
    map[door.y][door.x] = DR;
    buildings.push(Object.assign({ x, y: row, w: BW, h: BH, door, i: buildings.length }, b));
  });
  place(ROW_TOP, topRow);
  place(ROW_BOT, botRow);

  // Ponds: one in the meadow, one in any empty lot at the end of a street
  const ponds = [{ cx: 10.5 * T, cy: 24 * T, rx: 3.6 * T, ry: 1.9 * T }];
  const lot = (row, list) => { const x0 = BX0 + list.length * STEP, x1 = W - 5; if (x1 - x0 >= 7) ponds.push({ cx: ((x0 + x1) / 2 + 0.5) * T, cy: (row + 2.6) * T, rx: Math.min(3.2, (x1 - x0) / 2 - 0.8) * T, ry: 1.7 * T }); };
  lot(ROW_TOP, topRow); lot(ROW_BOT, botRow);
  const pondV = (x, y) => { let best = 9; ponds.forEach((p) => { const v = ((x - p.cx) / p.rx) ** 2 + ((y - p.cy) / p.ry) ** 2 + (vnoise(x, y, 7, 3) - 0.5) * 0.28; if (v < best) best = v; }); return best; };
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) if (map[y][x] === G && pondV(x * T + 8, y * T + 8) < 1.08) map[y][x] = WA;

  /* ---------- Sprites ---------- */
  /* Buildings drawn after each film's own look */
  const base = (b) => { const s = new Spr(82, 98); return { s, R: (x, y, w, h, c) => s.rect(x + 1, y + 1, w, h, c), Pt: (x, y, c) => s.set(x + 1, y + 1, c), soon: b.ep && b.ep.status === "soon" }; };
  const step = (R) => { R(30, 94, 20, 3, "#cfc6b6"); R(30, 94, 20, 1, "#e6dfd2"); R(30, 96, 20, 1, "#9b9284"); };
  const boards = (R, Pt) => { for (let k = 0; k < 18; k++) { const x = 31 + k; R(x, 70 + Math.round(k * 0.5), 1, 4, k % 6 === 2 ? "#a77a4f" : "#c09163"); R(x, 86 - Math.round(k * 0.5), 1, 4, "#b48656"); } Pt(33, 72, "#3e2a1e"); Pt(46, 79, "#3e2a1e"); Pt(33, 86, "#3e2a1e"); };
  const glassDoor = (R, Pt, frame, glass) => { R(31, 62, 18, 33, frame); R(33, 64, 14, 30, glass); R(39, 64, 2, 30, frame); for (let k = 0; k < 8; k++) Pt(35 + k, 66 + k * 2, "rgba(255,255,255,0.55)"); };
  const THEMES = {
    // Strata: a giant computer tower with tiny hard-hat workers peeking out and a robot sidekick on top
    computer(b) {
      const { s, R, Pt } = base(b);
      const D0 = "#24263a", D1 = "#33364f", D2 = "#454a6b", HI = "#6a7099", PU = "#8b5cf6", PL = "#c4b2ff", CY = "#53e3e6";
      R(6, 18, 68, 14, D2); R(6, 18, 68, 1, HI); R(6, 18, 2, 14, HI);
      for (let x = 14; x < 68; x += 6) { R(x, 22, 4, 7, D1); R(x, 22, 4, 1, D0); }
      R(6, 32, 68, 63, D1); R(6, 32, 68, 1, D0); R(6, 33, 3, 62, D2); R(71, 33, 3, 62, D0);
      R(12, 38, 3, 50, PU); R(12, 38, 1, 50, PL);
      for (let y = 38; y < 56; y += 3) for (let x = 21; x < 60; x += 4) R(x, y, 2, 1, D0);
      for (let y = 29; y < 36; y++) for (let x = 59; x < 66; x++) if ((x - 62) ** 2 + (y - 32) ** 2 <= 10 && (x - 62) ** 2 + (y - 32) ** 2 >= 4) Pt(x, y, CY);
      [[18, 60], [50, 60]].forEach(([wx, wy]) => {
        R(wx - 1, wy - 1, 14, 13, D0); R(wx, wy, 12, 11, "#1b2238"); R(wx, wy, 12, 1, "#2c3a5e");
        [[2, 6], [6, 5], [9, 7]].forEach(([dx, dy]) => { R(wx + dx, wy + dy, 2, 1, "#ffd23f"); Pt(wx + dx, wy + dy + 1, "#f0c8a0"); Pt(wx + dx + 1, wy + dy + 1, "#f0c8a0"); });
        Pt(wx + 1, wy + 1, CY); Pt(wx + 2, wy + 1, CY);
      });
      glassDoor(R, Pt, D0, "#2a3b5e");
      R(8, 95, 10, 2, D0); R(62, 95, 10, 2, D0);
      // robot sidekick on the roof
      R(28, 3, 24, 16, "#e9ebf2"); R(28, 3, 24, 1, "#ffffff"); R(49, 4, 3, 15, "#c4c8d4"); R(31, 6, 18, 10, "#20232f");
      R(34, 9, 4, 4, CY); R(42, 9, 4, 4, CY); R(34, 9, 1, 1, "#d8ffff"); R(42, 9, 1, 1, "#d8ffff");
      R(39, 0, 2, 3, "#8a8f9e"); R(38, 0, 4, 2, "#ef4c5a");
      return s.outline(OL);
    },
    // CleanYourTV: a big TV on a wooden cabinet, with eyeballs on stalks that follow you
    tv(b) {
      const { s, R, Pt } = base(b);
      R(21, 6, 2, 16, "#26232e"); R(57, 6, 2, 16, "#26232e");
      s.disc(23, 7, 7, "#ffffff"); s.disc(59, 7, 7, "#ffffff"); s.disc(22, 6, 5, "#ffffff"); 
      for (let y = 0; y < 15; y++) for (let x = 15; x < 67; x++) { const g = s.get(x + 1, y + 1); if (g === "#ffffff" && y > 9) s.set(x + 1, y + 1, "#dfe3ea"); }
      [[8, 3], [7, 6], [8, 9]].forEach(([x, y], k) => { R(x - 4, y, 4, 1, "#ef4c5a"); R(70 + (k === 1 ? 1 : 0), y, 4, 1, "#ef4c5a"); });
      R(2, 22, 76, 52, "#26232e"); R(2, 22, 76, 2, "#3d3947"); R(2, 22, 2, 52, "#3d3947");
      for (let y = 27; y < 69; y++) for (let x = 8; x < 72; x++) Pt(x, y, Math.floor((y - 27) / 7) % 2 ? "#ef4c5a" : "#ffcb2e");
      R(13, 31, 22, 8, "#ffe873");
      for (let y = 0; y < 15; y++) for (let x = 0; x <= Math.min(y, 14 - y) * 0.9; x++) Pt(52 + x, 40 + y, "#ffffff");
      R(8, 27, 64, 1, "rgba(255,255,255,0.35)");
      R(6, 74, 68, 22, "#b86b2c"); R(6, 74, 68, 2, "#d68a45"); R(70, 76, 4, 20, "#8f4f1e");
      R(10, 80, 18, 12, "#a35d24"); R(52, 80, 18, 12, "#a35d24"); R(18, 85, 3, 1, "#e8b36a"); R(59, 85, 3, 1, "#e8b36a");
      R(31, 77, 18, 18, "#8f4f1e"); R(32, 78, 16, 17, "#a35d24"); R(44, 86, 2, 2, "#ffcb2e");
      step(R);
      return s.outline(OL);
    },
    // HeyGen: a navy-hoodie storefront with pink trim, the white triangle logo and a giant $5 bill on the roof
    banknote(b) {
      const { s, R, Pt, soon } = base(b);
      const NV = "#1f2440", NL = "#2d3460", ND = "#151830", PK = "#c8366e", TQ = "#35d0b0";
      R(0, 26, 80, 12, "#d9dce4"); R(0, 26, 80, 1, "#f1f2f6"); R(0, 37, 80, 1, "#a9adba");
      R(16, 18, 3, 9, "#5a5f70"); R(61, 18, 3, 9, "#5a5f70");
      R(8, 1, 64, 22, "#2f9e5e"); R(10, 3, 60, 18, "#5fd18d"); R(12, 5, 56, 14, "#3fb873"); s.ellipse(41, 13, 13, 6.5, "#b8f0cc");
      glyph(Pt, "$5", 31, 7, 2, "#1b6b3c"); R(33, 5, 2, 2, "#1b6b3c"); R(33, 17, 2, 2, "#1b6b3c"); R(14, 7, 3, 3, "#b8f0cc"); R(63, 14, 3, 3, "#b8f0cc");
      R(4, 38, 72, 57, NV); R(4, 38, 3, 57, NL); R(73, 38, 3, 57, ND); R(4, 38, 72, 3, PK); R(4, 86, 72, 3, PK);
      for (let y = 0; y < 9; y++) for (let x = -y; x <= y; x++) Pt(40 + x, 44 + y, "#ffffff");
      [[8, 62], [52, 62]].forEach(([wx, wy]) => {
        for (let x = wx - 2; x < wx + 22; x++) for (let y = wy - 8; y < wy - 1; y++) Pt(x, y, Math.floor((x - wx + 2) / 3) % 2 ? "#ffffff" : TQ);
        for (let x = wx - 2; x < wx + 22; x++) if ((x - wx + 2) % 3 !== 2) Pt(x, wy - 1, Math.floor((x - wx + 2) / 3) % 2 ? "#e6e6e6" : "#24a88c");
        R(wx - 1, wy, 22, 20, ND); R(wx, wy + 1, 20, 18, soon ? "#5b6a86" : "#a9d6e8");
        if (!soon) { R(wx, wy + 13, 20, 6, TQ); R(wx, wy + 13, 20, 1, "#7ff0d6"); R(wx + 4, wy + 9, 6, 4, "#5fd18d"); R(wx + 12, wy + 10, 4, 3, "#ffffff"); Pt(wx + 2, wy + 3, "#ffffff"); Pt(wx + 3, wy + 2, "#ffffff"); }
      });
      glassDoor(R, Pt, ND, soon ? "#3d4766" : "#7fb6cf");
      if (soon) boards(R, Pt);
      step(R);
      return s.outline(OL);
    },
    // Plaud: a clean white store with striped walls, a giant recorder card on the roof and a 3x price tag
    recorder(b) {
      const { s, R, Pt, soon } = base(b);
      const BL = "#2541b2", PK = "#c8366e";
      R(0, 28, 80, 11, BL); R(0, 28, 80, 1, "#4a66d6"); R(0, 38, 80, 1, PK);
      R(14, 22, 3, 7, "#5a5f70"); R(56, 22, 3, 7, "#5a5f70");
      R(10, 2, 52, 22, "#a9adb6"); R(11, 3, 50, 20, "#34363d"); R(11, 3, 50, 1, "#5a5d66");
      R(15, 7, 4, 4, "#ff3b3b"); R(16, 7, 1, 1, "#ffb0b0");
      [3, 6, 9, 5, 11, 7, 4, 8, 6, 3].forEach((h, k) => R(24 + k * 3, 13 - Math.floor(h / 2), 2, h, "#8fa2ff"));
      R(64, 6, 14, 12, "#ffd23f"); R(64, 6, 14, 1, "#ffe27a"); Pt(66, 8, "#8a6d00"); glyph(Pt, "3x", 67, 9, 1, "#3d2f00"); R(62, 2, 1, 5, "#8a8f9e");
      for (let y = 39; y < 95; y++) R(4, y, 72, 1, (y >> 2) % 2 ? "#eef0f4" : "#f8f9fb");
      R(73, 39, 3, 56, "#d5d8e0");
      [[8, 50], [52, 50]].forEach(([wx, wy]) => {
        R(wx - 1, wy - 1, 22, 30, "#c9ccd6"); R(wx, wy, 20, 28, soon ? "#6a7686" : "#cfe6f2");
        if (!soon) { R(wx + 3, wy + 18, 14, 6, "#ffffff"); R(wx + 3, wy + 18, 14, 1, "#e0e3ea"); R(wx + 6, wy + 9, 8, 9, "#34363d"); R(wx + 7, wy + 10, 1, 1, "#ff3b3b"); Pt(wx + 2, wy + 2, "#ffffff"); Pt(wx + 3, wy + 2, "#ffffff"); }
      });
      for (let k = 0; k < 6; k++) { R(66, 92 - k * 3, 9, 3, "#f2c230"); R(66, 92 - k * 3, 9, 1, "#ffe27a"); R(74, 92 - k * 3, 1, 3, "#b98d10"); }
      glassDoor(R, Pt, "#c9ccd6", soon ? "#6a7686" : "#cfe6f2");
      if (soon) boards(R, Pt);
      step(R);
      return s.outline(OL);
    }
  };

  function buildingSprite(b) {
    const s = new Spr(82, 98), o = 1;
    const R = (x, y, w, h, c) => s.rect(x + o, y + o, w, h, c), Pt = (x, y, c) => s.set(x + o, y + o, c);
    if (b.ep && THEMES[b.ep.house]) return THEMES[b.ep.house](b);
    const kind = b.kind === "ask" ? "studio" : b.kind, soon = b.ep && b.ep.status === "soon";
    const roof = kind === "studio" ? STUDIO_ROOF : ROOFS[(b.i * 2 + (kind === "shop" ? 1 : 0)) % ROOFS.length];
    // chimney
    if (kind !== "shop") { R(55, 1, 9, 20, "#8d8478"); R(55, 1, 2, 20, "#aaa194"); R(62, 1, 2, 20, "#6f675d"); R(54, 0, 11, 3, "#6f675d"); R(55, 0, 9, 1, "#aaa194"); for (let y = 6; y < 20; y += 4) R(57, y, 5, 1, "#7a7266"); }
    // roof slab with offset shingles
    for (let y = 10; y < 51; y++) for (let x = 0; x < 80; x++) {
      if (y === 10 && (x < 3 || x > 76)) continue;
      if (y === 11 && (x < 1 || x > 78)) continue;
      const row = Math.floor((y - 12) / 5), ry = (y - 12) % 5;
      let c = roof[0];
      const shade = (y - 10) / 40 + (x - 40) / 260;
      if (shade + (bay(x, y) - 0.5) * 0.35 > 0.72) c = roof[1];
      if (shade + (bay(x, y) - 0.5) * 0.35 < 0.12) c = roof[2];
      if (y >= 12 && ry === 4) c = roof[1];
      if (y >= 12 && ry !== 4 && (x + (row % 2) * 5) % 10 === 0) c = roof[1];
      if (y >= 12 && ry === 0 && (x + (row % 2) * 5) % 10 > 1 && (x + (row % 2) * 5) % 10 < 5) c = roof[2];
      if (x < 2) c = roof[2];
      if (x > 76) c = roof[1];
      Pt(x, y, c);
    }
    R(3, 10, 74, 1, mix(roof[2], "#ffffff", 0.25)); R(2, 12, 76, 1, roof[1]);
    R(0, 48, 80, 3, roof[1]); R(0, 50, 80, 1, mix(roof[1], OL, 0.45));
    if (kind === "studio") { for (let y = 14; y < 46; y++) for (let x = 24; x < 56; x++) { const dd = ((x - 39.5) / 14.5) ** 2 + ((y - 29.5) / 14.5) ** 2; if (dd < 1) Pt(x, y, dd > 0.78 ? "#a8771f" : (x - 39.5) + (y - 29.5) < -6 ? "#ffe08a" : "#f1c66a"); } glyph(Pt, "?", 34, 21, 3, "#3f3378"); Pt(31, 20, "#fff6d8"); Pt(30, 21, "#fff6d8"); }
    // wall
    const plaster = kind === "shop" ? "#ece1ca" : "#f1e7d3", plasterLo = kind === "shop" ? "#d6c7aa" : "#dccdb0";
    R(5, 51, 70, 36, plaster);
    for (let y = 51; y < 58; y++) for (let x = 5; x < 75; x++) if (y < 55 || bay(x, y) < (58 - y) / 4) Pt(x, y, plasterLo);
    R(70, 51, 5, 36, plasterLo);
    const beam = "#6e4b35", beamLo = "#553826";
    R(5, 51, 3, 36, beam); R(72, 51, 3, 36, beam); R(7, 51, 1, 36, beamLo); R(74, 51, 1, 36, beamLo);
    R(5, 69, 70, 2, beam); R(5, 70, 70, 1, beamLo);
    // stone foundation
    for (let y = 87; y < 97; y++) for (let x = 4; x < 76; x++) {
      const r2 = Math.floor((y - 87) / 5), bx = (x + (r2 % 2) * 4) % 8, by = (y - 87) % 5;
      let c = hash(Math.floor((x + (r2 % 2) * 4) / 8), r2, 9) < 0.5 ? "#9b9284" : "#a69d8f";
      if (by === 4 || bx === 7) c = "#6f675d"; else if (by === 0 || bx === 0) c = "#bcb3a5"; else if (by === 3 || bx === 6) c = "#857c70";
      Pt(x, y, c);
    }
    R(4, 87, 72, 1, "#5e574e");
    // windows
    const glassA = kind === "studio" ? "#ffd27a" : soon ? "#55687a" : "#86b3cc", glassB = kind === "studio" ? "#ffe8b0" : soon ? "#6a7f91" : "#a9cfe2";
    const window1 = (wx, wy, ww, wh) => {
      R(wx - 1, wy - 1, ww + 2, wh + 2, "#5a3d2b");
      R(wx, wy, ww, wh, "#f4ecdc");
      for (let y = wy + 1; y < wy + wh - 1; y++) for (let x = wx + 1; x < wx + ww - 1; x++) Pt(x, y, (x - wx) + (y - wy) + bay(x, y) * 6 < ww * 0.55 ? glassB : glassA);
      R(wx + Math.floor(ww / 2), wy + 1, 1, wh - 2, "#f4ecdc"); R(wx + 1, wy + Math.floor(wh / 2), ww - 2, 1, "#f4ecdc");
      if (!soon) { Pt(wx + 2, wy + 3, "#ffffff"); Pt(wx + 3, wy + 2, "#ffffff"); Pt(wx + 2, wy + 2, "#ffffff"); }
      if (soon) { R(wx + 1, wy + 1, 3, wh - 2, "#e2d3b4"); R(wx + ww - 4, wy + 1, 3, wh - 2, "#e2d3b4"); R(wx + 3, wy + 1, 1, wh - 2, "#c9b896"); R(wx + ww - 4, wy + 1, 1, wh - 2, "#c9b896"); }
    };
    const flowerBox = (wx, wy, ww) => {
      R(wx - 1, wy, ww + 2, 4, "#7a5139"); R(wx - 1, wy, ww + 2, 1, "#966548"); R(wx - 1, wy + 3, ww + 2, 1, "#5a3d2b");
      for (let x = wx; x < wx + ww; x++) { Pt(x, wy - 1, x % 2 ? "#3f6e3a" : "#55874a"); if (hash(x, wy, b.i) < 0.45) Pt(x, wy - 2, ["#e88aa0", "#f2d064", "#f6f1e6", "#c46a8a"][Math.floor(hash(x, 3, b.i) * 4)]); }
    };
    if (kind === "shop") {
      [[10, 64], [52, 64]].forEach(([wx, wy]) => {
        R(wx - 1, wy - 1, 20, 18, "#5a3d2b"); R(wx, wy, 18, 16, "#f4ecdc");
        for (let y = wy + 1; y < wy + 15; y++) for (let x = wx + 1; x < wx + 17; x++) Pt(x, y, (x - wx) + (y - wy) + bay(x, y) * 6 < 12 ? (soon ? "#6a7f91" : "#a9cfe2") : (soon ? "#55687a" : "#86b3cc"));
        if (!soon) { R(wx + 1, wy + 10, 16, 1, "#7a5139"); [["#e2b04a", 3], ["#b65a4b", 7], ["#5d8878", 11], ["#f6f1e6", 14]].forEach(([c, dx]) => R(wx + dx, wy + 6, 3, 4, c)); [["#8a5c7c", 4], ["#e2b04a", 9], ["#59698c", 13]].forEach(([c, dx]) => R(wx + dx, wy + 11, 3, 3, c)); Pt(wx + 2, wy + 2, "#ffffff"); Pt(wx + 3, wy + 2, "#ffffff"); }
        else { R(wx + 1, wy + 1, 16, 5, "#e2d3b4"); R(wx + 1, wy + 5, 16, 1, "#c9b896"); }
        R(wx - 1, wy + 16, 20, 2, "#cbbb9a");
        // awning
        const aw = AWNINGS[b.i % AWNINGS.length];
        for (let y = wy - 9; y < wy - 1; y++) for (let x = wx - 3; x < wx + 21; x++) { let c = Math.floor((x - wx + 3) / 3) % 2 ? "#f3ead8" : aw; if (y === wy - 9) c = mix(c, OL, 0.3); else if (x > wx + 17) c = mix(c, OL, 0.15); Pt(x, y, c); }
        for (let x = wx - 3; x < wx + 21; x++) { const k = (x - wx + 3) % 3; if (k !== 2) Pt(x, wy - 1, Math.floor((x - wx + 3) / 3) % 2 ? "#f3ead8" : aw); if (k === 1) Pt(x, wy, Math.floor((x - wx + 3) / 3) % 2 ? "#d9cdb5" : mix(aw, OL, 0.25)); }
      });
    } else {
      [[13, 58], [52, 58]].forEach(([wx, wy]) => {
        const sh = roof[1];
        R(wx - 5, wy - 1, 4, 18, sh); R(wx + 17, wy - 1, 4, 18, sh);
        for (let y = wy + 1; y < wy + 17; y += 3) { R(wx - 5, y, 4, 1, mix(sh, OL, 0.3)); R(wx + 17, y, 4, 1, mix(sh, OL, 0.3)); }
        window1(wx, wy, 15, 16);
        flowerBox(wx, wy + 17, 15);
      });
    }
    // door with arch, planks, step and lamp
    for (let y = 61; y < 94; y++) for (let x = 32; x < 48; x++) {
      const dx = x - 39.5, top = 61 + (dx * dx) / 12;
      if (y < top) continue;
      let c = "#7c5236";
      if (y < top + 1.2 || x === 32 || x === 47) c = "#4e3222";
      else if ((x - 32) % 4 === 0) c = "#64412b";
      else if ((x - 32) % 4 === 1) c = "#91623f";
      Pt(x, y, c);
    }
    if (kind === "studio") for (let y = 64; y < 72; y++) for (let x = 36; x < 44; x++) if ((x - 39.5) ** 2 / 16 + (y - 68) ** 2 / 16 < 1) Pt(x, y, y < 68 ? "#ffe8b0" : "#ffd27a");
    Pt(44, 79, "#f1c66a"); Pt(44, 80, "#b98d32");
    R(30, 94, 20, 3, "#cfc6b6"); R(30, 94, 20, 1, "#e6dfd2"); R(30, 96, 20, 1, "#9b9284");
    if (soon) {
      for (let k = 0; k < 18; k++) { const x = 31 + k, y = 70 + Math.round(k * 0.5); R(x, y, 1, 4, k % 6 === 2 ? "#a77a4f" : "#c09163"); const y2 = 86 - Math.round(k * 0.5); R(x, y2, 1, 4, "#b48656"); }
      Pt(33, 72, "#3e2a1e"); Pt(46, 79, "#3e2a1e"); Pt(33, 86, "#3e2a1e"); Pt(46, 79, "#3e2a1e");
    }
    R(38, 53, 4, 1, "#3a3340"); R(37, 54, 6, 5, "#3a3340"); R(38, 55, 4, 3, kind === "studio" || !soon ? "#ffd98a" : "#8c8a84"); R(38, 55, 2, 1, "#fff2c8");
    if (kind === "studio") { R(66, 76, 7, 6, "#b65a4b"); R(66, 76, 7, 1, "#cf7a62"); R(68, 82, 2, 9, "#5a3d2b"); }
    return s.outline(OL);
  }

  const TREE_PAL = [["#2f5a3a", "#3f7444", "#5a8f4c", "#79ab5c"], ["#2c5236", "#3b6b42", "#527f46", "#6f9c55"], ["#355e36", "#4a7d40", "#6a9a4a", "#8cb85e"]];
  function treeSprite(v) {
    const s = new Spr(38, 46), pal = TREE_PAL[v % 3];
    const lobes = [[19, 17, 13.5], [10, 21, 8.5], [28, 21, 8.5], [19, 9, 9], [13, 11, 6.5], [26, 13, 6.5]].map(([x, y, r]) => [x + (hash(v, x, 1) - 0.5) * 2, y + (hash(v, y, 2) - 0.5) * 2, r]);
    // trunk first so the canopy overlaps it
    s.rect(16, 27, 6, 15, "#5c402d"); s.rect(16, 27, 2, 15, "#7a5a40"); s.rect(20, 27, 2, 15, "#3f2b20"); s.rect(14, 40, 10, 3, "#5c402d"); s.rect(14, 40, 2, 3, "#7a5a40"); s.rect(22, 40, 2, 3, "#3f2b20");
    lobes.forEach(([x, y, r]) => s.disc(x, y, r, pal[0]));
    lobes.forEach(([x, y, r]) => s.disc(x - 1, y - 1.5, r - 1.5, pal[1], (i, j) => s.get(i, j)));
    lobes.forEach(([x, y, r]) => s.disc(x - 2.5, y - 3.5, r - 4, pal[2], (i, j, dd) => s.get(i, j) && dd < 0.75 + bay(i, j) * 0.5));
    lobes.forEach(([x, y, r]) => s.disc(x - 3.5, y - 5, r - 7, pal[3], (i, j, dd) => s.get(i, j) && dd < 0.5 + bay(i, j) * 0.6));
    for (let y = 0; y < 34; y++) for (let x = 0; x < 38; x++) if (s.get(x, y) === pal[1] && hash(x, y, v + 7) < 0.06) s.set(x, y, pal[0]);
    if (v % 5 === 3) for (let k = 0; k < 9; k++) { const x = 8 + Math.floor(hash(k, v, 4) * 22), y = 6 + Math.floor(hash(v, k, 5) * 20); if (s.get(x, y) && s.get(x, y) !== "#5c402d") { s.set(x, y, "#f2b8c6"); s.set(x + 1, y, "#e88aa0"); } }
    return s.outline(OL);
  }
  function pineSprite(v) {
    const s = new Spr(30, 46), pal = ["#24473a", "#2f5c45", "#3f7552", "#5a9465"];
    s.rect(13, 36, 4, 8, "#5c402d"); s.rect(13, 36, 1, 8, "#7a5a40");
    for (let tier = 0; tier < 4; tier++) {
      const top = 2 + tier * 8, hgt = 14, half = 5 + tier * 2.5;
      for (let y = top; y < top + hgt; y++) { const w = ((y - top) / hgt) * half; for (let x = Math.floor(15 - w); x <= 15 + w; x++) { const rel = (x - (15 - w)) / (2 * w + 1); s.set(x, y, rel < 0.28 + bay(x, y) * 0.15 ? pal[2] : rel > 0.72 - bay(x, y) * 0.1 ? pal[0] : pal[1]); if (y === top + hgt - 1) s.set(x, y, pal[0]); } }
    }
    s.set(14, 3, pal[3]); s.set(13, 6, pal[3]); s.set(12, 13, pal[3]); s.set(10, 21, pal[3]); s.set(9, 29, pal[3]);
    return s.outline(OL);
  }
  function bushSprite(v) {
    const s = new Spr(20, 16), pal = TREE_PAL[(v + 1) % 3];
    [[7, 9, 5.5], [13, 9, 5.5], [10, 6, 5]].forEach(([x, y, r]) => s.disc(x, y, r, pal[0]));
    [[7, 9, 5.5], [13, 9, 5.5], [10, 6, 5]].forEach(([x, y, r]) => s.disc(x - 1, y - 1, r - 1.5, pal[1], (i, j) => s.get(i, j)));
    [[7, 9, 5.5], [13, 9, 5.5], [10, 6, 5]].forEach(([x, y, r]) => s.disc(x - 2, y - 2.5, r - 3.5, pal[2], (i, j, dd) => s.get(i, j) && dd < 0.6 + bay(i, j) * 0.5));
    if (v % 2) [[6, 7], [12, 5], [14, 10], [9, 11]].forEach(([x, y]) => s.set(x, y, v % 4 === 1 ? "#f2d064" : "#e88aa0"));
    return s.outline(OL);
  }
  function rockSprite() { const s = new Spr(14, 11); s.ellipse(7, 6, 6, 4.5, "#8e877d"); s.ellipse(6, 5, 4.5, 3, "#a8a196"); s.set(4, 3, "#c4beb3"); s.set(5, 3, "#c4beb3"); s.rect(3, 8, 9, 1, "#746e65"); return s.outline(OL); }
  function mailboxSprite() {
    const s = new Spr(16, 26);
    s.rect(7, 13, 3, 12, "#6a432b"); s.rect(7, 13, 1, 12, "#8a5c3c");
    s.rect(2, 4, 12, 10, "#5a4aa0"); s.rect(3, 3, 10, 1, "#5a4aa0"); s.rect(3, 4, 10, 2, "#7a6ac4"); s.rect(12, 5, 2, 9, "#3f3378"); s.rect(2, 13, 12, 1, "#3f3378");
    s.rect(4, 8, 7, 1, "#241c45"); s.rect(5, 6, 5, 2, "#fbf6ea"); s.rect(5, 6, 5, 1, "#ffffff"); s.set(7, 7, "#c8366e");
    s.rect(14, 1, 1, 8, "#3b3442"); s.rect(14, 1, 1, 1, "#5a5163"); s.rect(11, 1, 3, 3, "#f1c66a"); s.set(11, 1, "#ffe08a");
    s.rect(4, 10, 2, 2, "#f1c66a");
    return s.outline(OL);
  }
  function lampSprite(off) {
    const s = new Spr(12, 36);
    s.rect(5, 10, 2, 22, "#3b3442"); s.rect(5, 10, 1, 22, "#5a5163"); s.rect(3, 31, 6, 3, "#3b3442"); s.rect(3, 31, 6, 1, "#5a5163");
    s.rect(2, 2, 8, 9, "#3b3442"); s.rect(3, 3, 6, 7, off ? "#59536a" : "#ffd98a"); s.rect(3, 3, 3, 3, off ? "#6e6880" : "#fff1c8"); s.rect(5, 3, 1, 7, "#3b3442"); s.rect(3, 6, 6, 1, "#3b3442");
    s.rect(1, 1, 10, 2, "#2f2936"); s.rect(4, 0, 4, 1, "#2f2936");
    return s.outline(OL);
  }
  function benchSprite() {
    const s = new Spr(30, 16);
    s.rect(2, 1, 26, 3, "#8a5c3c"); s.rect(2, 1, 26, 1, "#a8774f"); s.rect(2, 5, 26, 3, "#8a5c3c"); s.rect(2, 5, 26, 1, "#a8774f"); s.rect(2, 8, 26, 2, "#6a432b");
    s.rect(4, 10, 2, 5, "#3b3442"); s.rect(24, 10, 2, 5, "#3b3442"); s.rect(4, 4, 2, 1, "#3b3442"); s.rect(24, 4, 2, 1, "#3b3442");
    return s.outline(OL);
  }
  function signSprite() {
    const s = new Spr(30, 26);
    s.rect(13, 9, 4, 16, "#6a432b"); s.rect(13, 9, 1, 16, "#8a5c3c");
    for (let y = 2; y < 11; y++) for (let x = 2; x < 28; x++) { const tip = x > 23 ? Math.abs(y - 6.5) > (28 - x) : false; if (!tip) s.set(x, y, y === 2 ? "#c9955f" : y === 10 ? "#7a4f30" : "#a8774f"); }
    s.rect(5, 5, 14, 1, "#7a4f30"); s.rect(5, 7, 10, 1, "#7a4f30");
    return s.outline(OL);
  }
  function fountainSprite() {
    const s = new Spr(54, 44), cx = 27;
    s.ellipse(cx, 28, 25, 14, "#8f877b"); s.ellipse(cx, 27, 25, 13, "#b4ab9d"); s.ellipse(cx, 26, 24, 12, "#c9c0b2");
    s.ellipse(cx, 28, 21, 10, "#7c746a"); s.ellipse(cx, 29, 20, 9, WATER.mid); s.ellipse(cx + 2, 31, 16, 6, WATER.deep);
    for (let x = 12; x < 22; x++) s.set(x, 25, WATER.light); for (let x = 32; x < 38; x++) s.set(x, 33, WATER.light);
    s.rect(cx - 3, 14, 6, 16, "#a69d8f"); s.rect(cx - 3, 14, 2, 16, "#c4bbad"); s.rect(cx + 2, 14, 1, 16, "#857c70");
    s.ellipse(cx, 13, 9, 3.5, "#b4ab9d"); s.ellipse(cx, 12.5, 8, 2.5, "#c9c0b2"); s.ellipse(cx, 13, 6, 1.6, WATER.light);
    s.rect(cx - 1, 4, 2, 8, "#d8ecf6"); s.set(cx, 3, "#ffffff");
    return s.outline(OL);
  }

  /* Characters: blocky little townsfolk drawn from parts, 16x24 plus an outline */
  const SKIN = { light: ["#f6d2b0", "#e2ad88", "#f9e2cc"], tan: ["#e3b084", "#c48b62", "#efc9a4"], deep: ["#a86e4a", "#87543a", "#c08a63"] };
  function drawChar(sp, dir, f) {
    const s = new Spr(18, 29), side = dir === "left" || dir === "right", flip = dir === "left";
    const P = (x, y, c) => { if (c) s.set((flip ? 15 - x : x) + 1, y + 1, c); };
    const R = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(x + i, y + j, c); };
    const sk = SKIN[sp.skin || "light"], top = sp.top, topD = mix(top, OL, 0.28), topL = mix(top, "#ffffff", 0.22);
    const pants = sp.pants, pantsD = mix(pants, OL, 0.3), shoe = sp.shoe || "#3a2f3f", shoeL = mix(shoe, "#ffffff", 0.3);
    const sit = f === 4, walk = f === 1 || f === 3;
    const base = 4, ly = base + 17, drop = sit ? 3 : walk ? 1 : 0;
    const hy = base + drop, ty = base + 10 + drop;
    // legs and shoes
    if (sit) {
      if (side) { R(6, ly + 2, 6, 2, pants); R(6, ly + 3, 6, 1, pantsD); R(11, ly + 2, 2, 3, pants); R(11, ly + 5, 3, 1, shoe); }
      else { R(4, ly + 2, 3, 2, pants); R(9, ly + 2, 3, 2, pants); R(4, ly + 4, 3, 1, shoe); R(9, ly + 4, 3, 1, shoe); }
    } else if (side) {
      if (walk) {
        const fr = f === 1 ? pants : pantsD, bk = f === 1 ? pantsD : pants;
        R(5, ly, 3, 4, bk); R(4, ly + 4, 3, 1, shoe); R(8, ly, 3, 4, fr); R(9, ly + 4, 3, 1, shoe); P(11, ly + 4, shoeL);
      } else { R(6, ly, 4, 4, pants); R(9, ly, 1, 4, pantsD); R(6, ly + 4, 5, 1, shoe); P(10, ly + 4, shoeL); }
    } else {
      const l = f === 1 ? 1 : 0, r = f === 3 ? 1 : 0;
      R(4, ly, 3, 4 - l, pants); R(9, ly, 3, 4 - r, pants); R(6, ly, 1, 4 - l, pantsD); R(11, ly, 1, 4 - r, pantsD);
      R(4, ly + 4 - l, 3, 1, shoe); R(9, ly + 4 - r, 3, 1, shoe);
    }
    // torso
    if (side) { R(5, ty, 6, 7, top); R(10, ty, 1, 7, topD); R(5, ty, 6, 1, topL); }
    else { R(3, ty, 10, 7, top); R(12, ty, 1, 7, topD); R(3, ty, 10, 1, topL); R(3, ty + 6, 10, 1, topD); }
    if (sp.skirt && !sit) { if (side) { R(4, ty + 5, 8, 3, sp.skirt); R(4, ty + 7, 8, 1, mix(sp.skirt, OL, 0.25)); } else { R(2, ty + 5, 12, 3, sp.skirt); R(2, ty + 7, 12, 1, mix(sp.skirt, OL, 0.25)); R(3, ty + 5, 3, 1, mix(sp.skirt, "#ffffff", 0.25)); } }
    const o = sp.outfit, front = dir === "down";
    if (o === "hoodie") { if (front) { [6, 9].forEach((x) => R(x, ty + 1, 1, 3, sp.trim)); R(5, ty + 4, 6, 2, topD); } else if (dir === "up") { R(4, ty, 8, 3, topD); R(5, ty + 1, 6, 1, top); } else R(4, ty, 3, 3, topD); }
    if (o === "logo") { if (front) { for (let k = 0; k < 3; k++) R(7 - k, ty + 1 + k, 2 + k * 2, 1, "#ffffff"); R(3, ty + 6, 10, 1, sp.trim); R(1, ty + 5, 2, 1, sp.trim); R(13, ty + 5, 2, 1, sp.trim); } else if (dir === "up") { R(4, ty, 8, 3, topD); R(3, ty + 6, 10, 1, sp.trim); } else { R(4, ty, 3, 3, topD); R(5, ty + 6, 6, 1, sp.trim); } }
    if (o === "vest") { if (side) R(5, ty + 3, 6, 1, "#ffe066"); else { R(3, ty + 3, 10, 1, "#ffe066"); if (front) { R(7, ty, 2, 7, mix(top, OL, 0.12)); P(5, ty + 1, "#3b6fd1"); } } }
    if (o === "uniform") { if (front) { P(7, ty + 2, "#f1c66a"); P(7, ty + 4, "#f1c66a"); R(9, ty + 1, 2, 2, "#f1c66a"); R(3, ty + 5, 10, 1, "#1b1826"); P(8, ty + 5, "#f1c66a"); } else R(side ? 5 : 3, ty + 5, side ? 6 : 10, 1, "#1b1826"); }
    if (o === "collar" && front) { R(4, ty, 8, 1, "#ffffff"); R(5, ty + 1, 2, 1, "#ffffff"); R(9, ty + 1, 2, 1, "#ffffff"); R(7, ty + 1, 2, 2, sp.trim || "#ffffff"); }
    if (o === "scarf") { if (side) { R(5, ty, 6, 2, sp.trim); R(4, ty + 1, 2, 4, sp.trim); P(4, ty + 4, mix(sp.trim, OL, 0.3)); } else { R(3, ty, 10, 2, sp.trim); R(3, ty + 1, 10, 1, mix(sp.trim, OL, 0.2)); if (front) R(9, ty + 2, 2, 3, sp.trim); else R(5, ty + 2, 2, 3, sp.trim); } }
    if (sp.pack && (dir === "up" || side)) { if (side) { R(2, ty + 1, 3, 5, sp.pack); R(2, ty + 1, 3, 1, mix(sp.pack, "#ffffff", 0.25)); R(2, ty + 4, 3, 1, mix(sp.pack, OL, 0.3)); } else { R(4, ty + 2, 8, 5, sp.pack); R(4, ty + 2, 8, 1, mix(sp.pack, "#ffffff", 0.25)); R(6, ty + 4, 4, 1, mix(sp.pack, OL, 0.3)); R(4, ty, 1, 2, mix(sp.pack, OL, 0.3)); R(11, ty, 1, 2, mix(sp.pack, OL, 0.3)); } }
    // arms swing opposite the legs
    const sw = f === 1 ? 1 : f === 3 ? -1 : 0;
    if (side) { const ax = sit ? 8 : 7 + sw; R(ax, ty + 1, 2, 5, topD); R(ax, ty + 1, 1, 5, top); R(ax, ty + 6, 2, 1, sk[0]); }
    else {
      const la = sit ? 0 : Math.max(0, sw), ra = sit ? 0 : Math.max(0, -sw);
      R(1, ty + 1 + la, 2, 5, top); R(1, ty + 1 + la, 1, 5, topL); R(13, ty + 1 + ra, 2, 5, top); R(14, ty + 1 + ra, 1, 5, topD);
      R(1, ty + 6 + la, 2, 1, sk[0]); R(13, ty + 6 + ra, 2, 1, sk[0]);
    }
    // head
    R(3, hy, 10, 9, sk[0]); R(12, hy, 1, 9, sk[1]); R(3, hy + 8, 10, 1, sk[1]); R(4, hy, 7, 1, sk[2]);
    const eye = sp.eye || "#3b2f52";
    if (front) {
      R(5, hy + 4, 1, 2, "#211a2b"); R(10, hy + 4, 1, 2, "#211a2b"); P(5, hy + 4, eye); P(10, hy + 4, eye);
      P(4, hy + 6, "#f0a2a2"); P(11, hy + 6, "#f0a2a2"); R(7, hy + 6, 2, 1, sk[1]);
    } else if (side) { R(10, hy + 4, 1, 2, "#211a2b"); P(10, hy + 4, eye); P(11, hy + 6, "#f0a2a2"); P(13, hy + 5, sk[0]); }
    if (sp.glasses) {
      const g = sp.glasses;
      if (front) { [5, 10].forEach((ex) => { R(ex - 1, hy + 3, 3, 1, g); P(ex - 1, hy + 4, g); P(ex - 1, hy + 5, g); P(ex + 1, hy + 4, g); P(ex + 1, hy + 5, g); R(ex - 1, hy + 6, 3, 1, g); }); R(7, hy + 4, 2, 1, g); }
      else if (side) { R(9, hy + 3, 3, 1, g); P(9, hy + 4, g); P(11, hy + 4, g); P(9, hy + 5, g); P(11, hy + 5, g); R(9, hy + 6, 3, 1, g); R(5, hy + 4, 4, 1, g); }
    }
    const hc = sp.hair, hd = mix(hc, OL, 0.3), hl = mix(hc, "#ffffff", 0.25), st = sp.hairStyle;
    if (st === "hardhat" || st === "officer" || st === "beanie") {
      R(3, hy + 1, 1, 3, hc); R(12, hy + 1, 1, 3, hd);
      if (dir === "up") R(3, hy + 1, 10, 6, hc); else if (side) R(3, hy + 1, 4, 5, hc);
      const hat = sp.hat, hatD = mix(hat, OL, 0.3), hatL = mix(hat, "#ffffff", 0.35);
      if (st === "hardhat") { R(3, hy - 3, 10, 5, hat); R(4, hy - 4, 8, 1, hat); R(4, hy - 3, 3, 1, hatL); R(12, hy - 3, 1, 5, hatD); R(2, hy + 1, 12, 1, hatD); if (side) R(11, hy + 1, 4, 1, hatD); R(7, hy - 4, 2, 5, sp.hatBand || hatD); }
      else if (st === "officer") { R(3, hy - 3, 10, 4, hat); R(4, hy - 4, 8, 1, hat); R(4, hy - 3, 3, 1, hatL); R(3, hy, 10, 1, "#f1c66a"); R(2, hy + 1, 12, 1, "#1b1826"); if (front) R(7, hy - 2, 2, 2, "#f1c66a"); if (side) R(11, hy + 1, 4, 1, "#1b1826"); }
      else { R(3, hy - 3, 10, 5, hat); R(3, hy + 1, 10, 1, hatD); R(4, hy - 3, 3, 1, hatL); R(7, hy - 5, 2, 2, "#fff2d6"); for (let x = 4; x < 13; x += 2) P(x, hy + 1, hat); }
    } else {
      R(3, hy - 1, 10, 3, hc); R(4, hy - 2, 8, 1, hc); R(5, hy - 1, 4, 1, hl); R(12, hy - 1, 1, 3, hd);
      if (dir === "up") { const n = st === "long" ? 8 : 6; R(3, hy + 1, 10, n, hc); R(12, hy + 1, 1, n, hd); R(5, hy + 1, 2, 1, hl); if (st === "long") { R(2, hy + 3, 1, 6, hc); R(13, hy + 3, 1, 6, hd); R(4, hy + 8, 8, 1, hd); } }
      else if (side) { R(3, hy + 1, 5, st === "long" ? 10 : 5, hc); R(8, hy + 1, 4, 1, hc); R(4, hy - 1, 3, 1, hl); if (st === "long") R(2, hy + 3, 1, 8, hd); }
      else {
        R(3, hy + 1, 1, st === "long" ? 10 : 4, hc); R(12, hy + 1, 1, st === "long" ? 10 : 4, hd); R(4, hy + 1, 3, 1, hc); R(9, hy + 1, 3, 1, hc); P(4, hy + 2, hc);
        if (st === "long") { R(2, hy + 3, 1, 8, hc); R(13, hy + 3, 1, 8, hd); P(11, hy + 2, hc); }
      }
      if (st === "spiky") { P(4, hy - 3, hc); P(7, hy - 3, hc); P(10, hy - 3, hc); P(6, hy - 3, hl); }
      if (st === "bun") { R(6, hy - 4, 4, 2, hc); R(7, hy - 4, 2, 1, hl); }
      if (sp.bow) { if (side) R(2, hy - 2, 3, 2, sp.bow); else R(10, hy - 3, 3, 2, sp.bow); }
    }
    return s.outline(OL).canvas();
  }
  const makeChar = (sp) => {
    const out = {};
    ["down", "up", "left", "right"].forEach((dir) => { out[dir] = [0, 1, 2, 3, 4].map((f) => drawChar(sp, dir, f === 2 ? 0 : f)); });
    return out;
  };
  // The visitor, and townsfolk who wandered out of the films
  const PLAYER_LOOK = { skin: "light", hair: "#3a2a24", hairStyle: "spiky", top: "#f1c66a", outfit: "scarf", trim: "#c8463c", pants: "#3b4466", shoe: "#2a2030", pack: "#5d8878" };
  const LOOKS = [
    { name: "Classic", look: PLAYER_LOOK },
    { name: "Night owl", look: { skin: "light", hair: "#2a2030", hairStyle: "short", glasses: "#d9a441", top: "#2c5f63", outfit: "hoodie", trim: "#f1c66a", pants: "#2a2a3a", shoe: "#f7f1e6" } },
    { name: "Picnic", look: { skin: "light", hair: "#6b4128", hairStyle: "long", bow: "#f1c66a", top: "#7fa65a", outfit: "collar", trim: "#c8463c", skirt: "#e9d6a8", pants: "#f6d2b0", shoe: "#8a4a2c" } },
    { name: "Cozy", look: { skin: "tan", hair: "#3a2a24", hairStyle: "beanie", hat: "#6ea2cb", top: "#c8463c", outfit: "scarf", trim: "#f7f1e6", pants: "#3b4466", shoe: "#2a2030" } },
    { name: "Bookworm", look: { skin: "tan", hair: "#1f1822", hairStyle: "bun", glasses: "#6a4bc4", top: "#b49cff", outfit: "collar", trim: "#6a4bc4", pants: "#2c3047", shoe: "#2a2030" } },
    { name: "Banban fan", look: { skin: "deep", hair: "#2a1f1a", hairStyle: "spiky", top: "#f3e9d4", outfit: "hoodie", trim: "#e0a060", pants: "#5a4a3c", shoe: "#2a2030", pack: "#e0a060" } }
  ];
  const FOLK = [
    { name: "Tiny", film: "computer", look: { skin: "tan", hair: "#3a2a24", hairStyle: "hardhat", hat: "#ffd23f", hatBand: "#3b6fd1", top: "#f08a3a", outfit: "vest", pants: "#3a5a9a" } },
    { name: "Amy", film: "tv", look: { skin: "light", hair: "#f08fb4", hairStyle: "long", bow: "#ffffff", top: "#ef6f9c", outfit: "collar", trim: "#c8366e", skirt: "#d9558a", pants: "#f6d2b0", shoe: "#ffffff" } },
    { name: "Officer Dot", film: "banknote", look: { skin: "deep", hair: "#1f1822", hairStyle: "officer", hat: "#26305a", top: "#2f3d72", outfit: "uniform", pants: "#1f2547" } },
    { name: "Bob", film: "recorder", look: { skin: "light", hair: "#c9772f", hairStyle: "beanie", hat: "#e2643a", top: "#e88b3d", outfit: "hoodie", trim: "#fff2d6", pants: "#4a3a2a" } },
    { name: "Hoodie", film: "", look: { skin: "tan", hair: "#1f1822", hairStyle: "short", top: "#1f2440", outfit: "logo", trim: "#c8366e", pants: "#2c3047" } }
  ];

  /* ---------- Props ---------- */
  const props = []; // { img, x, y, base, shadow }
  const solid = (tx, ty) => { if (at(tx, ty) === G || at(tx, ty) === P) map[ty][tx] = X; };
  const free = (tx, ty) => at(tx, ty) === G && !props.some((p) => p.tx === tx && p.ty === ty);
  const TREES = [0, 1, 2, 3, 4, 5].map((v) => treeSprite(v));
  const PINES = [pineSprite(0)];
  const BUSHES = [0, 1, 2, 3].map((v) => bushSprite(v));
  const ROCK = rockSprite(), LAMP = lampSprite(), LAMP_OFF = lampSprite(true), MAILBOX = mailboxSprite(), BENCH = benchSprite(), SIGN = signSprite(), FOUNTAIN = fountainSprite();
  const addProp = (spr, x, y, base, extra) => props.push(Object.assign({ spr, x, y, w: spr.w, h: spr.h, base }, extra || {}));

  buildings.forEach((b) => addProp(buildingSprite(b), b.x * T - 1, (b.y - 1) * T - 1, (b.y + b.h) * T, { b, castX: 6, castY: 4 }));

  const addTree = (tx, ty, ox, oy, kind) => {
    const spr = kind === "pine" ? PINES[0] : TREES[Math.floor(hash(tx, ty, 11) * TREES.length)];
    addProp(spr, tx * T + 8 - spr.w / 2 + ox, ty * T + 16 - spr.h + 2 + oy, ty * T + 14 + oy, { tx, ty, round: { cx: tx * T + 12 + ox, cy: ty * T + 15 + oy, rx: kind === "pine" ? 8 : 12, ry: 4 } });
  };
  // forest border, packed and jittered, spilling past the edges
  for (let y = -1; y < H + 1; y++) for (let x = -1; x < W + 1; x++) {
    const edge = y <= 1 || y >= H - 2 || x <= 1 || x >= W - 2;
    if (!edge) continue;
    if (x >= 0 && y >= 0 && x < W && y < H) map[y][x] = X;
    if ((x + y * 3) % 2 && !(y <= 0 || y >= H - 1 || x <= 0 || x >= W - 1)) continue;
    addTree(x, y, Math.round((hash(x, y, 1) - 0.5) * 10), Math.round((hash(x, y, 2) - 0.5) * 6), hash(x, y, 3) < 0.22 ? "pine" : "oak");
  }
  // trees in the gaps and the meadow
  const scatter = (tx, ty, kind) => { if (!free(tx, ty)) return; solid(tx, ty); addTree(tx, ty, 0, 0, kind); };
  buildings.forEach((b) => { if (b.y === ROW_TOP && at(b.x + BW + 1, b.y + 1) === G) scatter(b.x + BW + 1, b.y + 1, hash(b.x, 1, 4) < 0.3 ? "pine" : "oak"); });
  for (let y = ROAD2 + 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) if (map[y][x] === G && hash(x, y, 21) < 0.1 && pondV(x * T + 8, y * T + 8) > 1.6) scatter(x, y, hash(x, y, 22) < 0.3 ? "pine" : "oak");
  for (let y = ROW_TOP; y < ROAD1; y++) for (let x = 2; x < W - 2; x++) if (map[y][x] === G && hash(x, y, 23) < 0.1 && pondV(x * T + 8, y * T + 8) > 1.6 && x > BX0 + topRow.length * STEP) scatter(x, y, "oak");
  for (let y = ROW_BOT; y < ROAD2; y++) for (let x = 2; x < W - 2; x++) if (map[y][x] === G && hash(x, y, 24) < 0.12 && pondV(x * T + 8, y * T + 8) > 1.6 && x > BX0 + botRow.length * STEP) scatter(x, y, "oak");

  // lamps along both streets, benches, signs, bushes, rocks, fountain
  const lampAt = (tx, ty) => { if (!free(tx, ty)) return; solid(tx, ty); addProp(LAMP, tx * T + 2, ty * T + 16 - LAMP.h, ty * T + 15, { tx, ty, lamp: { x: tx * T + 8, y: ty * T + 16 - LAMP.h + 7, on: true }, round: { cx: tx * T + 9, cy: ty * T + 15, rx: 4, ry: 2 } }); };
  buildings.forEach((b) => { lampAt(b.x + BW + 1, b.y === ROW_TOP ? ROAD1 - 1 : ROAD2 - 1); });
  lampAt(4, ROAD2 + 2); lampAt(W - 6, ROAD2 + 2);
  const fx = Math.round(W / 2) - 1;
  [[fx, 12], [fx + 1, 12], [fx, 13], [fx + 1, 13]].forEach(([x, y]) => { map[y][x] = X; });
  addProp(FOUNTAIN, PCX - 27, PCY + 10 - FOUNTAIN.h + 2, PCY + 10, { round: { cx: PCX + 2, cy: PCY + 9, rx: 22, ry: 6 } });
  const fountainTiles = [[fx, 12], [fx + 1, 12], [fx, 13], [fx + 1, 13]];
  const benches = [];
  [[fx - 4, 11], [fx + 4, 11]].forEach(([x, y]) => { if (at(x, y) === P) { map[y][x] = X; if (at(x + 1, y) === P) map[y][x + 1] = X; benches.push({ x, y, tiles: [[x, y], [x + 1, y]] }); addProp(BENCH, x * T + 1, y * T + 2, y * T + 15, { round: { cx: x * T + 17, cy: y * T + 16, rx: 13, ry: 2 } }); } });
  // a mailbox beside the question mark house
  const askB = buildings.find((b) => b.kind === "ask");
  let mailbox = null;
  if (askB) { const mx = askB.x + BW, my = askB.y + BH - 1; if (free(mx, my)) { solid(mx, my); mailbox = { tx: mx, ty: my }; addProp(MAILBOX, mx * T + 1, my * T + 16 - MAILBOX.h, my * T + 15, { tx: mx, ty: my, round: { cx: mx * T + 9, cy: my * T + 15, rx: 5, ry: 2 } }); } }
  const signs = [{ tx: 4, ty: ROAD1 - 1, text: "Open Source St.", about: "Open Source St. Every house here is a film about an open-source project." }, { tx: 4, ty: ROAD2 - 1, text: "Business St.", about: "Business St. Every shop here is a film about how a company grew." }];
  signs.forEach((sg) => { map[sg.ty][sg.tx] = X; addProp(SIGN, sg.tx * T - 6, sg.ty * T + 16 - SIGN.h, sg.ty * T + 15, { round: { cx: sg.tx * T + 9, cy: sg.ty * T + 15, rx: 4, ry: 2 } }); });
  const deco = (tx, ty, kind) => { if (!free(tx, ty)) return; solid(tx, ty); const spr = kind === "rock" ? ROCK : BUSHES[Math.floor(hash(tx, ty, 31) * BUSHES.length)]; addProp(spr, tx * T + 8 - spr.w / 2, ty * T + 16 - spr.h, ty * T + 14, { tx, ty, round: { cx: tx * T + 10, cy: ty * T + 14, rx: spr.w / 2 - 1, ry: 2.5 } }); };
  buildings.forEach((b) => { deco(b.x - 1, b.y + BH - 1, "bush"); if (b.y === ROW_BOT) deco(b.x + BW, b.y + 1, "bush"); });
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) if (map[y][x] === G && hash(x, y, 41) < 0.035) deco(x, y, hash(x, y, 42) < 0.4 ? "rock" : "bush");
  props.forEach((p) => { p.img = p.spr.canvas(); });

  /* ---------- Ground: painted pixel by pixel, then shadows baked in ---------- */
  const WW = W * T, WH = H * T;
  const isRoad = (x, y) => { const t = at(Math.floor(x / T), Math.floor(y / T)); return (t === P || (t === X && inPlaza(x, y))) && x >= 0 && y >= 0 && x < WW && y < WH; };
  const roadPx = (x, y) => isRoad(x, y) || (inPlaza(x, y) && at(Math.floor(x / T), Math.floor(y / T)) !== B && at(Math.floor(x / T), Math.floor(y / T)) !== DR);
  const world = document.createElement("canvas"); world.width = WW; world.height = WH;
  const w = world.getContext("2d");
  const img = w.createImageData(WW, WH), px = img.data;
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= WW || y >= WH) return; const v = rgb(c), i = (y * WW + x) * 4; px[i] = v[0]; px[i + 1] = v[1]; px[i + 2] = v[2]; px[i + 3] = 255; };
  const grassAt = (x, y) => { const n = vnoise(x, y, 26) * 0.62 + vnoise(x, y, 6, 1) * 0.38, k = n * 2.6 + (bay(x, y) - 0.5) * 0.7 - 0.15; return GRASS[Math.max(0, Math.min(2, Math.floor(k)))]; };
  const waterPx = [];
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const pv = pondV(x, y);
    let c;
    if (pv < 1) {
      c = pv < 0.38 + (bay(x, y) - 0.5) * 0.25 ? WATER.deep : pv > 0.8 + (bay(x, y) - 0.5) * 0.1 ? WATER.light : WATER.mid;
      if (pondV(x, y - 2) >= 1 || pondV(x, y - 1) >= 1) c = WATER.bank;
      if (hash(Math.floor(x / 5), y, 51) < 0.045 && pv < 0.85 && y % 3 === 0) c = WATER.light;
      if (pv < 0.7 && hash(x, y, 52) < 0.04) waterPx.push(x, y);
    } else if (pv < 1.12) c = pondV(x, y + 2) < 1 ? WATER.rimLo : WATER.rim;
    else if (roadPx(x, y)) {
      const plaza = inPlaza(x, y);
      let edge = 0;
      for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) { if (!roadPx(x + dx, y + dy)) edge = Math.max(edge, 2); else if (!roadPx(x + dx * 2, y + dy * 2)) edge = Math.max(edge, 1); }
      if (edge === 2 && hash(x, y, 61) < 0.55) c = GRASS[1];
      else if (edge === 1 && hash(x, y, 62) < 0.2) c = GRASS[2];
      else if (plaza && ((x - PCX) / PRX) ** 2 + ((y - PCY) / PRY) ** 2 < 0.86) {
        const dd = Math.sqrt(((x - PCX) / PRX) ** 2 + ((y - PCY) / PRY) ** 2), ring = Math.floor(dd * 6), ang = Math.atan2((y - PCY) / PRY, (x - PCX) / PRX), seg = Math.floor((ang + Math.PI) / (Math.PI * 2) * (10 + ring * 6));
        const frac = (dd * 6) % 1, sf = ((ang + Math.PI) / (Math.PI * 2) * (10 + ring * 6)) % 1;
        c = SLAB[Math.floor(hash(ring, seg, 63) * 3)];
        if (frac < 0.12 || sf < 0.06) c = SLAB_LINE; else if (frac < 0.24) c = mix(c, "#ffffff", 0.18);
      } else if (plaza && !isRoad(x, y - 3)) c = SLAB_EDGE;
      else {
        const r2 = Math.floor(y / 6), ry = y % 6, off = (r2 % 2) * 5 + Math.floor(hash(r2, 0, 64) * 3), cx2 = Math.floor((x + off) / 10), rx = (x + off) % 10;
        c = STONE[Math.floor(hash(cx2, r2, 65) * 3)];
        if (ry === 5 || rx === 9 || ((rx === 0 || rx === 8) && (ry === 0 || ry === 4))) c = MORTAR;
        else if (ry === 0 || rx === 0) c = STONE_HI;
        else if (ry === 4 || rx === 8) c = STONE_LO;
        if (!roadPx(x, y - 1) || !roadPx(x, y - 2)) c = mix(c, OL, 0.32);
      }
    } else {
      c = grassAt(x, y);
      if (roadPx(x, y + 1) && hash(x, y, 66) < 0.5) c = GRASS[3];
    }
    put(x, y, c);
  }
  // tufts and flowers on grass
  const grassy = (x, y) => { const t = at(Math.floor(x / T), Math.floor(y / T)); return (t === G || t === X || t === B) && !roadPx(x, y) && pondV(x, y) > 1.15; };
  for (let cy = 0; cy < WH; cy += 7) for (let cx = 0; cx < WW; cx += 7) {
    const x = cx + Math.floor(hash(cx, cy, 71) * 6), y = cy + Math.floor(hash(cx, cy, 72) * 6), r = hash(cx, cy, 73);
    if (!grassy(x, y) || !grassy(x + 3, y + 2)) continue;
    if (r < 0.22) { put(x, y + 1, GRASS[0]); put(x + 1, y + 2, GRASS[0]); put(x + 2, y + 1, GRASS[0]); put(x, y, GRASS[3]); put(x + 2, y, GRASS[3]); }
    else if (r < 0.3 && vnoise(x, y, 40, 5) > 0.55) {
      const col = ["#e88aa0", "#f2d064", "#f6f1e6", "#b4a4dc"][Math.floor(hash(cx, cy, 74) * 4)];
      put(x + 1, y + 2, "#3f6e3a"); put(x, y, col); put(x + 2, y, col); put(x + 1, y - 1, col); put(x + 1, y + 1, col); put(x + 1, y, mix(col, "#ffffff", 0.5));
    }
  }
  // lily pads
  for (let k = 0; k < waterPx.length; k += 2) if (hash(k, 3, 75) < 0.05) { const x = waterPx[k], y = waterPx[k + 1]; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + Math.abs(j) < 3 && !(i === 1 && j === 0) && pondV(x + i, y + j) < 0.8) put(x + i, y + j, j < 0 ? "#6f9a4b" : "#4f7a3c"); if (hash(k, 4, 76) < 0.4) put(x, y - 1, "#f2b8c6"); }
  w.putImageData(img, 0, 0);
  // soft cast shadows (light comes from the top left)
  w.fillStyle = SHADOW;
  props.forEach((p) => {
    if (p.b) { w.drawImage(p.spr.silhouette(SHADOW).canvas(), p.x + p.castX, p.y + p.castY); return; }
    if (p.round) { const r = p.round; for (let j = -r.ry; j <= r.ry; j++) { const half = Math.round(r.rx * Math.sqrt(Math.max(0, 1 - (j / (r.ry + 0.5)) ** 2))); w.fillRect(Math.round(r.cx - half), Math.round(r.cy + j), half * 2, 1); } }
  });

  /* ---------- Progress, saved in this browser ---------- */
  const SAVE_KEY = "town:v2";
  const save0 = { visited: [], coins: [], spent: 0, pets: 0, met: [], wish: 0, ask: 0, done: 0, look: 0, feeds: 0, secrets: [] };
  let save = Object.assign({}, save0);
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || "{}")); } catch (e) {}
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };
  const filmHouses = buildings.filter((b) => b.ep);

  /* ---------- People ---------- */
  const ent = (x, y, sprite, npc) => ({ x, y, fx: x, fy: y, t: 1, moving: false, dir: "down", sprite, npc, wait: 0.5 + Math.random() * 2, parity: 0, run: 0 });
  const lookCache = {};
  const lookSprite = (i) => lookCache[i] || (lookCache[i] = makeChar((LOOKS[i] || LOOKS[0]).look));
  const player = ent(4, ROAD1, lookSprite(save.look), false);
  player.dir = "right";
  const roadTiles = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (map[y][x] === P && Math.abs(x - player.x) + Math.abs(y - player.y) > 6) roadTiles.push([x, y]);
  const rumorOf = (house) => { const b = filmHouses.find((bb) => bb.ep.house === house); return b && b.ep.rumor ? b.ep.rumor : null; };
  const GENERAL = [
    "Have you petted Banban today? She runs this town.",
    "The house with the question mark is looking for new stories.",
    "The fountain grants wishes. It costs one coin.",
    "I once found a coin behind the pond.",
    "Walk into any door to watch its film."
  ];
  const npcs = [];
  FOLK.forEach((f, k) => {
    const pick = roadTiles[Math.floor(hash(k + 1, 9, 81) * roadTiles.length)];
    if (!pick || npcs.some((n) => n.x === pick[0] && n.y === pick[1])) return;
    const e = ent(pick[0], pick[1], makeChar(f.look), true);
    const own = rumorOf(f.film);
    e.name = f.name; e.film = f.film; e.lines = (own ? [own] : []).concat(GENERAL.slice(k % GENERAL.length), GENERAL.slice(0, k % GENERAL.length)); e.li = 0; e.talkUntil = 0;
    npcs.push(e);
  });
  const ents = [player].concat(npcs);

  /* ---------- Banban ---------- */
  const catImg = new Image(); let catReady = false;
  catImg.onload = () => { catReady = true; };
  if (D.cat) catImg.src = D.cat;
  const catStart = (() => { for (const [x, y] of [[fx + 4, 12], [fx + 5, 12], [fx - 3, 12], [6, ROAD1 + 2]]) if (at(x, y) === P || at(x, y) === G) return [x, y]; return roadTiles[0] || [5, ROAD1]; })();
  const cat = { x: catStart[0], y: catStart[1], fx: catStart[0], fy: catStart[1], t: 1, moving: false, face: 1, mode: "wander", wait: 2, spd: 0.4, blinkAt: 2, stretchAt: 7, anim: 0, follow: 0, stuck: 0, petCd: 0 };

  /* ---------- Coins hidden around town ---------- */
  const coins = [];
  {
    const cand = [];
    for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { const t = map[y][x]; if ((t === G && pondV(x * T + 8, y * T + 8) > 1.5) || (t === P && hash(x, y, 101) < 0.25)) cand.push([hash(x, y, 102) - (t === G ? 0.25 : 0), x, y]); }
    cand.sort((a, b) => a[0] - b[0]);
    for (const [, x, y] of cand) { if (coins.length >= 12) break; if (coins.every((c) => Math.abs(c.x - x) + Math.abs(c.y - y) > 5) && Math.abs(x - player.x) + Math.abs(y - player.y) > 3) coins.push({ x, y, id: x + "," + y }); }
  }
  const coinLeft = () => coins.filter((c) => !save.coins.includes(c.id));
  const wallet = () => save.coins.length - save.spent;
  const COIN = [8, 6, 2, 6].map((wd, k) => { const s = new Spr(10, 10); if (wd > 2) { s.ellipse(5, 5, wd / 2, 4.5, "#e3a72f"); s.ellipse(5 - (k === 0 ? 0.6 : 0.3), 4.6, wd / 2 - 1.2, 3.4, "#f7cf55"); if (k === 0) { s.rect(4, 3, 1, 4, "#c8871c"); s.set(3, 2, "#fff4c2"); } } else s.rect(4, 1, 2, 8, "#c8871c"); return s.outline(OL).canvas(); });

  /* ---------- Ducks on the ponds ---------- */
  const duckSpr = (white, flip) => {
    const s = new Spr(14, 11), P2 = (x, y, c) => s.set(flip ? 13 - x : x, y, c);
    const body = white ? "#f7f3ea" : "#8a6a4c", bodyD = white ? "#d9d2c4" : "#6a4f38", head = white ? "#f7f3ea" : "#3f7d4f";
    for (let y = 5; y < 10; y++) for (let x = 2; x < 11; x++) if (((x - 6.5) / 4.6) ** 2 + ((y - 7.5) / 2.6) ** 2 < 1) P2(x, y, y > 8 ? bodyD : body);
    P2(2, 5, body); P2(1, 4, bodyD); for (let x = 4; x < 9; x++) P2(x, 7, bodyD);
    for (let y = 1; y < 6; y++) for (let x = 8; x < 12; x++) if (((x - 9.6) / 2.2) ** 2 + ((y - 3.2) / 2.3) ** 2 < 1) P2(x, y, head);
    if (!white) P2(9, 5, "#ffffff");
    P2(10, 2, "#211a2b"); P2(12, 3, "#f0a03a"); P2(13, 3, "#f0a03a"); P2(12, 4, "#d6852a");
    return s.outline(OL).canvas();
  };
  const DUCK = [[duckSpr(true, false), duckSpr(true, true)], [duckSpr(false, false), duckSpr(false, true)]];
  const ducks = [];
  ponds.forEach((pd, k) => [0, 1].forEach((j) => ducks.push({ pd, x: pd.cx + (j ? 12 : -14), y: pd.cy + (j ? -4 : 5), tx: pd.cx, ty: pd.cy, v: 5, face: j ? -1 : 1, kind: (k + j) % 2, quackCd: 0, wait: hash(k, j, 111) * 3 })));
  const addDuckling = (mom) => ducks.push({ baby: true, mom, pd: mom.pd, x: mom.x - 6, y: mom.y + 2, tx: mom.x, ty: mom.y, v: 9, face: mom.face, kind: mom.kind, quackCd: 99, wait: 0 });
  if (save.secrets.includes("duckling") && ducks[0]) addDuckling(ducks[0]);
  const pickDuckSpot = (d) => { for (let n = 0; n < 20; n++) { const x = d.pd.cx + (Math.random() - 0.5) * d.pd.rx * 1.6, y = d.pd.cy + (Math.random() - 0.5) * d.pd.ry * 1.4; if (pondV(x, y) < 0.55 && pondV(x, y + 8) < 0.7) { d.tx = x; d.ty = y; return; } } };

  /* ---------- Particles and speech bubbles ---------- */
  const parts = [];
  const FISH = ["..ooo...t", ".oyyyo.tt", "oeyyyyott", ".oyyyo.tt", "..ooo...t"];
  const FISH_C = { o: "#4f6f8f", y: "#9cc3df", e: "#1b1826", t: "#6e8fae" };
  const HEART = ["01010", "11111", "11111", "01110", "00100"];
  const burst = (x, y, kind, n) => { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (Math.random() - 0.5) * (kind === "conf" ? 90 : 26), vy: kind === "heart" ? -14 - Math.random() * 10 : kind === "conf" ? -60 - Math.random() * 50 : kind === "drop" ? -30 - Math.random() * 20 : kind === "dust" ? -4 : -20 - Math.random() * 20, life: kind === "heart" ? 1.4 : kind === "dust" ? 0.4 : 1, age: -k * (kind === "heart" ? 0.12 : 0), kind, c: ["#f1c66a", "#ef8aa2", "#6ea2cb", "#86ad57", "#ffffff", "#b49cff"][Math.floor(Math.random() * 6)] }); };
  const bubbles = [], timers = [];
  const later = (sec, fn) => timers.push({ at: clock + sec, fn });
  const say = (key, anchor, text, name, dur) => { const i = bubbles.findIndex((b) => b.key === key); if (i >= 0) bubbles.splice(i, 1); bubbles.push({ key, anchor, text, name, t0: clock, dur: dur || Math.max(2.6, text.length * 0.065) }); if (bubbles.length > 3) bubbles.shift(); };

  /* ---------- Movement ---------- */
  const catOn = (x, y) => (cat.x === x && cat.y === y) || (cat.moving && cat.fx === x && cat.fy === y);
  const occupied = (x, y, self) => ents.some((e) => e !== self && ((e.x === x && e.y === y) || (e.moving && e.fx === x && e.fy === y))) || (self !== cat && self !== player && catOn(x, y));
  const walkable = (x, y, e) => { const t = at(x, y); if (e.npc ? t !== P : !(t === G || t === P || t === DR)) return false; return !occupied(x, y, e); };
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const OPP = { up: "down", down: "up", left: "right", right: "left" };
  let steps = 0, bumpCd = 0;
  const tryMove = (e, dir) => {
    e.dir = dir;
    const [dx, dy] = DIRS[dir], nx = e.x + dx, ny = e.y + dy;
    if (!walkable(nx, ny, e)) {
      if (e === player && bumpCd <= 0) { const n = npcs.find((o) => o.x === nx && o.y === ny); if (n) { bumpCd = 1.4; interact(); } }
      return false;
    }
    if (e === player && catOn(nx, ny)) catScoot(dx, dy);
    e.fx = e.x; e.fy = e.y; e.x = nx; e.y = ny; e.t = 0; e.moving = true; e.parity ^= 1;
    if (e === player && ++steps === 8 && hint) hint.classList.add("gone");
    return true;
  };

  /* ---------- Canvas, camera and input ---------- */
  const canvas = document.getElementById("town-canvas");
  const frame = canvas.parentElement;
  const q = (sel) => (frame.querySelector ? frame.querySelector(sel) : null);
  const hint = q(".hud-hint"), toastEl = q(".hud-toast"), questEl = q(".quest");
  const ctx = canvas.getContext("2d");
  let S = 3, dpr = 1, fontPx = 12, touch = false;
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    const cw = frame.clientWidth, ch = frame.clientHeight;
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    const tiles = cw < 600 ? 12 : cw < 900 ? 16 : 21;
    S = Math.max(2, Math.round(canvas.width / (T * tiles)));
    fontPx = Math.round(Math.max(12 * dpr, S * 4.4));
    ctx.imageSmoothingEnabled = false;
  };
  new ResizeObserver(resize).observe(frame);
  resize();
  try { touch = window.matchMedia("(pointer: coarse)").matches; } catch (e) {}

  const held = [];
  let runKey = false, holdT = 0;
  const KEYS = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" };
  const back = document.querySelector("#town .dlg-back");
  const isOpen = () => !back.hidden;
  const inView = () => { const rc = frame.getBoundingClientRect(); return rc.bottom > 60 && rc.top < window.innerHeight - 60; };
  const press = (d) => { const i = held.indexOf(d); if (i >= 0) held.splice(i, 1); held.push(d); };
  const release = (d) => { const i = held.indexOf(d); if (i >= 0) held.splice(i, 1); if (!held.length) holdT = 0; };
  const facingDoor = () => buildings.find((b) => player.x === b.door.x && player.y === b.door.y + 1 && !player.moving && player.dir === "up");

  window.addEventListener("keydown", (ev) => {
    runKey = ev.shiftKey;
    if (isOpen()) { if (ev.key === "Escape") { ev.preventDefault(); closeDlg(); } else if (ev.key === "Tab") trapTab(ev); return; }
    const a = document.activeElement;
    if (a && a !== document.body && a !== canvas) return;
    const d = KEYS[ev.code];
    if (ev.code === "KeyC" && inView() && !ev.repeat) { ev.preventDefault(); return openWardrobe(); }
    if (d && inView()) { ev.preventDefault(); touch = false; press(d); if (player.seat) standUp(); canvas.focus({ preventScroll: true }); }
    else if ((ev.key === "Enter" || ev.key === " " || ev.code === "KeyE") && inView() && !ev.repeat) { ev.preventDefault(); touch = false; interact(); canvas.focus({ preventScroll: true }); }
  });
  window.addEventListener("keyup", (ev) => { runKey = ev.shiftKey; const d = KEYS[ev.code]; if (d) release(d); });
  window.addEventListener("blur", () => { held.length = 0; runKey = false; });

  frame.querySelectorAll(".pad button").forEach((btn) => {
    const d = btn.dataset.dir;
    const on = (ev) => { ev.preventDefault(); touch = true; btn.classList.add("on"); if (d) { press(d); if (player.seat) standUp(); } else interact(); };
    const off = () => { btn.classList.remove("on"); if (d) release(d); };
    btn.addEventListener("pointerdown", on);
    ["pointerup", "pointerleave", "pointercancel"].forEach((n) => btn.addEventListener(n, off));
    btn.addEventListener("contextmenu", (ev) => ev.preventDefault());
  });

  let camX = 0, camY = 0;
  const viewW = () => canvas.width / S, viewH = () => canvas.height / S;
  const pos = (e) => { const k = e.moving ? e.t : 1; return [(e.fx + (e.x - e.fx) * k) * T, (e.fy + (e.y - e.fy) * k) * T]; };
  const toWorld = (ev) => { const rc = canvas.getBoundingClientRect(); return [camX + ((ev.clientX - rc.left) * dpr) / S, camY + ((ev.clientY - rc.top) * dpr) / S]; };
  const hitB = (wx, wy) => buildings.find((b) => wx >= b.x * T && wx < (b.x + b.w) * T && wy >= (b.y - 1) * T && wy < (b.y + b.h) * T);
  const hitCat = (wx, wy) => { const [cx, cy] = pos(cat); return Math.abs(wx - cx - 8) < 13 && wy > cy - 8 && wy < cy + 18; };
  const hitNpc = (wx, wy) => npcs.find((n) => { const [nx, ny] = pos(n); return Math.abs(wx - nx - 8) < 9 && wy > ny - 12 && wy < ny + 16; });
  const hitMe = (wx, wy) => { if (player.seat) return false; const [mx, my] = pos(player); return Math.abs(wx - mx - 8) < 9 && wy > my - 12 && wy < my + 16; };
  const near = (e, r) => { const [ax, ay] = pos(e), [bx, by] = pos(player); return Math.hypot(ax - bx, ay - by) < r * T; };
  canvas.addEventListener("click", (ev) => {
    const [wx, wy] = toWorld(ev);
    if (hitMe(wx, wy)) return openWardrobe();
    if (hitCat(wx, wy) && near(cat, 3)) return petCat();
    const n = hitNpc(wx, wy); if (n && near(n, 3)) return talkTo(n);
    const b = hitB(wx, wy); if (b) openB(b);
  });
  canvas.addEventListener("mousemove", (ev) => { const [wx, wy] = toWorld(ev); canvas.style.cursor = hitMe(wx, wy) || hitB(wx, wy) || (hitCat(wx, wy) && near(cat, 3)) ? "pointer" : "default"; });

  /* ---------- Tasks ---------- */
  const TASKS = [
    { id: "visit", text: "Visit every film house", n: () => save.visited.length, of: filmHouses.length },
    { id: "pet", text: "Pet Banban", n: () => Math.min(1, save.pets), of: 1 },
    { id: "met", text: "Say hi to everyone", n: () => save.met.length, of: npcs.length },
    { id: "coins", text: "Find every coin", n: () => save.coins.length, of: coins.length },
    { id: "wish", text: "Make a wish at the fountain", n: () => Math.min(1, save.wish), of: 1 },
    { id: "ask", text: "Knock on the ? house", n: () => Math.min(1, save.ask), of: 1 }
  ].filter((t) => t.of > 0);
  const doneT = (t) => t.n() >= t.of;
  let wasDone = TASKS.map(doneT);
  let toastTimer = 0;
  const toast = (text) => { if (!toastEl) return; toastEl.textContent = text; toastEl.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove("on"), 2600); };
  const qList = questEl && questEl.querySelector(".quest-list"), qN = questEl && questEl.querySelector(".quest-n"), qBar = questEl && questEl.querySelector(".quest-bar i"), qPurse = questEl && questEl.querySelector(".quest-purse b"), qHead = questEl && questEl.querySelector(".quest-head");
  const renderTasks = (fresh) => {
    const doneN = TASKS.filter(doneT).length;
    if (qN) qN.textContent = doneN + "/" + TASKS.length;
    if (qBar) qBar.style.transform = "scaleX(" + (doneN / TASKS.length).toFixed(3) + ")";
    if (qPurse) qPurse.textContent = wallet();
    if (qList) qList.replaceChildren(...TASKS.map((t, i) => {
      const li = document.createElement("li"), box = document.createElement("i"), tx = document.createElement("span");
      tx.textContent = t.text; li.append(box, tx);
      if (t.of > 1) { const b = document.createElement("b"); b.textContent = Math.min(t.n(), t.of) + "/" + t.of; li.append(b); }
      if (doneT(t)) li.className = "done" + (fresh === i ? " fresh" : "");
      return li;
    }));
  };
  const progress = () => {
    persist();
    const now = TASKS.map(doneT);
    let fresh = -1;
    now.forEach((d, i) => { if (d && !wasDone[i]) fresh = i; });
    renderTasks(fresh);
    if (fresh >= 0) {
      const [px2, py2] = pos(player);
      if (now.every(Boolean)) { toast("All done. You're a local now!"); burst(px2 + 8, py2 - 4, "conf", 60); save.done = 1; persist(); }
      else { toast("Task done: " + TASKS[fresh].text); burst(px2 + 8, py2 - 4, "conf", 22); }
    }
    wasDone = now;
  };
  const SECRETS = { space: "Banban needs some space", fish: "Banban brought you a fish", fireflies: "Lights out, fireflies on", nap: "A little nap", lucky: "Lucky seven", duckling: "A duckling joined the pond" };
  const qSecret = questEl && questEl.querySelector(".quest-secret b");
  const renderSecrets = () => { if (qSecret) qSecret.textContent = save.secrets.length + "/" + Object.keys(SECRETS).length; };
  const secret = (id) => {
    if (save.secrets.includes(id)) return false;
    save.secrets.push(id); persist(); renderSecrets();
    const sp = questEl && questEl.querySelector(".quest-secret"); if (sp) { sp.classList.remove("fresh"); void sp.offsetWidth; sp.classList.add("fresh"); }
    later(0.5, () => { toast("Secret found: " + SECRETS[id]); const [px2, py2] = pos(player); burst(px2 + 8, py2 - 6, "spark", 14); });
    return true;
  };
  renderSecrets();
  if (qHead) {
    if (frame.clientWidth < 700) { questEl.classList.add("shut"); qHead.setAttribute("aria-expanded", "false"); }
    qHead.addEventListener("click", () => { const shut = questEl.classList.toggle("shut"); qHead.setAttribute("aria-expanded", shut ? "false" : "true"); canvas.focus({ preventScroll: true }); });
  }
  renderTasks(-1);

  /* ---------- Things to do ---------- */
  const lampProps = props.filter((p) => p.lamp);
  const LAMP_IMG = [LAMP_OFF.canvas(), LAMP.canvas()];
  const FORTUNES = ["A stranger will star your repo.", "Your README will finally be read.", "You will ship on a Friday and it will be fine.", "Your next issue will be a thank-you note.", "The bug was a typo. You will find it today.", "Someone will fork your project and make it better."];
  const faced = () => { const [dx, dy] = DIRS[player.dir]; return [player.x + dx, player.y + dy]; };
  const target = () => {
    if (player.seat) return { kind: "stand", act: "Stand" };
    if (player.moving) return null;
    const [tx, ty] = faced();
    const n = npcs.find((o) => o.x === tx && o.y === ty && !o.moving);
    if (n) return { kind: "npc", n, act: "Talk", wx: () => pos(n)[0] + 8, wy: () => pos(n)[1] - 14 };
    if (catOn(tx, ty)) return { kind: "cat", act: "Pet", wx: () => pos(cat)[0] + 8, wy: () => pos(cat)[1] - 6 };
    if (mailbox && tx === mailbox.tx && ty === mailbox.ty) return { kind: "mail", act: "Open", wx: () => tx * T + 8, wy: () => ty * T - 12 };
    const bn = benches.find((b) => b.tiles.some(([x, y]) => x === tx && y === ty));
    if (bn) return { kind: "bench", b: bn, act: "Sit", wx: () => bn.x * T + 16, wy: () => bn.y * T - 2 };
    if (fountainTiles.some(([x, y]) => x === tx && y === ty)) return { kind: "wish", act: wallet() ? "Wish" : "Wish", wx: () => PCX, wy: () => PCY - 34 };
    const lp = lampProps.find((p) => p.tx === tx && p.ty === ty);
    if (lp) return { kind: "lamp", p: lp, act: lp.lamp.on ? "Lights off" : "Lights on", wx: () => tx * T + 8, wy: () => ty * T - 22 };
    const sg = signs.find((g) => g.tx === tx && g.ty === ty);
    if (sg) return { kind: "sign", sg, act: "Read", wx: () => tx * T + 8, wy: () => ty * T - 12 };
    if (at(tx, ty) === WA) return { kind: "duck", tx, ty, act: "Feed ducks", wx: () => tx * T + 8, wy: () => ty * T - 2 };
    const b = facingDoor();
    if (b) return { kind: "door", b, act: "Enter", wx: () => b.door.x * T + 8, wy: () => b.door.y * T - 4 };
    return null;
  };
  function talkTo(n) {
    n.talkUntil = clock + 4; n.dir = OPP[player.dir] && n.x === faced()[0] && n.y === faced()[1] ? OPP[player.dir] : n.dir;
    if (!n.moving) { const [dx, dy] = [player.x - n.x, player.y - n.y]; if (Math.abs(dx) + Math.abs(dy) <= 3) n.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"); }
    let line = n.lines[n.li % n.lines.length]; n.li++;
    if (save.done && n.li % 3 === 0) line = "Welcome home, local.";
    say("npc" + n.name, () => [pos(n)[0] + 8, pos(n)[1] - 12], line, n.name);
    if (!save.met.includes(n.name)) { save.met.push(n.name); progress(); }
  }
  function petCat() {
    if (cat.petCd > 0) return;
    cat.petCd = 0.9; cat.mode = "follow"; cat.follow = clock + 10; cat.wait = 0.3;
    const [cx, cy] = pos(cat);
    burst(cx + 8, cy - 2, "heart", 4);
    say("cat", () => [pos(cat)[0] + 8, pos(cat)[1] - 4], ["Mrrp!", "Purrrr.", "Mew?", "Mrrrow!"][save.pets % 4], "Banban", 2);
    save.pets++; progress();
    if (save.pets === 10 || (save.pets > 10 && save.pets % 25 === 0)) later(1.2, () => { const [qx, qy] = pos(cat); fish = { x: qx + 8 + cat.face * 9, y: qy + 13, t0: clock }; burst(qx + 8, qy - 2, "heart", 6); say("cat", () => [pos(cat)[0] + 8, pos(cat)[1] - 4], "Mrrp! (She drops a fish at your feet.)", "Banban", 3.2); secret("fish"); });
  }
  function sitOn(bn) {
    const left = Math.abs(player.x - bn.x) <= Math.abs(player.x - bn.x - 1);
    player.seat = { bn, sx: bn.x * T + (left ? 0 : 16), sy: bn.y * T - 9, back: [player.x, player.y] };
    player.dir = "down"; held.length = 0;
    cat.mode = "sit"; cat.sitBench = bn; cat.wait = 0.4;
  }
  function standUp() { if (!player.seat) return; player.seat = null; if (cat.mode === "sit") { cat.mode = "follow"; cat.follow = clock + 4; } }
  function interact() {
    if (isOpen()) return;
    const tg = target();
    if (!tg) { const n = npcs.find((o) => near(o, 1.2)); if (n) return talkTo(n); if (near(cat, 1.3)) return petCat(); return; }
    if (tg.kind === "stand") return standUp();
    if (tg.kind === "npc") return talkTo(tg.n);
    if (tg.kind === "cat") return petCat();
    if (tg.kind === "mail") return openB(askB);
    if (tg.kind === "bench") return sitOn(tg.b);
    if (tg.kind === "door") return openB(tg.b);
    if (tg.kind === "sign") return say("sign", () => [tg.sg.tx * T + 8, tg.sg.ty * T - 10], tg.sg.about, null, 4);
    if (tg.kind === "lamp") { tg.p.lamp.on = !tg.p.lamp.on; tg.p.img = LAMP_IMG[tg.p.lamp.on ? 1 : 0]; if (tg.p.lamp.on) burst(tg.p.lamp.x, tg.p.lamp.y, "spark", 6); else if (lampProps.every((p) => !p.lamp.on)) { secret("fireflies"); say("lamp", () => [pos(player)[0] + 8, pos(player)[1] - 12], "Oh. The fireflies came out.", null, 3); } return; }
    if (tg.kind === "wish") {
      if (!wallet()) return say("fountain", () => [PCX, PCY - 30], "You need a coin to make a wish. Look around town.", null, 3.2);
      save.spent++; save.wish++;
      const [px2, py2] = pos(player);
      parts.push({ x: px2 + 8, y: py2 - 4, vx: (PCX - px2 - 8) / 0.6, vy: -70, life: 0.6, age: 0, kind: "coin", g: 230 });
      const lucky = save.wish === 7;
      later(0.62, () => {
        burst(PCX, PCY - 4, "drop", 10);
        if (lucky) { burst(PCX, PCY - 30, "conf", 40); star = { x: camX + viewW() * 0.15, y: camY + viewH() * 0.08, t0: clock }; say("fountain", () => [PCX, PCY - 30], "Seven wishes! Okay, okay. All of them come true.", "The fountain", 4.6); secret("lucky"); }
        else say("fountain", () => [PCX, PCY - 30], FORTUNES[(save.wish - 1) % FORTUNES.length], "The fountain", 4.2);
      });
      return progress();
    }
    if (tg.kind === "duck") {
      const wx = tg.tx * T + 8, wy = tg.ty * T + 8;
      for (let k = 0; k < 6; k++) parts.push({ x: wx + (Math.random() - 0.5) * 12, y: wy - 10, vx: (Math.random() - 0.5) * 20, vy: -20, life: 0.8, age: -k * 0.05, kind: "crumb", g: 120 });
      ducks.forEach((d) => { if (Math.hypot(d.x - wx, d.y - wy) < 9 * T && pondV(wx, wy) < 1) { d.tx = wx; d.ty = wy; d.v = 16; d.fed = clock + 3; } });
      const d = ducks.slice().sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy))[0];
      if (d) say("duck", () => [d.x, d.y - 10], "Quack!", null, 1.6);
      save.feeds++; persist();
      if (save.feeds >= 5 && d && !ducks.some((x) => x.baby)) { addDuckling(d); later(1.4, () => say("duck", () => [d.x, d.y - 10], "Quack quack! (A duckling paddles out.)", null, 3)); secret("duckling"); }
    }
  }

  /* ---------- Dialog ---------- */
  const dlg = back.querySelector(".dlg"), media = dlg.querySelector(".dlg-media"), kicker = dlg.querySelector(".dlg-kicker"),
    title = dlg.querySelector("h2"), note = dlg.querySelector(".dlg-note"), extra = dlg.querySelector(".dlg-extra"), links = dlg.querySelector(".dlg-links"), xBtn = dlg.querySelector(".dlg-x");
  let current = null;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const link = (label, url, ghost) => { const a = el("a", "px-btn" + (ghost ? " px-btn--ghost" : ""), label); a.href = url; a.rel = "noopener"; return a; };
  function openB(b) {
    if (!b) return;
    current = b; held.length = 0; standUp();
    media.replaceChildren(); links.replaceChildren(); note.textContent = ""; if (extra) extra.replaceChildren();
    dlg.classList.remove("letter", "wardrobe", "house"); delete dlg.dataset.house; kicker.replaceChildren();
    if (b.kind === "ask") {
      dlg.classList.add("no-media", "letter");
      kicker.textContent = COLLAB.kicker || "Mail for you";
      title.textContent = COLLAB.title || "This lot is still empty.";
      if (extra) {
        const stamp = el("div", "dlg-stamp"), cv = document.createElement("canvas"), ap = props.find((p) => p.b === askB && p.img);
        cv.width = 82; cv.height = 70;
        if (ap) { const c2 = cv.getContext("2d"); c2.imageSmoothingEnabled = false; c2.fillStyle = "#cfe3ec"; c2.fillRect(0, 0, 82, 70); c2.fillStyle = "#86ad57"; c2.fillRect(0, 58, 82, 12); const k = Math.min(78 / ap.w, 62 / ap.h); c2.drawImage(ap.img, Math.round((82 - ap.w * k) / 2), Math.round(66 - ap.h * k), Math.round(ap.w * k), Math.round(ap.h * k)); }
        stamp.append(cv); stamp.setAttribute("aria-hidden", "true");
        const mark = el("div", "dlg-postmark", "IN THIS TOWN"); mark.setAttribute("aria-hidden", "true");
        extra.append(stamp, mark);
        (COLLAB.letter || []).forEach((t) => extra.append(el("p", "dlg-p", t)));
        if (COLLAB.sign) { const sg = el("p", "dlg-sign"); sg.append(el("b", null, COLLAB.sign)); if (COLLAB.role) sg.append(el("span", null, COLLAB.role)); extra.append(sg); }
        if (COLLAB.ps) extra.append(el("p", "dlg-ps", COLLAB.ps));
        extra.append(el("p", "dlg-reply", COLLAB.reply || "Write back on"));
      }
      LINKS.forEach((l) => links.append(link(l.label + " ↗", l.url, true)));
      if (!save.ask) { save.ask = 1; progress(); }
    } else {
      const ep = b.ep;
      dlg.classList.remove("no-media"); dlg.classList.add("house");
      if (ep.house) dlg.dataset.house = ep.house;
      const street = b.kind === "shop" ? BIZ : OS, no = street.indexOf(ep) + 1;
      const plate = document.createElement("canvas"), hp = props.find((p) => p.b === b && p.img);
      plate.className = "dlg-plate"; plate.width = 52; plate.height = 44; plate.setAttribute("aria-hidden", "true");
      if (hp) { const c2 = plate.getContext("2d"); c2.imageSmoothingEnabled = false; c2.fillStyle = "#cfe3ec"; c2.fillRect(0, 0, 52, 44); c2.fillStyle = "#86ad57"; c2.fillRect(0, 37, 52, 7); const k = Math.min(48 / hp.w, 38 / hp.h); c2.drawImage(hp.img, Math.round((52 - hp.w * k) / 2), Math.round(41 - hp.h * k), Math.round(hp.w * k), Math.round(hp.h * k)); }
      const kick = el("span", "dlg-kick", (b.kind === "shop" ? "Business" : "Open Source") + " · No. " + String(no).padStart(2, "0"));
      kick.append(el("b", null, ep.subject));
      kicker.append(plate, kick);
      title.textContent = ep.title;
      if (ep.video) {
        const v = document.createElement("video");
        v.controls = true; v.playsInline = true; v.preload = "metadata";
        if (ep.poster) v.poster = ep.poster;
        v.src = ep.video;
        media.append(v);
        v.play().catch(() => {});
      } else if (ep.poster) {
        const im = document.createElement("img"); im.src = ep.poster; im.alt = ""; media.append(im);
      }
      const chip = ep.status === "soon" ? ["Coming soon", "is-soon"] : ep.status === "preview" ? [(ep.video_label || "Preview") + " clip", ""] : ["Now showing", "is-live"];
      note.append(el("span", "dlg-chip " + chip[1], chip[0]));
      if (ep.duration) note.append(el("span", "dlg-time", (ep.status === "preview" ? "Full film " : "") + ep.duration));
      if (ep.status === "soon" && !ep.video) { const st = el("span", "dlg-soon", "Coming soon"); st.setAttribute("aria-hidden", "true"); media.append(st); }
      if (ep.rumor && extra) {
        const who = npcs.find((n) => n.film === ep.house), fig = el("figure", "dlg-rumor"), face = document.createElement("canvas");
        face.className = "dlg-face"; face.width = 44; face.height = 44; face.setAttribute("aria-hidden", "true");
        const fr = who && who.sprite && who.sprite.down && who.sprite.down[0];
        if (fr) { const c3 = face.getContext("2d"); c3.imageSmoothingEnabled = false; const fw = fr.width, sc = Math.floor(44 / fw * 2) / 2 || 1; c3.drawImage(fr, Math.round((44 - fw * sc) / 2), 3, Math.round(fw * sc), Math.round(fr.height * sc)); }
        const q = el("blockquote"); q.append(el("span", "dlg-who", (who ? who.name : "Someone") + " says"), el("span", null, ep.rumor));
        fig.append(face, q); extra.append(fig);
      }
      if (ep.subject_url) links.append(link(ep.subject + " ↗", ep.subject_url));
      if (ep.watch_url) links.append(link("Full video ↗", ep.watch_url, true));
      const id = ep.subject;
      if (!save.visited.includes(id)) { save.visited.push(id); progress(); }
    }
    back.hidden = false;
    xBtn.focus();
  }
  function openWardrobe() {
    if (isOpen()) return;
    current = null; held.length = 0; standUp();
    media.replaceChildren(); links.replaceChildren(); note.textContent = ""; if (extra) extra.replaceChildren();
    dlg.classList.add("no-media", "wardrobe"); dlg.classList.remove("letter", "house"); delete dlg.dataset.house;
    kicker.textContent = "Wardrobe"; title.textContent = "Pick your look";
    const grid = el("div", "dlg-looks");
    LOOKS.forEach((L, i) => {
      const btn = el("button", "dlg-look"); btn.type = "button"; btn.setAttribute("aria-pressed", String(save.look === i));
      const cv = document.createElement("canvas"); cv.width = 54; cv.height = 87;
      const c2 = cv.getContext("2d"); c2.imageSmoothingEnabled = false; c2.drawImage(lookSprite(i).down[0], 0, 0, 54, 87);
      btn.append(cv, el("span", null, L.name));
      btn.addEventListener("click", () => {
        save.look = i; persist(); player.sprite = lookSprite(i); closeDlg();
        const [px2, py2] = pos(player); burst(px2 + 8, py2 + 2, "spark", 16); burst(px2 + 8, py2 + 12, "dust", 6);
        say("me", () => [pos(player)[0] + 8, pos(player)[1] - 12], ["Fresh.", "New look, same me.", "Looking sharp.", "How do I look?", "Ready for the library.", "Banban approves."][i % 6], null, 1.8);
      });
      grid.append(btn);
    });
    extra.append(grid);
    back.hidden = false;
    (grid.querySelector('[aria-pressed="true"]') || xBtn).focus();
  }
  function closeDlg() {
    const v = media.querySelector("video"); if (v) v.pause();
    media.replaceChildren();
    back.hidden = true;
    if (current && player.x === current.door.x && player.y === current.door.y) {
      player.fx = player.x; player.fy = player.y; player.y += 1; player.t = 1; player.moving = false;
    }
    player.dir = "down"; current = null;
    canvas.focus({ preventScroll: true });
  }
  function trapTab(ev) {
    const f = Array.from(dlg.querySelectorAll("button, a[href], video[controls]"));
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); }
    else if (!ev.shiftKey && i === f.length - 1) { ev.preventDefault(); f[0].focus(); }
  }
  xBtn.addEventListener("click", closeDlg);
  back.addEventListener("click", (ev) => { if (ev.target === back) closeDlg(); });

  const nav = document.querySelector("#town .doors");
  buildings.forEach((b) => {
    const btn = document.createElement("button"); btn.type = "button";
    btn.textContent = b.kind === "ask" ? "Work with me" : b.ep.subject + ": " + b.ep.title;
    btn.addEventListener("click", () => openB(b));
    nav.append(btn);
  });
  { const wb = document.createElement("button"); wb.type = "button"; wb.textContent = "Change your look"; wb.addEventListener("click", openWardrobe); nav.append(wb); }

  /* ---------- Ambient life ---------- */
  const cloud = (() => { const s = new Spr(150, 80); [[45, 42, 28], [78, 34, 32], [108, 44, 25], [70, 52, 26]].forEach(([x, y, r]) => s.disc(x, y, r, "rgba(28,18,52,0.11)", (i, j, dd) => dd < 0.86 || bay(i, j) < 0.5)); return s.canvas(); })();
  const clouds = [0, 1, 2].map((k) => ({ x: hash(k, 1, 91) * WW, y: hash(k, 2, 92) * WH, v: 4 + hash(k, 3, 93) * 3 }));
  const chimneys = buildings.filter((b) => b.kind !== "shop" && !(b.ep && THEMES[b.ep.house])).map((b) => ({ x: b.x * T + 58, y: (b.y - 1) * T, k: b.i }));
  const themed = props.filter((p) => p.b && p.b.ep && THEMES[p.b.ep.house]);

  /* ---------- Loop ---------- */
  const STEP_T = 0.17;
  const labelOf = (b) => (b.kind === "ask" ? "Your project here?" : b.ep.subject + (b.ep.status === "soon" ? "  ·  soon" : ""));
  const rr = (x, y, ww, hh, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(ww), Math.round(hh)); };
  const plate = (sx, sy, bw, bh, bg, u) => { rr(sx + u, sy, bw - 2 * u, bh, bg); rr(sx, sy + u, bw, bh - 2 * u, bg); };
  const setFont = (px, w) => { ctx.font = (w || 600) + " " + px + 'px "Pixelify Sans", ui-monospace, monospace'; ctx.textBaseline = "top"; };
  const drawLabel = (text, wx, wy, alpha, hot) => {
    if (alpha <= 0.01) return;
    ctx.save(); ctx.globalAlpha = alpha;
    setFont(fontPx);
    const tw = Math.ceil(ctx.measureText(text).width), padX = Math.round(fontPx * 0.7), padY = Math.round(fontPx * 0.42), u = Math.max(1, Math.round(S / 2));
    const bw = tw + padX * 2, bh = fontPx + padY * 2;
    const sx = Math.round((wx - camX) * S - bw / 2), sy = Math.round((wy - camY) * S - bh - (1 - alpha) * S * 3);
    const bg = hot ? "#f1c66a" : "rgba(24,17,31,0.86)";
    plate(sx, sy, bw, bh, bg, u);
    for (let k = 0; k < 3; k++) rr(sx + bw / 2 - (3 - k) * u, sy + bh + k * u, (3 - k) * 2 * u, u, bg);
    ctx.fillStyle = hot ? "#1b1422" : "#f7f1e6";
    ctx.fillText(text, sx + padX, sy + padY + Math.round(fontPx * 0.04));
    ctx.restore();
  };
  // the little "Space  Talk" plate over whatever you face
  const drawPrompt = (tg) => {
    const key = touch ? "A" : "Space", fp = Math.round(fontPx * 0.86), u = Math.max(1, Math.round(S / 2));
    setFont(fp);
    const kw = Math.ceil(ctx.measureText(key).width) + fp * 0.8, tw = Math.ceil(ctx.measureText(tg.act).width), pad = Math.round(fp * 0.45);
    const bw = Math.round(kw + tw + pad * 3), bh = Math.round(fp + pad * 2);
    const bob = Math.round(Math.sin(clock * 4) * u);
    const sx = Math.round((tg.wx() - camX) * S - bw / 2), sy = Math.round((tg.wy() - camY) * S - bh + bob);
    plate(sx, sy, bw, bh, "rgba(24,17,31,0.9)", u);
    plate(sx + pad, sy + Math.round(pad * 0.55), Math.round(kw), bh - Math.round(pad * 1.1), "#f1c66a", u);
    rr(sx + pad, sy + bh - Math.round(pad * 0.55) - u, Math.round(kw), u, "#b98d32");
    ctx.fillStyle = "#1b1422"; ctx.fillText(key, sx + pad + Math.round(fp * 0.4), sy + pad);
    ctx.fillStyle = "#f7f1e6"; ctx.fillText(tg.act, sx + pad * 2 + Math.round(kw), sy + pad);
  };
  const wrap = (text, maxW) => { const words = text.split(" "), lines = []; let cur = ""; words.forEach((w) => { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); return lines; };
  const drawBubble = (bb) => {
    const age = clock - bb.t0, left = bb.dur - age;
    if (left <= 0) return false;
    const a = Math.min(1, age * 6, left * 3), [wx, wy] = bb.anchor();
    const fp = Math.round(fontPx * 0.92), u = Math.max(1, Math.round(S / 2)), lh = Math.round(fp * 1.25), pad = Math.round(fp * 0.75);
    ctx.save(); ctx.globalAlpha = a; setFont(fp, 500);
    const lines = wrap(bb.text, Math.min(canvas.width * 0.62, fp * 15));
    const tw = Math.max(...lines.map((l) => Math.ceil(ctx.measureText(l).width)));
    const bw = tw + pad * 2, bh = lines.length * lh + pad * 2 - Math.round(lh - fp);
    let sx = Math.round((wx - camX) * S - bw / 2), sy = Math.round((wy - camY) * S - bh - 4 * u - (1 - Math.min(1, age * 6)) * 3 * u);
    sx = Math.max(6 * u, Math.min(canvas.width - bw - 6 * u, sx)); sy = Math.max(6 * u, sy);
    const ax = Math.round((wx - camX) * S);
    plate(sx - u, sy - u, bw + 2 * u, bh + 2 * u, "#2a2030", u * 2);
    plate(sx, sy, bw, bh, "#fbf6ea", u);
    rr(sx + u, sy + bh - u, bw - 2 * u, u, "#e6dcc8");
    for (let k = 0; k < 4; k++) { rr(ax - (4 - k) * u - u, sy + bh + k * u, (4 - k) * 2 * u + 2 * u, u, "#2a2030"); if (k < 3) rr(ax - (3 - k) * u, sy + bh + k * u, (3 - k) * 2 * u, u, k === 0 ? "#e6dcc8" : "#fbf6ea"); }
    ctx.fillStyle = "#2a2030";
    lines.forEach((l, i) => ctx.fillText(l, sx + pad, sy + pad + i * lh));
    if (bb.name) {
      setFont(Math.round(fp * 0.8), 700);
      const nw = Math.ceil(ctx.measureText(bb.name).width) + pad * 1.2, nh = Math.round(fp * 0.8 + pad * 0.6);
      plate(sx + pad * 0.6, sy - nh + u, nw, nh, "#f1c66a", u);
      ctx.fillStyle = "#1b1422"; ctx.fillText(bb.name, sx + pad * 0.6 + pad * 0.6, sy - nh + u + pad * 0.3);
    }
    ctx.restore();
    return true;
  };

  const catWalkable = (x, y) => { const t = at(x, y); return (t === G || t === P) && !occupied(x, y, cat) && !(player.x === x && player.y === y); };
  const catStepToward = (tx, ty) => {
    const dx = tx - cat.x, dy = ty - cat.y;
    const opts = Math.abs(dx) >= Math.abs(dy) ? [[Math.sign(dx), 0], [0, Math.sign(dy) || 1], [0, -(Math.sign(dy) || 1)]] : [[0, Math.sign(dy)], [Math.sign(dx) || 1, 0], [-(Math.sign(dx) || 1), 0]];
    for (const [ox, oy] of opts) { if (!ox && !oy) continue; if (catWalkable(cat.x + ox, cat.y + oy)) { cat.fx = cat.x; cat.fy = cat.y; cat.x += ox; cat.y += oy; cat.t = 0; cat.moving = true; if (ox) cat.face = ox; return true; } }
    return false;
  };
  let night = 0, fish = null, star = null, idleT = 0, napping = false, nextZ = 0;
  const scoots = [], fireflies = [];
  const catScoot = (dx, dy) => {
    const opts = (Math.random() < 0.5 ? [[dy, dx], [-dy, -dx]] : [[-dy, -dx], [dy, dx]]).concat([[dx, dy], [-dx, -dy]]);
    if (!cat.moving) for (const [ox, oy] of opts) { const x = cat.x + ox, y = cat.y + oy; if ((ox || oy) && catWalkable(x, y) && !(x === player.x && y === player.y)) { cat.fx = cat.x; cat.fy = cat.y; cat.x = x; cat.y = y; cat.t = 0; cat.moving = true; cat.spd = STEP_T * 0.75; if (ox) cat.face = ox; cat.wait = 0.8; break; } }
    const [qx, qy] = pos(cat); burst(qx + 8, qy + 14, "dust", 3);
    scoots.push(clock); while (scoots.length && clock - scoots[0] > 9) scoots.shift();
    if (scoots.length >= 5) {
      scoots.length = 0; cat.mode = "wander"; cat.flee = clock + 4.5; cat.wait = 0;
      say("cat", () => [pos(cat)[0] + 8, pos(cat)[1] - 4], "Hss! Fine. I'm going.", "Banban", 2.6); secret("space");
    } else if (scoots.length === 1 || Math.random() < 0.3) say("cat", () => [pos(cat)[0] + 8, pos(cat)[1] - 4], ["Mrrp!", "Mew. Excuse you.", "Prrt?"][Math.floor(Math.random() * 3)], "Banban", 1.6);
  };
  const updateCat = (dt) => {
    if (cat.petCd > 0) cat.petCd -= dt;
    if (cat.moving) { cat.t += dt / cat.spd; if (cat.t >= 1) { cat.t = 1; cat.moving = false; } return; }
    if (cat.x === player.x && cat.y === player.y && !player.moving) {
      const hop = [[0, 1], [0, -1], [1, 0], [-1, 0]].sort(() => Math.random() - 0.5).find(([ox, oy]) => catWalkable(cat.x + ox, cat.y + oy));
      if (hop) { cat.fx = cat.x; cat.fy = cat.y; cat.x += hop[0]; cat.y += hop[1]; cat.t = 0; cat.moving = true; cat.spd = STEP_T * 0.9; if (hop[0]) cat.face = hop[0]; cat.wait = 0.8; return; }
    }
    if ((cat.wait -= dt) > 0) return;
    if (cat.mode === "follow" && clock > cat.follow) cat.mode = "wander";
    if (cat.mode === "sit" && cat.sitBench) {
      const bn = cat.sitBench, spots = [[bn.x - 1, bn.y], [bn.x + 2, bn.y], [bn.x, bn.y + 1], [bn.x + 1, bn.y + 1]];
      const goal = spots.filter(([x, y]) => at(x, y) === P || at(x, y) === G).sort((a, b) => Math.abs(a[0] - cat.x) + Math.abs(a[1] - cat.y) - Math.abs(b[0] - cat.x) - Math.abs(b[1] - cat.y))[0];
      if (goal && (goal[0] !== cat.x || goal[1] !== cat.y)) { cat.spd = STEP_T * 1.3; if (!catStepToward(goal[0], goal[1])) cat.wait = 0.4; }
      else { cat.face = cat.x <= bn.x ? 1 : -1; cat.wait = 2.5; if (player.seat) { burst(pos(cat)[0] + 8, pos(cat)[1], "heart", 1); if (Math.random() < 0.4) say("cat", () => [pos(cat)[0] + 8, pos(cat)[1] - 4], "Purrrr.", "Banban", 1.8); } }
      return;
    }
    if (cat.mode === "follow") {
      const d = Math.abs(player.x - cat.x) + Math.abs(player.y - cat.y);
      if (d > 1) { cat.spd = d > 4 ? STEP_T * 0.9 : STEP_T * 1.3; if (!catStepToward(player.x, player.y)) cat.wait = 0.3; }
      else cat.wait = 0.3;
      return;
    }
    if (cat.flee > clock) {
      cat.spd = STEP_T * 0.6;
      const away = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([ox, oy]) => catWalkable(cat.x + ox, cat.y + oy)).sort((a, b) => (Math.abs(cat.x + b[0] - player.x) + Math.abs(cat.y + b[1] - player.y)) - (Math.abs(cat.x + a[0] - player.x) + Math.abs(cat.y + a[1] - player.y)))[0];
      if (away) catStepToward(cat.x + away[0], cat.y + away[1]); else cat.wait = 0.3;
      return;
    }
    // wander: a few steps, then sit a while
    cat.spd = STEP_T * 2.4;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([ox, oy]) => catWalkable(cat.x + ox, cat.y + oy) && Math.abs(cat.x + ox - catStart[0]) < 9 && Math.abs(cat.y + oy - catStart[1]) < 6);
    if (dirs.length && Math.random() < 0.7) { const [ox, oy] = dirs[Math.floor(Math.random() * dirs.length)]; catStepToward(cat.x + ox, cat.y + oy); cat.wait = Math.random() < 0.3 ? 2 + Math.random() * 3 : 0.1; }
    else cat.wait = 1.5 + Math.random() * 2;
  };
  const catFrame = () => {
    if (cat.moving) return 1 + (Math.floor(clock * 14) % 10);
    const t = clock % 9;
    if (cat.mode !== "sit" && t > 6.6 && t < 7.8) return t < 7.2 ? 11 : 12;
    const b = clock % 3.7;
    if (b < 0.42) return 13 + Math.min(5, Math.floor(b / 0.07));
    return 0;
  };

  let last = performance.now(), clock = 0;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    if (bumpCd > 0) bumpCd -= dt;
    for (let i = timers.length - 1; i >= 0; i--) if (clock >= timers[i].at) { const f = timers[i].fn; timers.splice(i, 1); f(); }
    if (!isOpen()) {
      holdT = held.length ? holdT + dt : 0;
      const running = (runKey || holdT > 1.1) && held.length > 0;
      ents.forEach((e) => {
        if (e.moving) {
          e.t += dt / (e.npc ? STEP_T * 1.9 : running ? STEP_T * 0.58 : STEP_T);
          if (e.t >= 1) {
            e.t = 1; e.moving = false;
            if (e === player) {
              if (map[e.y][e.x] === DR) { const b = buildings.find((bb) => bb.door.x === e.x && bb.door.y === e.y); if (b) openB(b); }
              const c = coins.find((cc) => cc.x === e.x && cc.y === e.y && !save.coins.includes(cc.id));
              if (c) { save.coins.push(c.id); burst(c.x * T + 8, c.y * T + 6, "spark", 8); const qp = questEl && questEl.querySelector(".quest-purse"); if (qp) { qp.classList.remove("bump"); void qp.offsetWidth; qp.classList.add("bump"); } progress(); }
              if (running) burst(e.fx * T + 8, e.fy * T + 15, "dust", 3);
            }
          }
        }
        if (!e.moving) {
          if (e === player) { if (held.length && !player.seat) tryMove(e, held[held.length - 1]); }
          else if (clock > e.talkUntil && (e.wait -= dt) <= 0) {
            if (e.run > 0 && tryMove(e, e.dir)) e.run--;
            else { e.run = Math.floor(Math.random() * 4); if (!tryMove(e, ["up", "down", "left", "right"][Math.floor(Math.random() * 4)])) e.run = 0; }
            e.wait = e.run > 0 ? 0 : 0.6 + Math.random() * 2.8;
          }
        }
      });
      if (!held.length && !player.moving && !player.seat) idleT += dt; else { idleT = 0; if (napping) { napping = false; if (cat.mode === "follow") cat.follow = clock + 3; } }
      if (!napping && idleT > 20) { napping = true; nextZ = clock; cat.mode = "follow"; cat.follow = clock + 600; secret("nap"); }
      if (napping && clock >= nextZ) { nextZ = clock + 1.1; const [zx, zy] = pos(player); parts.push({ x: zx + 12, y: zy - 12, vx: 5, vy: -9, life: 2, age: 0, kind: "z", g: 0 }); }
      const dark = lampProps.length && lampProps.every((p) => !p.lamp.on);
      if (dark && fireflies.length < 16) fireflies.push({ x: camX + Math.random() * viewW(), y: camY + Math.random() * viewH(), ph: Math.random() * 6, a: 0 });
      for (let i = fireflies.length - 1; i >= 0; i--) { const ff = fireflies[i]; ff.ph += dt; ff.x += Math.sin(ff.ph * 0.9) * 6 * dt; ff.y += Math.cos(ff.ph * 0.7) * 5 * dt; ff.a = dark ? Math.min(1, ff.a + dt) : ff.a - dt; if (!dark && ff.a <= 0) fireflies.splice(i, 1); }
      updateCat(dt);
      ducks.forEach((d) => {
        if (d.baby) { d.tx = d.mom.x - d.mom.face * 9; d.ty = d.mom.y + 2; d.face = d.mom.face; }
        const dx = d.tx - d.x, dy = d.ty - d.y, dd = Math.hypot(dx, dy);
        if (dd > 1.5) { const v = Math.min(dd, d.v * dt); d.x += (dx / dd) * v; d.y += (dy / dd) * v; if (Math.abs(dx) > 0.5) d.face = dx > 0 ? 1 : -1; }
        else if (!d.baby && (d.wait -= dt) <= 0) { if (d.fed && clock < d.fed) { burst(d.x, d.y - 8, "heart", 1); d.fed = 0; } d.v = 5; pickDuckSpot(d); d.wait = 2 + Math.random() * 4; }
        if (pondV(d.x, d.y) > 0.62) { d.tx = d.pd.cx; d.ty = d.pd.cy; }
        const [px2, py2] = pos(player);
        if (!d.baby && (d.quackCd -= dt) <= 0 && Math.hypot(px2 + 8 - d.x, py2 + 8 - d.y) < 2.4 * T) { d.quackCd = 9; say("duck", () => [d.x, d.y - 10], "Quack!", null, 1.4); }
      });
    }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.age += dt; if (p.age < 0) continue; if (p.age > p.life) { parts.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g != null ? p.g : p.kind === "conf" ? 110 : p.kind === "drop" ? 140 : p.kind === "heart" ? -4 : 30) * dt; if (p.kind === "conf") p.vx *= 0.985; }

    const [ppx, ppy] = player.seat ? [player.seat.sx, player.seat.sy + 9] : pos(player);
    const vw = viewW(), vh = viewH();
    camX = WW <= vw ? (WW - vw) / 2 : Math.min(Math.max(ppx + 8 - vw / 2, 0), WW - vw);
    camY = WH <= vh ? (WH - vh) / 2 : Math.min(Math.max(ppy + 8 - vh / 2, 0), WH - vh);
    camX = Math.round(camX * S) / S; camY = Math.round(camY * S) / S;
    const SX = (x) => Math.round((x - camX) * S), SY = (y) => Math.round((y - camY) * S);
    const vis = (x, y, m) => x > camX - m && x < camX + vw + m && y > camY - m && y < camY + vh + m;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#2f5a3a"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const sx0 = Math.max(0, camX), sy0 = Math.max(0, camY);
    const sw = Math.min(WW - sx0, vw), sh = Math.min(WH - sy0, vh);
    ctx.drawImage(world, sx0, sy0, sw, sh, SX(sx0), SY(sy0), Math.round(sw * S), Math.round(sh * S));

    // water glints and ducks
    const tq = Math.floor(clock * 3);
    for (let k = 0; k < waterPx.length; k += 2) if (hash(k, tq, 95) < 0.08) { const x = waterPx[k], y = waterPx[k + 1]; if (vis(x, y, 2)) rr(SX(x), SY(y), S * 2, S, WATER.shine); }
    ducks.forEach((d) => {
      if (!vis(d.x, d.y, 20)) return;
      const bobY = Math.round(Math.sin(clock * 2.2 + d.x) * 0.6), img2 = DUCK[d.kind][d.face < 0 ? 1 : 0];
      if (d.baby) { ctx.drawImage(img2, SX(d.x - 4), SY(d.y - 6 + bobY), 8 * S, 6 * S); return; }
      ctx.drawImage(img2, SX(d.x - 7), SY(d.y - 9 + bobY), 14 * S, 11 * S);
      rr(SX(d.x - 6), SY(d.y + 1), 12 * S, S, WATER.light); if (Math.floor(clock * 2 + d.x) % 2) rr(SX(d.x - 8 - d.face * 2), SY(d.y + 2), 3 * S, S, WATER.shine);
    });
    // coins bob and spin
    coinLeft().forEach((c) => {
      const x = c.x * T + 3, y = c.y * T + 3 + Math.round(Math.sin(clock * 3 + c.x) * 1.2);
      if (!vis(x, y, 12)) return;
      rr(SX(x + 2), SY(c.y * T + 13), 6 * S, S, SHADOW);
      ctx.drawImage(COIN[Math.floor(clock * 7 + c.x) % 4], SX(x), SY(y), 10 * S, 10 * S);
      if (Math.floor(clock * 1.3 + c.y) % 5 === 0) rr(SX(x + 7), SY(y), S, S, "#ffffff");
    });

    // world objects, back to front
    const list = [];
    props.forEach((p) => { if (p.x + p.w >= camX && p.x <= camX + vw && p.y + p.h >= camY && p.y <= camY + vh) list.push([p.base, p]); });
    ents.forEach((e) => list.push([e.seat ? e.seat.bn.y * T + 16 : pos(e)[1] + 15, e]));
    list.push([pos(cat)[1] + 15.5, cat]);
    list.sort((a, b) => a[0] - b[0]);
    let hidden = false;
    const pb = player.seat ? null : pos(player);
    list.forEach(([, o]) => {
      if (o.img) { ctx.drawImage(o.img, SX(o.x), SY(o.y), o.w * S, o.h * S); if (pb && o.b && o.base > pb[1] + 15 && pb[0] + 14 > o.x && pb[0] + 2 < o.x + o.w && pb[1] + 14 > o.y && pb[1] - 8 < o.y + o.h) hidden = true; return; }
      if (o === cat) {
        if (!catReady) return;
        const [cx, cy] = pos(cat), f = catFrame();
        ctx.fillStyle = SHADOW; ctx.fillRect(SX(cx - 1), SY(cy + 14), 18 * S, S); ctx.fillRect(SX(cx - 2), SY(cy + 15), 20 * S, S);
        ctx.drawImage(catImg, f * 26, cat.face < 0 ? 26 : 0, 26, 26, SX(cx + 8 - 13), SY(cy + 17 - 26), 26 * S, 26 * S);
        return;
      }
      if (o.seat) { ctx.drawImage(o.sprite.down[4], SX(o.seat.sx - 1), SY(o.seat.sy - 4), 18 * S, 29 * S); return; }
      const [ex, ey] = pos(o);
      const fr = o.moving ? (o.t < 0.5 ? (o.parity ? 1 : 3) : 0) : 0;
      ctx.fillStyle = SHADOW;
      ctx.fillRect(SX(ex + 4), SY(ey + 14), 9 * S, S); ctx.fillRect(SX(ex + 3), SY(ey + 15), 11 * S, S); ctx.fillRect(SX(ex + 4), SY(ey + 16), 9 * S, S);
      ctx.drawImage(o.sprite[o.dir][fr], SX(ex - 1), SY(ey - 11), 18 * S, 29 * S);
    });

    if (hidden) { ctx.globalAlpha = 0.45; ctx.drawImage(player.sprite[player.dir][player.moving ? (player.t < 0.5 ? (player.parity ? 1 : 3) : 0) : 0], SX(pb[0] - 1), SY(pb[1] - 11), 18 * S, 29 * S); ctx.globalAlpha = 1; }
    // themed houses come alive: the TV's eyes follow you, the computer's lights run
    themed.forEach((p) => {
      if (!vis(p.x + 40, p.y + 40, 60)) return;
      const h = p.b.ep.house;
      if (h === "tv") {
        const blink = (clock + p.b.i) % 4.3 < 0.14;
        [[23, 7], [59, 7]].forEach(([ex, ey]) => {
          const cx = p.x + ex, cy = p.y + ey, ang = Math.atan2(ppy + 4 - cy, ppx + 8 - cx), r = Math.min(2.6, Math.hypot(ppx + 8 - cx, ppy - cy) / 30);
          if (blink) { rr(SX(cx - 6), SY(cy - 1), 12 * S, 2 * S, "#26232e"); return; }
          const ix = Math.round(cx + Math.cos(ang) * r - 2), iy = Math.round(cy + Math.sin(ang) * r - 2);
          rr(SX(ix), SY(iy), 4 * S, 4 * S, "#3a7fd0"); rr(SX(ix + 1), SY(iy + 1), 2 * S, 2 * S, "#1b1826"); rr(SX(ix), SY(iy), S, S, "#ffffff");
        });
      } else if (h === "computer") {
        const k = Math.floor(clock * 18) % 60;
        if (k < 50) { rr(SX(p.x + 13), SY(p.y + 39 + k), 3 * S, 2 * S, "#e6dcff"); }
        if (Math.floor(clock * 1.5) % 2) rr(SX(p.x + 61), SY(p.y + 31), 2 * S, 2 * S, "#d8ffff");
      } else if (h === "recorder") {
        if (Math.floor(clock * 1.4) % 2) rr(SX(p.x + 16), SY(p.y + 8), 4 * S, 4 * S, "#ffd0d0");
      }
    });

    // fountain spray
    for (let k = 0; k < 14; k++) {
      const ph = (clock * 0.9 + k / 14) % 1, side = k % 2 ? 1 : -1, spread = 6 + (k % 4) * 3;
      const x = PCX + side * spread * ph, y = PCY - 34 + 4 - 16 * ph + 30 * ph * ph;
      rr(SX(x), SY(y), S, S, ph < 0.15 ? "#ffffff" : "rgba(214,236,248,0.9)");
    }
    chimneys.forEach((c) => { for (let k = 0; k < 5; k++) { const ph = (clock * 0.28 + k / 5 + c.k * 0.31) % 1, size = 2 + Math.round(ph * 4); rr(SX(c.x + Math.sin(ph * 5 + k) * 2.5 + ph * 7 - size / 2), SY(c.y - 2 - ph * 26), size * S, size * S, "rgba(242,238,246," + (0.6 * (1 - ph)).toFixed(2) + ")"); } });
    lampProps.forEach((p) => { const l = p.lamp; if (!l.on) return; const a = 0.1 + Math.sin(clock * 2 + l.x) * 0.02; rr(SX(l.x - 5), SY(l.y - 5), 10 * S, 10 * S, "rgba(255,214,140," + a.toFixed(3) + ")"); rr(SX(l.x - 3), SY(l.y - 7), 6 * S, 14 * S, "rgba(255,214,140," + a.toFixed(3) + ")"); });
    if (askB && Math.floor(clock * 2) % 3 === 0) { const k = Math.floor(clock * 2); rr(SX(askB.x * T + 20 + hash(k, 1, 121) * 40), SY((askB.y - 1) * T + 6 + hash(k, 2, 122) * 30), S, S, "#fff2c8"); }

    // particles
    parts.forEach((p) => {
      if (p.age < 0) return;
      const k = 1 - p.age / p.life;
      if (p.kind === "heart") { ctx.globalAlpha = Math.min(1, k * 2); HEART.forEach((row, j) => [...row].forEach((v, i) => { if (v === "1") rr(SX(p.x - 2 + i), SY(p.y + j), S, S, j === 0 || i === 0 ? "#ffb3c4" : "#ef5f86"); })); ctx.globalAlpha = 1; }
      else if (p.kind === "spark") { const c = k > 0.5 ? "#fff4c2" : "#f1c66a"; rr(SX(p.x), SY(p.y), S, S, c); if (k > 0.6) { rr(SX(p.x - 1), SY(p.y), S, S, c); rr(SX(p.x + 1), SY(p.y), S, S, c); rr(SX(p.x), SY(p.y - 1), S, S, c); rr(SX(p.x), SY(p.y + 1), S, S, c); } }
      else if (p.kind === "conf") rr(SX(p.x), SY(p.y), 2 * S, S, p.c);
      else if (p.kind === "drop") rr(SX(p.x), SY(p.y), S, S, "#d8ecf6");
      else if (p.kind === "crumb") rr(SX(p.x), SY(p.y), S, S, "#d9b26a");
      else if (p.kind === "dust") { ctx.globalAlpha = k * 0.7; rr(SX(p.x - 1), SY(p.y - 1), 2 * S, 2 * S, "#e6dfd2"); ctx.globalAlpha = 1; }
      else if (p.kind === "z") { ctx.save(); ctx.globalAlpha = Math.min(1, k * 2); setFont(Math.round(fontPx * (0.8 + (1 - k) * 0.5)), 700); ctx.fillStyle = "#f7f1e6"; ctx.fillText("z", SX(p.x), SY(p.y)); ctx.restore(); }
      else if (p.kind === "coin") ctx.drawImage(COIN[Math.floor(p.age * 16) % 4], SX(p.x - 5), SY(p.y - 5), 10 * S, 10 * S);
    });

    if (fish) {
      const age = clock - fish.t0;
      if (age > 9) fish = null;
      else { ctx.globalAlpha = Math.min(1, (9 - age) / 1.5); const flop = age < 1.5 && Math.floor(age * 8) % 2 ? -1 : 0; FISH.forEach((row, j) => [...row].forEach((v, i) => { if (v !== ".") rr(SX(fish.x - 5 + i), SY(fish.y - 3 + j + flop), S, S, FISH_C[v]); })); ctx.globalAlpha = 1; }
    }
    { const dk = lampProps.length && lampProps.every((p) => !p.lamp.on); night = Math.max(0, Math.min(1, night + (dk ? 0.012 : -0.03))); }
    if (night > 0) { ctx.fillStyle = "rgba(18,20,58," + (night * 0.42).toFixed(3) + ")"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    fireflies.forEach((ff) => { const on = 0.55 + 0.45 * Math.sin(ff.ph * 3); ctx.globalAlpha = Math.max(0, ff.a) * on; rr(SX(ff.x - 2), SY(ff.y - 2), 5 * S, 5 * S, "rgba(230,255,140,0.12)"); rr(SX(ff.x - 1), SY(ff.y - 1), 3 * S, 3 * S, "rgba(230,255,140,0.3)"); rr(SX(ff.x), SY(ff.y), S, S, "#f4ffb0"); ctx.globalAlpha = 1; });
    if (star) {
      const age = clock - star.t0;
      if (age > 1.6) star = null;
      else for (let k = 0; k < 14; k++) { const a = age - k * 0.02; if (a < 0) continue; const x = star.x + a * 160, y = star.y + a * 55; ctx.globalAlpha = (1 - k / 14) * Math.min(1, (1.6 - age) * 2); rr(SX(x), SY(y), (k ? 1 : 2) * S, (k ? 1 : 2) * S, k < 3 ? "#ffffff" : "#ffe08a"); }
      ctx.globalAlpha = 1;
    }
    // drifting cloud shadows
    clouds.forEach((c) => { const x = ((c.x + clock * c.v) % (WW + 300)) - 150; ctx.drawImage(cloud, SX(x), SY(c.y), 150 * S, 80 * S); });

    // labels fade in as you get close, speech bubbles and the action prompt on top
    const door = facingDoor();
    buildings.forEach((b) => {
      const d = Math.hypot(ppx / T - b.door.x, ppy / T - (b.door.y + 1));
      drawLabel(labelOf(b), (b.x + b.w / 2) * T, (b.y - 1) * T + (b.ep && THEMES[b.ep.house] ? -2 : 6), Math.max(0, Math.min(1, (5.5 - d) / 2)), door === b || (b.kind === "ask" && d < 2.5));
    });
    for (let i = bubbles.length - 1; i >= 0; i--) if (!drawBubble(bubbles[i])) bubbles.splice(i, 1);
    const tg = isOpen() ? null : target();
    if (tg && tg.wx && !bubbles.some((bb) => clock - bb.t0 < 0.6)) drawPrompt(tg);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  if (document.fonts && document.fonts.load) document.fonts.load('600 16px "Pixelify Sans"');
}
