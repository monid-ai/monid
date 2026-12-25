import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "theirstack#v1/companies/buying_intents";
const STRIPE = { company_domain: "stripe.com" };

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("theirstack#v1/companies/buying_intents: a lookup that finds rows bills three credits, whatever the number of rows", async () => {
    const result = await run("company-buying-intents.json", STRIPE);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 3 },
        evidence: { RESULT: 1 },
    });
    assertEquals((result.output as { data: unknown[] }).data.length, 2);
});

Deno.test("theirstack#v1/companies/buying_intents: a lookup that finds nothing is free", async () => {
    const result = await run("company-keywords-empty.json", {
        company_domain: "unknown.example",
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("theirstack#v1/companies/buying_intents estimate: three credits", async () => {
    const estimate = await estimateEndpoint(await testSealedUnit(ID), {
        body: STRIPE,
    });
    assertEquals(estimate.credits, { default: 3 });
});

Deno.test("theirstack#v1/companies/buying_intents: the gate rejects the internal company_id", async () => {
    await assertRejects(
        () =>
            run("company-buying-intents.json", {
                ...STRIPE,
                company_id: "1234567890",
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: "theirstack#v1/companies/buying_intents live: one company's rows",
    ignore: liveSkip("theirstack"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { ...STRIPE, limit: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assert(Array.isArray((result.output as { data: unknown[] }).data));
    },
});
