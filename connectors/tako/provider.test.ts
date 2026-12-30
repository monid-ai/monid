import { assert, assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import type { Logger } from "@shared/logging";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    type Fixture,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const chains = fromFileUrl(new URL("./fixtures/", import.meta.url));

/** Both endpoints, each with a valid body. */
const ENDPOINTS: Array<[string, Json]> = [
    ["tako#v3/search", { query: "q" }],
    ["tako#v1/contents", {
        url: "https://tako.com/card/VBpes92S3GXoj93cVYyG/",
        max_cost_usd: 0.05,
    }],
];

/** A logger that keeps what the start logs. */
function capture() {
    const logged: Array<{ level: string; message: string }> = [];
    const log = (level: string) => (message: string) => {
        logged.push({ level, message });
    };
    const logger: Logger = {
        debug: log("debug"),
        info: log("info"),
        warn: log("warn"),
        error: log("error"),
        child: () => logger,
    };
    return { logger, logged };
}

async function replay(id: string, body: Json, fixture: Fixture) {
    const { logger, logged } = capture();
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: { body },
        mode: "replay",
        fixture,
        logger,
    });
    return { result, logged: logged.filter((l) => l.level !== "debug") };
}

/** One answer of `status` with `upstream` as its body. */
function answer(
    status: number,
    upstream: Json,
    headers?: Record<string, string>,
): Fixture {
    return {
        name: "in-memory",
        description: "A test's own answer.",
        calls: [{
            req: { method: "POST", url: "{{request.url}}" },
            res: { status, ...(headers ? { headers } : {}), body: upstream },
        }],
    };
}

const NEUTRAL = {
    error_type: "SERVICE_UNAVAILABLE",
    error_message:
        "The provider is temporarily unavailable. Please try again later.",
};

Deno.test("tako: 401, 402 and 429 BUDGET_EXCEEDED refuse Monid's account: 503 with a neutral body and an ERROR log, unbilled", async () => {
    const cases: Array<[string, number]> = [
        ["synthetic-unauthorized.json", 401],
        ["synthetic-payment-required.json", 402],
        ["synthetic-budget-exceeded.json", 429],
    ];
    for (const [id, body] of ENDPOINTS) {
        for (const [name, status] of cases) {
            const label = `${id} ${name}`;
            const { result, logged } = await replay(
                id,
                body,
                await loadFixture(`${chains}${name}`),
            );
            assertEquals(result.httpStatus, 503, label);
            assertEquals(result.providerHttpStatus, status, label);
            assertEquals(result.isProviderError, true, label);
            assertEquals(result.output, NEUTRAL, label);
            assertEquals(result.usage, { credits: {}, evidence: {} }, label);
            assertEquals(logged.map((l) => l.level), ["error"], label);
            assert(logged[0].message.includes("check the key"), label);
            assert(logged[0].message.includes("top up the Tako balance"));
        }
    }
});

Deno.test("tako: 429 RATE_LIMIT_EXCEEDED keeps its status and gains retryAfterSeconds from Retry-After", async () => {
    const limited = await loadFixture(`${chains}synthetic-rate-limited.json`);
    const call = limited.calls[0];
    const withoutHeader: Fixture = {
        ...limited,
        calls: [{ ...call, res: { status: 429, body: call.res.body } }],
    };
    for (const [id, body] of ENDPOINTS) {
        const sent = await replay(id, body, limited);
        assertEquals(sent.result.httpStatus, 429, id);
        assertEquals(sent.result.providerHttpStatus, undefined, id);
        assertEquals(sent.result.output, {
            error_type: "RATE_LIMIT_EXCEEDED",
            error_message: "Rate limit exceeded.",
            retryAfterSeconds: 3,
        }, id);
        assertEquals(sent.result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(sent.logged, [], id);
        const bare = await replay(id, body, withoutHeader);
        assertEquals(bare.result.output, call.res.body, id);
    }
});

Deno.test("tako: a 503 gains retryAfterSeconds from Retry-After like a 429; a 529 stays as sent", async () => {
    const upstream = {
        error_type: "SERVICE_UNAVAILABLE",
        error_message: "An upstream data provider is temporarily unavailable.",
    };
    const wait = { "retry-after": "30" };
    for (const [id, body] of ENDPOINTS) {
        const sent = await replay(id, body, answer(503, upstream, wait));
        assertEquals(sent.result.httpStatus, 503, id);
        assertEquals(sent.result.providerHttpStatus, undefined, id);
        assertEquals(sent.result.output, {
            ...upstream,
            retryAfterSeconds: 30,
        }, id);
        assertEquals(sent.result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(sent.logged, [], id);
        const bare = await replay(id, body, answer(503, upstream));
        assertEquals(bare.result.output, upstream, id);
        // Tako asks a caller not to retry a 529 automatically.
        const overloaded = await replay(id, body, answer(529, upstream, wait));
        assertEquals(overloaded.result.httpStatus, 529, id);
        assertEquals(overloaded.result.output, upstream, id);
    }
});

Deno.test("tako: any other refusal is relayed as sent, unbilled", async () => {
    for (const [id, body] of ENDPOINTS) {
        for (const status of [400, 403, 404, 408, 409, 410, 500, 503, 529]) {
            const label = `${id} ${status}`;
            const upstream = {
                error_type: "BAD_REQUEST",
                error_message: `Fixture ${status}`,
            };
            const { result, logged } = await replay(
                id,
                body,
                answer(status, upstream),
            );
            assertEquals(result.httpStatus, status, label);
            assertEquals(result.providerHttpStatus, undefined, label);
            assertEquals(result.output, upstream, label);
            assertEquals(result.usage, { credits: {}, evidence: {} }, label);
            assertEquals(logged, [], label);
        }
    }
});

Deno.test("tako: a 2xx without usage.total_cost_usd is logged as a WARN; one with a receipt, $0 included, is not", async () => {
    for (const [id, body] of ENDPOINTS) {
        for (const upstream of [{}, { usage: {} }, [], "text"] as Json[]) {
            const { logged } = await replay(id, body, answer(200, upstream));
            assertEquals(
                logged.map((l) => l.level),
                ["warn"],
                `${id} ${JSON.stringify(upstream)}`,
            );
        }
        for (const total of [0, 0.007]) {
            const { logged } = await replay(
                id,
                body,
                answer(200, { usage: { total_cost_usd: total } }),
            );
            assertEquals(logged, [], `${id} ${total}`);
        }
    }
});

Deno.test("tako: fn provenance: auth, start and consolidate are the provider's; estimate and evidence are each endpoint's", async () => {
    const bundle = await testBundle();
    const search = bundle.endpoints["tako#v3/search"];
    const contents = bundle.endpoints["tako#v1/contents"];
    assertEquals(search.auth.inject.$fn.key, contents.auth.inject.$fn.key);
    assertEquals(
        typeof search.lifecycle?.start?.$fn.key,
        "string",
    );
    assertEquals(
        search.lifecycle?.start?.$fn.key,
        contents.lifecycle?.start?.$fn.key,
    );
    assertEquals(
        typeof search.usage.consolidate?.$fn.key,
        "string",
    );
    assertEquals(
        search.usage.consolidate?.$fn.key,
        contents.usage.consolidate?.$fn.key,
    );
    assert(search.usage.estimate?.$fn.key !== contents.usage.estimate?.$fn.key);
    assert(search.usage.evidence.$fn.key !== contents.usage.evidence.$fn.key);
});

/** `body` with `null` at `path`, its parent objects copied. */
function withNullAt(body: Json, path: string[]): Json {
    const [key, ...rest] = path;
    const fields = body as Record<string, Json>;
    return {
        ...fields,
        [key]: rest.length === 0 ? null : withNullAt(fields[key], rest),
    };
}

/** The body Tako receives and the run settled on a recorded answer. */
async function sendAndSettle(id: string, body: Json, upstream: Json) {
    let sent: unknown;
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent = JSON.parse(String(init?.body));
                return Promise.resolve(
                    new Response(JSON.stringify(upstream), {
                        status: 200,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
    }).load(await testSealedUnit(id));
    const { output, usage } = await loaded.run({ body });
    return { sent, output, usage };
}

Deno.test("tako: null where Tako's OpenAPI allows it reads as absent: the same hold, body sent, bill and output", async () => {
    const search = "tako#v3/search";
    const contents = "tako#v1/contents";
    // the data fields only shape the hold with inlined rows
    const data = { query: "q", sources: { data: { include_contents: true } } };
    const web = { query: "q", sources: { web: {} } };
    const flat = { query: "q", output_settings: { flat_results: {} } };
    const card = {
        url: "https://tako.com/card/VBpes92S3GXoj93cVYyG/",
        max_cost_usd: 0.05,
    };
    // [endpoint, the body without the field, the field's path]
    const cases: Array<[string, Json, string[]]> = [
        [search, data, ["sources", "data", "count"]],
        [search, data, ["sources", "data", "max_rows"]],
        [search, data, ["sources", "data", "max_variable_cost_usd"]],
        [search, web, ["sources", "web", "count"]],
        [search, web, ["sources", "web", "category"]],
        [search, web, ["sources", "web", "snippet_max_chars"]],
        [search, web, ["sources", "web", "published_after"]],
        [search, web, ["sources", "web", "published_before"]],
        [search, { query: "q" }, ["location"]],
        [search, { query: "q" }, ["timezone"]],
        [search, { query: "q" }, ["output_settings"]],
        [
            search,
            { query: "q", output_settings: {} },
            ["output_settings", "image_dark_mode"],
        ],
        [
            search,
            { query: "q", output_settings: {} },
            ["output_settings", "flat_results"],
        ],
        [search, flat, ["output_settings", "flat_results", "max_results"]],
        [
            search,
            flat,
            ["output_settings", "flat_results", "snippet_max_chars"],
        ],
        [search, { query: "q" }, ["include_related"]],
        [contents, card, ["max_rows"]],
        [contents, card, ["highlights"]],
        [contents, { ...card, highlights: {} }, ["highlights", "query"]],
    ];
    const answers: Record<string, Json> = {
        [search]: (await loadFixture(
            `${chains}recorded-search-inline-rows.json`,
        )).calls[0].res.body,
        [contents]: (await loadFixture(
            `${chains}recorded-contents-inline-rows.json`,
        )).calls[0].res.body,
    };
    for (const [id, absent, path] of cases) {
        const withNull = withNullAt(absent, path);
        const label = `${id} ${JSON.stringify(withNull)}`;
        const unit = await testSealedUnit(id);
        assertEquals(
            await estimateEndpoint(unit, { body: withNull }),
            await estimateEndpoint(unit, { body: absent }),
            label,
        );
        assertEquals(
            await sendAndSettle(id, withNull, answers[id]),
            await sendAndSettle(id, absent, answers[id]),
            label,
        );
    }
});
