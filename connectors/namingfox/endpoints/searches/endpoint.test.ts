import { assert, assertEquals, assertMatch, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine, EngineError } from "@monid/connector-engine";

const ID = "namingfox#searches";
const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const DOG = "A booking app for dog walkers in small towns.";
const TWO_AT_8 = { description: DOG, rules: { target: 2, min_score: 8 } };

const replay = async (fixture: string, body: Json) =>
    runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}${fixture}.json`),
    });

Deno.test("namingfox provenance: one endpoint, one pool, billed from the receipt", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("namingfox#")
    );
    assertEquals(ids, [ID]);
    const { usage } = bundle.endpoints[ID];
    assertEquals(Object.keys(usage.credits), ["default"]);
    assertEquals(usage.model.kind, "PER_UNIT");
    assert(usage.consolidate);
});

Deno.test("namingfox#searches: one run returns the finished search and bills its receipt", async () => {
    const result = await replay("search-done", TWO_AT_8);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 6 },
        evidence: { CREDIT: 6 },
    });
    const output = result.output as Record<string, Json>;
    assertEquals(output.status, "done");
    assertEquals(output.domains, ["daisywalk.com", "merryfetch.com"]);
    assertEquals((output.names as Json[]).length, 2);
    assertEquals("credits" in output, false);
});

Deno.test("namingfox#searches: a name under the asked level bills its own level, so the receipt beats the name count", async () => {
    const result = await replay("synthetic-search-filled", TWO_AT_8);
    assertEquals(result.usage, {
        credits: { default: 4 },
        evidence: { CREDIT: 4 },
    });
});

Deno.test("namingfox#searches: a search with no names bills nothing", async () => {
    const result = await replay("synthetic-search-empty", TWO_AT_8);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { CREDIT: 0 } });
});

Deno.test("namingfox#searches: a failed search is an error with its reason, and bills nothing", async () => {
    const result = await replay("synthetic-search-failed", TWO_AT_8);
    assertEquals(result.httpStatus, 502);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, Json>;
    assertEquals(output.code, "search_failed");
    assertEquals(output.message, "The server restarted. No credit was used.");
});

Deno.test("namingfox#searches: a refused submit is zero-billed data", async () => {
    const cases: [string, Json, number, string][] = [
        ["provider-error", { description: DOG }, 401, "bad_key"],
        [
            "too-many-names",
            { description: DOG, rules: { target: 4, min_score: 9 } },
            400,
            "invalid_request",
        ],
    ];
    for (const [fixture, body, status, code] of cases) {
        const result = await replay(fixture, body);
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals((result.output as Record<string, Json>).code, code);
    }
});

Deno.test("namingfox#searches: the submit carries the run's own retry key and the defaults, and a failed read keeps the run open", async () => {
    const sent: { url: string; headers: Headers; body?: Json }[] = [];
    const answers: [number, Json, Record<string, string>?][] = [
        [202, { id: "S1", status: "running" }],
        [429, { error: { code: "rate_limited" } }, { "retry-after": "7" }],
        [503, { error: { code: "origin_unavailable" } }],
        [200, { id: "S1", status: "running" }],
        [404, { error: { code: "not_found", message: "No search." } }],
    ];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "nf_live_test" }),
            fetch: (target, init) => {
                sent.push({
                    url: target instanceof Request
                        ? target.url
                        : String(target),
                    headers: new Headers(init?.headers),
                    ...(init?.body
                        ? { body: JSON.parse(String(init.body)) }
                        : {}),
                });
                const [status, body, headers] = answers[sent.length - 1];
                return Promise.resolve(
                    new Response(JSON.stringify(body), { status, headers }),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const input = { body: { description: DOG } };

    const started = await loaded.start(input);
    assert(started.kind === "RUNNING");
    assertEquals(sent[0].url, "https://api.namingfox.com/v1/searches");
    assertMatch(sent[0].headers.get("idempotency-key") ?? "", /^.+:submit$/);
    assertEquals(sent[0].headers.get("authorization"), "Bearer nf_live_test");
    assertEquals(sent[0].body, {
        description: DOG,
        rules: { min_score: 7, target: 10 },
    });

    const limited = await loaded.poll(input, started.state);
    assert(limited.kind === "RUNNING");
    assertEquals(limited.pollAfterMs, 7_000);
    const down = await loaded.poll(input, limited.state);
    assert(down.kind === "RUNNING");
    assertEquals(down.pollAfterMs, 15_000);
    const running = await loaded.poll(input, down.state);
    assert(running.kind === "RUNNING");
    assertEquals(sent[3].url, "https://api.namingfox.com/v1/searches/S1");

    const gone = await loaded.poll(input, running.state);
    assert(gone.kind === "COMPLETED");
    assertEquals(gone.httpStatus, 404);
    assertEquals(gone.usage, { credits: {}, evidence: {} });
});

Deno.test("namingfox#searches: a 2xx submit without a usable id fails the start instead of polling a wrong search", async () => {
    const unit = await testSealedUnit(ID);
    const bodies: Json[] = [
        { status: "running" },
        { id: null, status: "running" },
        { id: "", status: "running" },
        { id: 7, status: "running" },
    ];
    for (const body of bodies) {
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "nf_live_test" }),
                fetch: () =>
                    Promise.resolve(
                        new Response(JSON.stringify(body), { status: 202 }),
                    ),
            }),
        });
        const loaded = await engine.load(unit);
        const error = await assertRejects(
            () => loaded.start({ body: { description: DOG } }),
            EngineError,
            "NamingFox did not return a search id",
            JSON.stringify(body),
        );
        assertEquals(error.retriable, true);
    }
});

Deno.test("namingfox#searches estimate: the level's price for every name asked for", async () => {
    // https://namingfox.com/pricing, 2026-12-24.
    const unit = await testSealedUnit(ID);
    const cases: [Json, number][] = [
        [{}, 10],
        [{ min_score: 7.4, target: 1 }, 1],
        [{ min_score: 7.5, target: 1 }, 2],
        [{ min_score: 8, target: 2 }, 6],
        [{ min_score: 8.5, target: 5 }, 25],
        [{ min_score: 9, target: 3 }, 30],
    ];
    for (const [rules, credits] of cases) {
        const estimate = await estimateEndpoint(unit, {
            body: { description: DOG, rules },
        });
        assertEquals(estimate.credits, { default: credits });
    }
});

Deno.test("namingfox#searches: the gate refuses what NamingFox does not take", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixtures}search-done.json`);
    const rejected: Json[] = [
        {},
        { description: "Too short" },
        { description: DOG, target: 2 },
        { description: DOG, rules: { tlds: ["xyz"] } },
        { description: DOG, rules: { min_score: 6.9 } },
        { description: DOG, rules: { target: 21 } },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input: { body }, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            body: {
                description: "Just enough",
                rules: {
                    tlds: ["com", "io", "ai", "org"],
                    max_words: 1,
                    words: "any",
                    min_score: 7,
                    target: 20,
                },
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test({
    name: "namingfox#searches live: one name",
    ignore: liveSkip("namingfox"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { description: DOG, rules: { target: 1 } } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const output = result.output as Record<string, Json>;
        assertEquals(output.status, "done");
        assertEquals(
            (output.domains as Json[]).length,
            (output.names as Json[]).length,
        );
    },
});
