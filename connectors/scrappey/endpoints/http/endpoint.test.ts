import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "scrappey#http";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const chain = (name: string) => loadFixture(`${chains}${name}.json`);
const GET = { cmd: "request.get", url: "https://example.com" };
const FLAT = { credits: { default: 0.1 }, evidence: { CALL: 1 } };

const estimate = async (body: Json) => {
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not IO")),
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    return await loaded.estimate({ body } as RunInput);
};

Deno.test("scrappey#http wire: pins requestType 'request', keeps the rest", async () => {
    let sent: unknown;
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent = JSON.parse(String(init?.body));
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            solution: { verified: true, type: "request" },
                            data: "success",
                        }),
                        { status: 200 },
                    ),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({
        body: {
            cmd: "request.post",
            url: "https://httpbin.org/post",
            postData: { a: 1 },
            customHeaders: { "content-type": "application/json" },
        },
    });
    assertEquals(sent, {
        cmd: "request.post",
        url: "https://httpbin.org/post",
        postData: { a: 1 },
        customHeaders: { "content-type": "application/json" },
        requestType: "request",
    });
});

Deno.test("scrappey#http success: flat 0.1, relayed verbatim", async () => {
    const fixture = await chain("http-ok");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: GET },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, FLAT);
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("scrappey#http estimate: flat 0.1", async () => {
    assertEquals(await estimate(GET), FLAT);
});

Deno.test("scrappey#http error: an in-band invalid-parameters failure is free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: GET },
        mode: "replay",
        fixture: await chain("synthetic-invalid-params"),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("scrappey#http gates: no browser-only fields, cmd a closed set", async () => {
    for (
        const body of [
            { ...GET, pageUrl: "https://example.com" },
            { ...GET, browserActions: [{ type: "click" }] },
            { ...GET, screenshot: true },
            { ...GET, requestType: "browser" },
            { ...GET, cmd: "sessions.create" },
            { cmd: "request.get" },
        ]
    ) {
        await assertRejects(
            () => estimate(body as Json),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: "scrappey#http live: GET (gated on SCRAPPEY_API_KEY)",
    ignore: liveSkip("scrappey"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: GET },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        const out = result.output as Record<string, Record<string, unknown>>;
        assertEquals(out.solution.type, "request");
        assertEquals(typeof out.solution.response, "string");
        assertEquals(typeof result.usage.credits.default, "number");
        assertEquals(Object.keys(result.usage.evidence), ["CALL"]);
    },
});
