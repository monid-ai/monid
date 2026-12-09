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
    assertInputGate,
    assertProviderError,
    assertSchemaGate,
    assertUsageShape,
} from "../../../test-helpers.ts";

const ID = "scrappa#linkedin/company";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH = "$.name";

Deno.test(`${ID} happy (recorded): one credit, the vendor body relayed untouched`, async () => {
    const fixture = await loadFixture(`${FIXTURES}happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            queryParams: {
                "url": "https://www.linkedin.com/company/anthropicresearch",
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
        typeof found === "string" && found.length > 0,
        "the fixture carries the field",
    );
});

Deno.test(`${ID} provider error: a 401 is data and bills nothing`, async () => {
    await assertProviderError(ID, FIXTURES);
});

Deno.test(`${ID} schema gate: a bad value is refused, its near-twin passes`, async () => {
    await assertSchemaGate(ID, { maximum_cache_age: 0 }, {
        maximum_cache_age: 1,
    });
    await assertSchemaGate(ID, { url: "" }, {
        url: "https://www.linkedin.com/company/anthropicresearch",
    });
});

Deno.test(`${ID} input gate: a call needs a url or a company_id`, async () => {
    await assertInputGate(
        ID,
        [
            { queryParams: {} },
            { queryParams: { url: "" } },
            {
                queryParams: { use_cache: true },
            },
            { queryParams: { company_id: "0" } },
            {
                queryParams: {
                    url: "https://www.linkedin.com/company/anthropicresearch",
                    company_id: "74126343",
                },
            },
        ],
        [{
            queryParams: {
                url: "https://www.linkedin.com/company/anthropicresearch",
            },
        }, {
            queryParams: { company_id: "74126343" },
        }],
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
                    "url": "https://www.linkedin.com/company/anthropicresearch",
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
                        "url":
                            "https://www.linkedin.com/company/anthropicresearch",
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
        assert(
            typeof found === "string" && found.length > 0,
            "the field is present",
        );
    },
});
