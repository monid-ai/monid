import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "trencherai#api/domain-intel";
const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = {
    queryParams: { "domain": "aitrencher.xyz", "checks": "dns,ssl,http" },
};
const PRICE = 0.002;

// synthetic-happy.json: no paid recording exists, so by the repo's rule it
// is `synthetic-`; its 200 body is the seller's own bazaar output example,
// copied verbatim from the live 402 PAYMENT-REQUIRED challenge.
Deno.test(`${ID} happy (synthetic: seller-declared 402 example): flat ${PRICE}`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixtures}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: PRICE },
        evidence: { CALL: 1 },
    });
    // whole-output comparison against the fixture body: checks every
    // field and the fixture's result count
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} 402 (recorded): zero-billed, named as x402`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${fixtures}payment-required.json`),
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, any>;
    assert((output.message as string).startsWith("payment_required"));
    assertEquals(output.raw.accepts[0].amount, "2000");
    assertEquals(output.raw.accepts[0].network, "eip155:8453");
});

Deno.test(`${ID} schema gate: bad input never reaches the wire`, async () => {
    const unit = await testSealedUnit(ID);
    // localhost, an IP address, a missing domain, a URL instead of a domain, an unknown check
    for (
        const queryParams of [
            { "domain": "localhost" },
            { "domain": "127.0.0.1" },
            {},
            { "domain": "https://aitrencher.xyz" },
            { "domain": "aitrencher.xyz", "checks": "whois" },
        ] as Record<string, Json>[]
    ) {
        // no fixture: any upstream call would fail loudly
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { queryParams },
                    mode: "replay",
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    // the accepted twin passes the gate. Checked through the PURE
    // estimate, so no fixture and no wire call.
    assertEquals(await estimateEndpoint(unit, INPUT), {
        credits: { default: PRICE },
        evidence: { CALL: 1 },
    });
});

/** Opt-in live gate: this provider has no credential (x402), so the
 *  credential-based liveSkip cannot gate it (design D1). Without a payer
 *  the live call only ever receives the free 402 challenge. */
Deno.test({
    name: `${ID} live (opt-in TRENCHERAI_LIVE=1; unpaid 402 only)`,
    ignore: Deno.env.get("TRENCHERAI_LIVE") !== "1",
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: INPUT, mode: "live" });
        assertEquals(result.httpStatus, 402, JSON.stringify(result.output));
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});
