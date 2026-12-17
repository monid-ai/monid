import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /me — which business the key is for, and what it can do. */
export default defineEndpoint({
    meta: {
        displayName: "Get Business",
        summary: "Show the business an API key acts for, and its scopes.",
        description: "The business whose API key the call carries, with its " +
            "id and name, and the scopes the key holds: `forms:read` and " +
            "`conversations:read` on a read-only key, plus `forms:write` and " +
            "`events:write` on a full-access key. Use it to check a key " +
            "before the calls that depend on it.",
        docsUrl: "https://rewuu.com/docs/api#getting-started",
        categories: ["customer-feedback"],
        notes: [
            "The key alone decides the business; no argument can name " +
            "another one.",
        ],
    },
    endpoint: "/me",
    request: { method: "GET", path: "/me" },
    input: { schema: { queryParams: zNoQuery } },
});
