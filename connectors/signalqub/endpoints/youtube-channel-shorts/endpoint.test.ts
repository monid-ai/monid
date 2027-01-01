import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#youtube/channel/shorts", import.meta.url, {
    "handle": "nasa",
}, (data) => {
    assert(Array.isArray(data.shorts));
});
