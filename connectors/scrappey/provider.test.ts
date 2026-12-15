import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * THE scrappey suite: four endpoints on ONE vendor route
 * (`POST /api/v1?key=`), one provider-level relay that turns Scrappey's
 * in-band failures into synthesized statuses, and shared synthetic chains
 * under `fixtures/`. No `usage.consolidate` — no response carries the total
 * — so the derived fold is the settled answer on every run.
 */

const chains = fromFileUrl(new URL("./fixtures/", import.meta.url));
const chain = (name: string) => loadFixture(`${chains}${name}.json`);

const IDS = [
    "scrappey#http",
    "scrappey#markdown",
    "scrappey#request",
    "scrappey#screenshot",
];

const replay = async (id: string, body: Json, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(id),
        input: { body },
        mode: "replay",
        fixture: await chain(fixture),
    });

/** Run once against a capturing fetch: what EXACTLY goes on the wire. */
const wire = async (id: string, body: Json) => {
    const seen: { url: string; headers: Headers; body: unknown }[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                seen.push({
                    url: String(input),
                    headers: new Headers(init?.headers),
                    body: JSON.parse(String(init?.body)),
                });
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            solution: { verified: true, type: "browser" },
                            data: "success",
                        }),
                        { status: 200 },
                    ),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(id));
    await loaded.run({ body });
    assertEquals(seen.length, 1);
    return seen[0];
};

/** Validate-only: the estimate derives without IO. */
const estimate = async (id: string, body: Json) => {
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not IO")),
        }),
    });
    const loaded = await engine.load(await testSealedUnit(id));
    return await loaded.estimate({ body } as RunInput);
};

const total = (credits: Record<string, number>) => credits.default ?? 0;

/** The smallest valid body per endpoint. */
const baseFor = (id: string): Record<string, Json> =>
    id === "scrappey#request" || id === "scrappey#http"
        ? { cmd: "request.get", url: "https://example.com" }
        : { url: "https://example.com" };

// ---------------------------------------------------------------- catalog

Deno.test("scrappey: the four endpoints compile, in the web-scraping category", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("scrappey#"))
        .sort();
    assertEquals(ids, IDS);
    for (const id of IDS) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.url, "https://publisher.scrappey.com/api/v1");
        assertEquals(doc.request.method, "POST");
        assert(doc.meta.categories?.includes("web-scraping"), id);
    }
});

Deno.test("scrappey: ids are locked", async () => {
    const lock = JSON.parse(
        await Deno.readTextFile(
            fromFileUrl(new URL("../ids.lock.json", import.meta.url)),
        ),
    ) as { endpoints: string[] };
    for (const id of IDS) assert(lock.endpoints.includes(id), id);
});

// ------------------------------------------------------------------- wire

Deno.test("scrappey wire: the key rides ?key=, the body is JSON", async () => {
    const sent = await wire("scrappey#request", {
        cmd: "request.get",
        url: "https://example.com",
    });
    assertEquals(
        sent.url,
        "https://publisher.scrappey.com/api/v1?key=test-key",
    );
    assertEquals(sent.headers.get("content-type"), "application/json");
    assertEquals(sent.headers.get("authorization"), null);
    assertEquals(sent.body, { cmd: "request.get", url: "https://example.com" });
});

Deno.test("scrappey wire: markdown pins cmd, markdown and filter", async () => {
    const sent = await wire("scrappey#markdown", {
        url: "https://example.com",
        proxyCountry: "Germany",
    });
    assertEquals(sent.body, {
        url: "https://example.com",
        proxyCountry: "Germany",
        cmd: "request.get",
        markdown: true,
        filter: ["markdown", "currentUrl", "statusCode"],
    });
});

Deno.test("scrappey wire: screenshot pins the upload and keeps base64 as fallback", async () => {
    const sent = await wire("scrappey#screenshot", {
        url: "https://example.com",
        screenshotWidth: 1920,
    });
    assertEquals(sent.body, {
        url: "https://example.com",
        screenshotWidth: 1920,
        cmd: "request.get",
        screenshot: true,
        screenshotUpload: true,
        filter: ["screenshotUrl", "screenshot", "currentUrl", "statusCode"],
    });
});

Deno.test("scrappey wire: http pins requestType 'request'", async () => {
    const sent = await wire("scrappey#http", {
        cmd: "request.post",
        url: "https://httpbin.org/post",
        postData: { a: 1 },
        customHeaders: { "content-type": "application/json" },
    });
    assertEquals(
        (sent.body as Record<string, unknown>).requestType,
        "request",
    );
    assertEquals((sent.body as Record<string, unknown>).cmd, "request.post");
});

// ---------------------------------------------------------------- billing

Deno.test("scrappey#request browser success: 1 credit", async () => {
    const result = await replay(
        "scrappey#request",
        { cmd: "request.get", url: "https://example.com" },
        "browser-ok",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(total(result.usage.credits), 1);
    assertEquals(result.usage.evidence.browser_request, 1);
    assertEquals(result.usage.mismatch, undefined);
    // relayed verbatim
    const output = result.output as Record<string, Record<string, unknown>>;
    assertEquals(output.solution.type, "browser");
});

Deno.test("scrappey#request HTTP success: the base reads solution.type — 0.1 credit", async () => {
    const result = await replay(
        "scrappey#request",
        {
            cmd: "request.get",
            url: "https://example.com",
            requestType: "request",
        },
        "http-ok",
    );
    assertAlmostEquals(total(result.usage.credits), 0.1, 1e-9);
    assertEquals(result.usage.evidence.http_request, 1);
});

Deno.test("scrappey#request solved captcha: additionalCost 0.6 adds 0.6", async () => {
    const result = await replay(
        "scrappey#request",
        {
            cmd: "request.get",
            url: "https://example.com",
            automaticallySolveCaptchas: true,
        },
        "synthetic-captcha-ok",
    );
    assertAlmostEquals(total(result.usage.credits), 1.6, 1e-9);
    assertEquals(result.usage.evidence.additional_cost, 6);
});

Deno.test("scrappey#request autoparse: estimate and settle agree at 6", async () => {
    const body = {
        cmd: "request.get",
        url: "https://example.com",
        autoparse: true,
        structure: { title: "str" },
    };
    const est = await estimate("scrappey#request", body);
    assertAlmostEquals(total(est.credits), 6, 1e-9);
    const result = await replay(
        "scrappey#request",
        body,
        "synthetic-autoparse-ok",
    );
    assertAlmostEquals(total(result.usage.credits), 6, 1e-9);
});

Deno.test("scrappey estimates: browser 1, http 0.1, deepseek autoparse 2", async () => {
    const url = "https://example.com";
    assertAlmostEquals(
        total(
            (await estimate("scrappey#request", { cmd: "request.get", url }))
                .credits,
        ),
        1,
        1e-9,
    );
    assertAlmostEquals(
        total(
            (await estimate("scrappey#request", {
                cmd: "request.get",
                url,
                requestType: "request",
            })).credits,
        ),
        0.1,
        1e-9,
    );
    assertAlmostEquals(
        total(
            (await estimate("scrappey#request", {
                cmd: "request.get",
                url,
                autoparse: true,
                model: "deepseek",
            })).credits,
        ),
        2,
        1e-9,
    );
    assertAlmostEquals(
        total((await estimate("scrappey#markdown", { url })).credits),
        1,
        1e-9,
    );
    assertAlmostEquals(
        total(
            (await estimate("scrappey#markdown", {
                url,
                requestType: "request",
            })).credits,
        ),
        0.1,
        1e-9,
    );
    assertAlmostEquals(
        total((await estimate("scrappey#screenshot", { url })).credits),
        1,
        1e-9,
    );
    assertAlmostEquals(
        total(
            (await estimate("scrappey#http", { cmd: "request.get", url }))
                .credits,
        ),
        0.1,
        1e-9,
    );
});

// ----------------------------------------------------------------- output

Deno.test("scrappey#markdown: url and markdown, statusCode only when sent", async () => {
    const result = await replay(
        "scrappey#markdown",
        { url: "https://example.com" },
        "markdown-ok",
    );
    // recorded live: a browser solution carries no statusCode, so the
    // projection leaves it out rather than inventing one
    const out = result.output as Record<string, unknown>;
    assertEquals(Object.keys(out).sort(), ["markdown", "url"]);
    assertEquals(out.url, "https://example.com/");
    assert(String(out.markdown).includes("documentation examples"));
    assertEquals(total(result.usage.credits), 1);
});

Deno.test("scrappey#screenshot: the link wins, base64 only as a fallback", async () => {
    const linked = await replay(
        "scrappey#screenshot",
        { url: "https://example.com" },
        "screenshot-ok",
    );
    const out = linked.output as Record<string, unknown>;
    assert(typeof out.screenshotUrl === "string");
    assertEquals(out.screenshot, undefined);
    assertEquals(total(linked.usage.credits), 1);

    const fallback = await replay(
        "scrappey#screenshot",
        { url: "https://example.com" },
        "synthetic-screenshot-no-upload",
    );
    const fb = fallback.output as Record<string, unknown>;
    assertEquals(fb.screenshotUrl, null);
    assert(typeof fb.screenshot === "string");
});

Deno.test("scrappey#http success: flat 0.1, relayed verbatim", async () => {
    const result = await replay(
        "scrappey#http",
        { cmd: "request.get", url: "https://example.com" },
        "http-ok",
    );
    assertAlmostEquals(total(result.usage.credits), 0.1, 1e-9);
    const output = result.output as Record<string, Record<string, unknown>>;
    assertEquals(output.solution.type, "request");
});

// ----------------------------------------------------------------- errors

const failures: [string, number, number, string | undefined][] = [
    // fixture, our status, their status, code
    ["synthetic-blocked", 502, 200, "CODE-0002"],
    ["synthetic-invalid-params", 400, 200, "CODE-0067"],
    ["synthetic-unverified", 502, 200, undefined],
    ["synthetic-webhook-ack", 502, 200, undefined],
    ["synthetic-overloaded", 503, 503, "CODE-0001"],
    ["synthetic-invalid-key", 400, 400, undefined],
    // recorded live: these two are real non-2xx answers
    ["css-selector-no-match", 500, 500, "CODE-0027"],
    ["unknown-cmd", 400, 400, undefined],
];

for (const [fixture, status, theirs, code] of failures) {
    Deno.test(`scrappey failure ${fixture}: ${status}, zero usage`, async () => {
        for (const id of IDS) {
            const result = await replay(id, baseFor(id), fixture);
            assertEquals(result.httpStatus, status, id);
            assertEquals(result.isProviderError, true, id);
            assertEquals(result.usage, { credits: {}, evidence: {} }, id);
            if (theirs !== status) {
                assertEquals(result.providerHttpStatus, theirs, id);
            }
            const out = result.output as Record<string, unknown>;
            assert(typeof out.message === "string" && out.message !== "", id);
            assertEquals(out.code, code, id);
        }
    });
}

Deno.test("scrappey failure: the plain-text refusal is the message", async () => {
    const result = await replay(
        "scrappey#request",
        { cmd: "request.get", url: "https://example.com" },
        "synthetic-invalid-key",
    );
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "This API key is invalid",
    );
});

Deno.test("scrappey failure: the info link rides along", async () => {
    const result = await replay(
        "scrappey#markdown",
        { url: "https://example.com" },
        "synthetic-blocked",
    );
    assert(
        typeof (result.output as Record<string, unknown>).info === "string",
    );
});

// ------------------------------------------------------------------ gates

Deno.test("scrappey gates: session and unknown keys never reach the wire", async () => {
    for (const id of IDS) {
        const base = baseFor(id);
        await assertRejects(
            () => estimate(id, { ...base, session: "someone-elses" }),
            Error,
            "INVALID_INPUT",
        );
        await assertRejects(
            () => estimate(id, { ...base, webhook: "https://x.test" }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test("scrappey gates: url is required, cmd is a closed set", async () => {
    await assertRejects(
        () => estimate("scrappey#markdown", {}),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            estimate("scrappey#request", {
                cmd: "sessions.list",
                url: "https://example.com",
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            estimate("scrappey#http", {
                cmd: "request.get",
                url: "https://example.com",
                pageUrl: "https://example.com",
            }),
        Error,
        "INVALID_INPUT",
    );
});

// ------------------------------------------------------------------- live

Deno.test({
    name: "scrappey live: http GET (gated on SCRAPPEY_API_KEY, 0.1 credit)",
    ignore: liveSkip("scrappey"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("scrappey#http"),
            input: { body: { cmd: "request.get", url: "https://example.com" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertAlmostEquals(total(result.usage.credits), 0.1, 1e-9);
    },
});

Deno.test({
    name: "scrappey live: markdown (gated on SCRAPPEY_API_KEY, 1 credit)",
    ignore: liveSkip("scrappey"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("scrappey#markdown"),
            input: { body: { url: "https://example.com" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const out = result.output as Record<string, unknown>;
        assertEquals(out.url, "https://example.com/");
        assert(String(out.markdown).includes("documentation examples"));
        assertEquals(total(result.usage.credits), 1);
    },
});
