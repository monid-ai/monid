import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "noise#v1/episodes/{id}";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = { pathParams: { id: "acquired-4-4" } };

Deno.test(`${ID} happy (recorded): free, app state and listener-keyed fields stripped`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the chain carries every stripped field non-empty, so each removal
    // below is proven against a value
    const world = (fixture.calls[0].res.body as Record<string, Json>)
        .data as Record<string, Json>;
    const shows = world.shows as Record<string, Json>[];
    const episodes = world.episodes as Record<string, Json>[];
    assertEquals((world.users as Json[]).length > 0, true);
    assertEquals((world.memberships as Json[]).length > 0, true);
    assertEquals((shows[0].topFans as Json[]).length > 0, true);
    for (const key of ["ratings", "favoriteIds", "shoutoutIds", "used"]) {
        assertEquals(JSON.stringify(episodes[0][key]).length > 2, true, key);
    }
    const output = result.output as Record<string, Json>;
    const data = output.data as Record<string, Json>;
    assertEquals(Object.keys(output).sort(), [
        "data",
        "error",
        "message",
        "success",
    ]);
    assertEquals(output.success, true);
    assertEquals(Object.keys(data).sort(), ["episodes", "shows"]);
    const outShows = data.shows as Record<string, Json>[];
    const outEpisodes = data.episodes as Record<string, Json>[];
    assertEquals(outShows.length, shows.length);
    assertEquals(outEpisodes.length, episodes.length);
    // a show loses topFans only, an episode its listener-keyed fields only
    // (ratingAvg and ratingCount stay); everything else is as recorded
    for (const [i, show] of outShows.entries()) {
        const { topFans: _topFans, ...rest } = shows[i];
        assertEquals(show, rest);
    }
    for (const [i, episode] of outEpisodes.entries()) {
        const {
            ratings: _ratings,
            favoriteIds: _favoriteIds,
            shoutoutIds: _shoutoutIds,
            used: _used,
            suggested: _suggested,
            ...rest
        } = episodes[i];
        assertEquals(episode, rest);
        assertEquals(episode.ratingCount, episodes[i].ratingCount);
    }
});

Deno.test(`${ID} provider error (recorded 404 episode.not_found): isProviderError true, empty usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}error.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { id: "no-such-episode" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID}: the gate rejects an empty id an unknown key or a query parameter, and passes the near twin`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const input of [
            { pathParams: { id: "" } },
            { pathParams: { id: "acquired-4-4", slug: "acquired" } },
            { pathParams: { id: "acquired-4-4" }, queryParams: { limit: 5 } },
        ] as RunInput[]
    ) {
        await assertRejects(
            () => estimateEndpoint(unit, input),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    for (
        const input of [
            { pathParams: { id: "a" } },
        ] as RunInput[]
    ) {
        assertEquals(await estimateEndpoint(unit, input), {
            credits: {},
            evidence: {},
        });
    }
});

Deno.test({
    name: `${ID} live (keyless; gated on NOISE_API_KEY, any value)`,
    ignore: liveSkip("noise"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals((result.output as Record<string, Json>).success, true);
    },
});
