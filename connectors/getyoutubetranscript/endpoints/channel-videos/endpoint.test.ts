import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { liveSkip } from "@shared/testing";
import {
    assertErrorIsFreeData,
    assertLiveRun,
    assertSchemaGate,
    captureWire,
} from "../../testing.ts";

const ID = "getyoutubetranscript#channel/videos";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} 400 CURSOR_EXPIRED is data and not charged`, async () => {
    await assertErrorIsFreeData(
        ID,
        { queryParams: { continuation: "c_expired_cursor" } },
        `${FIXTURES}synthetic-cursor-expired.json`,
        "CURSOR_EXPIRED",
    );
});

Deno.test(`${ID} wire: channel, tab and sort travel as the vendor names them`, async () => {
    const wire = await captureWire(ID, {
        queryParams: { channel: "@jawed", tab: "shorts", sort: "popular" },
    });
    assertEquals(
        wire.url.origin + wire.url.pathname,
        "https://getyoutubetranscript.com/api/v1/channel/videos",
    );
    assertEquals(wire.url.searchParams.get("channel"), "@jawed");
    assertEquals(wire.url.searchParams.get("tab"), "shorts");
    assertEquals(wire.url.searchParams.get("sort"), "popular");
    assertEquals(wire.apiKey, "test-key");
});

Deno.test(`${ID} schema gate: tab and sort enums, strict`, async () => {
    await assertSchemaGate(
        ID,
        [
            { queryParams: { channel: "" } },
            { queryParams: { channel: "@jawed", tab: "community" } },
            { queryParams: { channel: "@jawed", sort: "newest" } },
            { queryParams: { channel: "@jawed", limit: 10 } },
        ],
        [
            { queryParams: { channel: "@jawed" } },
            { queryParams: { channel: "@jawed", tab: "videos" } },
            { queryParams: { channel: "@jawed", tab: "streams" } },
            { queryParams: { channel: "@jawed", sort: "latest" } },
            { queryParams: { channel: "@jawed", sort: "oldest" } },
            { queryParams: { channel: "UC4QobU6STFB0P71PMvOGN5A" } },
            { queryParams: { continuation: "c_next" } },
        ],
    );
});

Deno.test({
    name: `${ID} live (gated on GETYOUTUBETRANSCRIPT_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("getyoutubetranscript"),
    fn: async () => {
        const output = await assertLiveRun(ID, {
            queryParams: { channel: "@jawed" },
        });
        assert(Array.isArray(output.videos), "videos present");
    },
});
