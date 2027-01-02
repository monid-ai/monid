import {
    type EndpointDoc,
    type FnEntry,
    formatZodError,
    type Json,
    type JsonSchemaDoc,
    type RunInput,
    zRunInput,
} from "@shared/core";
import { EngineError, EngineErrorCode } from "./errors.ts";
import type {
    MediaSource,
    PreparedRequest,
    RequestPart,
} from "./interfaces/mod.ts";
import { formValue } from "./media.ts";
import { validateAgainst, validateInputAgainst } from "./validate.ts";

/** No input in a location: absent, null, or an empty object. */
function isEmptyInput(value: unknown): boolean {
    return value === undefined || value === null ||
        (typeof value === "object" && !Array.isArray(value) &&
            Object.keys(value).length === 0);
}

/**
 * Validate the caller's input: first the RunInput shape itself (the engine
 * boundary trusts no host — CLI, tests, hosted workers all pass through here),
 * then the doc's input schemas.
 */
export function validateInput(doc: EndpointDoc, rawInput: unknown): RunInput {
    const shape = zRunInput.safeParse(rawInput);
    if (!shape.success) {
        throw new EngineError(
            EngineErrorCode.INVALID_INPUT,
            `${doc.id}: input ${formatZodError(shape.error)}`,
        );
    }
    const runInput = shape.data;
    const schemas = doc.input.schema;
    // BODY: validated on a clone the engine owns, with schema DEFAULTS
    // materialized into it (design D19 addendum — schema defaults mirror
    // the vendor's own server defaults, so hooks read the same effective
    // knobs the vendor applies). The caller's object is never mutated.
    if (schemas.body) {
        const body = runInput.body !== undefined
            ? structuredClone(runInput.body)
            : null;
        const result = validateInputAgainst(schemas.body, body);
        if (!result.ok) {
            throw new EngineError(
                EngineErrorCode.INVALID_INPUT,
                `${doc.id}: input.body ${result.message}`,
            );
        }
        runInput.body = body;
    } else if (isEmptyInput(runInput.body)) {
        // no body declared: `null` or `{}` is no body at all, and is not
        // sent (a GET cannot carry one; fetch would refuse it)
        delete runInput.body;
    } else {
        // An endpoint that declares no body takes none: otherwise the
        // caller's object is sent verbatim (apollo's people/match reads
        // `reveal_phone_number` and `webhook_url` from it).
        throw new EngineError(
            EngineErrorCode.INVALID_INPUT,
            `${doc.id}: input.body is not accepted ` +
                `(the endpoint declares no body)`,
        );
    }
    // QUERY/PATH PARAMS: same defaults-materializing validation as the
    // body (design D24 — a queryParams-shaped endpoint's estimate must
    // read the SAME effective knobs the vendor applies, e.g. akta's
    // limit default). Cloned — the caller's object is never mutated.
    const checks: [
        "queryParams" | "pathParams",
        JsonSchemaDoc | undefined,
    ][] = [
        ["queryParams", schemas.queryParams],
        ["pathParams", schemas.pathParams],
    ];
    for (const [label, schema] of checks) {
        if (!schema) {
            // An endpoint that declares no query parameters takes none.
            // Otherwise a caller's keys reach the vendor unchecked, on the
            // connector's account and outside the estimate (Apify's run
            // controls, vaquill's `include=body`). Undeclared pathParams
            // need no such check: only url placeholders are substituted.
            if (
                label === "queryParams" && !isEmptyInput(runInput.queryParams)
            ) {
                throw new EngineError(
                    EngineErrorCode.INVALID_INPUT,
                    `${doc.id}: input.queryParams is not accepted ` +
                        `(the endpoint declares no query parameters)`,
                );
            }
            continue;
        }
        const value = structuredClone(runInput[label] ?? {});
        const result = validateInputAgainst(schema, value);
        if (!result.ok) {
            throw new EngineError(
                EngineErrorCode.INVALID_INPUT,
                `${doc.id}: input.${label} ${result.message}`,
            );
        }
        if (label === "queryParams") {
            runInput.queryParams = value as RunInput["queryParams"];
        } else {
            runInput.pathParams = value as RunInput["pathParams"];
        }
    }
    return runInput;
}

/** Substitute {pathParam} placeholders into the doc's compiled url — shared
 *  by the declarative pipeline (buildRequest) and the lifecycle ctx's
 *  data.request (fns receive the SUBSTITUTED url). */
export function substituteUrl(doc: EndpointDoc, input: RunInput): string {
    let url = doc.request.url;
    for (const placeholder of url.match(/\{[A-Za-z_][A-Za-z0-9_]*\}/g) ?? []) {
        const name = placeholder.slice(1, -1);
        const value = input.pathParams?.[name];
        if (value === undefined || value.length === 0) {
            throw new EngineError(
                EngineErrorCode.INVALID_INPUT,
                `${doc.id}: missing or empty pathParams.${name} for url placeholder`,
            );
        }
        // "." and ".." survive encodeURIComponent, and the URL parser
        // resolves them (`/items/../sub` → `/sub`): like an empty value,
        // they would send this endpoint's credentials to another route
        if (value === "." || value === "..") {
            throw new EngineError(
                EngineErrorCode.INVALID_INPUT,
                `${doc.id}: pathParams.${name} cannot be the dot segment ` +
                    `"${value}"`,
            );
        }
        url = url.replaceAll(placeholder, encodeURIComponent(value));
    }
    return url;
}

/**
 * Map queryParams to wire values — the MULTIMAP a query string really is
 * (shared by the declarative pipeline and utils.request/utils.http).
 *
 * A scalar is one value (`["v"]`); an ARRAY of scalars is a REPEATED key
 * (`?k=a&k=b`), which is the HTTP-native reading and the ONLY list
 * spelling the engine knows. A vendor wanting commas, brackets or a
 * JSON-encoded parameter joins/encodes in its own `input.toRequest` — the
 * spelling is a vendor fact, not an engine one. Objects, and arrays
 * holding anything but scalars, stay refused: a query string has no
 * nesting to encode them into.
 */
export function toWireQuery(
    docId: string,
    queryParams: Record<string, unknown>,
): Record<string, string[]> {
    const query: Record<string, string[]> = {};
    const scalar = (value: unknown, where: string): string => {
        if (value === null || typeof value === "object") {
            throw new EngineError(
                EngineErrorCode.INVALID_INPUT,
                `${docId}: queryParams.${where} must be a scalar or an ` +
                    `array of scalars (a query string cannot encode nesting)`,
            );
        }
        return String(value);
    };
    for (const [key, value] of Object.entries(queryParams)) {
        if (value === null || value === undefined) continue;
        if (!Array.isArray(value)) {
            query[key] = [scalar(value, key)]; // one value IS a one-list
            continue;
        }
        // an EMPTY list is "no value for this key": emit nothing. `?k=` is
        // a PRESENT, empty value to a vendor — not the same thing.
        if (value.length === 0) continue;
        query[key] = value.map((entry, index) =>
            scalar(entry, `${key}[${index}]`)
        );
    }
    return query;
}

/** A media source's URL: the body field the plan names, which MUST be a
 *  non-empty string — anything else is a caller mistake, not a vendor one. */
function mediaUrl(doc: EndpointDoc, body: Json, field: string): string {
    const value = body !== null && typeof body === "object" &&
            !Array.isArray(body)
        ? (body as Record<string, Json>)[field]
        : undefined;
    if (typeof value !== "string" || value.trim() === "") {
        throw new EngineError(
            EngineErrorCode.INVALID_INPUT,
            `${doc.id}: input.body.${field} must be a public https URL (the ` +
                `endpoint takes the file as bytes)`,
        );
    }
    return value;
}

/**
 * The doc's declared body plan, MATERIALIZED as far as it can be without IO
 * (design add-media-transports D49): an absent plan is today's JSON body, and
 * every media field is swapped for a source the TRANSPORT fetches. Pure — the
 * bytes arrive inside the transport, where all IO lives.
 */
export function buildRequestBody(
    doc: EndpointDoc,
    body: Json | undefined,
): PreparedRequest["body"] {
    const plan = doc.request.body;
    if (plan === undefined) {
        return body === undefined ? undefined : { kind: "json", value: body };
    }
    const sources = plan.media ?? [];
    if (plan.encoding === "multipart") {
        const fields = body !== null && typeof body === "object" &&
                !Array.isArray(body)
            ? body as Record<string, Json>
            : undefined;
        if (fields === undefined) {
            throw new EngineError(
                EngineErrorCode.INVALID_INPUT,
                `${doc.id}: encoding "multipart" needs an object body of form fields`,
            );
        }
        const parts: RequestPart[] = [];
        const fileOf = new Map(sources.map((source) => [source.field, source]));
        for (const [name, value] of Object.entries(fields)) {
            const source = fileOf.get(name);
            if (source === undefined) {
                parts.push({ kind: "text", name, value: formValue(value) });
                continue;
            }
            parts.push({
                kind: "file",
                name,
                filename: source.filename ?? `${name}.bin`,
                contentType: source.contentType ?? "application/octet-stream",
                source: mediaSource(mediaUrl(doc, body as Json, name), source),
            });
        }
        for (const source of sources) {
            if (!(source.field in fields)) {
                throw new EngineError(
                    EngineErrorCode.INVALID_INPUT,
                    `${doc.id}: input.body.${source.field} is a required file ` +
                        `source of the multipart body`,
                );
            }
        }
        return { kind: "multipart", parts };
    }
    if (plan.encoding === "binary") {
        const source = sources[0];
        return {
            kind: "binary",
            source: {
                ...mediaSource(
                    mediaUrl(doc, body ?? null, source.field),
                    source,
                ),
                contentType: source.contentType ?? "application/octet-stream",
            },
        };
    }
    // json: the media fields are TRANSPORT DIRECTIVES, never vendor fields —
    // they leave the body and their bytes arrive as base64 at the path
    if (sources.length === 0) {
        return body === undefined ? undefined : { kind: "json", value: body };
    }
    const fields = {
        ...(body !== null && typeof body === "object" &&
                !Array.isArray(body)
            ? body as Record<string, Json>
            : {}),
    };
    const inline = sources.map((source) => {
        const url = mediaUrl(doc, body ?? null, source.field);
        delete fields[source.field];
        return {
            path: source.path ?? "",
            source: mediaSource(url, source),
        };
    });
    return { kind: "json", value: fields, inline };
}

function mediaSource(
    url: string,
    source: { maxBytes?: number; filename?: string; contentType?: string },
): MediaSource {
    return {
        url,
        ...(source.maxBytes !== undefined ? { maxBytes: source.maxBytes } : {}),
        ...(source.filename !== undefined ? { filename: source.filename } : {}),
        ...(source.contentType !== undefined
            ? { contentType: source.contentType }
            : {}),
    };
}

/** Build the PreparedRequest: {pathParam} substitution, query mapping, JSON body. */
export function buildRequest(
    doc: EndpointDoc,
    input: RunInput,
    injectEntry: FnEntry,
): PreparedRequest {
    const url = substituteUrl(doc, input);
    const query = toWireQuery(doc.id, input.queryParams ?? {});

    return {
        method: doc.request.method,
        url,
        headers: { ...doc.request.headers },
        query,
        body: buildRequestBody(doc, input.body),
        auth: {
            inject: { ref: doc.auth.inject, entry: injectEntry },
            credentials: doc.auth.credentials,
        },
        provider: doc.provider,
        timeouts: { requestMs: doc.timeouts.requestMs },
    };
}
