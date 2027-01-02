import { testRead } from "../../test-read.ts";

testRead(
    "profiles/{handle}/followers",
    { pathParams: { handle: "jack" }, queryParams: { limit: 2 } },
    { pathParams: { handle: "jack" }, queryParams: { limit: 0 } },
    "profiles/jack/followers?limit=2",
    { resource: "followers" },
);
