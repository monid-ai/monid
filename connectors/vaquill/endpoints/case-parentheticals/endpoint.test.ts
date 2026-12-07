import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "vaquill#us/cases/{case_id}/parentheticals";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const INPUT = {
    "pathParams": { "case_id": "USCASE_0317200C1D24FE400868" },
    "queryParams": { "limit": 2 },
};

Deno.test(`${ID} happy`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}cl-case-parentheticals-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        "credits": { "default": 1 },
        "evidence": { "RESULT": 1 },
    });
});

Deno.test(`${ID} provider error: a 401 bills nothing`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}cl-case-parentheticals-unauthorized.json`,
        ),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: bad input is refused before the wire`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${FIXTURES}cl-case-parentheticals-ok.json`,
    );
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    "pathParams": { "case_id": "x" },
                    "queryParams": { "limit": 2 },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test(`${ID} empty: free to the caller`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            "pathParams": { "case_id": "USCASE_0317200C1D24FE400868" },
            "queryParams": { "offset": 10000 },
        },
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}cl-case-parentheticals-empty-ok.json`,
        ),
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, {});
});

Deno.test({
    name: `${ID} live (gated on VAQUILL_API_KEY)`,
    ignore: liveSkip("vaquill"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
    },
});
