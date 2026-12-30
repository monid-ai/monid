import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "anchorbrowser#tools/fetch/webpage";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));

Deno.test(`${ID} ok (recorded 2026-12-07): the HTML comes back as a string, one flat page billed`, async () => {
    const fixture = await loadFixture(`${chains}unlocker-ok.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { url: "https://example.com" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.00095 },
        evidence: { CALL: 1 },
    });
    // no output mapping on this doc: the recorded body IS the contract
    assertEquals(result.output, fixture.calls[0].res.body);
    assert(String(result.output).includes("<title>Example Domain</title>"));
});

Deno.test(`${ID} unresolved host (recorded 2026-12-07): 422 is data, settles at zero`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { url: "https://no-such-host-zzqx-monid-check.invalid/" },
        },
        mode: "replay",
        fixture: await loadFixture(`${chains}unlocker-unresolved-host.json`),
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, unknown>).message,
        "Could not resolve host",
    );
});

Deno.test(`${ID} errors about the operator's key or account read as provider_unavailable, with no raw body`, async () => {
    const unit = await testSealedUnit(ID);
    // a wrong key (recorded 2026-12-29), and the two bodies Anchor documents
    // for an account out of credits and a rate-limited key
    const cases: [string, number, string][] = [
        [
            "unlocker-wrong-key",
            401,
            "Service temporarily unavailable. Retry later.",
        ],
        [
            "synthetic-unlocker-no-credits",
            402,
            "Service temporarily unavailable. Retry later.",
        ],
        [
            "synthetic-unlocker-rate-limited",
            429,
            "Anchor Browser is at capacity. Retry in a minute.",
        ],
    ];
    for (const [name, status, message] of cases) {
        const result = await runEndpoint({
            unit,
            input: { body: { url: "https://example.com" } },
            mode: "replay",
            fixture: await loadFixture(`${chains}${name}.json`),
        });
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        // the whole output: relayed, the vendor's words would tell an agent
        // to fix a key or top up a wallet that is not its user's
        assertEquals(result.output, { code: "provider_unavailable", message });
    }
});

Deno.test(`${ID} estimate: one flat page, whatever the options`, async () => {
    const unit = await testSealedUnit(ID);
    const bodies: Json[] = [
        { url: "https://example.com" },
        {
            url: "https://example.com",
            options: { return_partial_on_timeout: false },
        },
    ];
    for (const body of bodies) {
        assertEquals(await estimateEndpoint(unit, { body }), {
            credits: { default: 0.00095 },
            evidence: { CALL: 1 },
        });
    }
});

Deno.test(`${ID} input: a non-boolean option, a non-http url or an undocumented key is refused`, async () => {
    const unit = await testSealedUnit(ID);
    const bad: Json[] = [
        {
            url: "https://example.com",
            options: { return_partial_on_timeout: "false" },
        },
        { url: "ftp://example.com" },
        { url: "HTTPS:// bad host" },
        { url: "https://[" },
        { url: "https://example.com:port/" },
        // the price is one flat rate for the documented call: a key
        // Anchor's page does not list is not forwarded
        { url: "https://example.com", sessionId: "someone-elses-session" },
        { url: "https://example.com", options: { proxy: "residential" } },
    ];
    for (const body of bad) {
        let rejected = false;
        try {
            await runEndpoint({ unit, input: { body }, mode: "replay" });
        } catch (error) {
            rejected = String(error).includes("INVALID_INPUT");
        }
        assert(rejected, `${JSON.stringify(body)} must be rejected`);
    }
    // the near-twin with a real boolean passes (estimate validates input)
    assertEquals(
        (await estimateEndpoint(unit, {
            body: {
                url: "https://example.com",
                options: { return_partial_on_timeout: false },
            },
        })).credits,
        { default: 0.00095 },
    );
});

Deno.test(`${ID} input: an upper-case scheme, a non-ASCII path and an IPv6 host are still valid urls`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const url of [
            "HTTPS://example.com",
            "https://de.wikipedia.org/wiki/München",
            "http://[2001:db8::1]:8080/path?q=1#top",
        ]
    ) {
        assertEquals(
            (await estimateEndpoint(unit, { body: { url } })).credits,
            { default: 0.00095 },
        );
    }
});

Deno.test({
    name: `${ID} live (gated on ANCHORBROWSER_API_KEY)`,
    ignore: liveSkip("anchorbrowser"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { url: "https://example.com" } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200, JSON.stringify(result.output));
        assert(String(result.output).includes("Example Domain"));
        // the flat rate is pinned by the replay and estimate tests: here,
        // that one call settled on the pool
        assertEquals(result.usage.evidence, { CALL: 1 });
        assertEquals(typeof result.usage.credits.default, "number");
    },
});
