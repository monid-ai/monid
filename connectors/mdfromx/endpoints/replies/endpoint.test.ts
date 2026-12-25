import { testRead } from "../../test-read.ts";

testRead(
    "posts/{id}/replies",
    { pathParams: { id: "20" }, queryParams: { limit: 2 } },
    { pathParams: { id: "20a" }, queryParams: { limit: 2 } },
    "posts/20/replies?limit=2",
    { resource: "replies" },
);
