import { testRead } from "../../test-read.ts";

testRead(
    "profiles/{handle}/following",
    { pathParams: { handle: "jack" }, queryParams: { limit: 2 } },
    { pathParams: { handle: "jack" }, queryParams: { limit: 101 } },
    "profiles/jack/following?limit=2",
    { resource: "following" },
);
