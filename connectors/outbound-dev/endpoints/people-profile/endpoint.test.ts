import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "outbound-dev#people/profile";
const ANA = { linkedinUrl: "https://www.linkedin.com/in/ana-ruiz-ops" };

const run = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });

Deno.test("outbound-dev#people/profile: a profile found bills one row at $0.002", async () => {
    const result = await run("synthetic-people-profile.json", ANA);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.002 },
        evidence: { RESULT: 1 },
    });
    // The whole answer, so a row lost, repeated or changed fails here.
    const fixture = await loadFixture(`${chains}synthetic-people-profile.json`);
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("outbound-dev#people/profile: a profile not found settles ZERO", async () => {
    const result = await run("synthetic-people-search-empty.json", ANA);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("outbound-dev#people/profile: a refusal is zero-billed data", async () => {
    const result = await run("synthetic-validation-failed.json", ANA);
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("outbound-dev#people/profile estimate: one profile", async () => {
    const estimate = await estimateEndpoint(await testSealedUnit(ID), {
        body: ANA,
    });
    assertEquals(estimate.credits, { default: 0.002 });
});

Deno.test("outbound-dev#people/profile: the gate rejects a missing URL and any search field, and passes a bare slug", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${chains}synthetic-people-profile.json`);
    const refused: Json[] = [
        {},
        { linkedinUrl: "" },
        { ...ANA, limit: 5 },
        { ...ANA, query: "operations directors" },
    ];
    for (const body of refused) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: { body: { linkedinUrl: "ana-ruiz-ops" } },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: "outbound-dev#people/profile live: one profile or none",
    ignore: liveSkip("outbound-dev"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    linkedinUrl: "https://www.linkedin.com/in/williamhgates",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        const output = result.output as Record<string, unknown>;
        assert(Array.isArray(output.data));
        assert((output.data as unknown[]).length <= 1);
    },
});
