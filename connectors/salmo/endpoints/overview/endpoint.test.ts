import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    liveSkip,
    loadFixture,
    replayFetch,
    testSealedUnit,
} from "@shared/testing";

const ID = "salmo#api/v1/overview";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

// Use an explicit empty credential resolver instead of runEndpoint() until the
// deferred engine/auth.ts credentialFieldsOf fix handles properties: {}.
function emptyCredentialTransport(fetchImpl?: typeof fetch) {
    return directTransport({
        params: () => Promise.resolve({}),
        ...(fetchImpl ? { fetch: fetchImpl } : {}),
    });
}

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
    };
    assertEquals(out.schema_version, "1.0");
    assertEquals(typeof out.generated_at_utc, "string");
    assertEquals(typeof out.freshness_note, "string");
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
            name: unknown;
            endpoints: unknown;
            docs_url: unknown;
            ledger_url: unknown;
            b2b_url: unknown;
            discovery_tier: unknown;
        };
        assertEquals(out.schema_version, "1.0");
        assertEquals(typeof out.generated_at_utc, "string");
        assertEquals(typeof out.freshness_note, "string");
        assertEquals(typeof out.name, "string");
        assert(Array.isArray(out.endpoints));
        assertEquals(typeof out.docs_url, "string");
        assertEquals(typeof out.ledger_url, "string");
        assertEquals(typeof out.b2b_url, "string");
        assertEquals(typeof out.discovery_tier, "string");
    },
});
