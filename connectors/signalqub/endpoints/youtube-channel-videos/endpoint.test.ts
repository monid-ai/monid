import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#youtube/channel/videos", import.meta.url, {
    "handle": "NASA",
}, (data) => {
    assert(Array.isArray(data.videos));
});
