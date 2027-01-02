import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { liveSkip } from "@shared/testing";
import {
    assertErrorIsFreeData,
    assertLiveRun,
    assertSchemaGate,
    captureWire,
} from "../../testing.ts";

const ID = "getyoutubetranscript#video";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} 404 VIDEO_UNAVAILABLE is data and not charged`, async () => {
    await assertErrorIsFreeData(
        ID,
        { queryParams: { v: "aaaaaaaaaaa" } },
        `${FIXTURES}synthetic-video-unavailable.json`,
        "VIDEO_UNAVAILABLE",
    );
});

Deno.test(`${ID} 429 RATE_LIMITED is data and not charged`, async () => {
    await assertErrorIsFreeData(
        ID,
        { queryParams: { v: "dQw4w9WgXcQ" } },
        `${FIXTURES}synthetic-rate-limited.json`,
        "RATE_LIMITED",
    );
});

Deno.test(`${ID} wire: v travels as given, key in x-api-key`, async () => {
    const wire = await captureWire(ID, { queryParams: { v: "dQw4w9WgXcQ" } });
    assertEquals(
        wire.url.origin + wire.url.pathname,
        "https://getyoutubetranscript.com/api/v1/video",
    );
    assertEquals(wire.url.searchParams.get("v"), "dQw4w9WgXcQ");
    assertEquals(wire.apiKey, "test-key");
    assertEquals(wire.authorization, null);
});

Deno.test(`${ID} schema gate: v required and non-empty, strict`, async () => {
    await assertSchemaGate(
        ID,
        [
            { queryParams: {} },
            { queryParams: { v: "" } },
            { queryParams: { v: "dQw4w9WgXcQ", extra: "x" } },
        ],
        [
            { queryParams: { v: "dQw4w9WgXcQ" } },
            {
                queryParams: {
                    v: "https://www.youtube.com/shorts/dQw4w9WgXcQ",
                },
            },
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
        assertEquals(output.video_id, "jNQXAC9IVRw");
    },
});
