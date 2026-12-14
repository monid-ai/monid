import { defineEndpoint } from "@shared/core";
import { zPageQuery, zProfilePath } from "../../schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "List X followers",
        summary: "List accounts that follow a public X profile.",
        description:
            "Returns one page of followers. Pass nextCursor as cursor to fetch the next page.",
    },
    request: { method: "GET", path: "/profiles/{handle}/followers" },
    input: { schema: { pathParams: zProfilePath, queryParams: zPageQuery } },
});
