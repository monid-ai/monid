import { assert, assertEquals } from "@std/assert";
import { join } from "@std/path";
import { findEndpointDir, matchEndpointDir, REPO_ROOT } from "./lib.ts";

Deno.test("REPO_ROOT resolves to a valid filesystem path containing config.yml", async () => {
    const stat = await Deno.stat(join(REPO_ROOT, "config.yml"));
    assert(stat.isFile);
});

Deno.test("findEndpointDir resolves path, pinned endpoint, and leaf directory names", async () => {
    assertEquals(
        await findEndpointDir("exa", "search"),
        join(REPO_ROOT, "connectors", "exa", "endpoints", "search"),
    );
    assertEquals(
        await findEndpointDir("apify", "axesso_data/amazon-search-scraper"),
        join(
            REPO_ROOT,
            "connectors",
            "apify",
            "endpoints",
            "amazon",
            "amazon-search-scraper",
        ),
    );
    assertEquals(
        await findEndpointDir("apify", "amazon-search-scraper"),
        join(
            REPO_ROOT,
            "connectors",
            "apify",
            "endpoints",
            "amazon",
            "amazon-search-scraper",
        ),
    );
    // a group/leaf tail still matches, on either separator
    assertEquals(
        await findEndpointDir("apify", "amazon/amazon-search-scraper"),
        join(
            REPO_ROOT,
            "connectors",
            "apify",
            "endpoints",
            "amazon",
            "amazon-search-scraper",
        ),
    );
});

Deno.test("matchEndpointDir: a def that pins its endpoint never claims its request.path, in any order", async () => {
    // sibling defs that call the same vendor route: one keeps the default
    // identity (its request.path), the others pin their own endpoint
    const groups: { provider: string; ids: Record<string, string> }[] = [
        {
            provider: "exa",
            ids: {
                "search": "search",
                "search/lite": "search-lite",
                "search/deep": "search-deep",
            },
        },
        {
            provider: "keenable",
            ids: {
                "v1/search": "search",
                "v1/search-news": "search-news",
                "v1/search-as-of": "search-as-of",
                "v1/search-papers": "search-papers",
                "v1/search-contents": "search-contents",
            },
        },
    ];
    for (const { provider, ids } of groups) {
        const sources = await Promise.all(
            Object.values(ids).map(async (leaf) => {
                const dir = join(
                    REPO_ROOT,
                    "connectors",
                    provider,
                    "endpoints",
                    leaf,
                );
                return {
                    dir,
                    source: await Deno.readTextFile(join(dir, "endpoint.ts")),
                };
            }),
        );
        for (const order of [sources, [...sources].reverse()]) {
            for (const [id, leaf] of Object.entries(ids)) {
                assertEquals(
                    matchEndpointDir(order, id),
                    join(REPO_ROOT, "connectors", provider, "endpoints", leaf),
                    `${provider}#${id}`,
                );
            }
        }
    }
});
