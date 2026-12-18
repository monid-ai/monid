import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { liveSkip } from "@shared/testing";
import {
    assertErrorIsFreeData,
    assertLiveRun,
    assertSchemaGate,
    captureWire,
} from "../../testing.ts";

const ID = "getyoutubetranscript#search";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} 400 without q or page_token is data and not charged`, async () => {
    await assertErrorIsFreeData(
        ID,
        { queryParams: {} },
        `${FIXTURES}synthetic-missing-query.json`,
        "BAD_REQUEST",
    );
});

Deno.test(`${ID} wire: params travel as the vendor names them, key in x-api-key`, async () => {
    const wire = await captureWire(ID, {
        queryParams: {
            q: "lofi beats",
            type: "channel",
            country: "us",
            language: "en",
            limit: 5,
        },
    });
    assertEquals(
        wire.url.origin + wire.url.pathname,
        "https://getyoutubetranscript.com/api/v1/search",
    );
    assertEquals(wire.url.searchParams.get("q"), "lofi beats");
    assertEquals(wire.url.searchParams.get("type"), "channel");
    assertEquals(wire.url.searchParams.get("country"), "us");
    assertEquals(wire.url.searchParams.get("language"), "en");
    assertEquals(wire.url.searchParams.get("limit"), "5");
    assertEquals(wire.apiKey, "test-key");
    assertEquals(wire.authorization, null);
});

Deno.test(`${ID} schema gate: q length, type enum, limit floor, strict`, async () => {
    await assertSchemaGate(
        ID,
        [
            { queryParams: { q: "a" } },
            { queryParams: { q: "lofi", type: "playlist" } },
            { queryParams: { q: "lofi", limit: 0 } },
            { queryParams: { q: "lofi", limit: 2.5 } },
            { queryParams: { q: "lofi", sort: "date" } },
            { queryParams: { page_token: "" } },
        ],
        [
            { queryParams: { q: "aa" } },
            { queryParams: { q: "lofi", type: "video" } },
            { queryParams: { q: "lofi", type: "channel" } },
            { queryParams: { q: "lofi", limit: 1 } },
            { queryParams: { page_token: "c_abc" } },
        ],
    );
});

Deno.test({
    name: `${ID} live (gated on GETYOUTUBETRANSCRIPT_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("getyoutubetranscript"),
    fn: async () => {
        const output = await assertLiveRun(ID, {
            queryParams: { q: "deno runtime tutorial", limit: 2 },
        });
        assert(Array.isArray(output.video_results), "video_results present");
    },
});
