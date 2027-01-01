import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#linkedin/company", import.meta.url, {
    "handle": "microsoft",
}, (data) => {
    assert(typeof data.name === "string" && data.name.length > 0);
    assert(Array.isArray(data.specialties));
});
