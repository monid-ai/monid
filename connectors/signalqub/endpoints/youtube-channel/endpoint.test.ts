import { assert } from "@std/assert";
import { testLookup } from "../../test-lookup.ts";

testLookup(
    "signalqub#youtube/channel",
    import.meta.url,
    { "handle": "NASA" },
    (data) => {
        assert(typeof data.channelId === "string" && data.channelId.length > 0);
        assert(typeof data.name === "string" && data.name.length > 0);
    },
);
