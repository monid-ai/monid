/**
 * Audio for the function-voice tests, built in memory so no recording is
 * committed: WAV files of silence with a real header (and the padding
 * chunks some recorders write before `data`), raw PCM, and the head of an
 * M4A. Base64, as the endpoints take it.
 */

const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));
const u16 = (n: number) => [n & 255, (n >> 8) & 255];
const u32 = (n: number) => [
    n & 255,
    (n >> 8) & 255,
    (n >> 16) & 255,
    (n >>> 24) & 255,
];

export function base64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(binary);
}

/** A 16-bit PCM WAV of `seconds` of silence. `padding` puts a JUNK
 *  chunk of that many bytes between `fmt ` and `data`. */
export function wav(
    seconds: number,
    { rate = 16000, channels = 1, padding = 0 } = {},
): string {
    const byteRate = rate * channels * 2;
    const length = Math.round(seconds * byteRate);
    const junk = padding ? [...ascii("JUNK"), ...u32(padding)] : [];
    const head = [
        ...ascii("RIFF"),
        ...u32(36 + junk.length + padding + length),
        ...ascii("WAVE"),
        ...ascii("fmt "),
        ...u32(16),
        ...u16(1),
        ...u16(channels),
        ...u32(rate),
        ...u32(byteRate),
        ...u16(channels * 2),
        ...u16(16),
        ...junk,
    ];
    const bytes = new Uint8Array(head.length + padding + 8 + length);
    bytes.set(head, 0);
    bytes.set([...ascii("data"), ...u32(length)], head.length + padding);
    return base64(bytes);
}

/** Raw 16-bit mono PCM of `seconds` at `rate`. */
export function pcm(seconds: number, rate = 16000): string {
    return base64(new Uint8Array(Math.round(seconds * rate) * 2));
}

/** The head of an M4A: its length is in a box that may sit at the end. */
export function m4a(): string {
    const bytes = new Uint8Array(4096);
    bytes.set([...u32(0x18).reverse(), ...ascii("ftypM4A ")], 0);
    return base64(bytes);
}
