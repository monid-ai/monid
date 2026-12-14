import { testRead } from "../../test-read.ts";

testRead(
    "search",
    { queryParams: { q: "typescript", limit: 2 } },
    { queryParams: { q: "", limit: 2 } },
    "search?q=typescript&limit=2",
    { resource: "search" },
);
