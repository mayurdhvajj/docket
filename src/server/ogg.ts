import "server-only";

// Splits a long WhatsApp voice note (Opus audio in an Ogg file) into shorter files without re-encoding it.
// Sarvam's instant speech recognition takes up to 30 seconds at a time, and voice notes often run longer.

const TABLE = Array.from({ length: 256 }, (_, i) => {
  let r = i << 24;
  for (let b = 0; b < 8; b++) r = r & 0x80000000 ? (r << 1) ^ 0x04c11db7 : r << 1;
  return r >>> 0;
});
const checksum = (b: Buffer) => b.reduce((crc, byte) => ((crc << 8) ^ TABLE[((crc >>> 24) ^ byte) & 255]) >>> 0, 0);

const RATE = BigInt(48_000); // Ogg Opus always counts time in 1/48000 s

function pages(file: Buffer): Buffer[] | null {
  const out: Buffer[] = [];
  for (let at = 0; at < file.length; ) {
    if (file.length - at < 27 || file.toString("latin1", at, at + 4) !== "OggS") return null;
    const segments = file[at + 26];
    let size = 27 + segments;
    if (at + size > file.length) return null;
    for (let i = 0; i < segments; i++) size += file[at + 27 + i];
    if (at + size > file.length) return null;
    out.push(file.subarray(at, at + size));
    at += size;
  }
  return out;
}

/** Returns the file unchanged, in a list of one, when it's short or isn't Ogg Opus. */
export function splitVoice(file: Buffer, seconds = 25): Buffer[] {
  const all = pages(file);
  if (!all || all.length < 4 || !all[0].includes("OpusHead")) return [file];
  // Two header parts come first: OpusHead, then OpusTags, which may span several pages.
  let first = 2;
  while (first < all.length && all[first].readBigInt64LE(6) <= BigInt(0)) first++;
  const head = all.slice(0, first), audio = all.slice(first);
  if (!audio.length || audio.at(-1)!.readBigInt64LE(6) <= RATE * BigInt(seconds + 3)) return [file];

  const parts: { start: bigint; pages: Buffer[] }[] = [];
  let end = BigInt(0);
  for (const p of audio) {
    const time = p.readBigInt64LE(6);
    const part = parts.at(-1);
    const continued = (p[5] & 1) === 1; // starts in the middle of a packet, so it can't begin a new file
    if (!part || (!continued && time - part.start > RATE * BigInt(seconds))) parts.push({ start: end, pages: [p] });
    else part.pages.push(p);
    if (time > end) end = time;
  }
  return parts.map(({ start, pages: own }) =>
    Buffer.concat([...head, ...own].map((src, i, list) => {
      const p = Buffer.from(src);
      const time = p.readBigInt64LE(6);
      if (i >= head.length && time > BigInt(0)) p.writeBigInt64LE(time - start, 6);
      p[5] = (p[5] & ~4) | (i === list.length - 1 ? 4 : 0); // marks the last page
      p.writeUInt32LE(i, 18);
      p.writeUInt32LE(0, 22);
      p.writeUInt32LE(checksum(p), 22);
      return p;
    })),
  );
}
