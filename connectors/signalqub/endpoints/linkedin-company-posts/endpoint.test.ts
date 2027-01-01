import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#linkedin/company/posts", import.meta.url, {
    "handle": "microsoft",
}, (data) => {
    assert(Array.isArray(data.posts));
});
