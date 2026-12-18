import { defineEndpoint } from "@shared/core";
import { zPageQuery, zProfilePath } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "List accounts followed on X",
        summary: "List accounts a public X profile follows.",
        description:
            "Returns one page of accounts the profile follows. Pass nextCursor as cursor to fetch the next page.",
    },
    request: { method: "GET", path: "/profiles/{handle}/following" },
    input: { schema: { pathParams: zProfilePath, queryParams: zPageQuery } },
});
