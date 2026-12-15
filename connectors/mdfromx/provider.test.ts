import { assertEquals, assertNotEquals, assertRejects } from "@std/assert";
import { directTransport, Engine } from "@monid/connector-engine";
import type { RunInput } from "@shared/core";
import { runEndpoint, testBundle, testSealedUnit } from "@shared/testing";

const profile = { handle: "jack" };
const longStatus = "12345678901234567890123456";
const reads: [string, RunInput, string][] = [
    [
        "posts",
        {
            queryParams: {
                handle: "jack",
                id: "20",
                format: "obsidian",
                context: "thread",
                thread: "full",
                replies: "off",
            },
        },
        "posts?handle=jack&id=20&format=obsidian&context=thread&thread=full&replies=off",
    ],
    ["posts/{id}/replies", {
        pathParams: { id: "2089985826394357796" },
        queryParams: { limit: 2 },
    }, "posts/2089985826394357796/replies?limit=2"],
    ["profiles/{handle}", {
        pathParams: profile,
        queryParams: {
            with_replies: "1",
            with_reposts: "0",
            until: "2026-01-01",
        },
    }, "profiles/jack?with_replies=1&with_reposts=0&until=2026-01-01"],
    ["profiles/{handle}/followers", {
        pathParams: profile,
        queryParams: { cursor: "A+/=", limit: 100 },
    }, "profiles/jack/followers?cursor=A%2B%2F%3D&limit=100"],
    ["profiles/{handle}/following", {
        pathParams: profile,
        queryParams: { page: 10, format: "markdown" },
    }, "profiles/jack/following?page=10&format=markdown"],
    ["search", {
        queryParams: { q: "x & y", feed: "users", require_live: "1" },
    }, "search?q=x+%26+y&feed=users&require_live=1"],
    [
        "oembed",
        { queryParams: { author: "jack", status: longStatus, text: "a & b" } },
        `oembed?author=jack&status=${longStatus}&text=a+%26+b`,
    ],
];

Deno.test("mdfromx exposes only the seven public reads", async () => {
    const { endpoints } = await testBundle();
    const ids = Object.keys(endpoints).filter((id) =>
        id.startsWith("mdfromx#")
    );
    assertEquals(ids.sort(), reads.map(([path]) => `mdfromx#${path}`).sort());
    const shared = endpoints["mdfromx#posts"]!.auth.inject.$fn.key;
    for (const id of ids) {
        const key = endpoints[id]!.auth.inject.$fn.key;
        if (id === "mdfromx#search") assertNotEquals(key, shared);
        else assertEquals(key, shared);
    }
});

for (const [path, input, wire] of reads) {
    Deno.test(`mdfromx#${path} preserves parameters and only search sends the optional key`, async () => {
        const unit = await testSealedUnit(`mdfromx#${path}`);
        for (const keyed of [false, true]) {
            const requests: Request[] = [];
            const engine = new Engine({
                transport: directTransport({
                    params: async (): Promise<Record<string, string>> =>
                        keyed ? { apiKey: "test-key" } : {},
                    fetch: (url, init) => {
                        requests.push(new Request(url, init));
                        return Promise.resolve(
                            Response.json({ nextCursor: "A+/=" }),
                        );
                    },
                }),
            });
            const endpoint = await engine.load(unit);
            const result = await endpoint.run(input);
            assertEquals(requests.length, 1);
            const request = requests[0]!;
            assertEquals(request.method, "GET");
            assertEquals(request.url, `https://mdfromx.com/api/v1/${wire}`);
            assertEquals(request.headers.get("accept"), "application/json");
            assertEquals(
                request.headers.get("authorization"),
                keyed && path === "search" ? "Bearer test-key" : null,
            );
            assertEquals(result.output, { nextCursor: "A+/=" });
            assertEquals(result.usage, { credits: {}, evidence: {} });
        }
    });
}

Deno.test("mdfromx rejects invalid reads before sending a request", async () => {
    const invalid: [string, RunInput][] = [
        ["posts", { queryParams: { id: "20" } }],
        ["profiles/{handle}", { pathParams: { handle: "jack/posts" } }],
        ["profiles/{handle}", {
            pathParams: profile,
            queryParams: { max_posts: 10 },
        }],
        ["profiles/{handle}/followers", {
            pathParams: profile,
            queryParams: { limit: 101 },
        }],
        ["posts/{id}/replies", {
            pathParams: { id: "20" },
            queryParams: { cursor: "no" },
        }],
        ["posts/{id}/replies", { pathParams: { id: longStatus } }],
        ["search", { queryParams: { q: "" } }],
        ["search", { queryParams: { q: "test", page: 11 } }],
    ];
    for (const [path, input] of invalid) {
        const unit = await testSealedUnit(`mdfromx#${path}`);
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
});
