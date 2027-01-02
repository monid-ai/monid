import { testRead } from "../../test-read.ts";

testRead(
    "oembed",
    { queryParams: { author: "jack", status: "20" } },
    { queryParams: { author: "jack", status: "20a" } },
    "oembed?author=jack&status=20",
    { author_url: "https://x.com/jack/status/20", type: "link" },
);
