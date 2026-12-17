import { z } from "zod";
import { zPath } from "../json/path.ts";

/**
 * MEDIA TRANSPORTS — the bytes half of the engine's vocabulary
 * (design: add-media-transports, D48–D57).
 *
 * Three named things, one concept each:
 *
 *   1. The DECLARED plan (authored on a def, compiled into the doc): how a
 *      request body goes on the wire (`encoding`) and which body fields carry
 *      a caller-supplied public https URL whose bytes the transport fetches
 *      (D49). Body fields are the ONLY media source the engine knows: a
 *      caller passes a public URL, the platform fetches it — v1's
 *      "public URL in" contract, and the reason a doc never carries bytes.
 *   2. The DESCRIPTOR (`{$media: {...}}`) — the ONE presentation of bytes to
 *      hooks and to run output (D52): what they are, how many, base64 while
 *      small, a link once the host offloads (D53).
 *   3. The PORTS: `ArtifactStore` (host-side bytes → url) and the relay
 *      answer `FetchedInput` a lifecycle fn reads (D55).
 */

/** Request wire encodings — a const object (D38), so the enum, the error
 *  messages and the doc all spell them identically. */
export const RequestEncoding = {
    /** The pre-media default: `application/json`. */
    JSON: "json",
    /** `multipart/form-data`: every body field a part, media sources FILE
     *  parts (elevenlabs speech-to-text, topaz image upload). */
    MULTIPART: "multipart",
    /** The whole body IS the fetched bytes (contextdev#parse). */
    BINARY: "binary",
} as const;
export type RequestEncoding =
    (typeof RequestEncoding)[keyof typeof RequestEncoding];
export const zRequestEncoding = z.enum(RequestEncoding);

/**
 * One media SOURCE: `field` names a body field whose value is a public https
 * URL. Where the fetched bytes land follows the plan's `encoding`:
 *
 *   json       → base64 at `path` (the source field is DROPPED — it is a
 *                transport directive, not a vendor field)
 *   multipart  → a FILE part named `field`
 *   binary     → the whole body
 */
export const zRequestMedia = z.strictObject({
    field: z.string().min(1),
    /** json only, REQUIRED there: where the base64 goes in the body. */
    path: zPath.optional(),
    /** The part's filename; defaults to `<field>.bin`. */
    filename: z.string().min(1).optional(),
    /** The part's (or the binary body's) content type; defaults to
     *  `application/octet-stream`. */
    contentType: z.string().min(1).optional(),
    /** NARROWS the engine cap for this file; never widens it. */
    maxBytes: z.number().int().positive().optional(),
});
export type RequestMedia = z.infer<typeof zRequestMedia>;

/** `request.body` — the declared wire encoding of the input body. */
export const zRequestBodyPlan = z.strictObject({
    encoding: zRequestEncoding,
    media: z.array(zRequestMedia).optional(),
});
export type RequestBodyPlan = z.infer<typeof zRequestBodyPlan>;

/**
 * The plan's cross-field invariants (design D49), in ONE function so the def
 * schema, the doc schema and the compiler cannot drift apart. Returns
 * `{message, path}` issues; empty means lawful. The `field ⊆ input.body`
 * check lives in the compiler (it needs the input schema).
 */
export function requestBodyPlanIssues(
    plan: RequestBodyPlan,
): Array<{ message: string; path: Array<string | number> }> {
    const issues: Array<{ message: string; path: Array<string | number> }> = [];
    const media = plan.media ?? [];
    for (const [index, source] of media.entries()) {
        const where = `request.body.media[${index}]`;
        if (plan.encoding === RequestEncoding.JSON) {
            if (source.path === undefined) {
                issues.push({
                    message: `${where}: encoding "json" requires path (where ` +
                        `the fetched bytes are inlined as base64)`,
                    path: ["media", index, "path"],
                });
            }
        } else if (source.path !== undefined) {
            issues.push({
                message: `${where}: path belongs to encoding "json" only — ` +
                    `"${plan.encoding}" carries the bytes as ` +
                    `${
                        plan.encoding === RequestEncoding.MULTIPART
                            ? "a form part"
                            : "the whole body"
                    }`,
                path: ["media", index, "path"],
            });
        }
    }
    if (plan.encoding === RequestEncoding.BINARY && media.length !== 1) {
        issues.push({
            message:
                `request.body.media: encoding "binary" takes exactly one ` +
                `source (the whole body is that file), got ${media.length}`,
            path: ["media"],
        });
    }
    const fields = media.map((source) => source.field);
    for (const field of fields) {
        if (fields.indexOf(field) !== fields.lastIndexOf(field)) {
            issues.push({
                message:
                    `request.body.media: field "${field}" is declared twice`,
                path: ["media"],
            });
        }
    }
    // Two inline destinations where one CONTAINS the other cannot both be
    // written: the outer write replaces the branch the inner one needs, and
    // the inner write would then fail mid-flight, AFTER both fetches. Refuse
    // it at declaration time instead.
    const declaredPaths = media.flatMap((source, index) =>
        source.path === undefined ? [] : [{ path: source.path, index }]
    );
    for (const [position, left] of declaredPaths.entries()) {
        for (const right of declaredPaths.slice(position + 1)) {
            if (
                isAncestorPath(left.path, right.path) ||
                isAncestorPath(right.path, left.path)
            ) {
                issues.push({
                    message: `request.body.media[${left.index}].path and ` +
                        `media[${right.index}].path overlap ` +
                        `(${left.path} / ${right.path}) — one would replace ` +
                        `the other's branch`,
                    path: ["media"],
                });
            }
        }
    }
    return issues;
}

/** Is `ancestor` the same node as `path`, or a node `path` descends from? */
function isAncestorPath(ancestor: string, path: string): boolean {
    if (ancestor === path) return true;
    if (!path.startsWith(ancestor)) return false;
    const next = path[ancestor.length];
    return next === "." || next === "[";
}

/** One `output.media` entry: a JSON path whose value is base64 media in the
 *  vendor's response (D54 — gemini video returns its MP4 inline). */
export const zOutputMedia = z.strictObject({
    path: zPath,
    contentType: z.string().min(1).optional(),
});
export type OutputMedia = z.infer<typeof zOutputMedia>;

// ---------------------------------------------------------------------------
// The descriptor — the ONE presentation of bytes (D52)
// ---------------------------------------------------------------------------

/** The engine-owned key. Dollar-prefixed: hull-safe against vendor fields. */
export const MEDIA_KEY = "$media";

export interface MediaInfo {
    contentType: string;
    /** The byte count — the billable size for per-byte/per-char vendors. */
    byteLength: number;
    /** INLINE base64, present only while `byteLength` fits
     *  `schema.media_inline_max_bytes`. */
    base64?: string;
    /** The artifact URL the host's port returned (D53). */
    url?: string;
}

/** `{$media: {...}}` — what a hook and the run output see instead of bytes. */
export type MediaDescriptor = { [MEDIA_KEY]: MediaInfo };

/** The host's artifact port (D53): bytes → a durable URL. Accepts base64
 *  because a fn's relay answer is base64 and `atob` is not a closed-term
 *  global. */
export interface ArtifactStore {
    put(bytes: Uint8Array | string, contentType: string): Promise<string>;
}

/** `utils.fetchInput`'s answer (D55) — JSON-safe by construction. */
export interface FetchedInput {
    contentType: string;
    base64: string;
    byteLength: number;
}
