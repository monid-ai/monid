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

Deno.test(`${ID} happy: a valid email costs $0.05, the charged_usd claim agrees and is plucked`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { handle: "theodormarcu" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}enrich-email-ok.json`),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.05 },
        evidence: { RESULT: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals("charged_usd" in output, false);
    assertEquals(output.charged_credits, 0);
    assertEquals(output.emailValidity, "valid");
    assertEquals(output.domain, "cognition.com");
});

Deno.test(`${ID} estimate: $0.05 per handle`, async () => {
    assertEquals(
        await estimateEndpoint(await testSealedUnit(ID), {
            body: { handle: "@paulg" },
        }),
        { credits: { default: 0.05 }, evidence: { RESULT: 1 } },
    );
});

Deno.test(`${ID} evidence: unverified, missing, or already-paid email is free`, async () => {
    const unit = await testSealedUnit(ID);
    const base = await loadFixture(`${chains}enrich-email-ok.json`);
    for (
        const patch of [
            { emailValidity: "unverified", charged_usd: 0 },
            { email: null, emailValidity: null, charged_usd: 0 },
            // a re-lookup of a handle already paid for: still valid, but the
            // vendor reports charged_usd 0 — the zero claim prunes, so the
            // evidence must count 0 or the fold would bill $0.05
            { charged_usd: 0 },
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
