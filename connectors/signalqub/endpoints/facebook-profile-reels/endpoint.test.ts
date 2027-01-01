import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#facebook/profile/reels", import.meta.url, {
    "handle": "natgeo",
}, (data) => {
    assert(Array.isArray(data.reels));
});
