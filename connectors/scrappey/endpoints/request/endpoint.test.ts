import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "scrappey#request";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const chain = (name: string) => loadFixture(`${chains}${name}.json`);
const GET = { cmd: "request.get", url: "https://example.com" };

const replay = async (body: Json, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await chain(fixture),
    });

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

const usageOf = (
    browser: number,
    http: number,
    extra: number,
    total: number,
) => ({
    credits: { default: total },
    evidence: {
        browser_request: browser,
        http_request: http,
        additional_cost: extra,
    },
});

Deno.test("scrappey#request wire: the validated input is the body, untouched", async () => {
    let sent: unknown;
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent = JSON.parse(String(init?.body));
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
    const body = {
        cmd: "request.post",
        url: "https://httpbin.org/post",
        postData: { a: 1 },
        customHeaders: { "content-type": "application/json" },
        browserActions: [{ type: "wait", wait: 2 }],
    };
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ body });
    assertEquals(sent, body);
});

Deno.test("scrappey#request browser success: 1 credit, relayed verbatim", async () => {
    const fixture = await chain("browser-ok");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: GET },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, usageOf(1, 0, 0, 1));
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("scrappey#request HTTP success: the base reads solution.type — 0.1", async () => {
    const fixture = await chain("http-ok");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { ...GET, requestType: "request" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.usage, usageOf(0, 1, 0, 0.1));
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("scrappey#request solved captcha: additionalCost 0.6 adds 0.6", async () => {
    const result = await replay(
        { ...GET, automaticallySolveCaptchas: true },
        "synthetic-captcha-ok",
    );
    assertEquals(result.usage, usageOf(1, 0, 6, 1.6));
});

Deno.test("scrappey#request autoparse: estimate and settle agree at 6", async () => {
    const body = { ...GET, autoparse: true, structure: { title: "str" } };
    assertEquals(await estimate(body), usageOf(1, 0, 50, 6));
    const result = await replay(body, "synthetic-autoparse-ok");
    assertEquals(result.usage, usageOf(1, 0, 50, 6));
});

Deno.test("scrappey#request estimates: base by requestType, plus autoparse", async () => {
    assertEquals(await estimate(GET), usageOf(1, 0, 0, 1));
    assertEquals(
        await estimate({ ...GET, requestType: "request" }),
        usageOf(0, 1, 0, 0.1),
    );
    assertEquals(
        await estimate({ ...GET, autoparse: true, model: "deepseek" }),
        usageOf(1, 0, 10, 2),
    );
    assertEquals(
        await estimate({ ...GET, requestType: "request", autoparse: true }),
        usageOf(0, 1, 50, 5.1),
    );
});

Deno.test("scrappey#request error: a blocked page is free", async () => {
    const result = await replay(GET, "synthetic-blocked");
    assertEquals(result.httpStatus, 502);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("scrappey#request gates: url required, cmd a closed set", async () => {
    await assertRejects(
        () => estimate({ cmd: "request.get" }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () => estimate({ ...GET, cmd: "sessions.list" }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () => estimate({ ...GET, requestType: "headless" }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: "scrappey#request live: browser GET (gated on SCRAPPEY_API_KEY)",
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
        assertEquals(out.data as unknown, "success");
        assertEquals(out.solution.verified, true);
        assertEquals(typeof out.solution.response, "string");
        assertEquals(typeof result.usage.credits.default, "number");
        assertEquals(
            Object.keys(result.usage.evidence).sort(),
            ["additional_cost", "browser_request", "http_request"],
        );
        assert(result.usage.evidence.browser_request === 1);
    },
});
