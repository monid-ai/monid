import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { liveSkip } from "@shared/testing";
import {
    assertErrorIsFreeData,
    assertLiveRun,
    assertSchemaGate,
    captureWire,
} from "../../testing.ts";

const ID = "getyoutubetranscript#video/comments";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} 404 COMMENTS_DISABLED is data and not charged`, async () => {
    await assertErrorIsFreeData(
        ID,
        { queryParams: { v: "dQw4w9WgXcQ" } },
        `${FIXTURES}synthetic-comments-disabled.json`,
        "COMMENTS_DISABLED",
    );
});

Deno.test(`${ID} wire: the next page sends v plus continuation`, async () => {
    const wire = await captureWire(ID, {
        queryParams: { v: "dQw4w9WgXcQ", continuation: "c_next" },
    });
    assertEquals(
        wire.url.origin + wire.url.pathname,
        "https://getyoutubetranscript.com/api/v1/video/comments",
    );
    assertEquals(wire.url.searchParams.get("v"), "dQw4w9WgXcQ");
    assertEquals(wire.url.searchParams.get("continuation"), "c_next");
    assertEquals(wire.apiKey, "test-key");
});

Deno.test(`${ID} schema gate: v required even with a cursor, strict`, async () => {
    await assertSchemaGate(
        ID,
        [
            { queryParams: {} },
            { queryParams: { continuation: "c_next" } },
            { queryParams: { v: "dQw4w9WgXcQ", continuation: "" } },
            { queryParams: { v: "dQw4w9WgXcQ", sort: "newest" } },
        ],
        [
            { queryParams: { v: "dQw4w9WgXcQ" } },
            { queryParams: { v: "dQw4w9WgXcQ", continuation: "c_next" } },
        ],
    );
});

Deno.test({
    name: `${ID} live (gated on GETYOUTUBETRANSCRIPT_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("getyoutubetranscript"),
    fn: async () => {
        const output = await assertLiveRun(ID, {
            queryParams: { v: "jNQXAC9IVRw" },
        });
        assert(Array.isArray(output.comments), "comments present");
    },
});
