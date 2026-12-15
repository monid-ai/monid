import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("./fixtures/", import.meta.url));

const IDS = [
    "scrapely#search/posts",
    "scrapely#people/search",
    "scrapely#enrich/website",
    "scrapely#enrich/email",
    "scrapely#lists",
    "scrapely#lists/{list_id}",
    "scrapely#lists/{list_id}/users",
];

Deno.test("scrapely: seven endpoints, X-API-Key auth, two credit pools", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("scrapely#")).sort();
    assertEquals(ids, [...IDS].sort());
    // the pool SET is provider-wide: every doc's narrowed pools together
    const pools = new Set(
        ids.flatMap((id) => Object.keys(bundle.endpoints[id].usage.credits)),
    );
    assertEquals([...pools].sort(), ["default", "enrichment"]);
    // every doc shares the one provider auth fn
    const auth = new Set(
        ids.map((id) => bundle.endpoints[id].auth.inject.$fn.key),
    );
    assertEquals(auth.size, 1);
});

Deno.test("scrapely: each doc narrows to the pool it drains", async () => {
    const bundle = await testBundle();
    assertEquals(
        Object.keys(bundle.endpoints["scrapely#enrich/email"].usage.credits),
        ["enrichment"],
    );
    for (
        const id of [
            "scrapely#search/posts",
            "scrapely#people/search",
            "scrapely#enrich/website",
            "scrapely#lists",
        ]
    ) {
        assertEquals(
            Object.keys(bundle.endpoints[id].usage.credits),
            ["default"],
            id,
        );
    }
});

Deno.test("scrapely: only the list job carries a lifecycle; its stop cancels nothing", async () => {
    const bundle = await testBundle();
    for (const id of IDS) {
        const lifecycle = bundle.endpoints[id].lifecycle;
        if (id === "scrapely#lists") {
            // stop exists to SAY the job is still charging (UNRESOLVED),
            // not to cancel it — there is no cancel route upstream
            assert(lifecycle?.start && lifecycle.poll && lifecycle.stop, id);
        } else {
            assertEquals(lifecycle, undefined, id);
        }
    }
});

Deno.test("scrapely provider error (recorded 401): zero usage, envelope digested", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("scrapely#search/posts"),
        input: { body: { query: "cold email" } },
        mode: "replay",
        fixture: await loadFixture(`${chains}provider-error.json`),
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "Invalid API key",
        error: "Unauthorized",
        raw: { error: "Unauthorized", message: "Invalid API key" },
    });
});

Deno.test("scrapely 402 insufficient_balance (synthetic): free, our balance never leaks", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("scrapely#people/search"),
        input: { body: { bio_contains: ["founder"], limit: 10 } },
        mode: "replay",
        fixture: await loadFixture(
            `${chains}synthetic-insufficient-balance.json`,
        ),
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as {
        error: string;
        raw: Record<string, unknown>;
    };
    assertEquals(output.error, "insufficient_balance");
    assertEquals("balance_usd" in output.raw, false);
});

Deno.test("scrapely#enrich/email 402: our enrichment balance never leaks", async () => {
    const base = await loadFixture(
        `${chains}synthetic-insufficient-balance.json`,
    );
    const fixture = structuredClone(base);
    fixture.calls[0].res.body = {
        error: "Insufficient credits",
        message: "You have no enrichment credits remaining. Please " +
            "purchase more credits to continue.",
        enrichment_credits: 0,
    };
    const result = await runEndpoint({
        unit: await testSealedUnit("scrapely#enrich/email"),
        input: { body: { handle: "paulg" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 402);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { raw: Record<string, unknown> };
    assertEquals("enrichment_credits" in output.raw, false);
});
