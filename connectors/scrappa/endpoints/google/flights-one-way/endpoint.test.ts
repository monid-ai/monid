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

const ID = "scrappa#flights/one-way";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH = "$.flights";

/** A date `days` from today, YYYY-MM-DD: live runs must not search the past. */
const daysAhead = (days: number): string =>
    new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

Deno.test(`${ID} happy (recorded): one credit, the vendor body relayed untouched`, async () => {
    const fixture = await loadFixture(`${FIXTURES}happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            queryParams: {
                "origin": "BER",
                "destination": "LHR",
                "departure_date": "2027-03-10",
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
    await assertSchemaGate(ID, { adults: 10 }, { adults: 9 });
    await assertSchemaGate(ID, { bags: 1 }, { bags: 0 });
    await assertSchemaGate(ID, { bags: 2 }, { bags: "0" });
    await assertSchemaGate(
        ID,
        { departure_date: "2027-02-30" },
        { departure_date: "2027-02-28" },
    );
    await assertSchemaGate(
        ID,
        { departure_date: "10.03.2027" },
        { departure_date: "2027-03-10" },
    );
    await assertSchemaGate(ID, { currency: "E1R" }, { currency: "EUR" });
    await assertSchemaGate(ID, { "airlines[]": ["B"] }, {
        "airlines[]": ["ba", "LH"],
    });
});

Deno.test(`${ID} provider error: a past departure_date is a 422, data and free`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            queryParams: {
                origin: "BER",
                destination: "LHR",
                departure_date: "2020-01-01",
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}validation-error.json`),
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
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
                    "origin": "BER",
                    "destination": "LHR",
                    "departure_date": daysAhead(30),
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
                        "origin": "BER",
                        "destination": "LHR",
                        "departure_date": daysAhead(30),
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
