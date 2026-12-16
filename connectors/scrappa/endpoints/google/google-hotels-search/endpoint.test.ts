import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { getPath } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    assertProviderError,
    assertSchemaGate,
    assertUsageShape,
} from "../../../test-helpers.ts";

const ID = "scrappa#google-hotels/search";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH = "$.properties";

/** A date `days` from today, YYYY-MM-DD: live runs must not search the past. */
const daysAhead = (days: number): string =>
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

Deno.test(`${ID} happy (recorded): one credit, the vendor body relayed untouched`, async () => {
    const fixture = await loadFixture(`${FIXTURES}happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            queryParams: {
                "q": "Berlin",
                "check_in_date": "2027-03-10",
                "check_out_date": "2027-03-12",
            },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(
        result.usage,
        { credits: { default: 1 }, evidence: { RESULT: 1 } },
    );
    // no fromResponse: the body arrives exactly as the vendor sent it
    const body = fixture.calls[0].res.body;
    assertEquals(result.output, body);
    const found = getPath(body, RESULT_PATH);
    assert(
        Array.isArray(found) && found.length > 0,
        "the fixture carries results",
    );
});

Deno.test(`${ID} provider error: a 401 is data and bills nothing`, async () => {
    await assertProviderError(ID, FIXTURES);
});

Deno.test(`${ID} schema gate: a bad value is refused, its near-twin passes`, async () => {
    await assertSchemaGate(ID, { adults: 11 }, { adults: 10 });
    await assertSchemaGate(
        ID,
        { check_in_date: "2027-02-30" },
        { check_in_date: "2027-02-28" },
    );
    await assertSchemaGate(
        ID,
        { check_out_date: "12.03.2027" },
        { check_out_date: "2027-03-12" },
    );
    await assertSchemaGate(ID, { hotel_class: "1" }, { hotel_class: "4" });
    await assertSchemaGate(ID, { hotel_class: "4,6" }, { hotel_class: "4,5" });
    await assertSchemaGate(ID, { hotel_class: "" }, { hotel_class: "2" });
    await assertSchemaGate(ID, { next_page_token: "" }, {
        next_page_token: "abc",
    });
    await assertSchemaGate(ID, { property_token: "" }, {
        property_token: "abc",
    });
    await assertSchemaGate(ID, { currency: "E1R" }, { currency: "EUR" });
    await assertSchemaGate(ID, { gl: "1s" }, { gl: "de" });
});

Deno.test({
    name: `${ID} live (gated on SCRAPPA_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("scrappa"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        let result = await runEndpoint({
            unit,
            input: {
                queryParams: {
                    "q": "Berlin",
                    "check_in_date": daysAhead(30),
                    "check_out_date": daysAhead(32),
                },
            },
            mode: "live",
        });
        // a briefly unavailable upstream answers a free, retryable 503
        for (
            let attempt = 0;
            attempt < 3 && result.httpStatus === 503;
            attempt++
        ) {
            await new Promise((resolve) => setTimeout(resolve, 3_000));
            result = await runEndpoint({
                unit,
                input: {
                    queryParams: {
                        "q": "Berlin",
                        "check_in_date": daysAhead(30),
                        "check_out_date": daysAhead(32),
                    },
                },
                mode: "live",
            });
        }
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertUsageShape(result.usage);
        const found = getPath(result.output, RESULT_PATH);
        assert(Array.isArray(found), "the result group is an array");
    },
});
