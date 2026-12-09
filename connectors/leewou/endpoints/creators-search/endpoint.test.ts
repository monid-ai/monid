import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "leewou#creators/search";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "body": {
        "platform": "instagram",
        "filters": {
            "creator": {
                "account_types": ["business"],
                "followers": { "min": 1000000 },
            },
            "content": { "keywords": "energy drink" },
        },
        "page_size": 2,
    },
};

const replay = async (name: string, input: RunInput = INPUT) => {
    const fixture = await loadFixture(`${fixturesDir}${name}.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input,
        mode: "replay",
        fixture,
    });
    return { fixture, result };
};

/** The job body the last call answered, without Leewou's receipt. */
const lastBody = (fixture: { calls: { res: { body: Json } }[] }) =>
    fixture.calls[fixture.calls.length - 1].res.body as Record<string, Json>;

Deno.test(`${ID} happy (recorded): a 2-creator page settles 2 credits`, async () => {
    const { fixture, result } = await replay("happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 2 },
        evidence: { CREDIT: 2 },
    });
    // the receipt was a header: the payload relays untouched
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} an empty page (recorded): X-Credits-Charged 0 settles zero`, async () => {
    const { fixture, result } = await replay("empty", {
        body: {
            platform: "instagram",
            filters: { content: { keywords: "qzxwvkjhpq" } },
            page_size: 2,
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // a zero receipt is EVIDENCE: it settles zero, not the ceiling
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
    assertEquals(
        (result.output as { creators: Json[] }).creators.length,
        0,
    );
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} estimate: the page size asked for, else Leewou's default 15`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals((await estimateEndpoint(unit, INPUT)).credits, { default: 2 });
    assertEquals(
        (await estimateEndpoint(unit, { body: { platform: "tiktok" } }))
            .credits,
        { default: 15 },
    );
});

Deno.test(`${ID} provider error (provider-error): 400 invalid_filter, zero usage, the envelope digested`, async () => {
    const { result } = await replay("provider-error");
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as { code: string; message: string };
    assertEquals(output.code, "invalid_filter");
    assert(output.message.length > 0);
});

Deno.test(`${ID}: the gate rejects page_size 51 and the workspace-only exclude_saved and exclude_hidden, and passes page_size 50`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { "platform": "instagram", "page_size": 51 } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: { "platform": "instagram", "exclude_saved": true },
                },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    // the endpoint sets exclude_hidden itself; a caller can't, either way
    for (const value of [true, false]) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: {
                        body: {
                            "platform": "instagram",
                            "exclude_hidden": value,
                        },
                    },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: { body: { "platform": "instagram", "page_size": 50 } },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} wire: the compiled mapper keeps the caller's body and adds exclude_hidden: false`, async () => {
    const answer = (await loadFixture(`${fixturesDir}happy.json`)).calls[0]
        .res;
    const sent: { method: string; url: string; body: Json }[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input, init) => {
                sent.push({
                    method: String(init?.method),
                    url: String(input),
                    body: JSON.parse(String(init?.body)),
                });
                return Promise.resolve(
                    new Response(JSON.stringify(answer.body), {
                        status: answer.status,
                        headers: {
                            ...answer.headers,
                            "content-type": "application/json",
                        },
                    }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run(INPUT);
    assertEquals(sent, [{
        method: "POST",
        url: "https://api.leewou.com/v1/creators/search",
        body: {
            "platform": "instagram",
            "filters": {
                "creator": {
                    "account_types": ["business"],
                    "followers": { "min": 1000000 },
                },
                "content": { "keywords": "energy drink" },
            },
            "page_size": 2,
            "exclude_hidden": false,
        },
    }]);
});

Deno.test({
    name: `${ID} live: one creator, a valid page`,
    ignore: liveSkip("leewou"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                "body": {
                    "platform": "youtube",
                    "filters": { "content": { "keywords": "chess" } },
                    "page_size": 1,
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const pools = Object.keys(result.usage.credits);
        assert(pools.length === 0 || pools.join() === "default", pools.join());
        const output = result.output as { total: number; creators: Json[] };
        assertEquals(typeof output.total, "number");
        assert(Array.isArray(output.creators));
    },
});
