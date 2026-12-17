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
    // ONE issue per repeated field — a Map, not a pairwise scan (a doc with
    // many sources must not produce a quadratic pile of the same complaint)
    const seenFields = new Map<string, number>();
    for (const source of media) {
        seenFields.set(source.field, (seenFields.get(source.field) ?? 0) + 1);
    }
    for (const [field, count] of seenFields) {
        if (count < 2) continue;
        issues.push({
            message:
                `request.body.media: field "${field}" is declared ${count} ` +
                `times — one source per body field`,
            path: ["media"],
        });
    }
    // Two destinations that cannot coexist: one CONTAINS the other (the outer
    // write replaces the branch the inner one needs) or they need DIFFERENT
    // CONTAINER TYPES at one node (`.a.b` wants an object where `.a[0]` wants
    // an array). Either way the second write would fail mid-flight, AFTER both
    // fetches, so it is refused at declaration time. ONE issue is enough to
    // fail, and it stops there — no quadratic accumulation.
    const destinations = media.flatMap((source, index) =>
        source.path === undefined ? [] : [{
            segments: pathSegments(source.path),
            path: source.path,
            index,
        }]
    );
    for (const [position, left] of destinations.entries()) {
        const clash = destinations.slice(position + 1)
            .map((right) => destinationClash(left, right))
            .find((found) => found !== undefined);
        if (clash === undefined) continue;
        issues.push({ message: clash, path: ["media"] });
        break;
    }
    return issues;
}

/** A destination path as SEGMENTS with canonical indices (`[007]` → `[7]`),
 *  so two spellings of one node compare equal — the same reading `setPath`
 *  applies when it writes. */
function pathSegments(path: string): string[] {
    const raw = path.slice(1).match(/\.[A-Za-z_][A-Za-z0-9_-]*|\[\d+\]/g) ?? [];
    return raw.map((segment) =>
        segment.startsWith("[") ? `[${Number(segment.slice(1, -1))}]` : segment
    );
}

/** Why two destinations cannot both be written, or undefined when they can. */
function destinationClash(
    left: { segments: string[]; path: string; index: number },
    right: { segments: string[]; path: string; index: number },
): string | undefined {
    const shared = Math.min(left.segments.length, right.segments.length);
    for (let depth = 0; depth < shared; depth++) {
        const a = left.segments[depth];
        const b = right.segments[depth];
        if (a === b) continue;
        const aIndex = a.startsWith("[");
        const bIndex = b.startsWith("[");
        if (aIndex === bIndex) return undefined; // sibling members / indexes
        return `request.body.media[${left.index}].path (${left.path}) and ` +
            `media[${right.index}].path (${right.path}) need different ` +
            `container types at ${
                left.segments.slice(0, depth).join("") || "$"
            }`;
    }
    return `request.body.media[${left.index}].path (${left.path}) and ` +
        `media[${right.index}].path (${right.path}) overlap — one would ` +
        `replace the other's branch`;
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
