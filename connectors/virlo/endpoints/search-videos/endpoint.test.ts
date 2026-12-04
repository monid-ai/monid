import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "virlo#v1/search/videos";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ONE_PAGE = { credits: { default: 5 }, evidence: { RESULT: 1 } };

const run = async (input: RunInput, fixture: string) => {
    const recorded = await loadFixture(`${FIXTURES}${fixture}.json`);
    return {
        recorded,
        result: await runEndpoint({
            unit: await testSealedUnit(ID),
            input,
            mode: "replay",
            fixture: recorded,
        }),
    };
};

const rejects = async (input: RunInput) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );

Deno.test(`${ID} happy (recorded): five credits for a page with videos, body relayed`, async () => {
    const { recorded, result } = await run({
        body: {
            topics: ["home workout"],
            looks_like: "faceless",
            platforms: ["tiktok"],
        },
    }, "search-page");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, ONE_PAGE);
    assertEquals(result.output, recorded.calls[0].res.body);
    const data = (result.output as Record<string, Json>).data as Record<
        string,
        Json
    >;
    assertEquals((data.videos as Json[]).length, 2);
    assertEquals(data.scope, "virlo_library");
});

Deno.test(`${ID} empty page (recorded): not charged`, async () => {
    const { result } = await run({
        body: { topics: ["zqxjv quorble flimtastic"], views_min: 900000000 },
    }, "search-empty");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test(`${ID} estimate: one page held, whatever the filters`, async () => {
    for (
        const input of [
            { body: { topics: ["skincare"] } },
            { body: { looks_like: "talking head", page: 3 } },
            { body: { cursor: "sc1.abc.2" } },
            {
                body: {
                    topics: ["food"],
                    content_types: ["video", "slideshow"],
                },
            },
        ] as RunInput[]
    ) {
        assertEquals(
            await estimateEndpoint(await testSealedUnit(ID), input),
            ONE_PAGE,
            JSON.stringify(input),
        );
    }
});

Deno.test(`${ID} inputs: the shared account's own scopes are refused before the wire`, async () => {
    await rejects({ body: { topics: ["x"], scope: "my_research" } });
    await rejects({ body: { topics: ["x"], agent_id: "a1" } });
    await rejects({ body: { topics: ["a", "b", "c", "d", "e", "f", "g"] } });
    await rejects({ body: { topics: ["x"], page: 41 } });
    await rejects({ body: { topics: ["x"], platforms: ["snapchat"] } });
    await rejects({ body: { topics: ["x"], near: ["melbourne"] } });
    await rejects({ body: { topics: ["x"] }, queryParams: { page: 2 } });
});
