import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "scrapely#enrich/email";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} happy: a valid email draws 1 enrichment credit, never the data balance`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { handle: "theodormarcu" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}enrich-email-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    // no vendor meter on this response: the derived fold settles
    assertEquals(result.usage, {
        credits: { enrichment: 1 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.emailValidity, "valid");
    assertEquals(output.domain, "cognition.com");
});

Deno.test(`${ID} estimate: one credit per handle`, async () => {
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), {
            body: { handle: "@paulg" },
        }),
        { credits: { enrichment: 1 }, evidence: { RESULT: 1 } },
    );
});

Deno.test(`${ID} evidence: unverified or missing email is free`, async () => {
    const unit = await testSealedUnit(ID);
    const base = await loadFixture(`${chains}enrich-email-ok.json`);
    for (
        const patch of [
            { emailValidity: "unverified" },
            { email: null, emailValidity: null },
        ]
    ) {
        const fixture = structuredClone(base);
        Object.assign(
            fixture.calls[0].res.body as Record<string, unknown>,
            patch,
        );
        const result = await runEndpoint({
            unit,
            input: { body: { handle: "theodormarcu" } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    }
});
