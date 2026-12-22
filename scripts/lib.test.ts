import { assert, assertEquals } from "@std/assert";
import { join } from "@std/path";
import { findEndpointDir, REPO_ROOT } from "./lib.ts";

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
