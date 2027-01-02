import { type Json, setPath } from "@shared/core";
import { applyAuth, credentialEnvVarsFor, credentialFieldsOf } from "./auth.ts";
import { EngineError, EngineErrorCode } from "./errors.ts";
import type {
    ParamsResolver,
    PreparedRequest,
    RequestBody,
    Transport,
    TransportMedia,
    TransportResponse,
} from "./interfaces/mod.ts";
import {
    baseContentType,
    decodeJsonText,
    encodeMultipart,
    fetchMedia,
    isTextualContentType,
    MEDIA_MAX_BYTES,
    newBoundary,
    readCapped,
    toBase64,
    tryReadCapped,
    type WirePart,
} from "./media.ts";

/**
 * Sniffing decode — the universal body rule (no per-endpoint flag): JSON if
 * it parses, else the COMPLETE raw body as a faithful string (a string IS
 * Json). Shared by the pipeline and utils.http; vendor error pages are
 * already flagged by the HTTP status (isProviderError / the fn's choice).
 */
export function sniffDecode(response: TransportResponse): Json {
    const text = response.body;
    if (text.trim() === "") return null;
    try {
        return JSON.parse(text) as Json;
    } catch {
        return text;
    }
}

/**
 * The default resolver, ONE convention: read `<NAME>_CREDENTIALS_<FIELD>`
 * for every field the doc's credential shape declares (plus the single
 * `<NAME>_API_KEY` alias for a field named `apiKey`). `fields` comes from
 * the doc — a caller that omits it gets the `{apiKey}` default shape.
 *
 * A variable that is SET BUT EMPTY is reported as the empty string, not
 * skipped: the credential schema's own `.min(1)` then rejects it as
 * MISSING_CREDENTIAL naming the variable. Blanking the canonical name is a
 * configuration error, never a silent fall-through to the alias.
 *
 * The resolver only READS; the injector validates the result against the
 * doc's credentials schema.
 */
export const envParamsResolver: ParamsResolver = (provider, fields) => {
    const params: Record<string, string> = {};
    for (const field of fields ?? ["apiKey"]) {
        const value = resolveCredentialEnv(provider, field);
        if (value !== undefined) params[field] = value;
    }
    return Promise.resolve(params);
};

/**
 * THE precedence rule, in ONE place: the first variable that is DEFINED wins,
 * whatever its value. A set-but-EMPTY canonical name therefore SHADOWS the
 * alias and is returned as `""` rather than skipped — blanking it is a
 * configuration error, and the credential schema's own `.min(1)` rejects it
 * by name. Falling through to the alias would hide a broken deployment.
 *
 * Every reader of the convention resolves through here — the params resolver,
 * the live-test gate, and the drift suites — so the three can never disagree
 * about which variable supplies a field. They did once: the gate treated an
 * empty canonical as absent and opened onto a run that was then guaranteed to
 * fail MISSING_CREDENTIAL, so a live test ran and failed instead of skipping.
 */
export function resolveCredentialEnv(
    provider: string,
    field: string,
): string | undefined {
    for (const name of credentialEnvVarsFor(provider, field)) {
        const value = Deno.env.get(name);
        if (value !== undefined) return value;
    }
    return undefined;
}

/** Live-test gate: does every declared credential field resolve to a
 *  NON-EMPTY value? Same precedence as the resolver (above), so the gate
 *  never opens onto a run the resolver would reject. `fields` defaults to
 *  the `{apiKey}` shape. */
export function envCredentialsPresent(
    provider: string,
    fields?: readonly string[],
): boolean {
    const wanted = fields ?? ["apiKey"];
    return wanted.length > 0 &&
        wanted.every((field) => {
            const value = resolveCredentialEnv(provider, field);
            return value !== undefined && value !== "";
        });
}

/**
 * OSS / local / tests: inject credentials HERE, then fetch.
 * `fetch` is injectable → fixture replay. Resolved values never logged.
 */
export function directTransport(opts: {
    params?: ParamsResolver;
    fetch?: typeof fetch;
} = {}): Transport {
    const resolveParams = opts.params ?? envParamsResolver;
    const doFetch = opts.fetch ?? fetch;
    return {
        async execute(req: PreparedRequest): Promise<TransportResponse> {
            // The auth fn sees a JSON body and nothing else (design D49): a
            // multipart form or a binary upload has no JSON document for an
            // inject fn to patch, and the media sources are transport
            // directives rather than vendor fields.
            const jsonBody = req.body?.kind === "json"
                ? req.body.value
                : undefined;
            // No auth block ⇒ the request egresses BARE (same-origin
            // credential rule, design D16) — credentials are never even
            // resolved for it.
            const authed = req.auth
                ? await applyAuth(
                    { ...req, body: jsonBody, auth: req.auth },
                    // the DOC states which credential fields exist; the
                    // resolver reads exactly those variables and no others
                    await resolveParams(
                        req.provider,
                        credentialFieldsOf(req.auth.credentials),
                    ),
                )
                : {
                    url: req.url,
                    headers: { ...req.headers },
                    query: { ...req.query },
                    ...(jsonBody !== undefined ? { body: jsonBody } : {}),
                };

            const url = new URL(authed.url);
            for (const [key, values] of Object.entries(authed.query)) {
                // append (never set) once per value — several values under
                // one key IS the repeated-parameter spelling, and ORDER is
                // the caller's
                for (const value of values) url.searchParams.append(key, value);
            }

            const label =
                `${req.provider} ${req.method} ${url.origin}${url.pathname}`;
            // ONE deadline covers the WHOLE exchange — materializing the body
            // included (D49/D51): a stalled media server used to sit outside
            // every timer, holding the run open past timeouts.requestMs.
            const controller = new AbortController();
            const timer = setTimeout(
                () => controller.abort(),
                req.timeouts.requestMs,
            );
            try {
                // the WIRE body: the transport materializes the plan (a media
                // fetch is IO, so it happens here and nowhere else — D49)
                const wire = await materializeBody(
                    doFetch,
                    req.body,
                    authed.body,
                    label,
                    controller.signal,
                );
                // THE precedence rule for content-type, in one place: a type
                // the DOC declared wins (it is a vendor fact — a
                // `application/vnd.*+json` body must not be relabelled), EXCEPT
                // for a generated multipart body, whose boundary is minted
                // here and cannot be declared (D49).
                const headers = { ...authed.headers };
                const declaredContentType = Object.keys(headers).some((key) =>
                    key.toLowerCase() === "content-type"
                );
                if (wire.contentType !== undefined) {
                    if (wire.contentType.startsWith("multipart/")) {
                        for (const key of Object.keys(headers)) {
                            if (key.toLowerCase() === "content-type") {
                                delete headers[key];
                            }
                        }
                        headers["content-type"] = wire.contentType;
                    } else if (!declaredContentType) {
                        headers["content-type"] = wire.contentType;
                    }
                }
                const response = await doFetch(url.toString(), {
                    method: req.method,
                    headers,
                    body: wire.body,
                    signal: controller.signal,
                    redirect: "manual",
                });
                const contentType = response.headers.get("content-type") ??
                    undefined;
                // CLASS rule (D48): text is read as text — byte-for-byte the
                // pre-media behaviour, no content type included; anything else
                // is bytes under the cap (D51), never re-decoded as a string.
                if (isTextualContentType(contentType)) {
                    const body = await response.text();
                    return {
                        status: response.status,
                        body,
                        ...(contentType !== undefined ? { contentType } : {}),
                        headers: Object.fromEntries(response.headers),
                    };
                }
                const isProviderError = !(
                    response.status >= 200 && response.status < 300
                );
                // a non-2xx settles as DATA with zero usage (the engine's
                // contract), so a binary ERROR body that cannot be read AT ALL
                // — over the cap, or a broken stream — is dropped rather than
                // turned into a transport failure that loses the vendor's
                // status. A 2xx read failure stays a failure.
                let bytes: Uint8Array | undefined;
                if (isProviderError) {
                    bytes = await tryReadCapped(
                        response,
                        MEDIA_MAX_BYTES,
                        label,
                    ).catch(() => undefined);
                } else {
                    bytes = await readCapped(response, MEDIA_MAX_BYTES, label);
                }
                if (bytes === undefined) {
                    return {
                        status: response.status,
                        body: "",
                        ...(contentType !== undefined ? { contentType } : {}),
                        headers: Object.fromEntries(response.headers),
                    };
                }
                // ...unless the "binary" answer IS JSON, mislabeled: a
                // vendor that serves JSON as octet-stream keeps working
                // (D48's valve — media never survives a strict UTF-8 decode)
                const text = decodeJsonText(bytes);
                if (text !== undefined) {
                    return {
                        status: response.status,
                        body: text,
                        ...(contentType !== undefined ? { contentType } : {}),
                        headers: Object.fromEntries(response.headers),
                    };
                }
                return {
                    status: response.status,
                    body: "",
                    bytes,
                    ...(contentType !== undefined ? { contentType } : {}),
                    headers: Object.fromEntries(response.headers),
                };
            } catch (error) {
                if (error instanceof EngineError) throw error;
                throw new EngineError(
                    EngineErrorCode.EXECUTION_FAILED,
                    `transport failure calling ${req.provider}: ${error}`,
                    { cause: error },
                );
            } finally {
                clearTimeout(timer);
            }
        },
        relay(url: string, relayOpts?: { maxBytes?: number }): Promise<
            TransportMedia
        > {
            return relayMedia(
                doFetch,
                url,
                `relay: ${providerOf(url)}`,
                relayOpts,
            );
        },
    };
}

/** The host part of a URL, for error labels — never the query string (it may
 *  carry a caller's PII or a vendor's signed token). */
function providerOf(url: string): string {
    try {
        const parsed = new URL(url);
        return `${parsed.origin}${parsed.pathname}`;
    } catch {
        return "url";
    }
}

/** `directTransport`'s relay half: the same guard + cap a request-side media
 *  source passes, reported as the port's TransportMedia shape. */
async function relayMedia(
    doFetch: typeof fetch,
    url: string,
    label: string,
    opts: { maxBytes?: number; signal?: AbortSignal } = {},
): Promise<TransportMedia> {
    const media = await fetchMedia(doFetch, url, label, opts);
    return {
        bytes: media.bytes,
        contentType: media.contentType,
        status: 200,
    };
}

/**
 * Turn the declared body into wire bytes (D49): JSON (with any fetched media
 * inlined as base64 at its declared path), multipart (file parts fetched), or
 * one binary upload. `jsonBody` is what the auth fn RETURNED — the injector
 * owns the final JSON body, exactly as before.
 */
async function materializeBody(
    doFetch: typeof fetch,
    plan: RequestBody | undefined,
    body: Json | undefined,
    label: string,
    signal: AbortSignal,
): Promise<{ body: BodyInit | undefined; contentType?: string }> {
    const signalOpt = { signal };
    if (plan === undefined) {
        return body === undefined ? { body: undefined } : {
            body: JSON.stringify(body),
            contentType: "application/json",
        };
    }
    if (plan.kind === "multipart") {
        const parts: WirePart[] = [];
        for (const part of plan.parts) {
            if (part.kind === "text") {
                parts.push(part);
                continue;
            }
            const media = await fetchMedia(
                doFetch,
                part.source.url,
                label,
                {
                    ...(part.source.maxBytes === undefined
                        ? {}
                        : { maxBytes: part.source.maxBytes }),
                    ...signalOpt,
                },
            );
            parts.push({
                kind: "file",
                name: part.name,
                filename: part.filename,
                contentType: media.contentType === "application/octet-stream"
                    ? part.contentType
                    : media.contentType,
                bytes: media.bytes,
            });
        }
        const boundary = newBoundary();
        const encoded = encodeMultipart(parts, boundary);
        return {
            // a Uint8Array IS a legal fetch body (the DOM BodyInit type is
            // narrower than the platform's)
            body: encoded as unknown as BodyInit,
            contentType: `multipart/form-data; boundary=${boundary}`,
        };
    }
    if (plan.kind === "binary") {
        const media = await fetchMedia(
            doFetch,
            plan.source.url,
            label,
            {
                ...(plan.source.maxBytes === undefined
                    ? {}
                    : { maxBytes: plan.source.maxBytes }),
                ...signalOpt,
            },
        );
        return {
            body: media.bytes as unknown as BodyInit,
            contentType: plan.source.contentType ??
                baseContentType(media.contentType),
        };
    }
    // the AUTH FINAL BODY is the wire body: an injector that rewrote it (or
    // removed it outright) must be honoured, exactly as before this change
    let value = body;
    // PREFLIGHT every destination on a throwaway copy BEFORE the first fetch:
    // a body that cannot take the bytes is the caller's mistake, and it must
    // not cost a download (or leave a half-inlined body behind)
    if (value !== undefined && value !== null) {
        let probe: Json = value;
        for (const inline of plan.inline ?? []) {
            const written = setPath(probe, inline.path, "");
            if (written === undefined) {
                throw new EngineError(
                    EngineErrorCode.INVALID_INPUT,
                    `${label}: cannot inline the fetched bytes at ${inline.path} ` +
                        `— the body has no such path`,
                );
            }
            probe = written;
        }
    }
    for (const inline of plan.inline ?? []) {
        if (value === undefined || value === null) break;
        const media = await fetchMedia(
            doFetch,
            inline.source.url,
            label,
            {
                ...(inline.source.maxBytes === undefined
                    ? {}
                    : { maxBytes: inline.source.maxBytes }),
                ...signalOpt,
            },
        );
        const written = setPath(value, inline.path, toBase64(media.bytes));
        if (written === undefined) {
            throw new EngineError(
                EngineErrorCode.INVALID_INPUT,
                `${label}: cannot inline the fetched bytes at ${inline.path} ` +
                    `— the body has no such path`,
            );
        }
        value = written;
    }
    return {
        body: value === undefined ? undefined : JSON.stringify(value),
        ...(value === undefined ? {} : { contentType: "application/json" }),
    };
}
/**
 * Hosted mode (interface stub — the implementation lives in monid-services):
 * forwards the PreparedRequest — auth fn ref + entry INTACT, credentials absent —
 * to the Relay, which validates authParams against the Broker credential (KMS),
 * hash-verifies and runs the same auth fn, applies egress hygiene, and returns
 * {status, body}. Secrets never enter the engine process.
 */
export function relayTransport(_opts: {
    relayUrl: string;
    callerAuth: () => Promise<string>;
}): Transport {
    return {
        execute(): Promise<TransportResponse> {
            return Promise.reject(
                new EngineError(
                    EngineErrorCode.NOT_IMPLEMENTED,
                    "relayTransport is implemented by the hosted Relay (monid-services)",
                ),
            );
        },
    };
}
