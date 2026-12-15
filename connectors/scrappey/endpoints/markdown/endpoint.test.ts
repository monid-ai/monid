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

const ID = "scrappey#markdown";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const chain = (name: string) => loadFixture(`${chains}${name}.json`);
const URL_ONLY = { url: "https://example.com" };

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

Deno.test("scrappey#markdown wire: pins cmd, markdown and filter", async () => {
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
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ body: { ...URL_ONLY, proxyCountry: "Germany" } });
    assertEquals(sent, {
        url: "https://example.com",
        proxyCountry: "Germany",
        cmd: "request.get",
        markdown: true,
        filter: ["markdown", "currentUrl", "statusCode"],
    });
});

Deno.test("scrappey#markdown success: {url, markdown}, no invented statusCode", async () => {
    const fixture = await chain("markdown-ok");
    const solution = (fixture.calls[0].res.body as Record<string, Json>)
        .solution as Record<string, Json>;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: URL_ONLY },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    // recorded live: a browser solution carries no statusCode
    assertEquals(result.output, {
        url: solution.currentUrl,
        markdown: solution.markdown,
    });
    assertEquals(result.usage, usageOf(1, 0, 0, 1));
});

Deno.test("scrappey#markdown estimates: 1 in a browser, 0.1 over HTTP", async () => {
    assertEquals(await estimate(URL_ONLY), usageOf(1, 0, 0, 1));
    assertEquals(
        await estimate({ ...URL_ONLY, requestType: "request" }),
        usageOf(0, 1, 0, 0.1),
    );
});

Deno.test("scrappey#markdown error: a selector with no match (live 500) is free", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: URL_ONLY },
        mode: "replay",
        fixture: await chain("css-selector-no-match"),
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("scrappey#markdown gates: url required; pinned fields are not inputs", async () => {
    for (
        const body of [
            {},
            { ...URL_ONLY, cmd: "request.post" },
            { ...URL_ONLY, filter: ["response"] },
            { ...URL_ONLY, markdown: false },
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
    name: "scrappey#markdown live (gated on SCRAPPEY_API_KEY)",
    ignore: liveSkip("scrappey"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: URL_ONLY },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        const out = result.output as Record<string, unknown>;
        assertEquals(typeof out.url, "string");
        assertEquals(typeof out.markdown, "string");
        assertEquals(typeof result.usage.credits.default, "number");
        assertEquals(
            Object.keys(result.usage.evidence).sort(),
            ["additional_cost", "browser_request", "http_request"],
        );
    },
});
