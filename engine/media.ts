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

/** IPv6 literals (host without brackets): loopback, unspecified, unique-local,
 *  link-local, and IPv4-mapped forms delegate to the IPv4 check. */
function isReservedIpv6(host: string): boolean {
    const normalized = host.toLowerCase();
    if (normalized === "::" || normalized === "::1") return true;
    const first = normalized.split(":")[0];
    if (first === "fe80" || /^f[cd][0-9a-f]{2}$/.test(first)) return true;
    const mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isReservedIpv4(mapped[1]);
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
    const first = text.trim()[0];
    if (first !== "{" && first !== "[" && first !== '"') return undefined;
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
            await reader.cancel().catch(() => {});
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
    opts: { maxBytes?: number } = {},
): Promise<FetchedMedia> {
    assertMediaUrl(url, label);
    const maxBytes = opts.maxBytes === undefined
        ? MEDIA_MAX_BYTES
        : Math.min(opts.maxBytes, MEDIA_MAX_BYTES);
    let response: Response;
    try {
        response = await doFetch(url, { method: "GET", redirect: "manual" });
    } catch (error) {
        throw new EngineError(
            EngineErrorCode.EXECUTION_FAILED,
            `${label}: media fetch failed: ${error}`,
            { cause: error },
        );
    }
    if (response.status >= 300 && response.status < 400) {
        // the Location is deliberately NOT named: it may be a signed URL
        throw rejected(label, `redirect refused (status ${response.status})`);
    }
    if (!(response.status >= 200 && response.status < 300)) {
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
    opts: { artifacts?: ArtifactStore; label: string },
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
            info.url = await opts.artifacts.put(bytes, info.contentType);
        } catch (error) {
            throw new EngineError(
                EngineErrorCode.ARTIFACTS_UNAVAILABLE,
                `${opts.label}: the artifact port failed to store ` +
                    `${bytes.length} bytes: ${error}`,
                { cause: error },
            );
        }
    } else if (info.base64 === undefined) {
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
