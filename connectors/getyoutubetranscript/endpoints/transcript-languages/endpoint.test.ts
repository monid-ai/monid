import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { liveSkip } from "@shared/testing";
import {
    assertErrorIsFreeData,
    assertLiveRun,
    assertSchemaGate,
    captureWire,
} from "../../testing.ts";

const ID = "getyoutubetranscript#transcript/languages";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} 404 VIDEO_UNAVAILABLE is data and not charged`, async () => {
    await assertErrorIsFreeData(
        ID,
        { queryParams: { v: "aaaaaaaaaaa" } },
        `${FIXTURES}synthetic-video-unavailable.json`,
        "VIDEO_UNAVAILABLE",
    );
});

Deno.test(`${ID} wire: v travels as given, key in x-api-key`, async () => {
    const wire = await captureWire(ID, {
        queryParams: { v: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
    });
    assertEquals(
        wire.url.origin + wire.url.pathname,
        "https://getyoutubetranscript.com/api/v1/transcript/languages",
    );
    assertEquals(
        wire.url.searchParams.get("v"),
        "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    );
    assertEquals(wire.apiKey, "test-key");
});

Deno.test(`${ID} schema gate: v required and non-empty, strict`, async () => {
    await assertSchemaGate(
        ID,
        [
            { queryParams: {} },
            { queryParams: { v: "" } },
            { queryParams: { v: "dQw4w9WgXcQ", language: "en" } },
        ],
        [
            { queryParams: { v: "dQw4w9WgXcQ" } },
            { queryParams: { v: "https://youtu.be/dQw4w9WgXcQ" } },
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
        assert(Array.isArray(output.languages), "languages present");
    },
});
