import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup("signalqub#instagram/user/posts", import.meta.url, {
    "handle": "nasa",
}, (data) => {
    assert(Array.isArray(data.posts));
    assert(
        data.user !== null && typeof data.user === "object" &&
            !Array.isArray(data.user),
    );
});
