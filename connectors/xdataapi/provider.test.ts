import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * The xdataapi suite. The nineteen endpoints share every hook but their
 * estimate, so they are tested from one table (the litescrape layout) and
 * not in nineteen near-identical files.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const BASE = "https://api.xdataapi.io/v1";
const TWEET = "2130000000000000001";
const USER = "1000000001";
const LIST = "1477950212878618625";

interface Case {
    /** Credits per item (https://xdataapi.io/docs/credits, 2026-12-29). */
    rate: number;
    input: RunInput;
    /** The exact wire URL after /v1, vendor defaults included. */
    wire: string;
    fixture: string;
    /** Items the estimate promises for `input`. */
    estimate: number;
    /** Items settled for `fixture`, and the vendor's claim for them. */
    settled: number;
    claim: number;
    /** A near miss of `input` that must not reach the wire. */
    bad: RunInput;
    /** A live input where `input` holds made-up ids or asks for more. */
    live?: RunInput;
}

const CASES: Record<string, Case> = {
    "tweets/search": {
        rate: 1,
        input: { queryParams: { q: "from:github", product: "Latest" } },
        wire: "/tweets/search?q=from%3Agithub&product=Latest&count=20",
        fixture: "tweet-page",
        estimate: 20,
        settled: 2,
        claim: 2,
        bad: { queryParams: { q: "from:github", product: "latest" } },
    },
    "tweets/{id}": {
        rate: 1,
        input: { pathParams: { id: TWEET } },
        wire: `/tweets/${TWEET}`,
        fixture: "tweet",
        estimate: 1,
        settled: 1,
        claim: 1,
        bad: { pathParams: { id: "search" } },
        live: { pathParams: { id: "20" } },
    },
    "tweets/batch": {
        rate: 1,
        input: { body: { ids: [TWEET, "2130000000000000009"] } },
        wire: "/tweets/batch",
        fixture: "tweets-batch",
        estimate: 2,
        settled: 1,
        claim: 1,
        bad: { body: { ids: [] } },
        live: { body: { ids: ["20"] } },
    },
    "tweets/{id}/thread": {
        rate: 1,
        input: { pathParams: { id: TWEET }, queryParams: {} },
        wire: `/tweets/${TWEET}/thread`,
        fixture: "tweet-page",
        estimate: 40,
        settled: 2,
        claim: 2,
        bad: { pathParams: { id: TWEET }, queryParams: { count: 5 } },
        live: { pathParams: { id: "20" }, queryParams: {} },
    },
    "tweets/{id}/replies": {
        rate: 1,
        input: { pathParams: { id: TWEET }, queryParams: { cursor: "c1" } },
        wire: `/tweets/${TWEET}/replies?cursor=c1`,
        fixture: "tweet-page",
        estimate: 40,
        settled: 2,
        claim: 2,
        bad: { pathParams: { id: TWEET }, queryParams: { cursor: "" } },
        live: { pathParams: { id: "20" }, queryParams: {} },
    },
    "tweets/{id}/quotes": {
        rate: 1,
        input: { pathParams: { id: TWEET }, queryParams: { count: 50 } },
        wire: `/tweets/${TWEET}/quotes?count=50`,
        fixture: "tweet-page",
        estimate: 50,
        settled: 2,
        claim: 2,
        bad: { pathParams: { id: TWEET }, queryParams: { count: 51 } },
        live: {
            pathParams: { id: "2136161304981176604" },
            queryParams: { count: 1 },
        },
    },
    "tweets/{id}/retweeters": {
        rate: 0.5,
        input: { pathParams: { id: TWEET }, queryParams: { count: 200 } },
        wire: `/tweets/${TWEET}/retweeters?count=200`,
        fixture: "retweeter-page",
        estimate: 200,
        settled: 2,
        claim: 1,
        bad: { pathParams: { id: TWEET }, queryParams: { count: 201 } },
        live: { pathParams: { id: "20" }, queryParams: { count: 1 } },
    },
    "users/{handle}": {
        rate: 1,
        input: { pathParams: { handle: "github" } },
        wire: "/users/github",
        fixture: "profile",
        estimate: 1,
        settled: 1,
        claim: 1,
        bad: { pathParams: { handle: "not a handle" } },
    },
    "users/id/{id}": {
        rate: 1,
        input: { pathParams: { id: USER } },
        wire: `/users/id/${USER}`,
        fixture: "profile",
        estimate: 1,
        settled: 1,
        claim: 1,
        bad: { pathParams: { id: "github" } },
        live: { pathParams: { id: "783214" } },
    },
    "users/batch": {
        rate: 1,
        input: { body: { handles: ["example_1", "@example_gone"] } },
        wire: "/users/batch",
        fixture: "users-batch",
        estimate: 2,
        settled: 1,
        claim: 1,
        bad: { body: { handles: ["github"], ids: [USER] } },
        live: { body: { handles: ["github"] } },
    },
    "users/typeahead": {
        rate: 1,
        input: { queryParams: { q: "githu" } },
        wire: "/users/typeahead?q=githu",
        fixture: "typeahead",
        estimate: 1,
        settled: 1,
        claim: 1,
        bad: { queryParams: { q: "" } },
    },
    "users/{user}/tweets": {
        rate: 1,
        input: {
            pathParams: { user: "github" },
            queryParams: { count: 5, replies: true, since_id: TWEET },
        },
        wire: `/users/github/tweets?count=5&replies=true&since_id=${TWEET}`,
        fixture: "tweet-page",
        estimate: 5,
        settled: 2,
        claim: 2,
        bad: { pathParams: { user: "github" }, queryParams: { count: 101 } },
        live: { pathParams: { user: "github" }, queryParams: { count: 1 } },
    },
    "users/tweets/batch": {
        rate: 1,
        input: { body: { ids: [USER, "1000000002"] } },
        wire: "/users/tweets/batch",
        fixture: "timelines-batch",
        estimate: 6,
        settled: 2,
        claim: 2,
        bad: { body: { ids: ["github"] } },
        live: { body: { ids: ["783214"], count: 1 } },
    },
    "users/{user}/mentions": {
        rate: 1,
        input: { pathParams: { user: USER }, queryParams: {} },
        wire: `/users/${USER}/mentions?count=20`,
        fixture: "tweet-page",
        estimate: 20,
        settled: 2,
        claim: 2,
        bad: { pathParams: { user: USER }, queryParams: { since_id: TWEET } },
        live: { pathParams: { user: "github" }, queryParams: { count: 1 } },
    },
    "users/{user}/followers": {
        rate: 0.1,
        input: { pathParams: { user: "github" }, queryParams: {} },
        wire: "/users/github/followers?count=50",
        fixture: "follower-page",
        estimate: 50,
        settled: 2,
        claim: 0.2,
        bad: { pathParams: { user: "github" }, queryParams: { count: 0 } },
        live: { pathParams: { user: "github" }, queryParams: { count: 1 } },
    },
    "users/{user}/followers/ids": {
        rate: 0.02,
        input: { pathParams: { user: "github" }, queryParams: {} },
        wire: "/users/github/followers/ids?count=200",
        fixture: "follower-ids",
        estimate: 200,
        settled: 2,
        claim: 0.04,
        bad: { pathParams: { user: "github" }, queryParams: { limit: 5 } },
        live: { pathParams: { user: "github" }, queryParams: { count: 1 } },
    },
    "users/{user}/following": {
        rate: 0.1,
        input: { pathParams: { user: "github" }, queryParams: { count: 10 } },
        wire: "/users/github/following?count=10",
        fixture: "follower-page",
        estimate: 10,
        settled: 2,
        claim: 0.2,
        bad: { pathParams: { user: "a/b" }, queryParams: {} },
        live: { pathParams: { user: "github" }, queryParams: { count: 1 } },
    },
    "lists/{id}/tweets": {
        rate: 1,
        input: {
            pathParams: { id: LIST },
            queryParams: { since: "2026-12-20T14:00:00Z" },
        },
        wire: `/lists/${LIST}/tweets?since=2026-12-20T14%3A00%3A00Z&count=20`,
        fixture: "tweet-page",
        estimate: 20,
        settled: 2,
        claim: 2,
        bad: { pathParams: { id: LIST }, queryParams: { replies: true } },
        live: { pathParams: { id: LIST }, queryParams: { count: 1 } },
    },
    "lists/{id}/members": {
        rate: 0.1,
        input: { pathParams: { id: LIST }, queryParams: {} },
        wire: `/lists/${LIST}/members?count=50`,
        fixture: "follower-page",
        estimate: 50,
        settled: 2,
        claim: 0.2,
        bad: { pathParams: { id: "my-list" }, queryParams: {} },
        live: { pathParams: { id: LIST }, queryParams: { count: 1 } },
    },
};

const idOf = (path: string) => `xdataapi#${path}`;

/** The shared body behind this endpoint's exact method and URL: replay
 *  fails when the engine sends anything else. */
const chain = async (
    path: string,
    name = CASES[path].fixture,
): Promise<Fixture> => {
    const fixture = await loadFixture(`${FIXTURES}${name}.json`);
    return {
        ...fixture,
        calls: [{
            req: {
                method: CASES[path].input.body ? "POST" : "GET",
                url: `${BASE}${CASES[path].wire}`,
            },
            res: fixture.calls[0].res,
        }],
    };
};

const replay = async (path: string, name?: string) => {
    const fixture = await chain(path, name);
    const result = await runEndpoint({
        unit: await testSealedUnit(idOf(path)),
        input: CASES[path].input,
        mode: "replay",
        fixture,
    });
    return {
        result,
        body: fixture.calls[0].res.body as Record<string, Json>,
    };
};

Deno.test("xdataapi docs: the table is the catalog, one host, one header, the published rates", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("xdataapi#")).sort();
    assertEquals(ids, Object.keys(CASES).map(idOf).sort());
    for (const [path, { rate }] of Object.entries(CASES)) {
        const doc = bundle.endpoints[idOf(path)];
        assertEquals(doc.request.url, `${BASE}/${path}`, path);
        assertEquals(doc.auth.inject.$fn.args, ["x-api-key"], path);
        const model = doc.usage.model as Record<string, Json>;
        assertEquals(model.kind, "PER_UNIT", path);
        assertEquals(
            model.consumes,
            { credit: "default", amount: rate },
            path,
        );
        const consolidate = doc.usage.consolidate;
        assert(consolidate, path);
        assertEquals(
            bundle.fnTable[consolidate.$fn.key].provenance,
            "connectors/xdataapi/provider.ts#usage.consolidate",
            path,
        );
    }
});

for (const [path, spec] of Object.entries(CASES)) {
    const ID = idOf(path);

    Deno.test(`${ID} happy (recorded): exact wire, whole usage, no billing fields`, async () => {
        const { result, body } = await replay(path);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, {
            credits: { default: spec.claim },
            evidence: { RESULT: spec.settled },
        });
        const { credits_charged: _, balance_remaining: __, ...rest } = body;
        assertEquals(result.output, rest);
    });

    Deno.test(`${ID} provider error (recorded 401): free, no account advice`, async () => {
        const { result } = await replay(path, "provider-error");
        assertEquals(result.httpStatus, 401);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, {
            message: "xdataapi.io is unavailable for this platform account. " +
                "The input is not the cause.",
            error_code: "provider_unavailable",
        });
    });

    Deno.test(`${ID} estimate and schema gate: the promise for a valid input, none for a near miss`, async () => {
        const unit = await testSealedUnit(ID);
        const estimate = await estimateEndpoint(unit, spec.input);
        assertEquals(estimate.evidence, { RESULT: spec.estimate });
        await assertRejects(
            () => estimateEndpoint(unit, spec.bad),
            Error,
            "INVALID_INPUT",
        );
    });

    Deno.test({
        name: `${ID} live (gated on XDATAAPI_CREDENTIALS_API_KEY)`,
        ignore: liveSkip("xdataapi"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: spec.live ?? spec.input,
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output),
            );
            const output = result.output as Record<string, Json>;
            assert(output.data !== undefined);
            assertEquals(typeof output.items, "number");
            assertEquals(output.balance_remaining, undefined);
        },
    });
}

Deno.test("xdataapi billing: a cached page settles at the vendor's half price", async () => {
    const { result } = await replay(
        "tweets/search",
        "tweet-page-cached",
    );
    assertEquals(result.usage.credits, { default: 1 });
    assertEquals(result.usage.evidence, { RESULT: 2 });
});

Deno.test("xdataapi billing: an empty search is free", async () => {
    const { result } = await replay("tweets/search", "empty-page");
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("xdataapi billing: an empty search the vendor charged for (synthetic) settles at zero", async () => {
    const { result } = await replay(
        "tweets/search",
        "synthetic-empty-page-charged",
    );
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals((result.output as Record<string, Json>).data, []);
});

Deno.test("xdataapi errors: a vendor error about the input keeps its code and reason", async () => {
    const { result, body } = await replay(
        "users/{handle}",
        "not-found",
    );
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "no such account: it was deleted, or it never existed",
        error_code: "not_found",
        reason: "nonexistent",
        raw: body,
    });
});

Deno.test("xdataapi estimate: `count` caps a search page, so count 1 promises 1", async () => {
    const unit = await testSealedUnit("xdataapi#tweets/search");
    assertEquals(
        (await estimateEndpoint(unit, {
            queryParams: { q: "from:github", count: 1 },
        })).evidence,
        { RESULT: 1 },
    );
});

Deno.test("xdataapi users/batch: ids are the other valid arm, and an empty input is neither", async () => {
    const unit = await testSealedUnit("xdataapi#users/batch");
    assertEquals(
        (await estimateEndpoint(unit, { body: { ids: [USER] } })).evidence,
        { RESULT: 1 },
    );
    await assertRejects(
        () => estimateEndpoint(unit, { body: {} }),
        Error,
        "INVALID_INPUT",
    );
});
