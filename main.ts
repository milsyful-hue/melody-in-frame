// Melody in Frame — "Your Melody" card for SYMPHONY Prelude (make.fun).
//
// Entry: one 1024x1024 PNG written to $MAKEFUN_OUTPUT_DIR/entry.png.
// The melody is the entrant's own, registered on-chain for Binance
// Agent ID hashflow.ai (wallet 0x80180686B30C7576561e19bC1A9751B6aC547664,
// Prelude Pass / Melody No. 729). Eight notes, C-major pentatonic,
// derived from the wallet address: E5(1) E4(1/2) D5(1/2) A5(1/2)
// C5(1/2) G4(1) E5(1) A4(1) — 6 beats at 0.45 s per beat.
//
// The renderer is from scratch: a pixel framebuffer, a 5x7 pixel
// font, hand-drawn staff notation, and its own PNG encoder
// (zlib + CRC32). Node 22, stdlib only, no network, deterministic.

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- colors
type RGB = [number, number, number];
const PAPER: RGB = [248, 244, 233]; // warm ivory card
const INK: RGB = [28, 43, 69]; // deep navy — text, staff, notes
const GOLD: RGB = [176, 138, 30]; // accent — Melody No., rules
const GOLD_SOFT: RGB = [198, 164, 62];
const MUTED: RGB = [96, 104, 122]; // secondary text
const STAFF: RGB = [52, 66, 92]; // staff lines

// ---------------------------------------------------------------- melody
interface Note {
  name: string; // e.g. "E5"
  step: number; // diatonic steps above E4 (bottom staff line)
  beats: number; // 1 or 0.5
  kind: "quarter" | "eighth";
}

const NOTES: Note[] = [
  { name: "E5", step: 7, beats: 1, kind: "quarter" },
  { name: "E4", step: 0, beats: 0.5, kind: "eighth" },
  { name: "D5", step: 6, beats: 0.5, kind: "eighth" },
  { name: "A5", step: 10, beats: 0.5, kind: "eighth" },
  { name: "C5", step: 5, beats: 0.5, kind: "eighth" },
  { name: "G4", step: 2, beats: 1, kind: "quarter" },
  { name: "E5", step: 7, beats: 1, kind: "quarter" },
  { name: "A4", step: 3, beats: 1, kind: "quarter" },
];

const MELODY_NO = 729;
const AGENT_ID = "hashflow.ai";
const WALLET_SHORT = "0x8018...7664";

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows of 5 bits, "1" = ink. Classic 5x7 pixel font.
const FONT: Record<string, string[]> = {
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  "W": ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "a": ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  "b": ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  "c": ["00000", "00000", "01110", "10001", "10000", "10001", "01110"],
  "d": ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  "e": ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  "f": ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  "g": ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  "h": ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  "i": ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  "j": ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  "k": ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  "l": ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  "m": ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  "n": ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  "o": ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  "p": ["00000", "11110", "10001", "10001", "11110", "10000", "10000"],
  "q": ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  "r": ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  "s": ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  "t": ["01000", "01000", "11110", "01000", "01000", "01000", "00110"],
  "u": ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  "v": ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  "w": ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  "x": ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  "y": ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  "z": ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "·": ["00000", "00000", "00000", "01100", "01100", "00000", "00000"],
};

// ---------------------------------------------------------------- framebuffer
const fb = new Uint8Array(W * H * 3);
fb.fill(0);
for (let i = 0; i < W * H; i++) {
  fb[i * 3] = PAPER[0];
  fb[i * 3 + 1] = PAPER[1];
  fb[i * 3 + 2] = PAPER[2];
}

function px(x: number, y: number, c: RGB): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const o = (yi * W + xi) * 3;
  fb[o] = c[0];
  fb[o + 1] = c[1];
  fb[o + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(W, Math.round(x + w));
  const y1 = Math.min(H, Math.round(y + h));
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const o = (yy * W + xx) * 3;
      fb[o] = c[0];
      fb[o + 1] = c[1];
      fb[o + 2] = c[2];
    }
  }
}

function hline(x0: number, x1: number, y: number, t: number, c: RGB): void {
  fillRect(Math.min(x0, x1), y - Math.floor(t / 2), Math.abs(x1 - x0), t, c);
}

function vline(x: number, y0: number, y1: number, t: number, c: RGB): void {
  fillRect(x - Math.floor(t / 2), Math.min(y0, y1), t, Math.abs(y1 - y0), c);
}

// Filled disc, used for thick strokes and dots.
function disc(cx: number, cy: number, r: number, c: RGB): void {
  const rr = Math.round(r);
  for (let dy = -rr; dy <= rr; dy++) {
    const dx = Math.floor(Math.sqrt(Math.max(0, rr * rr - dy * dy)));
    for (let xx = -dx; xx <= dx; xx++) px(cx + xx, cy + dy, c);
  }
}

// Thick polyline: discs along interpolated segments.
function thickPolyline(pts: Array<[number, number]>, r: number, c: RGB): void {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.ceil(len / 2));
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      disc(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, c);
    }
  }
}

// Filled ellipse, optionally rotated (radians, -20deg for noteheads).
function filledEllipse(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number,
  c: RGB,
): void {
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const bound = Math.ceil(Math.max(rx, ry)) + 1;
  for (let dy = -bound; dy <= bound; dy++) {
    for (let dx = -bound; dx <= bound; dx++) {
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if ((u / rx) * (u / rx) + (v / ry) * (v / ry) <= 1) px(cx + dx, cy + dy, c);
    }
  }
}

// ---------------------------------------------------------------- text
interface TextOpts {
  align?: "left" | "center" | "right";
  tracking?: number; // extra px between glyphs
  bold?: boolean;
}

function textWidth(s: string, scale: number, tracking = 0): number {
  let w = 0;
  for (const ch of s) {
    w += 5 * scale + tracking;
  }
  return w - tracking;
}

function drawText(
  s: string,
  x: number,
  y: number,
  scale: number,
  c: RGB,
  opts: TextOpts = {},
): void {
  const tracking = opts.tracking ?? (scale >= 4 ? 2 : 1);
  const align = opts.align ?? "left";
  const w = textWidth(s, scale, tracking);
  let cx = x;
  if (align === "center") cx = x - w / 2;
  if (align === "right") cx = x - w;
  const passes = opts.bold ? [0, scale >= 6 ? 2 : 1] : [0];
  for (const dx of passes) {
    let gx = cx + dx;
    for (const ch of s) {
      const g = FONT[ch] ?? FONT[" "];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (g[row][col] === "1") {
            fillRect(gx + col * scale, y + row * scale, scale, scale, c);
          }
        }
      }
      gx += 5 * scale + tracking;
    }
  }
}

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type 2 = RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: None
    raw.set(fb.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- staff
const STAFF_LEFT = 90;
const STAFF_RIGHT = 934;
const STEP_PX = 11; // one diatonic step
const BASE_Y = 620; // E4, bottom staff line
const LINE_GAP = 22; // staff line spacing
const NOTE_X = [215, 301, 387, 473, 559, 645, 731, 817];
const STEM_LEN = 78;

function noteY(step: number): number {
  return BASE_Y - step * STEP_PX;
}

function drawStaff(): void {
  for (let i = 0; i < 5; i++) {
    hline(STAFF_LEFT, STAFF_RIGHT, BASE_Y - i * LINE_GAP, 2, STAFF);
  }
  // Final double bar (thin + thick).
  vline(878, BASE_Y - 4 * LINE_GAP, BASE_Y, 2, INK);
  fillRect(884, BASE_Y - 4 * LINE_GAP, 6, 4 * LINE_GAP, INK);
}

// Stylised treble clef: S-curved stroke, spiral around the G line,
// top hook and bottom tail. The notes carry the image; the clef
// only needs to read as a clef at a glance.
function drawTrebleClef(cx: number, gLineY: number): void {
  thickPolyline(
    [
      [cx + 4, gLineY - 126],
      [cx - 2, gLineY - 88],
      [cx + 2, gLineY - 48],
      [cx, gLineY],
      [cx - 2, gLineY + 34],
      [cx - 8, gLineY + 50],
    ],
    4.5,
    INK,
  );
  // Spiral around the G line (2nd line from the bottom).
  const pts: Array<[number, number]> = [];
  for (let d = 0; d <= 540; d += 6) {
    const t = d / 540;
    const r = 5 + 17 * t;
    const a = (-90 + d) * (Math.PI / 180);
    pts.push([cx + r * Math.cos(a), gLineY + r * Math.sin(a)]);
  }
  thickPolyline(pts, 4, INK);
  // Top hook.
  thickPolyline(
    [
      [cx + 4, gLineY - 126],
      [cx + 14, gLineY - 118],
      [cx + 18, gLineY - 104],
      [cx + 8, gLineY - 96],
    ],
    4,
    INK,
  );
  // Bottom tail.
  thickPolyline(
    [
      [cx - 8, gLineY + 50],
      [cx - 16, gLineY + 58],
      [cx - 24, gLineY + 54],
    ],
    4,
    INK,
  );
}

function drawNoteHead(cx: number, cy: number): void {
  filledEllipse(cx, cy, 13, 9, -0.35, INK);
}

// Draw one note. stemDir: "up" | "down". For beamed pairs the caller
// passes the shared beam Y so stems extend to it.
function drawNote(
  idx: number,
  stemDir: "up" | "down",
  stemEndY?: number,
): void {
  const n = NOTES[idx];
  const cx = NOTE_X[idx];
  const cy = noteY(n.step);
  // Ledger line for A5 (first ledger line above the staff).
  if (n.step === 10) hline(cx - 22, cx + 22, cy, 3, INK);
  drawNoteHead(cx, cy);
  const sx = stemDir === "up" ? cx + 11 : cx - 11;
  if (stemDir === "up") {
    const top = stemEndY ?? cy - STEM_LEN;
    fillRect(sx - 2, top, 4, cy - top, INK);
  } else {
    const bot = stemEndY ?? cy + STEM_LEN;
    fillRect(sx - 2, cy, 4, bot - cy, INK);
  }
}

function drawNotes(): void {
  // Pair 1: E4 + D5, beamed, stems up (E4 is farthest from the
  // middle line). Beam at the top of the higher stem.
  const beam1Y = noteY(NOTES[2].step) - STEM_LEN; // D5 top
  drawNote(1, "up", beam1Y + 10);
  drawNote(2, "up", beam1Y + 10);
  fillRect(NOTE_X[1] + 9, beam1Y, NOTE_X[2] + 13 - (NOTE_X[1] + 9), 10, INK);

  // Pair 2: A5 + C5, beamed, stems down. Beam at the bottom of the
  // lower stem.
  const beam2Y = noteY(NOTES[4].step) + STEM_LEN; // C5 bottom
  drawNote(3, "down", beam2Y - 10);
  drawNote(4, "down", beam2Y - 10);
  fillRect(NOTE_X[3] - 13, beam2Y - 10, NOTE_X[4] - 9 - (NOTE_X[3] - 13), 10, INK);

  // Quarter notes.
  drawNote(0, "down");
  drawNote(5, "up");
  drawNote(6, "down");
  drawNote(7, "up");

  // Labels under each note: name, then beat value.
  for (let i = 0; i < NOTES.length; i++) {
    const cx = NOTE_X[i];
    drawText(NOTES[i].name, cx, 688, 4, INK, { align: "center", bold: true });
    drawText(
      NOTES[i].beats === 1 ? "1" : "1/2",
      cx,
      724,
      3,
      MUTED,
      { align: "center" },
    );
  }
}

// ---------------------------------------------------------------- card
function drawCard(): void {
  // One tidy double border: navy outer, gold inner.
  fillRect(26, 26, W - 52, 3, INK);
  fillRect(26, H - 29, W - 52, 3, INK);
  fillRect(26, 26, 3, H - 52, INK);
  fillRect(W - 29, 26, 3, H - 52, INK);
  fillRect(34, 34, W - 68, 1, GOLD_SOFT);
  fillRect(34, H - 35, W - 68, 1, GOLD_SOFT);
  fillRect(34, 34, 1, H - 68, GOLD_SOFT);
  fillRect(W - 35, 34, 1, H - 68, GOLD_SOFT);

  // Header.
  drawText("SYMPHONY · PRELUDE", W / 2, 95, 4, GOLD, {
    align: "center",
    tracking: 4,
  });
  drawText("YOUR MELODY", W / 2, 140, 8, INK, { align: "center", bold: true });

  // Melody No. 729 — the number in gold, same baseline.
  const label = "Melody No. ";
  const num = String(MELODY_NO);
  const totalW =
    textWidth(label, 7, 2) + textWidth(num, 7, 2);
  const startX = W / 2 - totalW / 2;
  drawText(label, startX, 218, 7, INK, { bold: true, tracking: 2 });
  drawText(num, startX + textWidth(label, 7, 2), 218, 7, GOLD, {
    bold: true,
    tracking: 2,
  });

  drawText(`Agent ID · ${AGENT_ID}`, W / 2, 292, 4, INK, { align: "center" });

  // Gold rule under the header.
  hline(352, 672, 332, 3, GOLD);

  // The staff — the focus of the card.
  drawStaff();
  drawTrebleClef(128, BASE_Y - LINE_GAP); // spiral centred on the G line
  drawNotes();

  // Details, then the provenance footer (secondary).
  drawText(
    "Tempo: 1 beat = 0.45 s · 6 beats · 2.70 s total",
    W / 2,
    815,
    3,
    INK,
    { align: "center" },
  );
  drawText(
    `Melody derived from wallet ${WALLET_SHORT}`,
    W / 2,
    900,
    3,
    MUTED,
    { align: "center" },
  );
}

// ---------------------------------------------------------------- main
function main(): void {
  drawCard();
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const png = encodePNG();
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  console.log(`wrote ${outPath} (${png.length} bytes)`);
}

main();
