import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { liveSkip } from "@shared/testing";
import {
    assertErrorIsFreeData,
    assertLiveRun,
    assertSchemaGate,
    captureWire,
} from "../../testing.ts";

const ID = "getyoutubetranscript#playlist";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID} 400 without list or continuation is data and not charged`, async () => {
    await assertErrorIsFreeData(
        ID,
        { queryParams: {} },
        `${FIXTURES}synthetic-missing-list.json`,
        "BAD_REQUEST",
    );
});

Deno.test(`${ID} wire: list and continuation travel as the vendor names them`, async () => {
    const first = await captureWire(ID, {
        queryParams: { list: "PLillGF-RfqbYE6Ik_EuXA2iZFcE082B3s" },
    });
    assertEquals(
        first.url.origin + first.url.pathname,
        "https://getyoutubetranscript.com/api/v1/playlist",
    );
    assertEquals(
        first.url.searchParams.get("list"),
        "PLillGF-RfqbYE6Ik_EuXA2iZFcE082B3s",
    );
    assertEquals(first.apiKey, "test-key");
    const next = await captureWire(ID, {
        queryParams: { continuation: "c_next" },
    });
    assertEquals(next.url.searchParams.get("continuation"), "c_next");
    assertEquals(next.url.searchParams.has("list"), false);
});

Deno.test(`${ID} schema gate: non-empty ids, strict`, async () => {
    await assertSchemaGate(
        ID,
        [
            { queryParams: { list: "" } },
            { queryParams: { continuation: "" } },
            { queryParams: { playlist: "PL123" } },
            { queryParams: { list: "PL123", page: 2 } },
        ],
        [
            { queryParams: { list: "PL123" } },
            {
                queryParams: {
                    list: "https://www.youtube.com/playlist?list=PL123",
                },
            },
            { queryParams: { continuation: "c_next" } },
        ],
    );
});

Deno.test({
    name: `${ID} live (gated on GETYOUTUBETRANSCRIPT_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("getyoutubetranscript"),
    fn: async () => {
        const output = await assertLiveRun(ID, {
            queryParams: { list: "PLillGF-RfqbYE6Ik_EuXA2iZFcE082B3s" },
        });
        assert(Array.isArray(output.videos), "videos present");
    },
});
