import {
    type ArtifactStore,
    contractConfig,
    type Json,
    MEDIA_KEY,
    type MediaInfo,
} from "@shared/core";
import { EngineError, EngineErrorCode } from "./errors.ts";

/**
 * MEDIA, in the engine (design: add-media-transports, D48–D57).
 *
 * ONE module owns the four things bytes need and JSON has no place for:
 *
 *   - the URL RELAY GUARD (D50): https only, no credentials in the URL, no
 *     private/loopback/link-local/metadata target, redirects refused;
 *   - the CAP: `schema.media_max_bytes` on every fetched file, checked on
 *     `content-length` AND on the streamed read, so a lying server cannot
 *     OOM the process (D51);
 *   - the DESCRIPTOR: `{$media: {contentType, byteLength, base64?, url?}}` —
 *     the presentation of bytes to hooks and to run output (D52), base64
 *     only while it fits `schema.media_inline_max_bytes`;
 *   - the WIRE encoders: multipart bodies and base64 (D49).
 *
 * Everything here is host-agnostic and synchronous except the two that
 * genuinely do IO (`fetchMedia` — the relay itself; `mediaDescriptor` — the
 * host's artifact port). The pipeline never calls those directly with its own
 * fetch: the TRANSPORT passes its injectable fetch in, so fixture replay sees
 * a media fetch exactly like any other call.
 */

/** The relay bound on ONE fetched file (20 MiB, v1 parity). */
export const MEDIA_MAX_BYTES = contractConfig.schema.mediaMaxBytes;
/** The bound on base64 inlined into run output (64 KiB). */
export const MEDIA_INLINE_MAX_BYTES = contractConfig.schema.mediaInlineMaxBytes;

const DEFAULT_CONTENT_TYPE = "application/octet-stream";

/** The URL relay's OWN failure modes (D50/D57). Both are NON-retriable: a
 *  retry cannot change a URL's host, and a vendor's file does not shrink. */
function rejected(label: string, reason: string): EngineError {
    return new EngineError(
        EngineErrorCode.MEDIA_URL_REJECTED,
        `${label}: media URL refused — ${reason}`,
    );
}

function tooLarge(label: string, maxBytes: number): EngineError {
    return new EngineError(
        EngineErrorCode.MEDIA_TOO_LARGE,
        `${label}: media exceeds the ${maxBytes}-byte cap`,
    );
}

/** Private / reserved IPv4 space — every range that must never be reached
 *  through a caller-supplied URL (RFC 1918, loopback, link-local incl. the
 *  cloud metadata address, CGNAT, benchmarking, multicast, reserved). */
function isReservedIpv4(host: string): boolean {
    const parts = host.split(".");
    if (parts.length !== 4) return false;
    const octets = parts.map((part) => Number(part));
    if (octets.some((octet) => !Number.isInteger(octet) || octet < 0)) {
        return false;
    }
    if (octets.some((octet) => octet > 255)) return false;
    const [a, b] = octets;
    return a === 0 || // "this network"
        a === 10 ||
        (a === 100 && b >= 64 && b <= 127) || // CGNAT
        a === 127 ||
        (a === 169 && b === 254) || // link-local: cloud metadata lives here
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 0) ||
        (a === 192 && b === 168) ||
        (a === 198 && (b === 18 || b === 19)) ||
        a >= 224; // multicast + reserved + broadcast
}

/**
 * An IPv6 literal (host without brackets) as its 8 numeric groups, or
 * undefined when it does not parse. A trailing dotted quad is folded into two
 * hex groups FIRST, so `::ffff:127.0.0.1` and `::ffff:7f00:1` — the two
 * spellings of the same address — take ONE path below.
 */
function ipv6Groups(host: string): number[] | undefined {
    let text = host.toLowerCase();
    const dotted = text.match(/:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
    if (dotted !== null) {
        const octets = dotted[1].split(".").map((part) => Number(part));
        if (
            octets.some((octet) =>
                !Number.isInteger(octet) || octet < 0 || octet > 255
            )
        ) return undefined;
        const high = ((octets[0] << 8) | octets[1]).toString(16);
        const low = ((octets[2] << 8) | octets[3]).toString(16);
        text = `${text.slice(0, -dotted[1].length)}${high}:${low}`;
    }
    const halves = text.split("::");
    if (halves.length > 2) return undefined;
    const parse = (part: string): number[] =>
        part === "" ? [] : part.split(":").map((group) => parseInt(group, 16));
    const head = parse(halves[0]);
    const tail = halves.length === 2 ? parse(halves[1]) : [];
    const groups = halves.length === 2
        ? [
            ...head,
            ...new Array(Math.max(0, 8 - head.length - tail.length)).fill(0),
            ...tail,
        ]
        : head;
    if (groups.length !== 8) return undefined;
    if (
        groups.some((group) =>
            !Number.isInteger(group) || group < 0 || group > 0xffff
        )
    ) return undefined;
    return groups;
}

/**
 * IPv6 literals: loopback, unspecified, link-local (fe80::/10 — the WHOLE
 * range, not just fe80), unique-local (fc00::/7), multicast (ff00::/8), and
 * both spellings of IPv4-mapped/compatible addresses, whose embedded IPv4 is
 * classified by the IPv4 rule. An unparseable literal is REFUSED (fail
 * closed): a guard that cannot classify an address must not wave it through.
 */
function isReservedIpv6(host: string): boolean {
    const groups = ipv6Groups(host);
    if (groups === undefined) return true;
    const [first] = groups;
    const embedded = (high: number, low: number) =>
        isReservedIpv4(`${high >> 8}.${high & 0xff}.${low >> 8}.${low & 0xff}`);
    if (groups.every((group) => group === 0)) return true; // ::
    if (
        groups.slice(0, 7).every((group) => group === 0) && groups[7] === 1
    ) return true; // ::1
    if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique-local
    if ((first & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    const tailZero = (from: number) =>
        groups.slice(from).every((group) => group === 0);
    // ::ffff:a.b.c.d (mapped) and ::a.b.c.d (the deprecated compatible form)
    if (
        groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff
    ) {
        return embedded(groups[6], groups[7]);
    }
    if (groups.slice(0, 6).every((group) => group === 0) && !tailZero(6)) {
        return embedded(groups[6], groups[7]);
    }
    return false;
}

const BLOCKED_HOST_SUFFIXES = [
    "localhost",
    "local",
    "internal",
    "home.arpa",
];

/**
 * THE guard (D50) — every media fetch passes it, whoever asks. Static by
 * design: resolving a host here and connecting later is a TOCTOU race the
 * engine cannot close, so DNS-rebinding defence belongs to the hosted Relay
 * and this guard covers the URL a caller actually typed.
 */
export function assertMediaUrl(url: string, label: string): void {
    let parsed: URL;
    try {
        parsed = new URL(url);
    } catch {
        throw rejected(label, "not an absolute URL");
    }
    if (parsed.protocol !== "https:") {
        throw rejected(label, `scheme must be https (got ${parsed.protocol})`);
    }
    if (parsed.username !== "" || parsed.password !== "") {
        throw rejected(label, "URL must not carry credentials");
    }
    const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
    if (host === "") throw rejected(label, "URL carries no host");
    if (host.startsWith("[")) {
        if (isReservedIpv6(host.slice(1, -1))) {
            throw rejected(label, "target is a reserved IPv6 address");
        }
        return;
    }
    if (isReservedIpv4(host)) {
        throw rejected(label, "target is a private or reserved address");
    }
    for (const suffix of BLOCKED_HOST_SUFFIXES) {
        if (host === suffix || host.endsWith(`.${suffix}`)) {
            throw rejected(label, `target host "${host}" is not public`);
        }
    }
}

/** `content-type` without its parameters (`audio/mpeg; charset=x`). */
export function baseContentType(value: string | null | undefined): string {
    if (!value) return DEFAULT_CONTENT_TYPE;
    const bare = value.split(";")[0].trim().toLowerCase();
    return bare === "" ? DEFAULT_CONTENT_TYPE : bare;
}

/**
 * Is this content type TEXT? The ONE class rule (D48) — the no-content-type
 * case is text, because that is what every legacy endpoint and every fixture
 * answers with, and the pre-media engine read it as text.
 */
export function isTextualContentType(
    value: string | null | undefined,
): boolean {
    if (value === null || value === undefined) return true;
    const type = baseContentType(value);
    return type === "application/json" ||
        type.endsWith("+json") ||
        type === "application/xml" ||
        type.endsWith("+xml") ||
        type === "application/x-www-form-urlencoded" ||
        type === "application/javascript" ||
        type === "application/x-ndjson" ||
        type === "application/csv" ||
        type.startsWith("text/");
}

/**
 * The safety valve on the class rule (D48): a vendor that labels a JSON body
 * `application/octet-stream` (or omits a sane type) still gets its JSON read,
 * exactly as the pre-media engine read it. Only genuinely non-UTF-8 bytes are
 * "binary", and no media file survives a strict UTF-8 decode.
 */
export function decodeJsonText(bytes: Uint8Array): string | undefined {
    let text: string;
    try {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
        return undefined;
    }
    if (text.trim() === "") return undefined;
    // ANY JSON value counts — a scalar (`0`, `true`, `null`) included, because
    // the text path this valve stands in for accepted all of them
    try {
        JSON.parse(text);
    } catch {
        return undefined;
    }
    return text;
}

/**
 * Read a response body under a cap (D51): `content-length` first (the
 * honest-server fast path), then the bytes ACTUALLY received — a server that
 * understates its length is cut off mid-stream, not after the allocation.
 */
export async function readCapped(
    response: Response,
    maxBytes: number,
    label: string,
): Promise<Uint8Array> {
    const declared = Number(response.headers.get("content-length") ?? "");
    if (Number.isFinite(declared) && declared > maxBytes) {
        // fire-and-forget: the refusal must not wait on a slow cancel
        void response.body?.cancel().catch(() => {});
        throw tooLarge(label, maxBytes);
    }
    if (response.body === null) return new Uint8Array(0);
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.length;
        if (total > maxBytes) {
            void reader.cancel().catch(() => {});
            throw tooLarge(label, maxBytes);
        }
        chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.length;
    }
    return bytes;
}

/**
 * `readCapped` for a body that may legitimately be DISCARDED instead of
 * refused: a provider-error response (D50) carries no billable payload, so an
 * oversized binary error body yields `undefined` (the stream cancelled) and
 * the vendor status survives — throwing there would replace a 400 with a
 * transport failure and lose the zero-usage error result.
 */
export async function tryReadCapped(
    response: Response,
    maxBytes: number,
    label: string,
): Promise<Uint8Array | undefined> {
    try {
        return await readCapped(response, maxBytes, label);
    } catch (error) {
        if (
            error instanceof EngineError &&
            error.code === EngineErrorCode.MEDIA_TOO_LARGE
        ) return undefined;
        throw error;
    }
}

/** A fetched media file — what the request plan and the relay both need. */
export interface FetchedMedia {
    bytes: Uint8Array;
    contentType: string;
}

/**
 * THE relay (D50/D55): fetch a caller-supplied public URL under the guard and
 * the cap. `maxBytes` NARROWS the engine cap per call, never widens it.
 * `doFetch` is the transport's own (injectable ⇒ fixture replay).
 */
export async function fetchMedia(
    doFetch: typeof fetch,
    url: string,
    label: string,
    opts: { maxBytes?: number; signal?: AbortSignal } = {},
): Promise<FetchedMedia> {
    assertMediaUrl(url, label);
    // a caller's cap NARROWS; an unusable one (NaN, 0, negative) falls back to
    // the engine cap rather than to "unbounded"
    const maxBytes =
        Number.isFinite(opts.maxBytes) && (opts.maxBytes as number) > 0
            ? Math.min(opts.maxBytes as number, MEDIA_MAX_BYTES)
            : MEDIA_MAX_BYTES;
    let response: Response;
    try {
        response = await doFetch(url, {
            method: "GET",
            redirect: "manual",
            ...(opts.signal !== undefined ? { signal: opts.signal } : {}),
        });
    } catch (error) {
        throw new EngineError(
            EngineErrorCode.EXECUTION_FAILED,
            `${label}: media fetch failed: ${error}`,
            { cause: error },
        );
    }
    // every refusal RELEASES the body first: an unread stream holds the
    // socket, and a guard that leaks connections is a denial of service
    // every refusal RELEASES the body first — without waiting for the cancel:
    // an unread stream holds the socket, but a stalled cleanup must never push
    // the refusal past its deadline
    if (response.status >= 300 && response.status < 400) {
        void response.body?.cancel().catch(() => {});
        // the Location is deliberately NOT named: it may be a signed URL
        throw rejected(label, `redirect refused (status ${response.status})`);
    }
    if (!(response.status >= 200 && response.status < 300)) {
        void response.body?.cancel().catch(() => {});
        throw rejected(label, `fetch answered ${response.status}`);
    }
    const bytes = await readCapped(response, maxBytes, label);
    return {
        bytes,
        contentType: baseContentType(response.headers.get("content-type")),
    };
}

// ---------------------------------------------------------------------------
// base64 — the ONE encoding used to carry bytes through JSON-shaped facts
// ---------------------------------------------------------------------------

export function toBase64(bytes: Uint8Array): string {
    let binary = "";
    const chunk = 0x8000; // stay under the argument-count limit
    for (let index = 0; index < bytes.length; index += chunk) {
        binary += String.fromCharCode(
            ...bytes.subarray(index, index + chunk),
        );
    }
    return btoa(binary);
}

/** Decode base64, or undefined when the value is not base64 at all (a
 *  vendor's field that turned out to be a URL, an empty string, …). */
export function decodeBase64(value: string): Uint8Array | undefined {
    try {
        const binary = atob(value);
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index++) {
            bytes[index] = binary.charCodeAt(index);
        }
        return bytes;
    } catch {
        return undefined;
    }
}

// ---------------------------------------------------------------------------
// the descriptor (D52) + the artifact port (D53)
// ---------------------------------------------------------------------------

/**
 * Present bytes as the ONE descriptor. `base64` rides along only while it fits
 * the inline cap; when the host binds an artifact port the bytes ALWAYS
 * offload (a run result is not a file host), and without a port bytes above
 * the cap fail closed — inlining 8 MiB silently is worse than saying the host
 * is unwired.
 */
export async function mediaDescriptor(
    bytes: Uint8Array,
    contentType: string,
    opts: {
        artifacts?: ArtifactStore;
        label: string;
        /** PROVIDER-ERROR path: never throw. The engine's contract is that a
         *  non-2xx settles as data with zero usage, so a body it cannot
         *  present falls back to its size and type (no base64, no url). */
        bestEffort?: boolean;
        /** The settlement bound on `artifacts.put` (D53) — a host port must
         *  not hold a run open past its own deadline. */
        timeoutMs?: number;
    },
): Promise<Json> {
    const info: MediaInfo = {
        contentType: baseContentType(contentType),
        byteLength: bytes.length,
    };
    if (bytes.length <= MEDIA_INLINE_MAX_BYTES) {
        info.base64 = toBase64(bytes);
    }
    if (opts.artifacts !== undefined) {
        try {
            const url = await withTimeout(
                opts.artifacts.put(bytes, info.contentType),
                opts.timeoutMs,
                () =>
                    new EngineError(
                        EngineErrorCode.EXECUTION_FAILED,
                        `${opts.label}: the artifact port did not settle within ` +
                            `${opts.timeoutMs}ms`,
                    ),
            );
            // a port that answers with nothing has NOT stored the bytes: a
            // descriptor with neither inline base64 nor a link would be a
            // silent black hole, so an empty URL is a failed offload
            if (typeof url !== "string" || url.trim() === "") {
                throw new EngineError(
                    EngineErrorCode.ARTIFACTS_UNAVAILABLE,
                    `${opts.label}: the artifact port returned no URL`,
                );
            }
            info.url = url;
        } catch (error) {
            if (opts.bestEffort === true) {
                return { [MEDIA_KEY]: info } as unknown as Json;
            }
            // an EngineError the port (or the deadline) raised travels with
            // ITS code — a RETRIABLE timeout must not be relabelled as a host
            // wiring gap
            if (error instanceof EngineError) throw error;
            throw new EngineError(
                EngineErrorCode.ARTIFACTS_UNAVAILABLE,
                `${opts.label}: the artifact port failed to store ` +
                    `${bytes.length} bytes: ${error}`,
                { cause: error },
            );
        }
    } else if (info.base64 === undefined) {
        if (opts.bestEffort === true) {
            return { [MEDIA_KEY]: info } as unknown as Json;
        }
        throw new EngineError(
            EngineErrorCode.ARTIFACTS_UNAVAILABLE,
            `${opts.label}: ${bytes.length} bytes exceed the ` +
                `${MEDIA_INLINE_MAX_BYTES}-byte inline cap and the host binds ` +
                `no artifact port — bind EngineCtx.artifacts to offload outputs`,
        );
    }
    // the descriptor IS plain JSON by construction (strings + numbers), which
    // is the whole point: it crosses every boundary a Json crosses (D52)
    return { [MEDIA_KEY]: info } as unknown as Json;
}

/** Settle a host-port promise within a bound; the timer is always cleared. */
async function withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number | undefined,
    onTimeout: () => Error,
): Promise<T> {
    if (timeoutMs === undefined || !(timeoutMs > 0)) return await promise;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            promise,
            new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(onTimeout()), timeoutMs);
            }),
        ]);
    } finally {
        if (timer !== undefined) clearTimeout(timer);
    }
}

/** A ready-to-send multipart part (the transport resolves file sources to
 *  bytes before encoding; nothing here fetches). */
export type WirePart =
    | { kind: "text"; name: string; value: string }
    | {
        kind: "file";
        name: string;
        filename: string;
        contentType: string;
        bytes: Uint8Array;
    };

function headerSafe(value: string): string {
    return value.replace(/[\r\n"]/g, "_");
}

/** A random boundary — wire bytes, never doc content, so non-determinism is
 *  free here (and a fixed boundary in a compiled doc would be a hazard). */
export function newBoundary(): string {
    return `monid-${crypto.randomUUID().replaceAll("-", "")}`;
}

/** RFC 7578 encoding: parts in the given order, CRLF line endings. */
export function encodeMultipart(
    parts: readonly WirePart[],
    boundary: string,
): Uint8Array {
    const encoder = new TextEncoder();
    const chunks: Uint8Array[] = [];
    for (const part of parts) {
        const disposition = part.kind === "file"
            ? `Content-Disposition: form-data; name="${
                headerSafe(part.name)
            }";` +
                ` filename="${headerSafe(part.filename)}"\r\n` +
                `Content-Type: ${part.contentType}\r\n`
            : `Content-Disposition: form-data; name="${
                headerSafe(part.name)
            }"\r\n`;
        chunks.push(
            encoder.encode(`--${boundary}\r\n${disposition}\r\n`),
            part.kind === "file" ? part.bytes : encoder.encode(part.value),
            encoder.encode("\r\n"),
        );
    }
    chunks.push(encoder.encode(`--${boundary}--\r\n`));
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const body = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
        body.set(chunk, offset);
        offset += chunk.length;
    }
    return body;
}

/** A form value's wire spelling: scalars as text, containers as JSON (a form
 *  field is flat — a vendor wanting another spelling joins in toRequest). */
export function formValue(value: Json): string {
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") {
        return String(value);
    }
    if (value === null) return "";
    return JSON.stringify(value);
}
