import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#facebook/profile/posts", import.meta.url, {
    "handle": "nasa",
}, (data) => {
    assert(Array.isArray(data.posts));
});
