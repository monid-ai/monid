import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#instagram/profile", import.meta.url, {
    "username": "nasa",
}, (data) => {
    assert(
        data.user !== null && typeof data.user === "object" &&
            !Array.isArray(data.user),
    );
});
