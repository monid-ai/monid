import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const fixturesDir = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test("seltz#v1/fetch (synthetic): bills the page that was read, not the one that failed", async () => {
    const unit = await testSealedUnit("seltz#v1/fetch");
    assertEquals(unit.doc.request.url, "https://api.seltz.ai/v1/fetch");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-fetch-partial.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                urls: ["https://example.com/", "https://example.invalid/"],
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.001 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals((output.results as unknown[]).length, 2);
});

Deno.test("seltz#v1/fetch (synthetic 401): data, zero usage", async () => {
    const unit = await testSealedUnit("seltz#v1/fetch");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-unauthorized.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: { urls: ["https://example.com/"] } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("seltz#v1/fetch: input gates", async () => {
    const unit = await testSealedUnit("seltz#v1/fetch");
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-fetch-partial.json`,
    );
    const urls = Array.from(
        { length: 21 },
        (_, i) => `https://example.com/${i}`,
    );
    const rejected: Json[] = [
        {},
        { urls: [] },
        { urls },
        { urls: ["https://example.com/"], max_age_seconds: -1 },
        { urls: ["https://example.com/"], timeout_ms: -1 },
        { urls: ["https://example.com/"], api_key: "not-allowed-here" },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const accepted: Json[] = [
        { urls: urls.slice(0, 20) },
        { urls: ["https://example.com/"], max_age_seconds: 0 },
        { urls: ["https://example.com/"], timeout_ms: 999 },
        { urls: ["https://example.com/"], timeout_ms: 75001 },
        {
            urls: ["https://example.com/"],
            max_age_seconds: null,
            timeout_ms: null,
        },
    ];
    // The replay fixture matches on method and URL only, so record the body
    // that reaches the wire: every accepted field, nulls included, is sent.
    const sent: Json[] = [];
    const response = fixture.calls[0].res;
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_url, init) => {
                sent.push(JSON.parse(String(init?.body)));
                return Promise.resolve(
                    Response.json(response.body, { status: response.status }),
                );
            },
        }),
    }).load(unit);
    for (const body of accepted) {
        sent.length = 0;
        const result = await loaded.run({ body });
        assertEquals(result.isProviderError, false, JSON.stringify(body));
        assertEquals(sent, [body]);
    }
});

Deno.test({
    name: "seltz#v1/fetch live (gated on SELTZ_API_KEY)",
    ignore: liveSkip("seltz"),
    fn: async () => {
        const unit = await testSealedUnit("seltz#v1/fetch");
        const result = await runEndpoint({
            unit,
            input: { body: { urls: ["https://example.com/"] } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        const results = output.results as Record<string, unknown>[];
        assertEquals(results.length, 1);
        assertEquals(results[0].requested_url, "https://example.com/");
        // One URL can fail inside a 200, so either status is a valid answer.
        assert(
            results[0].status === "ok" || results[0].status === "error",
            JSON.stringify(results[0]),
        );
    },
});
