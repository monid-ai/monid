import { z } from "zod";
import type { Json } from "./type.ts";

/**
 * Restricted JSONPath — the RFC 9535-compatible subset we support:
 * `$` root, dot member access (`.name`), and non-negative numeric indexes (`[0]`).
 * No wildcards, filters, slices, or recursive descent.
 */
export const PATH_PATTERN = /^\$(\.[A-Za-z_][A-Za-z0-9_-]*(\[\d+\])*)*$/;

export const zPath = z.string().regex(
    PATH_PATTERN,
    "path must match the restricted JSONPath subset: $.a.b[0] (dot member + numeric index only)",
);

/** Envelope paths (usage.capture) must be rooted at $.input or $.output. */
export const zEnvelopePath = zPath.refine(
    (path) => /^\$\.(input|output)([.[]|$)/.test(path),
    { message: "envelope paths must start with $.input or $.output" },
);

/**
 * Evaluate a restricted path against a value. Returns undefined on any miss.
 * Shared by `J` (engine) and capture evaluation.
 */ export function getPath(
    value: Json | undefined,
    path: string,
): Json | undefined {
    if (!PATH_PATTERN.test(path)) return undefined;
    let current: Json | undefined = value;
    const segments =
        path.slice(1).match(/\.[A-Za-z_][A-Za-z0-9_-]*|\[\d+\]/g) ?? [];
    for (const segment of segments) {
        if (current === null || current === undefined) return undefined;
        if (segment.startsWith("[")) {
            if (!Array.isArray(current)) return undefined;
            const index = Number(segment.slice(1, -1));
            if (!Object.hasOwn(current, index)) return undefined;
            current = current[index];
        } else {
            if (typeof current !== "object" || Array.isArray(current)) {
                return undefined;
            }
            const key = segment.slice(1);
            if (!Object.hasOwn(current, key)) return undefined;
            current = (current as Record<string, Json>)[key];
        }
    }
    return current;
}

/**
 * Define an OWN, ENUMERABLE data property. Plain assignment would treat a
 * `__proto__` member as the prototype slot — a JSON member is data, never a
 * prototype, and JSON.parse/stringify must round-trip it.
 */
function assign(
    record: Record<string, Json>,
    key: string,
    value: Json,
): void {
    Object.defineProperty(record, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
    });
}

/**
 * Write a value at a restricted path, COPY-ON-WRITE along the walk (the
 * caller's value is never mutated). Missing OBJECT members are created —
 * a declared destination inside a vendor's nested body need not pre-exist.
 * Returns undefined when the path cannot exist in this value: an array index
 * out of range, or a container of the wrong shape (an array where the path
 * wants a member, a member where it wants an index).
 *
 * The write half of the engine's media inlining (design add-media-transports
 * D49/D54): base64 fetched from a caller URL lands at a declared path.
 */
export function setPath(
    value: Json,
    path: string,
    next: Json,
): Json | undefined {
    if (!PATH_PATTERN.test(path)) return undefined;
    const segments =
        path.slice(1).match(/\.[A-Za-z_][A-Za-z0-9_-]*|\[\d+\]/g) ?? [];
    if (segments.length === 0) return next;
    const walk = (
        current: Json | undefined,
        depth: number,
    ): Json | undefined => {
        const segment = segments[depth];
        const last = depth === segments.length - 1;
        if (segment.startsWith("[")) {
            const index = Number(segment.slice(1, -1));
            const list = Array.isArray(current) ? [...current] : undefined;
            if (list === undefined || index >= list.length) return undefined;
            if (last) {
                list[index] = next;
                return list;
            }
            const written = walk(list[index], depth + 1);
            if (written === undefined) return undefined;
            list[index] = written;
            return list;
        }
        if (current !== undefined && Array.isArray(current)) return undefined;
        // a PRESENT non-object member is a real value, not an empty slot:
        // replacing it would silently discard what the caller (or vendor)
        // sent. Only a MISSING member is created.
        if (
            current !== undefined &&
            (current === null || typeof current !== "object")
        ) return undefined;
        const record = current === undefined
            ? {}
            : { ...current as Record<string, Json> };
        if (last) {
            assign(record, segment.slice(1), next);
            return record;
        }
        const key = segment.slice(1);
        // OWN members only: an inherited name (`toString`) is not a JSON member
        const written = walk(
            Object.hasOwn(record, key) ? record[key] : undefined,
            depth + 1,
        );
        if (written === undefined) return undefined;
        assign(record, key, written);
        return record;
    };
    return walk(value, 0);
}
