import { assert, assertAlmostEquals, assertEquals } from "@std/assert";
import { type Json, RunKind, StopKind } from "@shared/core";
import {
    estimateEndpoint,
    type Fixture,
    loadEndpoint,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * apify/reddit-scraper. The chains are SYNTHETIC: no live run has been
 * recorded yet, so they pin our handling of Apify's documented run states,
 * not the actor's real payloads.
 */
const ID = "apify#apify/reddit-scraper";
const RUN = "{{request.origin}}/v2/actor-runs/RUN1";
const ITEMS = "{{request.origin}}/v2/datasets/DS1/items";
const POSTS = {
    scrapeMode: "posts",
    communityNames: ["python"],
    maxPostsPerCommunity: 5,
};
const POST_URL = "https://www.reddit.com/r/python/comments/1abc23/title/";

const started = {
    req: { method: "POST", url: "{{request.url}}" },
    res: {
        status: 201,
        body: { data: { id: "RUN1", defaultDatasetId: "DS1" } },
    },
};
const status = (value: string, extra: Record<string, Json> = {}) => ({
    req: { method: "GET", url: RUN },
    res: {
        status: 200,
        body: { data: { status: value, defaultDatasetId: "DS1", ...extra } },
    },
});
const SUCCEEDED = status("SUCCEEDED", { exitCode: 0 });
const rows = (body: Json) => ({
    req: { method: "GET", url: ITEMS },
    res: { status: 200, body },
});
const abort = (code = 200) => ({
    req: { method: "POST", url: `${RUN}/abort` },
    res: { status: code, body: {} },
});
const chain = (...calls: unknown[]): Fixture =>
    ({ name: "synthetic", description: "synthetic", calls }) as Fixture;

const run = async (body: Json, ...calls: unknown[]) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: chain(started, ...calls),
    });

const stop = async (...calls: unknown[]) => {
    const loaded = await loadEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: POSTS },
        mode: "replay",
        fixture: chain(started, ...calls),
    });
    const handle = { runId: "test-run" };
    const parked = await loaded.start({ body: POSTS }, handle);
    assert(parked.kind === RunKind.RUNNING);
    return await loaded.stop({ body: POSTS }, parked.state, handle);
};

const estimate = async (body: Json) =>
    await estimateEndpoint(await testSealedUnit(ID), { body });

const rejects = async (body: Json) => {
    try {
        await estimate(body);
    } catch (error) {
        assert(String(error).includes("INVALID_INPUT"), String(error));
        return;
    }
    throw new Error(`accepted: ${JSON.stringify(body)}`);
};

Deno.test("reddit-scraper: every source estimates its own ceiling at its own rate", async () => {
    const cases: Array<[Json, string, number, number]> = [
        [POSTS, "post", 5, 0.0025],
        [
            {
                ...POSTS,
                communityNames: ["a", "b"],
                communityQueries: ["x", "y", "z"],
            },
            "post",
            30,
            0.0025,
        ],
        [
            { scrapeMode: "posts", usernames: ["a", "b"], maxPostsPerUser: 4 },
            "post",
            8,
            0.0025,
        ],
        [
            {
                scrapeMode: "posts",
                searchQueries: ["a", "b"],
                maxSearchResultsPerQuery: 3,
            },
            "post",
            6,
            0.0025,
        ],
        [
            {
                scrapeMode: "comments",
                startUrls: [{ url: POST_URL }, { url: POST_URL }],
                maxCommentsPerPost: 7,
            },
            "comment",
            14,
            0.002,
        ],
        [
            {
                scrapeMode: "comments",
                communityNames: ["a", "b"],
                maxPostsPerCommunity: 10,
                maxCommentsPerPost: 20,
            },
            "comment",
            400,
            0.002,
        ],
        [
            { scrapeMode: "communities", communityNames: ["a", "b"] },
            "community",
            2,
            0.004,
        ],
        [
            {
                scrapeMode: "communities",
                searchQueries: ["a"],
                maxSearchResultsPerQuery: 3,
                includeCommunityRules: true,
            },
            "community_with_rules",
            3,
            0.006,
        ],
        [{ scrapeMode: "users", usernames: ["a", "b"] }, "user", 2, 0.001],
        [
            {
                scrapeMode: "users",
                searchQueries: ["a", "b"],
                maxSearchResultsPerQuery: 5,
                searchSort: "new",
            },
            "user",
            10,
            0.001,
        ],
    ];
    for (const [body, line, count, rate] of cases) {
        const usage = await estimate(body);
        assertEquals(usage.evidence, {
            actor_start: 1,
            [line]: count,
            no_result: 0,
        });
        assertAlmostEquals(usage.credits.default, 0.002 + count * rate, 1e-12);
    }
});

Deno.test("reddit-scraper: a body the estimate cannot bound is rejected before any call", async () => {
    // the source's limit is missing
    await rejects({ scrapeMode: "posts", communityNames: ["a"] });
    await rejects({
        scrapeMode: "comments",
        communityNames: ["a"],
        maxCommentsPerPost: 5,
    });
    // no source, or a blank name
    await rejects({ scrapeMode: "posts", maxPostsPerCommunity: 5 });
    await rejects({ ...POSTS, communityNames: [""] });
    // a second source, or an unknown key, smuggled in
    await rejects({ ...POSTS, searchQueries: ["x"] });
    await rejects({ ...POSTS, usernames: ["x"], maxPostsPerUser: 1 });
    await rejects({ ...POSTS, startUrls: [{ url: POST_URL }] });
    await rejects({ ...POSTS, somethingNew: true });
    // sources and knobs not offered yet
    await rejects({
        scrapeMode: "comments",
        usernames: ["a"],
        maxCommentsPerUser: 5,
    });
    await rejects({
        scrapeMode: "comments",
        startUrls: [{ url: POST_URL }],
        maxCommentsPerPost: 5,
        includeCommentReplies: true,
    });
    await rejects({ ...POSTS, maxPostsPerCommunity: 0 });
});

Deno.test("reddit-scraper: an empty source estimates 0, but empty communityQueries still lists the community", async () => {
    const empty: Array<[Json, string]> = [
        [{ ...POSTS, communityNames: [] }, "post"],
        [
            { scrapeMode: "comments", startUrls: [], maxCommentsPerPost: 5 },
            "comment",
        ],
        [{ scrapeMode: "users", usernames: [] }, "user"],
    ];
    for (const [body, line] of empty) {
        assertEquals((await estimate(body)).evidence[line], 0);
    }
    const listing = await estimate({ ...POSTS, communityQueries: [] });
    assertEquals(listing.evidence.post, 5);
});

Deno.test("reddit-scraper: startUrls takes post and comment permalinks only", async () => {
    const body = (url: string) => ({
        scrapeMode: "comments",
        startUrls: [{ url }],
        maxCommentsPerPost: 1,
    });
    for (
        const url of [
            POST_URL,
            "https://old.reddit.com/r/python/comments/1abc23",
            "https://www.reddit.com/comments/1abc23?sort=top",
            "https://www.reddit.com/r/python/comments/1abc23/title/xyz987/",
            "https://www.reddit.com/user/spez/comments/1abc23/title/",
        ]
    ) await estimate(body(url));
    for (
        const url of [
            "https://www.reddit.com/r/python",
            "https://www.reddit.com/user/spez",
            "https://www.reddit.com/user/spez/comments/",
            "https://www.reddit.com/search/?q=python",
            "https://reddit.com.evil.example/r/python/comments/1abc23",
            "https://evil.example/reddit.com/r/python/comments/1abc23",
        ]
    ) await rejects(body(url));
});

Deno.test("reddit-scraper: a finished run bills found and no-result rows separately", async () => {
    const result = await run(
        POSTS,
        status("RUNNING"),
        SUCCEEDED,
        rows([{ id: "a" }, { id: "b" }, { url: "u", reasonCode: "not-found" }]),
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, {
        actor_start: 1,
        post: 2,
        no_result: 1,
    });
    assertAlmostEquals(
        result.usage.credits.default,
        0.002 + 2 * 0.0025 + 0.0005,
        1e-12,
    );
    assertEquals((result.output as Json[]).length, 3);
});

Deno.test("reddit-scraper: each mode settles on its own line", async () => {
    const cases: Array<[Json, string]> = [
        [
            {
                scrapeMode: "comments",
                startUrls: [{ url: POST_URL }],
                maxCommentsPerPost: 1,
            },
            "comment",
        ],
        [{ scrapeMode: "communities", communityNames: ["a"] }, "community"],
        [
            {
                scrapeMode: "communities",
                communityNames: ["a"],
                includeCommunityRules: true,
            },
            "community_with_rules",
        ],
        [{ scrapeMode: "users", usernames: ["a"] }, "user"],
    ];
    for (const [body, line] of cases) {
        const result = await run(
            body,
            SUCCEEDED,
            rows([{ id: "a" }]),
        );
        assertEquals(result.usage.evidence, {
            actor_start: 1,
            [line]: 1,
            no_result: 0,
        });
    }
});

Deno.test("reddit-scraper: a failed run is an uncharged error, whatever it scraped", async () => {
    const result = await run(POSTS, status("FAILED", { exitCode: 1 }));
    assertEquals(result.httpStatus, 500);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("reddit-scraper: a cancel waits for the abort, then settles the rows", async () => {
    const stopped = await stop(
        abort(),
        status("ABORTING"),
        status("ABORTED"),
        rows([{ id: "a" }, { id: "b" }, { id: "c" }]),
    );
    assert(stopped.kind === RunKind.COMPLETED);
    assert(Array.isArray(stopped.output));
    assertEquals(stopped.usage.evidence.post, 3);
    assertAlmostEquals(stopped.usage.credits.default, 0.0095, 1e-12);
});

Deno.test("reddit-scraper: a run past its 600 s budget is aborted, delivered in part, and billed", async () => {
    let clock = 0;
    let aborted = false;
    const engine = new Engine({
        now: () => new Date(clock),
        sleep: (ms) => {
            clock += ms + 1; // real waits always overrun a little
            return Promise.resolve();
        },
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input) => {
                const url = String(
                    input instanceof Request ? input.url : input,
                );
                if (url.endsWith("/abort")) aborted = true;
                const body = url.includes("/datasets/")
                    ? [{ id: "a" }, { id: "b" }]
                    : {
                        data: {
                            id: "RUN1",
                            defaultDatasetId: "DS1",
                            status: aborted ? "ABORTED" : "RUNNING",
                        },
                    };
                return Promise.resolve(Response.json(body));
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const result = await loaded.run({ body: POSTS });
    assert(aborted);
    assert(clock >= 600_000);
    assertEquals(result.httpStatus, 200);
    assert(Array.isArray(result.output));
    assertAlmostEquals(result.usage.credits.default, 0.007, 1e-12);
});

Deno.test("reddit-scraper: stop racing a finished run settles its rows", async () => {
    const stopped = await stop(
        abort(400),
        SUCCEEDED,
        rows([{ id: "a" }]),
    );
    assert(stopped.kind === RunKind.COMPLETED);
    assert(Array.isArray(stopped.output));
});

Deno.test("reddit-scraper: stop bills nothing for a run cut short with no items, or one that failed", async () => {
    for (
        const calls of [
            [abort(), status("ABORTED"), rows([])],
            [abort(400), status("FAILED")],
        ]
    ) {
        const stopped = await stop(...calls);
        assertEquals(stopped.kind, StopKind.STOPPED_UNSETTLED);
    }
});

Deno.test("reddit-scraper: stop racing a finished run with no items bills the run fee, as the poll does", async () => {
    const stopped = await stop(abort(400), SUCCEEDED, rows([]));
    assert(stopped.kind === RunKind.COMPLETED);
    const polled = await run(POSTS, SUCCEEDED, rows([]));
    assertAlmostEquals(stopped.usage.credits.default, 0.002, 1e-12);
    assertEquals(stopped.usage, polled.usage);
});

Deno.test("reddit-scraper: stop that cannot see the run settle flags it for reconciliation", async () => {
    const stopped = await stop(
        abort(),
        ...Array.from({ length: 10 }, () => status("ABORTING")),
    );
    assertEquals(stopped.kind, StopKind.UNRESOLVED);
});

/** Stop a parked run; `reply` answers each vendor call (a body is a 200),
 *  or throws. */
const stopWith = async (reply: (call: string) => Json | Response) => {
    const calls: string[] = [];
    let clock = 0;
    const engine = new Engine({
        now: () => new Date(clock),
        sleep: (ms) => {
            clock += ms;
            return Promise.resolve();
        },
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input) => {
                const url = String(
                    input instanceof Request ? input.url : input,
                );
                if (url.endsWith("/runs")) {
                    return Promise.resolve(
                        Response.json(started.res.body, { status: 201 }),
                    );
                }
                const call = url.endsWith("/abort")
                    ? "abort"
                    : url.includes("/datasets/")
                    ? "rows"
                    : "status";
                calls.push(call);
                return Promise.resolve().then(() => {
                    const answer = reply(call);
                    return answer instanceof Response
                        ? answer
                        : Response.json(answer);
                });
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    const handle = { runId: "test-run" };
    const parked = await loaded.start({ body: POSTS }, handle);
    assert(parked.kind === RunKind.RUNNING);
    const stopped = await loaded.stop({ body: POSTS }, parked.state, handle);
    return { stopped, calls };
};
/** Two ways a request gets nothing useful back. */
const LOST: Array<() => Response> = [
    () => {
        throw new TypeError("connection reset");
    },
    () => Response.json({}, { status: 503 }),
];
const runIs = (value: string): Json => ({
    data: { status: value, defaultDatasetId: "DS1" },
});

Deno.test("reddit-scraper: stop retries a request that is lost or errors, then settles the rows", async () => {
    for (const lose of LOST) {
        for (const lost of ["abort", "status", "rows"]) {
            let dropped = false;
            let aborted = false;
            const { stopped, calls } = await stopWith((call) => {
                if (call === lost && !dropped) {
                    dropped = true;
                    return lose();
                }
                if (call === "abort") aborted = true;
                return call === "rows"
                    ? [{ id: "a" }]
                    : runIs(aborted ? "ABORTED" : "RUNNING");
            });
            assert(stopped.kind === RunKind.COMPLETED, lost);
            assertEquals(stopped.usage.evidence.post, 1, lost);
            // the abort is sent again only when it was the one that failed
            assertEquals(
                calls.filter((call) => call === "abort").length,
                lost === "abort" ? 2 : 1,
            );
        }
    }
});

Deno.test("reddit-scraper: stop gives up after three lost or failed requests and flags the run", async () => {
    for (const lose of LOST) {
        for (const lost of ["abort", "status", "rows"]) {
            const { stopped, calls } = await stopWith((call) =>
                call === lost
                    ? lose()
                    : runIs(lost === "abort" ? "RUNNING" : "ABORTED")
            );
            assertEquals(stopped.kind, StopKind.UNRESOLVED, lost);
            assertEquals(calls.filter((call) => call === lost).length, 3);
        }
    }
});

Deno.test("reddit-scraper: an abort that errors does not hide a run that already finished", async () => {
    const { stopped, calls } = await stopWith((call) =>
        call === "abort"
            ? Response.json({}, { status: 503 })
            : call === "rows"
            ? [{ id: "a" }]
            : runIs("SUCCEEDED")
    );
    assert(stopped.kind === RunKind.COMPLETED);
    assertEquals(calls, ["abort", "status", "rows"]);
});

Deno.test("reddit-scraper: stop does not retry a read that is refused for good", async () => {
    for (const refused of ["status", "rows"]) {
        const { stopped, calls } = await stopWith((call) =>
            call === refused
                ? Response.json({}, { status: 404 })
                : runIs("ABORTED")
        );
        assertEquals(stopped.kind, StopKind.UNRESOLVED);
        assertEquals(calls.filter((call) => call === refused).length, 1);
    }
});
