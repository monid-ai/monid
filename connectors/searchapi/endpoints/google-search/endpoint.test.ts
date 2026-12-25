import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "searchapi#google/search";
const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const query = { "q": "chatgpt" };

Deno.test(`${ID} happy (recorded): 1 search, engine pinned`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixtures}google-search-ok.json`);
    const result = await runEndpoint({
        unit,
        input: { queryParams: query },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
    const output = result.output as Record<string, unknown>;
    assertEquals(
        (output.search_parameters as Record<string, unknown>).engine,
        "google",
    );
});

Deno.test(`${ID} no results (200 with error): billed, as the vendor bills it`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: {
            queryParams: { q: '"qxzvjwkpbfmtlqhgxzrpwvykdqjzv8302957146"' },
        },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}no-results.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    assertEquals(
        (result.output as Record<string, unknown>).error,
        "Google didn't return any results.",
    );
});

Deno.test(`${ID} provider error (recorded 401): zero usage, vendor message`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: { q: "test" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}provider-error.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "Invalid API key.",
    );
});

Deno.test(`${ID} schema gate: the caller cannot set the engine or unknown keys, or omit every selector`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixtures}google-search-ok.json`);
    for (
        const queryParams of [
            { ...query, engine: "bing" },
            { ...query, not_a_param: "x" },
            {},
        ]
    ) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
});

Deno.test({
    name: `${ID} live (gated on SEARCHAPI_API_KEY)`,
    ignore: liveSkip("searchapi"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { queryParams: query },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, unknown>;
        assertEquals(output.organic_results !== undefined, true);
    },
});
