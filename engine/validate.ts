import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import type { Json } from "@shared/core";

type ValidateFn = (data: unknown) => boolean;
type AjvInstance = {
    compile: (
        schema: Record<string, Json>,
    ) => ValidateFn & { errors?: unknown[] | null };
    removeSchema?: (schemaKeyRef?: unknown) => unknown;
};

// deno-lint-ignore no-explicit-any
const AjvCtor = (Ajv2020 as any).default ?? Ajv2020;
const ajv: AjvInstance = new AjvCtor({ allErrors: false, strict: false });
// deno-lint-ignore no-explicit-any
((addFormats as any).default ?? addFormats)(ajv);

// Second instance for INPUT bodies only: `useDefaults` MATERIALIZES schema
// `default` values into the (caller-cloned) body, so estimate/consolidate
// fns read the same effective knobs the vendor applies (design D19
// addendum: schema defaults mirror the ACTOR's own server defaults).
// Output validation stays default-free — settle must never mutate results.
const ajvDefaults: AjvInstance = new AjvCtor({
    allErrors: false,
    strict: false,
    useDefaults: true,
});
// deno-lint-ignore no-explicit-any
((addFormats as any).default ?? addFormats)(ajvDefaults);

type CachedValidator = ValidateFn & { errors?: unknown[] | null };
type CacheEntry = {
    validator: CachedValidator;
    schema: Record<string, Json>;
};
const MAX_STRING_CACHE_SIZE = 1024;

const compiledByRef = new WeakMap<object, CachedValidator>();
const compiledDefaultsByRef = new WeakMap<object, CachedValidator>();
const compiled = new Map<string, CacheEntry>();
const compiledDefaults = new Map<string, CacheEntry>();

function run(
    instance: AjvInstance,
    refCache: WeakMap<object, CachedValidator>,
    cache: Map<string, CacheEntry>,
    schema: Record<string, Json>,
    data: unknown,
): { ok: true } | { ok: false; message: string } {
    let validator = refCache.get(schema);
    if (!validator) {
        const key = JSON.stringify(schema);
        const hit = cache.get(key);
        if (hit) {
            validator = hit.validator;
        } else {
            validator = instance.compile(schema);
            if (cache.size >= MAX_STRING_CACHE_SIZE) {
                const oldestKey = cache.keys().next().value;
                if (oldestKey !== undefined) {
                    const evicted = cache.get(oldestKey);
                    cache.delete(oldestKey);
                    if (evicted) instance.removeSchema?.(evicted.schema);
                }
            }
            cache.set(key, { validator, schema });
        }
        refCache.set(schema, validator);
    }
    if (validator(data)) return { ok: true };
    const first = (validator.errors ?? [])[0] as
        | { instancePath?: string; message?: string }
        | undefined;
    return {
        ok: false,
        message: `${first?.instancePath ?? ""} ${
            first?.message ?? "schema mismatch"
        }`.trim(),
    };
}

/** Compile-once JSON Schema (draft 2020-12) validation keyed by schema identity. */
export function validateAgainst(
    schema: Record<string, Json>,
    data: unknown,
): { ok: true } | { ok: false; message: string } {
    return run(ajv, compiledByRef, compiled, schema, data);
}

/** Like validateAgainst, but MATERIALIZES schema defaults into `data`
 *  (mutating — callers pass a clone they own). Input-body validation only. */
export function validateInputAgainst(
    schema: Record<string, Json>,
    data: unknown,
): { ok: true } | { ok: false; message: string } {
    return run(ajvDefaults, compiledDefaultsByRef, compiledDefaults, schema, data);
}
