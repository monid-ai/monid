import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#instagram/basic-profile", import.meta.url, {
    "userId": "25025320",
}, (data) => {
    assert(typeof data.username === "string" && data.username.length > 0);
});
