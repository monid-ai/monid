import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { directTransport, Engine } from "@monid/connector-engine";
import { loadFixture, replayFetch, testSealedUnit } from "@shared/testing";

for (const name of ["proof", "leagues", "overview"]) {
    Deno.test(`salmo ${name}: offline replay without vendor credentials`, async () => {
        const unit = await testSealedUnit(`salmo#api/v1/${name}`);
        const fixture = await loadFixture(fromFileUrl(
            new URL(`./endpoints/${name}/fixtures/happy.json`, import.meta.url),
        ));
        const replay = replayFetch(fixture);
        let calls = 0;
        const transport = directTransport({
            params: () => Promise.resolve({}),
            fetch: (url, init) => {
                assertEquals(
                    new Headers(init?.headers).has("authorization"),
                    false,
                );
                assertEquals(
                    new Headers(init?.headers).has("x-api-key"),
                    false,
                );
                calls++;
                return replay(url, init);
            },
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
        const out = result.output as Record<string, unknown>;
        assertEquals(out.schema_version, "1.0");
        assertEquals(typeof out.generated_at_utc, "string");
        assertEquals(typeof out.freshness_note, "string");
        if (name === "proof") {
            const proof = out as {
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
            assertEquals(proof.sharp_clv_coverage.blended, false);
            assertEquals(proof.primary_pinnacle_clv.blended, false);
            assertEquals(proof.secondary_bfe_clv.blended, false);
        }
        if (name === "leagues") {
            const leagues = out as {
                registered_leagues_count: number;
                public_leagues_count: number;
                shadow_leagues_count: number;
                leagues: unknown[];
                market_status: Record<string, string>;
            };
            assertEquals(leagues.registered_leagues_count, 10);
            assertEquals(leagues.public_leagues_count, 8);
            assertEquals(leagues.shadow_leagues_count, 2);
            assertEquals(leagues.leagues.length, 8);
            assertEquals(leagues.market_status, {
                moneyline_1x2: "active",
                asian_handicap: "active_gated",
                over_under_2_5: "disabled_legacy",
                btts: "shadow_only",
            });
        }
        await assertRejects(() =>
            loaded.run({ queryParams: { unexpected: "blocked" } })
        );
        await assertRejects(() => loaded.run({ body: { unexpected: true } }));
        assertEquals(calls, 1);
    });

    Deno.test(`salmo ${name}: nested sensitive fields removed offline`, async () => {
        const unit = await testSealedUnit(`salmo#api/v1/${name}`);
        const fixture = await loadFixture(fromFileUrl(
            new URL(`./endpoints/${name}/fixtures/happy.json`, import.meta.url),
        ));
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
        const transport = directTransport({
            params: () => Promise.resolve({}),
            fetch: () => Promise.resolve(Response.json(polluted)),
        });
        const loaded = await new Engine({ transport }).load(unit);
        const result = await loaded.run({});
        assertEquals(result.httpStatus, 200);
        assertEquals(result.output, {
            ...cleanBody,
            extra_nested: [{ keep: true }],
        });
    });

    Deno.test(`salmo ${name}: upstream failure is zero usage, no retry`, async () => {
        const unit = await testSealedUnit(`salmo#api/v1/${name}`);
        let calls = 0;
        const transport = directTransport({
            params: () => Promise.resolve({}),
            fetch: () => {
                calls++;
                return Promise.resolve(
                    Response.json({ error: "unavailable" }, { status: 503 }),
                );
            },
        });
        const loaded = await new Engine({ transport }).load(unit);
        const result = await loaded.run({});
        assertEquals(result.httpStatus, 503);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(calls, 1);
    });
}
