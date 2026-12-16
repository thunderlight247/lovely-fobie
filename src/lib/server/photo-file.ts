/** Checks on uploaded photo files (shared by the Studio Desk upload routes). */

export const MAX_BYTES = 8 * 1024 * 1024;

export function sniff(bytes: Uint8Array): { ext: "jpg" | "png" | "webp"; type: string } | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return { ext: "png", type: "image/png" };
  const riff = String.fromCharCode(...bytes.slice(0, 4));
  const webp = String.fromCharCode(...bytes.slice(8, 12));
  if (riff === "RIFF" && webp === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

/** Reads the real pixel size from the file header (not from what the browser claims). */
export function dimensions(b: Uint8Array, ext: "jpg" | "png" | "webp"): { w: number; h: number } | null {
  const u16be = (i: number) => (b[i] << 8) | b[i + 1];
  const u24le = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
  if (ext === "png") {
    if (String.fromCharCode(...b.slice(12, 16)) !== "IHDR") return null;
    return { w: (u16be(16) << 16) | u16be(18), h: (u16be(20) << 16) | u16be(22) };
  }
  if (ext === "webp") {
    const chunk = String.fromCharCode(...b.slice(12, 16));
    if (chunk === "VP8X") return { w: u24le(24) + 1, h: u24le(27) + 1 };
    if (chunk === "VP8 ") return { w: (b[26] | (b[27] << 8)) & 0x3fff, h: (b[28] | (b[29] << 8)) & 0x3fff };
    if (chunk === "VP8L") {
      const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1 };
    }
    return null;
  }
  // JPEG: walk the segments to the frame header (SOF0..SOF15, except DHT/JPG/DAC).
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { h: u16be(i + 5), w: u16be(i + 7) };
    i += 2 + u16be(i + 2);
  }
  return null;
}

export const MAX_SIDE = 8000;
