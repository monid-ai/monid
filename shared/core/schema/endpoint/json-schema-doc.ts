import { z } from "zod";
import { zJson } from "../json/type.ts";

/** Compiled JSON Schema (dialect pinned in config.yml) — opaque record here,
 *  ajv-validated by the engine at run time. */
export const zJsonSchemaDoc = z.record(z.string(), zJson);
export type JsonSchemaDoc = z.infer<typeof zJsonSchemaDoc>;

const COMPOSED = ["allOf", "anyOf", "oneOf"] as const;

/**
 * Every property name this schema can PERMIT, following the composition
 * keywords a compiled body schema uses (zod emits `anyOf` for unions and
 * `allOf` for intersections). A field is declared when SOME permitted shape
 * declares it — the union rule the media plan needs, since a media source
 * names a body field and the caller's body may take any permitted shape.
 */
export function declaredPropertyNames(
    schema: JsonSchemaDoc | undefined,
    into: Set<string> = new Set<string>(),
): Set<string> {
    if (schema === undefined) return into;
    const properties = schema.properties;
    if (
        properties !== null && typeof properties === "object" &&
        !Array.isArray(properties)
    ) {
        for (const key of Object.keys(properties)) into.add(key);
    }
    for (const keyword of COMPOSED) {
        const branches = schema[keyword];
        if (!Array.isArray(branches)) continue;
        for (const branch of branches) {
            if (
                branch !== null && typeof branch === "object" &&
                !Array.isArray(branch)
            ) declaredPropertyNames(branch as JsonSchemaDoc, into);
        }
    }
    return into;
}
