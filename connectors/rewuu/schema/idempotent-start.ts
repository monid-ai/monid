import type {
    HookLogger,
    LifecycleOutcome,
    LifecycleStartData,
    LifecycleUtils,
} from "@shared/core";

/**
 * The start of the two POSTs, authored once so both docs intern ONE fn
 * table entry: send the compiled request with a UUID derived from the run's
 * own id as `Idempotency-Key`.
 *
 * WHY: Rewuu's `POST /events` REQUIRES an Idempotency-Key (1 to 128 visible
 * ASCII characters, no commas or spaces), and `POST /forms` accepts one
 * only as a UUID, so a retry with the same key and settings returns the form
 * it already made. A declarative request cannot carry a caller-supplied
 * header, and a static one would make every run look like a retry of the
 * first. The engine hands each run an identity in `data.run.runId`; a host
 * may supply any non-empty string, including one with spaces.
 *
 * The key is `UUIDv5(namespace, runId)` as RFC 9562 defines it (SHA-1 over
 * the namespace's 16 bytes and the run id's UTF-8 bytes, with the version
 * and variant bits set). It is therefore deterministic: the same host run
 * identity yields the same key on every attempt, and two runs yield
 * different keys. UUIDv5 of the DNS namespace is public and fixed
 * (6ba7b810-9dad-11d1-80b4-00c04fd430c8), so no private salt is needed and
 * the output is a run-independent, vendor-valid UUID.
 *
 * WHY SHA-1 IS INLINE: a hook fn is a closed term — it may use only its
 * parameters and a small whitelist of pure globals, with no imports or
 * captures. `crypto` is not on that whitelist, so the 80-round SHA-1 of
 * RFC 3174 is spelled out here. It is the only algorithm UUIDv5 permits.
 *
 * The request itself is the doc's compiled `request` (method, URL, body and
 * static headers); auth is injected at egress for the same origin, as for
 * every lifecycle call.
 */
export const startWithIdempotencyKey = async (
    { data, utils }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const namespace = [
        0x6b,
        0xa7,
        0xb8,
        0x10,
        0x9d,
        0xad,
        0x11,
        0xd1,
        0x80,
        0xb4,
        0x00,
        0xc0,
        0x4f,
        0xd4,
        0x30,
        0xc8,
    ];
    const utf8 = (text: string): number[] => {
        const out: number[] = [];
        for (const char of text) {
            const point = char.codePointAt(0) ?? 0;
            if (point < 0x80) {
                out.push(point);
            } else if (point < 0x800) {
                out.push(
                    0xc0 | (point >> 6),
                    0x80 | (point & 0x3f),
                );
            } else if (point < 0x10000) {
                out.push(
                    0xe0 | (point >> 12),
                    0x80 | ((point >> 6) & 0x3f),
                    0x80 | (point & 0x3f),
                );
            } else {
                out.push(
                    0xf0 | (point >> 18),
                    0x80 | ((point >> 12) & 0x3f),
                    0x80 | ((point >> 6) & 0x3f),
                    0x80 | (point & 0x3f),
                );
            }
        }
        return out;
    };
    const sha1 = (message: number[]): number[] => {
        const bytes = message.slice();
        const bitLength = bytes.length * 8;
        bytes.push(0x80);
        while (bytes.length % 64 !== 56) bytes.push(0);
        const high = Math.floor(bitLength / 0x100000000);
        const low = bitLength >>> 0;
        bytes.push(
            (high >>> 24) & 0xff,
            (high >>> 16) & 0xff,
            (high >>> 8) & 0xff,
            high & 0xff,
            (low >>> 24) & 0xff,
            (low >>> 16) & 0xff,
            (low >>> 8) & 0xff,
            low & 0xff,
        );
        const state = [
            0x67452301,
            0xefcdab89,
            0x98badcfe,
            0x10325476,
            0xc3d2e1f0,
        ];
        for (let offset = 0; offset < bytes.length; offset += 64) {
            const words: number[] = [];
            for (let i = 0; i < 16; i++) {
                words[i] = (bytes[offset + i * 4] << 24) |
                    (bytes[offset + i * 4 + 1] << 16) |
                    (bytes[offset + i * 4 + 2] << 8) |
                    bytes[offset + i * 4 + 3];
            }
            for (let i = 16; i < 80; i++) {
                const word = words[i - 3] ^ words[i - 8] ^
                    words[i - 14] ^ words[i - 16];
                words[i] = (word << 1) | (word >>> 31);
            }
            let a = state[0];
            let b = state[1];
            let c = state[2];
            let d = state[3];
            let e = state[4];
            for (let i = 0; i < 80; i++) {
                let f = 0;
                let k = 0;
                if (i < 20) {
                    f = (b & c) | (~b & d);
                    k = 0x5a827999;
                } else if (i < 40) {
                    f = b ^ c ^ d;
                    k = 0x6ed9eba1;
                } else if (i < 60) {
                    f = (b & c) | (b & d) | (c & d);
                    k = 0x8f1bbcdc;
                } else {
                    f = b ^ c ^ d;
                    k = 0xca62c1d6;
                }
                const next = (((a << 5) | (a >>> 27)) + f + e + k +
                    words[i]) >>> 0;
                e = d;
                d = c;
                c = ((b << 30) | (b >>> 2)) >>> 0;
                b = a;
                a = next;
            }
            state[0] = (state[0] + a) >>> 0;
            state[1] = (state[1] + b) >>> 0;
            state[2] = (state[2] + c) >>> 0;
            state[3] = (state[3] + d) >>> 0;
            state[4] = (state[4] + e) >>> 0;
        }
        const digest: number[] = [];
        for (const word of state) {
            digest.push(
                (word >>> 24) & 0xff,
                (word >>> 16) & 0xff,
                (word >>> 8) & 0xff,
                word & 0xff,
            );
        }
        return digest;
    };
    const bytes = sha1([...namespace, ...utf8(data.run.runId)]).slice(0, 16);
    bytes[6] = (bytes[6] & 0x0f) | 0x50;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = bytes.map((byte) => byte.toString(16).padStart(2, "0"));
    const key = `${hex.slice(0, 4).join("")}-${hex.slice(4, 6).join("")}-` +
        `${hex.slice(6, 8).join("")}-${hex.slice(8, 10).join("")}-` +
        `${hex.slice(10, 16).join("")}`;
    const res = await utils.request({
        headers: { "Idempotency-Key": key },
    });
    return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
};
