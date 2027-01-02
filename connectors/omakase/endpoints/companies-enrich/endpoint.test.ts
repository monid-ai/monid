import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { liveCompanyId } from "../../test-support.ts";

const ID = "omakase#companies/enrich";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const QUERY = { id: "0000000000000001" };

const replay = async (
    scenario: string,
    queryParams: Record<string, Json> = QUERY,
) => {
    const fixture = await loadFixture(
        `${fixturesDir}synthetic-${scenario}.json`,
    );
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams },
        mode: "replay",
        fixture,
    });
    return { result, body: fixture.calls[0].res.body };
};

const estimate = async (queryParams: Record<string, Json>) =>
    estimateEndpoint(await testSealedUnit(ID), { queryParams });

Deno.test(`${ID} happy (synthetic): a match settles 0.2 credit and the meter is stripped`, async () => {
    const { result, body } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.2 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, {
        company: (body as { company: Json }).company,
    });
});

Deno.test(`${ID} sparse (synthetic): null fields pass through at the same charge`, async () => {
    const { result, body } = await replay("sparse");
    assertEquals(result.usage, {
        credits: { default: 0.2 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, {
        company: (body as { company: Json }).company,
    });
});

Deno.test(`${ID} zero charge (synthetic): credits_used 0 settles zero, not the rate card`, async () => {
    const { result, body } = await replay("zero-charge");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(result.output, {
        company: (body as { company: Json }).company,
    });
});

Deno.test(`${ID} other charge (synthetic): the vendor's figure settles and the rate card is reported beside it`, async () => {
    const { result } = await replay("other-charge");
    assertEquals(result.usage, {
        credits: { default: 0.1 },
        evidence: { RESULT: 1 },
        mismatch: { derived: { default: 0.2 } },
    });
});

Deno.test(`${ID} miss (synthetic 404): error-as-data, zero usage`, async () => {
    const { result, body } = await replay("miss");
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "The requested resource was not found.",
        error_code: "not_found",
        raw: body,
    });
});

Deno.test(`${ID} provider error (synthetic 401): zero usage`, async () => {
    const { result } = await replay("provider-error");
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: the estimate holds one match`, async () => {
    assertEquals(await estimate(QUERY), {
        credits: { default: 0.2 },
        evidence: { RESULT: 1 },
    });
});

Deno.test(`${ID}: the schema gate refuses bad input before the wire`, async () => {
    for (
        const bad of [
            {},
            { id: "" },
            { id: "000000000000001" },
            { id: "00000000000000001" },
            { id: "000000000000000a" },
            { domain: "" },
            { domain: "example" },
            { domain: "Example.co.jp" },
            { domain: "https://example.co.jp" },
            { domain: "a.".repeat(126) + "jp" },
            { corporate_number: "000000000000" },
            { corporate_number: "00000000000000" },
            { corporate_number: "000000000000a" },
            { id: "0000000000000001", domain: "example.co.jp" },
            { id: "0000000000000001", corporate_number: "0000000000000" },
            { corporate_number: "0000000000000", domain: "example.co.jp" },
            { name: "架空見本第一株式会社" },
        ] as Record<string, Json>[]
    ) {
        await assertRejects(
            () => replay("happy", bad),
            Error,
            "INVALID_INPUT",
            JSON.stringify(bad),
        );
    }
});

Deno.test(`${ID}: the schema gate accepts every documented form`, async () => {
    for (
        const good of [
            { id: "0000000000000001" },
            { corporate_number: "0000000000000" },
            { domain: "example.co.jp" },
            { domain: "www.example.co.jp" },
        ] as Record<string, Json>[]
    ) {
        assertEquals((await estimate(good)).credits, { default: 0.2 });
    }
});

Deno.test({
    name:
        `${ID} live (gated on OMAKASE_API_KEY): a second read is charged again`,
    ignore: liveSkip("omakase"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const input = { queryParams: { id: await liveCompanyId() } };
        // a relay key pays for every read; a standard key fails the second
        for (const read of ["first", "second"]) {
            const result = await runEndpoint({ unit, input, mode: "live" });
            assertEquals(result.httpStatus, 200);
            // messages only: a diff would print a real company
            const { company } = result.output as { company?: Json };
            const { id, name } = (company ?? {}) as Record<string, Json>;
            assert(typeof id === "string", "id is not a string");
            assert(typeof name === "string", "name is not a string");
            const charged = result.usage.credits.default;
            assert(
                typeof charged === "number" && charged > 0,
                `the ${read} read was not charged`,
            );
        }
    },
});
