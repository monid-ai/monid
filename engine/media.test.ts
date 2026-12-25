import { assert, assertEquals, assertRejects, assertThrows } from "@std/assert";
import { z } from "zod";
import type {
    ArtifactStore,
    ConnectorSource,
    Json,
    SealedUnit,
} from "@shared/core";
import {
    defineEndpoint,
    defineProvider,
    presets,
    requestBodyPlanIssues,
    sealUnit,
} from "@shared/core";
import { compileBundle } from "@shared/compiler";
import {
    assertMediaUrl,
    directTransport,
    encodeMultipart,
    Engine,
    ENGINE_VERSION,
    EngineError,
    EngineErrorCode,
    isTextualContentType,
    makeLifecycleUtils,
    MEDIA_INLINE_MAX_BYTES,
    MEDIA_MAX_BYTES,
    mediaDescriptor,
    readCapped,
    type Transport,
    type WirePart,
} from "@monid/connector-engine";

/**
 * MEDIA TRANSPORTS (design add-media-transports) — zero network.
 *
 * Two layers, deliberately separate:
 *   - the PRIMITIVES (guard, cap, multipart encoder, descriptor) as unit
 *     tests, so a rejection's reason is asserted rather than inferred;
 *   - the WHOLE PIPELINE through a synthetic in-memory connector compiled by
 *     the real compiler and executed by the real engine over a routed stub
 *     fetch — multipart in, bytes out, artifact URL, embedded base64 lifted.
 *     That is the end-to-end demonstration issue #170 asks for, and it needs
 *     no credentials because every exchange is a synthetic fixture here.
 */

const COMPILE_OPTS = {
    compilerVersion: "0.1.0",
    builtWithEngineVersion: ENGINE_VERSION,
    catalogVersion: "0.0.0-test",
    generatedAt: "1970-01-01T00:00:00.000Z",
    leafCategories: [{ id: "media-demo", displayName: "Media Demo" }],
} as const;

const AUDIO_URL = "https://files.demo.test/clip.mp3";
const IMAGE_URL = "https://files.demo.test/poster.png";
const AUDIO_BYTES = new Uint8Array([
    0x49,
    0x44,
    0x33,
    0x04,
    0xff,
    0xfb,
    0x90,
    0x00,
    0x41,
]);
const IMAGE_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x00, 0x0d]);

function mediaConnector(): ConnectorSource[] {
    return [{
        provider: defineProvider({
            name: "mediademo",
            meta: {
                displayName: "Media Demo",
                summary: "Synthetic media-transport provider.",
                categories: ["media-demo"],
            },
            auth: { inject: presets.auth.header("x-demo-key") },
            request: { baseUrl: "https://api.demo.test" },
        }),
        endpoints: [{
            // elevenlabs speech-to-text shape: multipart, every field TEXT
            name: "transcribe",
            def: defineEndpoint({
                meta: {
                    displayName: "Transcribe",
                    summary: "Multipart with text parts only.",
                    categories: ["media-demo"],
                },
                request: {
                    method: "POST",
                    path: "/transcribe",
                    // a DECLARED content type must never replace the generated
                    // one: the boundary is minted by the transport (D49)
                    headers: { "Content-Type": "multipart/form-data" },
                    body: { encoding: "multipart" },
                },
                input: {
                    schema: {
                        body: z.object({
                            source_url: z.string(),
                            diarize: z.boolean(),
                        }),
                    },
                },
                usage: { model: { kind: "FREE" } },
            }),
        }, {
            // topaz / elevenlabs speech-to-speech shape: a FILE part fetched
            // server-side from the caller's public URL, response is audio
            name: "speak",
            def: defineEndpoint({
                meta: {
                    displayName: "Speak",
                    summary: "Multipart file part in, audio bytes out.",
                    categories: ["media-demo"],
                },
                request: {
                    method: "POST",
                    path: "/speak",
                    body: {
                        encoding: "multipart",
                        media: [{
                            field: "audio",
                            filename: "clip.mp3",
                            contentType: "audio/mpeg",
                        }],
                    },
                },
                input: {
                    schema: {
                        body: z.object({ text: z.string(), audio: z.string() }),
                    },
                },
                // a SHORT budget so the materialization deadline is observable
                timeouts: { requestMs: 300 },
                usage: { model: { kind: "FREE" } },
            }),
        }, {
            // contextdev#parse shape: the whole request body IS the file
            name: "upload",
            def: defineEndpoint({
                meta: {
                    displayName: "Upload",
                    summary: "Raw binary request body.",
                    categories: ["media-demo"],
                },
                request: {
                    method: "POST",
                    path: "/upload",
                    body: {
                        encoding: "binary",
                        media: [{
                            field: "file",
                            contentType: "application/pdf",
                        }],
                    },
                },
                input: {
                    schema: { body: z.object({ file: z.string() }) },
                },
                usage: { model: { kind: "FREE" } },
            }),
        }, {
            // gemini video shape (request side): the caller's URL inlined as
            // base64 at a nested path inside a JSON body
            name: "render",
            def: defineEndpoint({
                meta: {
                    displayName: "Render",
                    summary: "JSON body with base64 media inlined.",
                    categories: ["media-demo"],
                },
                request: {
                    method: "POST",
                    path: "/render",
                    body: {
                        encoding: "json",
                        media: [{
                            field: "clipUrl",
                            path: "$.inline_data.data",
                        }],
                    },
                },
                input: {
                    schema: {
                        body: z.object({
                            clipUrl: z.string(),
                            prompt: z.string(),
                        }),
                    },
                },
                usage: { model: { kind: "FREE" } },
            }),
        }, {
            // a plain JSON endpoint whose AUTH fn rewrites the body: the
            // injector owns the final body, exactly as before this change
            name: "echo",
            def: defineEndpoint({
                meta: {
                    displayName: "Echo",
                    summary: "JSON body an injector rewrites.",
                    categories: ["media-demo"],
                },
                request: { method: "POST", path: "/echo" },
                input: {
                    schema: { body: z.object({ q: z.string() }) },
                },
                auth: {
                    inject: ({ data }) => ({
                        ...data.request,
                        body: { ...data.request.body as object, q: "injected" },
                    }),
                },
                usage: { model: { kind: "FREE" } },
            }),
        }, {
            // a JSON body under a VENDOR media type: the declared content type
            // is a vendor fact and must survive the generated one
            name: "vendor",
            def: defineEndpoint({
                meta: {
                    displayName: "Vendor",
                    summary: "JSON under a vendor media type.",
                    categories: ["media-demo"],
                },
                request: {
                    method: "POST",
                    path: "/vendor",
                    headers: { "Content-Type": "application/vnd.demo+json" },
                },
                input: { schema: { body: z.object({ q: z.string() }) } },
                usage: { model: { kind: "FREE" } },
            }),
        }, {
            // an injector that REMOVES the body: the removal is final
            name: "echo-drop",
            def: defineEndpoint({
                meta: {
                    displayName: "Echo Drop",
                    summary: "An injector that removes the body.",
                    categories: ["media-demo"],
                },
                request: { method: "POST", path: "/echo-drop" },
                input: { schema: { body: z.object({ q: z.string() }) } },
                auth: {
                    inject: ({ data }) => {
                        const { body: _drop, ...rest } = data.request;
                        return rest;
                    },
                },
                usage: { model: { kind: "FREE" } },
            }),
        }, {
            // bright-data shape: JSON with base64 media embedded in the
            // RESPONSE, lifted out at settle
            name: "snapshot",
            def: defineEndpoint({
                meta: {
                    displayName: "Snapshot",
                    summary: "JSON response with base64 media inside.",
                    categories: ["media-demo"],
                },
                request: { method: "POST", path: "/snapshot" },
                input: { schema: { body: z.object({ url: z.string() }) } },
                output: {
                    media: [{ path: "$.image.data", contentType: "image/png" }],
                },
                usage: { model: { kind: "FREE" } },
            }),
        }],
    }];
}

/** Compile the whole synthetic connector ONCE — every test reuses the sealed
 *  unit (compiling per test would repeat a whole-repo compile each time). */
let compiled: Promise<Record<string, SealedUnit>> | undefined;

function units(): Promise<Record<string, SealedUnit>> {
    compiled ??= compileBundle(mediaConnector(), COMPILE_OPTS).then((
        bundle,
    ) => ({
        "mediademo#transcribe": sealUnit(bundle, "mediademo#transcribe"),
        "mediademo#speak": sealUnit(bundle, "mediademo#speak"),
        "mediademo#upload": sealUnit(bundle, "mediademo#upload"),
        "mediademo#render": sealUnit(bundle, "mediademo#render"),
        "mediademo#snapshot": sealUnit(bundle, "mediademo#snapshot"),
        "mediademo#echo": sealUnit(bundle, "mediademo#echo"),
        "mediademo#echo-drop": sealUnit(bundle, "mediademo#echo-drop"),
        "mediademo#vendor": sealUnit(bundle, "mediademo#vendor"),
    }));
    return compiled;
}

async function unitOf(id: string): Promise<SealedUnit> {
    const sealed = await units();
    return structuredClone(sealed[id]);
}

interface Seen {
    url: string;
    init: RequestInit;
}

/** A routed stub fetch: every exchange is synthetic, nothing hits the wire. */
function routedFetch(
    routes: Record<string, () => Response>,
    seen: Seen[] = [],
): typeof fetch {
    return (input, init) => {
        const url = typeof input === "string"
            ? input
            : input instanceof URL
            ? input.href
            : input.url;
        seen.push({ url, init: (init ?? {}) as RequestInit });
        const route = routes[url];
        if (route === undefined) {
            return Promise.reject(new Error(`unexpected fetch: ${url}`));
        }
        return Promise.resolve(route());
    };
}

function testTransport(fetchImpl: typeof fetch): Transport {
    return directTransport({
        params: () => Promise.resolve({ apiKey: "test-key" }),
        fetch: fetchImpl,
    });
}

function memoryArtifacts(): ArtifactStore & { puts: Uint8Array[] } {
    const puts: Uint8Array[] = [];
    return {
        puts,
        put: (bytes) => {
            const data = typeof bytes === "string"
                ? new TextEncoder().encode(bytes)
                : bytes;
            puts.push(data);
            return Promise.resolve(
                `https://artifacts.demo.test/${puts.length}`,
            );
        },
    };
}

function bodyBytes(init: RequestInit): Uint8Array {
    const body = init.body;
    assert(body instanceof Uint8Array, "expected a byte body on the wire");
    return body;
}

function bodyText(init: RequestInit): string {
    const body = init.body;
    return typeof body === "string"
        ? body
        : new TextDecoder().decode(bodyBytes(init));
}

function indexOfBytes(haystack: Uint8Array, needle: Uint8Array): number {
    outer: for (
        let index = 0;
        index + needle.length <= haystack.length;
        index++
    ) {
        for (let offset = 0; offset < needle.length; offset++) {
            if (haystack[index + offset] !== needle[offset]) continue outer;
        }
        return index;
    }
    return -1;
}

function headerOf(init: RequestInit, name: string): string | undefined {
    const headers = init.headers as Record<string, string> | undefined;
    return headers?.[name];
}

async function expectCode(
    promise: Promise<unknown>,
    code: EngineErrorCode,
): Promise<EngineError> {
    const error = await assertRejects(() => promise);
    assert(error instanceof EngineError, `expected EngineError, got ${error}`);
    assertEquals(error.code, code);
    return error;
}

// ---------------------------------------------------------------------------
// request side: multipart, binary and inline base64
// ---------------------------------------------------------------------------

Deno.test("multipart: a text-only body is form-encoded (elevenlabs shape)", async () => {
    const unit = await unitOf("mediademo#transcribe");
    const seen: Seen[] = [];
    const engine = new Engine({
        transport: testTransport(routedFetch({
            "https://api.demo.test/transcribe": () =>
                new Response(JSON.stringify({ text: "hello" }), {
                    status: 200,
                }),
        }, seen)),
    });
    const loaded = await engine.load(unit);
    const result = await loaded.run({
        body: { source_url: AUDIO_URL, diarize: true },
    });

    assertEquals(result.output, { text: "hello" });
    assertEquals(seen.length, 1);
    const contentType = headerOf(seen[0].init, "content-type") ?? "";
    assert(
        contentType.startsWith("multipart/form-data; boundary="),
        `expected a multipart content type, got ${contentType}`,
    );
    const boundary = contentType.split("boundary=")[1];
    const wire = bodyText(seen[0].init);
    assert(
        wire.startsWith(`--${boundary}\r\n`),
        "body must open with the boundary",
    );
    assert(
        wire.endsWith(`--${boundary}--\r\n`),
        "body must close the boundary",
    );
    assert(
        wire.includes(`name="source_url"\r\n\r\n${AUDIO_URL}\r\n`),
        "the URL field must be a text part, URL untouched",
    );
    assert(wire.includes(`name="diarize"\r\n\r\ntrue\r\n`));
});

Deno.test("multipart: a caller URL becomes a fetched FILE part (topaz shape)", async () => {
    const unit = await unitOf("mediademo#speak");
    const seen: Seen[] = [];
    const engine = new Engine({
        transport: testTransport(routedFetch({
            [AUDIO_URL]: () =>
                new Response(AUDIO_BYTES, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
            "https://api.demo.test/speak": () =>
                new Response(AUDIO_BYTES, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
        }, seen)),
    });
    const loaded = await engine.load(unit);
    const result = await loaded.run({
        body: { text: "hello", audio: AUDIO_URL },
    });

    // the FILE is fetched first, then the API call — both on the same port
    assertEquals(seen.map((call) => call.url), [
        AUDIO_URL,
        "https://api.demo.test/speak",
    ]);
    const wire = bodyBytes(seen[1].init);
    assert(
        indexOfBytes(wire, AUDIO_BYTES) !== -1,
        "the fetched bytes must travel as the file part's content",
    );
    const text = bodyText(seen[1].init);
    assert(text.includes(`name="audio"; filename="clip.mp3"`));
    assert(text.includes("Content-Type: audio/mpeg"));
    assert(text.includes(`name="text"\r\n\r\nhello\r\n`));
    // the source field never reaches the vendor as a text part
    assert(!text.includes(`name="audio"\r\n\r\n${AUDIO_URL}`));

    // ...and the audio answer came back as a descriptor, not corruption
    const media = (result.output as Record<string, Json>)["$media"] as Record<
        string,
        Json
    >;
    assertEquals(media.contentType, "audio/mpeg");
    assertEquals(media.byteLength, AUDIO_BYTES.length);
    assertEquals(typeof media.base64, "string");
    assertEquals(media.url, undefined);
});

Deno.test("binary: the whole request body is the fetched file (contextdev shape)", async () => {
    const unit = await unitOf("mediademo#upload");
    const seen: Seen[] = [];
    const engine = new Engine({
        transport: testTransport(routedFetch({
            [IMAGE_URL]: () =>
                new Response(IMAGE_BYTES, {
                    status: 200,
                    headers: { "content-type": "image/png" },
                }),
            "https://api.demo.test/upload": () =>
                new Response(JSON.stringify({ ok: true }), { status: 200 }),
        }, seen)),
    });
    const loaded = await engine.load(unit);
    await loaded.run({ body: { file: IMAGE_URL } });

    const api = seen[1];
    assertEquals(api.init.method, "POST");
    assertEquals([...bodyBytes(api.init)], [...IMAGE_BYTES]);
    // the DECLARED content type wins over the served one for a raw body
    assertEquals(headerOf(api.init, "content-type"), "application/pdf");
});

Deno.test("json: fetched bytes are inlined as base64 at the declared path (gemini shape)", async () => {
    const unit = await unitOf("mediademo#render");
    const seen: Seen[] = [];
    const engine = new Engine({
        transport: testTransport(routedFetch({
            [AUDIO_URL]: () =>
                new Response(AUDIO_BYTES, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
            "https://api.demo.test/render": () =>
                new Response(JSON.stringify({ done: true }), { status: 200 }),
        }, seen)),
    });
    const loaded = await engine.load(unit);
    await loaded.run({ body: { clipUrl: AUDIO_URL, prompt: "a cat" } });

    const api = seen[1];
    assertEquals(headerOf(api.init, "content-type"), "application/json");
    const body = JSON.parse(bodyText(api.init)) as Record<string, Json>;
    const inline = body.inline_data as Record<string, Json>;
    assertEquals(
        inline.data,
        btoa(String.fromCharCode(...AUDIO_BYTES)),
    );
    assertEquals(body.prompt, "a cat");
    // the URL field is a TRANSPORT DIRECTIVE, never a vendor field
    assertEquals(Object.hasOwn(body, "clipUrl"), false);
});

// ---------------------------------------------------------------------------
// response side: bytes, the cap, and the artifact port
// ---------------------------------------------------------------------------

Deno.test("response: a textual body is still text, with no bytes (D48)", async () => {
    const transport = testTransport(routedFetch({
        "https://api.demo.test/x": () =>
            new Response(JSON.stringify({ ok: 1 }), { status: 200 }),
    }));
    const response = await transport.execute({
        method: "GET",
        url: "https://api.demo.test/x",
        headers: {},
        query: {},
        provider: "mediademo",
        timeouts: { requestMs: 1000 },
    });
    assertEquals(response.body, '{"ok":1}');
    assertEquals(response.bytes, undefined);
});

Deno.test("response: a binary body arrives as bytes, never as text", async () => {
    const transport = testTransport(routedFetch({
        "https://api.demo.test/audio": () =>
            new Response(AUDIO_BYTES, {
                status: 200,
                headers: { "content-type": "audio/mpeg" },
            }),
    }));
    const response = await transport.execute({
        method: "POST",
        url: "https://api.demo.test/audio",
        headers: {},
        query: {},
        provider: "mediademo",
        timeouts: { requestMs: 1000 },
    });
    assertEquals(response.body, "");
    assertEquals([...(response.bytes ?? [])], [...AUDIO_BYTES]);
});

Deno.test("response: JSON mislabeled as octet-stream is still read as JSON (D48 valve)", async () => {
    const transport = testTransport(routedFetch({
        "https://api.demo.test/mislabeled": () =>
            new Response(JSON.stringify({ ok: true }), {
                status: 200,
                headers: { "content-type": "application/octet-stream" },
            }),
    }));
    const response = await transport.execute({
        method: "POST",
        url: "https://api.demo.test/mislabeled",
        headers: {},
        query: {},
        provider: "mediademo",
        timeouts: { requestMs: 1000 },
    });
    assertEquals(response.body, '{"ok":true}');
    assertEquals(response.bytes, undefined);

    // ...and REAL media never takes that path
    const audio = testTransport(routedFetch({
        "https://api.demo.test/audio": () =>
            new Response(AUDIO_BYTES, {
                status: 200,
                headers: { "content-type": "application/octet-stream" },
            }),
    }));
    const binary = await audio.execute({
        method: "POST",
        url: "https://api.demo.test/audio",
        headers: {},
        query: {},
        provider: "mediademo",
        timeouts: { requestMs: 1000 },
    });
    assertEquals(binary.body, "");
    assertEquals([...(binary.bytes ?? [])], [...AUDIO_BYTES]);
});

Deno.test("response: a JSON SCALAR mislabeled as binary is still text (D48 valve)", async () => {
    for (const body of ["0", "true", "null", '"a string"']) {
        const transport = testTransport(routedFetch({
            "https://api.demo.test/scalar": () =>
                new Response(body, {
                    status: 200,
                    headers: { "content-type": "application/octet-stream" },
                }),
        }));
        const response = await transport.execute({
            method: "POST",
            url: "https://api.demo.test/scalar",
            headers: {},
            query: {},
            provider: "mediademo",
            timeouts: { requestMs: 1000 },
        });
        assertEquals(response.body, body, `expected ${body} to stay text`);
        assertEquals(response.bytes, undefined);
    }
});

Deno.test("response: a binary body over the cap fails MEDIA_TOO_LARGE", async () => {
    const transport = testTransport(routedFetch({
        "https://api.demo.test/audio": () =>
            new Response(new Uint8Array(MEDIA_MAX_BYTES + 8), {
                status: 200,
                headers: { "content-type": "audio/mpeg" },
            }),
    }));
    await expectCode(
        transport.execute({
            method: "POST",
            url: "https://api.demo.test/audio",
            headers: {},
            query: {},
            provider: "mediademo",
            timeouts: { requestMs: 1000 },
        }),
        EngineErrorCode.MEDIA_TOO_LARGE,
    );
});

Deno.test("artifact port: large bytes offload and keep NO base64 (D53)", async () => {
    const artifacts = memoryArtifacts();
    const big = new Uint8Array(MEDIA_INLINE_MAX_BYTES + 1024);
    const unit = await unitOf("mediademo#speak");
    const engine = new Engine({
        transport: testTransport(routedFetch({
            [AUDIO_URL]: () =>
                new Response(AUDIO_BYTES, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
            "https://api.demo.test/speak": () =>
                new Response(big, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
        })),
        artifacts,
    });
    const loaded = await engine.load(unit);
    const result = await loaded.run({
        body: { text: "hello", audio: AUDIO_URL },
    });
    const media = (result.output as Record<string, Json>)["$media"] as Record<
        string,
        Json
    >;
    assertEquals(media.url, "https://artifacts.demo.test/1");
    assertEquals(media.byteLength, big.length);
    assertEquals(media.base64, undefined);
    assertEquals(artifacts.puts.length, 1);
    assertEquals(artifacts.puts[0].length, big.length);
});

Deno.test("artifact port: unbound above the inline cap fails ARTIFACTS_UNAVAILABLE", async () => {
    const big = new Uint8Array(MEDIA_INLINE_MAX_BYTES + 1);
    const unit = await unitOf("mediademo#speak");
    const engine = new Engine({
        transport: testTransport(routedFetch({
            [AUDIO_URL]: () =>
                new Response(AUDIO_BYTES, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
            "https://api.demo.test/speak": () =>
                new Response(big, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
        })),
    });
    const loaded = await engine.load(unit);
    await expectCode(
        loaded.run({ body: { text: "hello", audio: AUDIO_URL } }),
        EngineErrorCode.ARTIFACTS_UNAVAILABLE,
    );
});

Deno.test("output.media: embedded base64 is lifted into a descriptor (D54)", async () => {
    const artifacts = memoryArtifacts();
    const base64 = btoa(String.fromCharCode(...IMAGE_BYTES));
    const unit = await unitOf("mediademo#snapshot");
    const engine = new Engine({
        transport: testTransport(routedFetch({
            "https://api.demo.test/snapshot": () =>
                new Response(
                    JSON.stringify({
                        image: { data: base64, width: 2 },
                        title: "shot",
                    }),
                    { status: 200 },
                ),
        })),
        artifacts,
    });
    const loaded = await engine.load(unit);
    const result = await loaded.run({ body: { url: "https://x.test" } });
    const output = result.output as Record<string, Json>;
    const image = output.image as Record<string, Json>;
    const media = (image.data as Record<string, Json>).$media as Record<
        string,
        Json
    >;
    assertEquals(media.contentType, "image/png");
    assertEquals(media.byteLength, IMAGE_BYTES.length);
    assertEquals(media.url, "https://artifacts.demo.test/1");
    // the rest of the vendor payload is untouched
    assertEquals(image.width, 2);
    assertEquals(output.title, "shot");
});

// ---------------------------------------------------------------------------
// provider errors stay provider errors (D50: a non-2xx settles as DATA)
// ---------------------------------------------------------------------------

Deno.test("provider error: a binary 400 body settles as data, never throws", async () => {
    const big = new Uint8Array(MEDIA_INLINE_MAX_BYTES + 4096);
    const unit = await unitOf("mediademo#speak");
    const engine = new Engine({
        transport: testTransport(routedFetch({
            [AUDIO_URL]: () =>
                new Response(AUDIO_BYTES, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
            "https://api.demo.test/speak": () =>
                new Response(big, {
                    status: 400,
                    headers: { "content-type": "audio/mpeg" },
                }),
        })),
    });
    const loaded = await engine.load(unit);
    const result = await loaded.run({
        body: { text: "hello", audio: AUDIO_URL },
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the body is presented by TYPE and SIZE — no base64, no url, no throw
    const media = (result.output as Record<string, Json>)["$media"] as Record<
        string,
        Json
    >;
    assertEquals(media.contentType, "audio/mpeg");
    assertEquals(media.byteLength, big.length);
    assertEquals(media.base64, undefined);
    assertEquals(media.url, undefined);
});

Deno.test("provider error: an oversized binary error body keeps the vendor status", async () => {
    const unit = await unitOf("mediademo#speak");
    const engine = new Engine({
        transport: testTransport(routedFetch({
            [AUDIO_URL]: () =>
                new Response(AUDIO_BYTES, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
            "https://api.demo.test/speak": () =>
                new Response(new Uint8Array(MEDIA_MAX_BYTES + 16), {
                    status: 503,
                    headers: { "content-type": "audio/mpeg" },
                }),
        })),
    });
    const loaded = await engine.load(unit);
    const result = await loaded.run({
        body: { text: "hello", audio: AUDIO_URL },
    });
    assertEquals(result.httpStatus, 503);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("provider error: a FAILING artifact port cannot mask the vendor status", async () => {
    const unit = await unitOf("mediademo#speak");
    const engine = new Engine({
        transport: testTransport(routedFetch({
            [AUDIO_URL]: () =>
                new Response(AUDIO_BYTES, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
            "https://api.demo.test/speak": () =>
                new Response(AUDIO_BYTES, {
                    status: 422,
                    headers: { "content-type": "audio/mpeg" },
                }),
        })),
        artifacts: {
            put: () => Promise.reject(new Error("artifact store down")),
        },
    });
    const loaded = await engine.load(unit);
    const result = await loaded.run({
        body: { text: "hello", audio: AUDIO_URL },
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

// ---------------------------------------------------------------------------
// the deadline covers materialization (D49/D51)
// ---------------------------------------------------------------------------

Deno.test("deadline: a stalled media server cannot outlive timeouts.requestMs", async () => {
    const unit = await unitOf("mediademo#speak");
    let aborted = false;
    const stalled: typeof fetch = (input, init) => {
        const url = String(input);
        if (url === AUDIO_URL) {
            // a media server that never answers on its own
            return new Promise<Response>((_, reject) => {
                init?.signal?.addEventListener("abort", () => {
                    aborted = true;
                    reject(new DOMException("aborted", "AbortError"));
                });
            });
        }
        return Promise.resolve(new Response("{}", { status: 200 }));
    };
    const engine = new Engine({ transport: testTransport(stalled) });
    const loaded = await engine.load(unit);
    const started = Date.now();
    await expectCode(
        loaded.run({ body: { text: "hello", audio: AUDIO_URL } }),
        EngineErrorCode.EXECUTION_FAILED,
    );
    const elapsed = Date.now() - started;
    assert(aborted, "the media fetch must receive the abort signal");
    assert(
        elapsed < 5_000,
        `the run must be bounded by timeouts.requestMs, took ${elapsed}ms`,
    );
});

Deno.test("deadline: utils.fetchInput carries the same budget", async () => {
    const unit = await unitOf("mediademo#speak");
    let aborted = false;
    const stalled: typeof fetch = (_input, init) =>
        new Promise<Response>((_, reject) => {
            init?.signal?.addEventListener("abort", () => {
                aborted = true;
                reject(new DOMException("aborted", "AbortError"));
            });
        });
    const utils = lifecycleUtilsOf(unit, testTransport(stalled));
    const started = Date.now();
    await expectCode(
        utils.fetchInput(AUDIO_URL),
        EngineErrorCode.EXECUTION_FAILED,
    );
    assert(aborted, "the relay fetch must receive the abort signal");
    assert(Date.now() - started < 5_000);
});

// ---------------------------------------------------------------------------
// the injector owns the body (D49)
// ---------------------------------------------------------------------------

Deno.test("injector: a rewritten body reaches the wire (plain JSON path)", async () => {
    const unit = await unitOf("mediademo#echo");
    const seen: Seen[] = [];
    const engine = new Engine({
        transport: testTransport(routedFetch({
            "https://api.demo.test/echo": () =>
                new Response("{}", { status: 200 }),
        }, seen)),
    });
    const loaded = await engine.load(unit);
    await loaded.run({ body: { q: "from-caller" } });
    assertEquals(
        JSON.parse(bodyText(seen[0].init)) as Json,
        { q: "injected" },
    );
});

Deno.test("injector: an explicitly REMOVED body stays removed", async () => {
    const unit = await unitOf("mediademo#echo-drop");
    const seen: Seen[] = [];
    const engine = new Engine({
        transport: testTransport(routedFetch({
            "https://api.demo.test/echo-drop": () =>
                new Response("{}", { status: 200 }),
        }, seen)),
    });
    const loaded = await engine.load(unit);
    await loaded.run({ body: { q: "from-caller" } });
    assertEquals(seen[0].init.body, undefined);
});

Deno.test("multipart: the generated boundary survives a declared content-type", async () => {
    const unit = await unitOf("mediademo#transcribe");
    const seen: Seen[] = [];
    const engine = new Engine({
        transport: testTransport(routedFetch({
            "https://api.demo.test/transcribe": () =>
                new Response("{}", { status: 200 }),
        }, seen)),
    });
    const loaded = await engine.load(unit);
    await loaded.run({ body: { source_url: AUDIO_URL, diarize: false } });
    const headers = seen[0].init.headers as Record<string, string>;
    const contentType = Object.entries(headers)
        .filter(([key]) => key.toLowerCase() === "content-type")
        .map(([, value]) => value);
    assertEquals(
        contentType.length,
        1,
        "exactly one content-type header must go out",
    );
    assert(contentType[0].startsWith("multipart/form-data; boundary="));
    assert(contentType[0].includes("boundary=monid-"));
});

Deno.test("content-type: a plan-less JSON doc keeps its DECLARED vendor type", async () => {
    const unit = await unitOf("mediademo#vendor");
    const seen: Seen[] = [];
    const engine = new Engine({
        transport: testTransport(routedFetch({
            "https://api.demo.test/vendor": () =>
                new Response("{}", { status: 200 }),
        }, seen)),
    });
    const loaded = await engine.load(unit);
    await loaded.run({ body: { q: "x" } });
    const headers = seen[0].init.headers as Record<string, string>;
    const contentType = Object.entries(headers)
        .filter(([key]) => key.toLowerCase() === "content-type")
        .map(([, value]) => value);
    assertEquals(contentType, ["application/vnd.demo+json"]);

    // ...and an UNDECLARED type still defaults to application/json
    const plain = await unitOf("mediademo#echo");
    const plainSeen: Seen[] = [];
    const plainEngine = new Engine({
        transport: testTransport(routedFetch({
            "https://api.demo.test/echo": () =>
                new Response("{}", { status: 200 }),
        }, plainSeen)),
    });
    await (await plainEngine.load(plain)).run({ body: { q: "x" } });
    const plainHeaders = plainSeen[0].init.headers as Record<string, string>;
    assertEquals(
        Object.entries(plainHeaders)
            .filter(([key]) => key.toLowerCase() === "content-type")
            .map(([, value]) => value),
        ["application/json"],
    );
});

Deno.test("inline: an unwritable destination is refused BEFORE any fetch", async () => {
    const seen: Seen[] = [];
    const transport = testTransport(routedFetch({
        [AUDIO_URL]: () =>
            new Response(AUDIO_BYTES, {
                status: 200,
                headers: { "content-type": "audio/mpeg" },
            }),
        "https://api.demo.test/render": () =>
            new Response("{}", { status: 200 }),
    }, seen));
    // `inline_data` is a STRING, so $.inline_data.data cannot be written —
    // the preflight refuses the plan without paying for the download
    await expectCode(
        transport.execute({
            method: "POST",
            url: "https://api.demo.test/render",
            headers: {},
            query: {},
            provider: "mediademo",
            timeouts: { requestMs: 1000 },
            body: {
                kind: "json",
                value: { inline_data: "text" },
                inline: [{
                    path: "$.inline_data.data",
                    source: { url: AUDIO_URL },
                }],
            },
        }),
        EngineErrorCode.INVALID_INPUT,
    );
    assertEquals(seen.length, 0, "the preflight must not fetch anything");
});

Deno.test("artifact port: a successful put with NO url is a failed offload", async () => {
    const unit = await unitOf("mediademo#speak");
    const engine = new Engine({
        transport: testTransport(routedFetch({
            [AUDIO_URL]: () =>
                new Response(AUDIO_BYTES, {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
            "https://api.demo.test/speak": () =>
                new Response(new Uint8Array(MEDIA_INLINE_MAX_BYTES + 8), {
                    status: 200,
                    headers: { "content-type": "audio/mpeg" },
                }),
        })),
        artifacts: { put: () => Promise.resolve("") },
    });
    const loaded = await engine.load(unit);
    await expectCode(
        loaded.run({ body: { text: "hello", audio: AUDIO_URL } }),
        EngineErrorCode.ARTIFACTS_UNAVAILABLE,
    );
});

Deno.test("lifecycle: a stuck artifact port cannot outlive the request budget", async () => {
    const unit = await unitOf("mediademo#speak"); // requestMs: 300
    const transport: Transport = {
        execute: () =>
            Promise.resolve({
                status: 200,
                body: "",
                bytes: AUDIO_BYTES,
                contentType: "audio/mpeg",
            }),
    };
    const utils = lifecycleUtilsOf(unit, transport, {
        put: () => new Promise<string>(() => {}), // never settles
    });
    const started = Date.now();
    await expectCode(
        utils.http({ method: "POST", path: "/audio" }),
        EngineErrorCode.EXECUTION_FAILED,
    );
    const elapsed = Date.now() - started;
    assert(
        elapsed < 5_000,
        `the offload must be bounded by the request budget, took ${elapsed}ms`,
    );
});

// ---------------------------------------------------------------------------
// declaration-time refusals (D49)
// ---------------------------------------------------------------------------

Deno.test("declaration: a field declared inside a composed body schema compiles", async () => {
    const bundle = await compileBundle([{
        provider: defineProvider({
            name: "mediademo",
            meta: {
                displayName: "Media Demo",
                summary: "Synthetic media-transport provider.",
                categories: ["media-demo"],
            },
            auth: { inject: presets.auth.header("x-demo-key") },
            request: { baseUrl: "https://api.demo.test" },
        }),
        endpoints: [{
            name: "composed",
            def: defineEndpoint({
                meta: {
                    displayName: "Composed",
                    summary: "Union body.",
                    categories: ["media-demo"],
                },
                request: {
                    method: "POST",
                    path: "/composed",
                    body: {
                        encoding: "multipart",
                        media: [{ field: "file" }],
                    },
                },
                input: {
                    schema: {
                        body: z.union([
                            z.object({ file: z.string() }),
                            z.object({ url: z.string() }),
                        ]),
                    },
                },
                usage: { model: { kind: "FREE" } },
            }),
        }],
    }], COMPILE_OPTS);
    assert(bundle.endpoints["mediademo#composed"] !== undefined);
});

Deno.test("declaration: a field no permitted shape declares is refused", async () => {
    await assertRejects(
        () =>
            compileBundle([{
                provider: defineProvider({
                    name: "mediademo",
                    meta: {
                        displayName: "Media Demo",
                        summary: "Synthetic media-transport provider.",
                        categories: ["media-demo"],
                    },
                    auth: { inject: presets.auth.header("x-demo-key") },
                    request: { baseUrl: "https://api.demo.test" },
                }),
                endpoints: [{
                    name: "stray",
                    def: defineEndpoint({
                        meta: {
                            displayName: "Stray",
                            summary: "Media field nothing declares.",
                            categories: ["media-demo"],
                        },
                        request: {
                            method: "POST",
                            path: "/stray",
                            body: {
                                encoding: "multipart",
                                media: [{ field: "nope" }],
                            },
                        },
                        input: {
                            schema: {
                                body: z.union([
                                    z.object({ file: z.string() }),
                                    z.object({ url: z.string() }),
                                ]),
                            },
                        },
                        usage: { model: { kind: "FREE" } },
                    }),
                }],
            }], COMPILE_OPTS),
        Error,
        "is not a property of input.schema.body",
    );
});

Deno.test("declaration: canonical indexes and container clashes are refused", () => {
    const plan = (paths: [string, string][]) => ({
        encoding: "json" as const,
        media: paths.map(([field, path]) => ({ field, path })),
    });
    // `[0]` and `[00]` are the SAME node, whatever their spelling
    assert(
        requestBodyPlanIssues(plan([["a", "$.x[0]"], ["b", "$.x[00]"]]))
            .some((issue) => issue.message.includes("overlap")),
        "canonical indexes must collide",
    );
    // `.c` wants an object where `[0]` wants an array, at one node
    assert(
        requestBodyPlanIssues(plan([["a", "$.x.c"], ["b", "$.x[0]"]]))
            .some((issue) => issue.message.includes("container types")),
        "member/index clash must refuse",
    );
    // siblings are fine
    assertEquals(
        requestBodyPlanIssues(plan([["a", "$.x.a"], ["b", "$.x.b"]])),
        [],
    );
    assertEquals(
        requestBodyPlanIssues(plan([["a", "$.x[0]"], ["b", "$.x[1]"]])),
        [],
    );
    // repeated fields produce ONE issue, not a quadratic pile
    const repeated = requestBodyPlanIssues(
        plan(
            Array.from(
                { length: 40 },
                () => ["same", "$.x.a"] as [string, string],
            ),
        ),
    );
    assert(
        repeated.length <= 2,
        `expected a bounded issue list, got ${repeated.length}`,
    );
});

Deno.test("declaration: overlapping inline destinations are refused", () => {
    // refused at DECLARATION time — before any fetch could make the overlap
    // reachable mid-flight
    assertThrows(
        () =>
            defineEndpoint({
                meta: {
                    displayName: "Overlap",
                    summary: "Nested inline destinations.",
                    categories: ["media-demo"],
                },
                request: {
                    method: "POST",
                    path: "/overlap",
                    body: {
                        encoding: "json",
                        media: [
                            { field: "a", path: "$.inline.a" },
                            { field: "b", path: "$.inline.a.b" },
                        ],
                    },
                },
                input: {
                    schema: {
                        body: z.object({ a: z.string(), b: z.string() }),
                    },
                },
                usage: { model: { kind: "FREE" } },
            }),
        Error,
        "overlap",
    );
});

Deno.test("declaration: the DOC rejects a media field its body schema lacks", async () => {
    const unit = await unitOf("mediademo#speak");
    const drifted = structuredClone(unit);
    // the body no longer permits the media source's field
    drifted.doc.input.schema.body = {
        type: "object",
        properties: { text: { type: "string" } },
    };
    const engine = new Engine({ transport: testTransport(routedFetch({})) });
    await expectCode(engine.load(drifted), EngineErrorCode.BAD_DOC);
});

// ---------------------------------------------------------------------------
// the relay guard (D50)
// ---------------------------------------------------------------------------

Deno.test("relay: the guard refuses everything that is not a public https URL", () => {
    const refused = [
        "http://files.demo.test/a.mp3",
        "https://user:pass@files.demo.test/a.mp3",
        "https://localhost/a.mp3",
        "https://api.localhost/a.mp3",
        "https://metadata.google.internal/a.mp3",
        "https://127.0.0.1/a.mp3",
        "https://169.254.169.254/latest/meta-data",
        "https://10.1.2.3/a.mp3",
        "https://192.168.1.1/a.mp3",
        "https://100.64.0.1/a.mp3",
        "https://[::1]/a.mp3",
        "https://[fd00::1]/a.mp3",
        "https://[::ffff:127.0.0.1]/a.mp3",
        "https://[::ffff:7f00:1]/a.mp3",
        "https://[::ffff:169.254.169.254]/latest",
        "https://[::ffff:a9fe:a9fe]/latest",
        "https://[febf::1]/a.mp3",
        "https://[ff02::1]/a.mp3",
        "https://2130706433/a.mp3",
        "not-a-url",
    ];
    for (const url of refused) {
        let code: string | undefined;
        try {
            assertMediaUrl(url, "test");
        } catch (error) {
            code = (error as EngineError).code;
        }
        assertEquals(
            code,
            EngineErrorCode.MEDIA_URL_REJECTED,
            `expected ${url} to be refused`,
        );
    }
    // ...and the ordinary public cases pass
    assertMediaUrl("https://files.demo.test/a.mp3?sig=1", "test");
    assertMediaUrl("https://[2606:4700:4700::1111]/a.mp3", "test");
    // a PUBLIC address in the mapped spelling is still public
    assertMediaUrl("https://[::ffff:8.8.8.8]/a.mp3", "test");
    assertMediaUrl("https://[::ffff:808:808]/a.mp3", "test");
});

/** directTransport IS the transport that implements the relay — assert it
 *  rather than non-null-asserting at every call site. */
function relayOf(transport: Transport) {
    const relay = transport.relay;
    assert(relay !== undefined, "expected directTransport's relay");
    return relay;
}

Deno.test("relay: a redirect is refused, never followed", async () => {
    const seen: Seen[] = [];
    const transport = testTransport(routedFetch({
        "https://files.demo.test/a.mp3": () =>
            new Response(null, {
                status: 302,
                headers: { location: "https://169.254.169.254/latest" },
            }),
    }, seen));
    await expectCode(
        relayOf(transport)("https://files.demo.test/a.mp3"),
        EngineErrorCode.MEDIA_URL_REJECTED,
    );
    assertEquals(seen.length, 1, "the redirect target must never be fetched");
});

Deno.test("relay: a non-2xx answer is refused, an oversize answer is capped", async () => {
    const transport = testTransport(routedFetch({
        "https://files.demo.test/missing.mp3": () =>
            new Response("nope", { status: 404 }),
        "https://files.demo.test/big.mp3": () =>
            new Response(new Uint8Array(64), {
                status: 200,
                headers: { "content-type": "audio/mpeg" },
            }),
    }));
    const relay = relayOf(transport);
    await expectCode(
        relay("https://files.demo.test/missing.mp3"),
        EngineErrorCode.MEDIA_URL_REJECTED,
    );
    // maxBytes NARROWS — it can never widen the engine cap
    await expectCode(
        relay("https://files.demo.test/big.mp3", { maxBytes: 16 }),
        EngineErrorCode.MEDIA_TOO_LARGE,
    );
    const ok = await relay("https://files.demo.test/big.mp3", {
        maxBytes: 128,
    });
    assertEquals(ok.bytes.length, 64);
    assertEquals(ok.contentType, "audio/mpeg");
});

// ---------------------------------------------------------------------------
// primitives
// ---------------------------------------------------------------------------

Deno.test("readCapped: the cap is enforced on the BYTES, not only on the header", async () => {
    const lied = new Response(
        new ReadableStream({
            start(controller) {
                controller.enqueue(new Uint8Array(8));
                controller.enqueue(new Uint8Array(8));
                controller.close();
            },
        }),
        { headers: { "content-length": "4" } },
    );
    await expectCode(
        readCapped(lied, 8, "test"),
        EngineErrorCode.MEDIA_TOO_LARGE,
    );
    const exact = new Response(new Uint8Array(8));
    assertEquals((await readCapped(exact, 8, "test")).length, 8);
});

Deno.test("isTextualContentType: the class rule includes the no-type case", () => {
    for (
        const type of [
            null,
            undefined,
            "application/json",
            "application/problem+json",
            "text/csv; charset=utf-8",
            "application/xml",
            "application/x-ndjson",
        ]
    ) {
        assert(isTextualContentType(type), `${type} should be textual`);
    }
    for (
        const type of [
            "audio/mpeg",
            "image/png",
            "video/mp4",
            "application/octet-stream",
            "application/pdf",
        ]
    ) {
        assert(!isTextualContentType(type), `${type} should be binary`);
    }
});

Deno.test("encodeMultipart: parts in order, CRLF framing, exact bytes", () => {
    const parts: WirePart[] = [
        { kind: "text", name: "text", value: "hi" },
        {
            kind: "file",
            name: "audio",
            filename: "a.mp3",
            contentType: "audio/mpeg",
            bytes: new Uint8Array([0x01, 0x02]),
        },
    ];
    const bytes = encodeMultipart(parts, "BOUND");
    assertEquals(
        new TextDecoder().decode(bytes).replaceAll("\u0001\u0002", "__"),
        "--BOUND\r\n" +
            'Content-Disposition: form-data; name="text"\r\n\r\nhi\r\n' +
            "--BOUND\r\n" +
            'Content-Disposition: form-data; name="audio"; filename="a.mp3"\r\n' +
            "Content-Type: audio/mpeg\r\n\r\n__\r\n" +
            "--BOUND--\r\n",
    );
});

Deno.test("mediaDescriptor: inline under the cap, url when the port is bound", async () => {
    const descriptor = await mediaDescriptor(AUDIO_BYTES, "audio/mpeg", {
        label: "test",
    }) as Record<string, Record<string, Json>>;
    assertEquals(descriptor.$media.contentType, "audio/mpeg");
    assertEquals(descriptor.$media.byteLength, AUDIO_BYTES.length);
    assertEquals(typeof descriptor.$media.base64, "string");

    const artifacts = memoryArtifacts();
    const offloaded = await mediaDescriptor(AUDIO_BYTES, "audio/mpeg", {
        artifacts,
        label: "test",
    }) as Record<string, Record<string, Json>>;
    assertEquals(offloaded.$media.url, "https://artifacts.demo.test/1");
    assertEquals(artifacts.puts.length, 1);
});

// ---------------------------------------------------------------------------
// the lifecycle capabilities (D53/D55)
// ---------------------------------------------------------------------------

function lifecycleUtilsOf(
    unit: SealedUnit,
    transport: Transport,
    artifacts?: ArtifactStore,
) {
    return makeLifecycleUtils({
        doc: unit.doc,
        injectEntry: unit.fns[unit.doc.auth.inject.$fn.key],
        transport,
        requestInfo: { method: "POST", url: unit.doc.request.url },
        input: {},
        sleep: () => Promise.resolve(),
        resources: { owned: () => Promise.resolve([]) },
        ...(artifacts !== undefined ? { artifacts } : {}),
    });
}

Deno.test("utils.fetchInput: base64 + contentType through the same relay", async () => {
    const unit = await unitOf("mediademo#transcribe");
    const transport = testTransport(routedFetch({
        [AUDIO_URL]: () =>
            new Response(AUDIO_BYTES, {
                status: 200,
                headers: { "content-type": "audio/mpeg" },
            }),
    }));
    const utils = lifecycleUtilsOf(unit, transport);
    const fetched = await utils.fetchInput(AUDIO_URL);
    assertEquals(fetched.contentType, "audio/mpeg");
    assertEquals(fetched.byteLength, AUDIO_BYTES.length);
    assertEquals(
        fetched.base64,
        btoa(String.fromCharCode(...AUDIO_BYTES)),
    );
    await expectCode(
        utils.fetchInput("http://files.demo.test/a.mp3"),
        EngineErrorCode.MEDIA_URL_REJECTED,
    );
});

Deno.test("utils.fetchInput: a transport with no relay says so", async () => {
    const unit = await unitOf("mediademo#transcribe");
    const transport: Transport = {
        execute: () => Promise.reject(new Error("no calls expected")),
    };
    const utils = lifecycleUtilsOf(unit, transport);
    await expectCode(
        utils.fetchInput(AUDIO_URL),
        EngineErrorCode.NOT_IMPLEMENTED,
    );
});

Deno.test("utils.artifacts: unbound host gets a throwing stub, bound host stores", async () => {
    const unit = await unitOf("mediademo#transcribe");
    const transport: Transport = {
        execute: () => Promise.reject(new Error("no calls expected")),
    };
    const unbound = lifecycleUtilsOf(unit, transport);
    await expectCode(
        unbound.artifacts.put(AUDIO_BYTES, "audio/mpeg"),
        EngineErrorCode.ARTIFACTS_UNAVAILABLE,
    );

    const artifacts = memoryArtifacts();
    const bound = lifecycleUtilsOf(unit, transport, artifacts);
    assertEquals(
        await bound.artifacts.put(AUDIO_BYTES, "audio/mpeg"),
        "https://artifacts.demo.test/1",
    );
    assertEquals([...artifacts.puts[0]], [...AUDIO_BYTES]);
});
