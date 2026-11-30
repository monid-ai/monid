import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "channel3#v1/browse";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const DISCLOSURE =
    "We may earn a commission when you buy through links on this page.";
const ONE_PAGE = { credits: { default: 1 }, evidence: { RESULT: 1 } };

const run = async (input: RunInput, fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

const estimate = async (body: Json) =>
    await estimateEndpoint(await testSealedUnit(ID), { body });

Deno.test(`${ID} happy (recorded): one credit per page, rates stripped, disclosure added`, async () => {
    const result = await run(
        { body: { filters: { brand_ids: ["brd-synthetic-1"] }, limit: 2 } },
        "products-page",
    );
    assertEquals(result.usage, ONE_PAGE);
    const output = result.output as Record<string, Json>;
    assertEquals(output.disclosure, DISCLOSURE);
    assertEquals(JSON.stringify(output).includes("max_commission_rate"), false);
});

Deno.test(`${ID} an empty page is free and still carries the disclosure`, async () => {
    const result = await run(
        { body: { filters: { category_ids: ["sneakers"] } } },
        "products-empty",
    );
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(
        (result.output as Record<string, Json>).disclosure,
        DISCLOSURE,
    );
});

Deno.test(`${ID} provider error: a 422 is data and bills nothing`, async () => {
    const result = await run(
        { body: { filters: { category_ids: ["not-a-category"] } } },
        "synthetic-validation-error-post",
    );
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} schema gate: a browse needs a non-empty brand, category or website scope`, async () => {
    const bad: Json[] = [
        {},
        { filters: {} },
        { filters: { brand_ids: [] } },
        { filters: { brand_ids: null } },
        { filters: { gender: "male" } },
        { filters: { exclude_brand_ids: ["brd-synthetic-1"] } },
        {
            filters: { category_ids: ["sneakers"] },
            config: { mode: "agentic" },
        },
        {
            filters: { category_ids: ["sneakers"] },
            config: { collection_id: "col_1" },
        },
    ];
    for (const body of bad) {
        await assertRejects(
            () => estimate(body),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    for (const scope of ["brand_ids", "category_ids", "website_ids"]) {
        assertEquals(
            await estimate({ filters: { [scope]: ["x"], gender: "female" } }),
            ONE_PAGE,
            scope,
        );
    }
});

Deno.test({
    name: `${ID} live (gated on CHANNEL3_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("channel3"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: { filters: { website_ids: ["nike.com"] }, limit: 2 },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as Record<string, Json>;
        assert(Array.isArray(output.products));
        assertEquals(output.disclosure, DISCLOSURE);
    },
});
