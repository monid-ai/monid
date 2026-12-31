import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    liveSkip,
    loadFixture,
    replayFetch,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const ID = "salmo#api/v1/proof";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

// Use an explicit empty credential resolver instead of runEndpoint() until the
// deferred engine/auth.ts credentialFieldsOf fix handles properties: {}.
function emptyCredentialTransport(fetchImpl?: typeof fetch) {
    return directTransport({
        params: () => Promise.resolve({}),
        ...(fetchImpl ? { fetch: fetchImpl } : {}),
    });
}

Deno.test("salmo: bundle provenance — shared auth.inject and synthesized FREE usage fns", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("salmo#"))
        .sort();
    assertEquals(ids, [
        "salmo#api/v1/leagues",
        "salmo#api/v1/overview",
        "salmo#api/v1/proof",
    ]);
    const first = bundle.endpoints[ids[0]];
    const authKey = first.auth.inject.$fn.key;
    const synthesizedKey = first.usage.estimate.$fn.key;
    assertEquals(
        bundle.fnTable[synthesizedKey].provenance,
        "core#usage.synthesizedEmpty",
    );
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, authKey, id);
        assertEquals(doc.usage.model.kind, "FREE", id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.usage.estimate.$fn.key, synthesizedKey, id);
        assertEquals(doc.usage.evidence.$fn.key, synthesizedKey, id);
    }
});

Deno.test(`${ID}: offline replay without vendor credentials`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const replay = replayFetch(fixture);
    let calls = 0;
    const transport = emptyCredentialTransport((url, init) => {
        assertEquals(new Headers(init?.headers).has("authorization"), false);
        assertEquals(new Headers(init?.headers).has("x-api-key"), false);
        calls++;
        return replay(url, init);
    });
    const loaded = await new Engine({ transport }).load(unit);
    const result = await loaded.run({});
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(calls, 1);
    assertEquals(unit.doc.auth.credentials.properties, {});
    assertEquals(await loaded.estimate({}), { credits: {}, evidence: {} });
    const out = result.output as {
        schema_version: string;
        generated_at_utc: string;
        freshness_note: string;
        primary_pinnacle_clv: {
            blended: boolean;
            coverage_ratio: number | null;
        };
        secondary_bfe_clv: {
            blended: boolean;
            coverage_ratio: number | null;
        };
        sharp_clv_coverage: { blended: boolean };
    };
    assertEquals(out.schema_version, "1.0");
    assertEquals(typeof out.generated_at_utc, "string");
    assertEquals(typeof out.freshness_note, "string");
    assertEquals(out.sharp_clv_coverage.blended, false);
    assertEquals(out.primary_pinnacle_clv.blended, false);
    assertEquals(out.secondary_bfe_clv.blended, false);
    await assertRejects(
        () => loaded.run({ queryParams: { unexpected: "blocked" } }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () => loaded.run({ body: { unexpected: true } }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(calls, 1);
});

Deno.test(`${ID}: nested sensitive fields removed offline`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const cleanBody = fixture.calls[0].res.body as Record<string, unknown>;
    const polluted = {
        ...cleanBody,
        best_odds: 2.2,
        best_bookmaker: "synthetic",
        sharp_open_odds: 1.8,
        sharp_close_odds: 1.9,
        bookmaker_offers: [{ book: "synthetic", odds: 2.2 }],
        extra_nested: [{
            best_odds: 2.1,
            best_bookmaker: "synthetic",
            sharp_open_odds: 1.7,
            sharp_close_odds: 1.8,
            bookmaker_offers: [],
            keep: true,
        }],
    };
    const transport = emptyCredentialTransport(() =>
        Promise.resolve(Response.json(polluted))
    );
    const loaded = await new Engine({ transport }).load(unit);
    const result = await loaded.run({});
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        ...cleanBody,
        extra_nested: [{ keep: true }],
    });
});

Deno.test(`${ID}: upstream failure is zero usage, no retry`, async () => {
    const unit = await testSealedUnit(ID);
    let calls = 0;
    const transport = emptyCredentialTransport(() => {
        calls++;
        return Promise.resolve(
            Response.json({ error: "unavailable" }, { status: 503 }),
        );
    });
    const loaded = await new Engine({ transport }).load(unit);
    const result = await loaded.run({});
    assertEquals(result.httpStatus, 503);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(calls, 1);
});

Deno.test({
    name: `${ID} live (gated on SALMO_API_KEY)`,
    ignore: liveSkip("salmo"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const loaded = await new Engine({
            transport: emptyCredentialTransport(),
        }).load(unit);
        const result = await loaded.run({});
        assertEquals(result.httpStatus, 200);
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const out = result.output as {
            schema_version: unknown;
            generated_at_utc: unknown;
            freshness_note: unknown;
            primary_pinnacle_clv: { blended: unknown; coverage_ratio: unknown };
            secondary_bfe_clv: { blended: unknown; coverage_ratio: unknown };
            sharp_clv_coverage: { blended: unknown };
            market_breakdown: unknown;
            chain_seal_audit: unknown;
        };
        assertEquals(out.schema_version, "1.0");
        assertEquals(typeof out.generated_at_utc, "string");
        assertEquals(typeof out.freshness_note, "string");
        assertEquals(out.sharp_clv_coverage.blended, false);
        assertEquals(out.primary_pinnacle_clv.blended, false);
        assertEquals(out.secondary_bfe_clv.blended, false);
        assert(
            out.primary_pinnacle_clv.coverage_ratio === null ||
                typeof out.primary_pinnacle_clv.coverage_ratio === "number",
        );
        assert(
            out.secondary_bfe_clv.coverage_ratio === null ||
                typeof out.secondary_bfe_clv.coverage_ratio === "number",
        );
        assert(Array.isArray(out.market_breakdown));
        assertEquals(typeof out.chain_seal_audit, "object");
        assert(out.chain_seal_audit !== null);
    },
});
