import { testRead } from "../../test-read.ts";

testRead(
    "profiles/{handle}",
    { pathParams: { handle: "jack" }, queryParams: { limit: 2 } },
    { pathParams: { handle: "@jack" }, queryParams: { limit: 2 } },
    "profiles/jack?limit=2",
    { resource: "profile" },
);
