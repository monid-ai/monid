import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#linkedin/profile", import.meta.url, {
    "handle": "satyanadella",
}, (data) => {
    assert(typeof data.name === "string" && data.name.length > 0);
    assert(Array.isArray(data.experience));
});
