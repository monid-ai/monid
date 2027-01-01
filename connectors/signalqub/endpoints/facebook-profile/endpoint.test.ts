import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup(
    "signalqub#facebook/profile",
    import.meta.url,
    { "handle": "nasa" },
    (data) => {
        assert(typeof data.name === "string" && data.name.length > 0);
        assert(typeof data.handle === "string" && data.handle.length > 0);
    },
);
