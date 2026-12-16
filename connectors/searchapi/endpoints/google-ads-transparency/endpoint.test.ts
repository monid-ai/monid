import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "searchapi#google/ads-transparency";
const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));
const query = { "domain": "tesla.com", "time_period": "last_30_days" };

Deno.test(`${ID} happy (recorded): 1 search, engine pinned`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { queryParams: query },
        mode: "replay",
        fixture: await loadFixture(
            `${fixtures}google-ads-transparency-ok.json`,
        ),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 1 },
        evidence: { CALL: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.ad_creatives !== undefined, true);
    assertEquals(
        (output.search_parameters as Record<string, unknown>).engine,
        "google_ads_transparency_center",
    );
});

Deno.test(`${ID} schema gate: the caller cannot set the engine or unknown keys`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${fixtures}google-ads-transparency-ok.json`,
    );
    for (
        const queryParams of [
            { ...query, engine: "bing" },
            { ...query, not_a_param: "x" },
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
        assertEquals(output.ad_creatives !== undefined, true);
    },
});
