import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "scrappa#flights/v2/round-trip";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH: string[] = ["flights"];

const at = (body: Json, path: string[]): Json | undefined => {
    let node: Json | undefined = body;
    for (const key of path) {
        if (typeof node !== "object" || node === null || Array.isArray(node)) {
            return undefined;
        }
        node = (node as Record<string, Json>)[key];
    }
    return node;
};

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
                "return_date": "2027-03-17",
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
    const found = at(body, RESULT_PATH);
    assert(
        Array.isArray(found) && found.length > 0,
        "the fixture carries results",
    );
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
                    "return_date": daysAhead(37),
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
                        "return_date": daysAhead(37),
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
        assertEquals(result.usage.credits.default, 1);
        const found = at(result.output, RESULT_PATH);
        assert(Array.isArray(found), "the result group is an array");
    },
});
