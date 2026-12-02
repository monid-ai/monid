import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCheckWorkspacePathParams } from "./schema/inputs.ts";

/** GET /platform/agent/workspaces/{slug} — status and free calls left. */
export default defineEndpoint({
    meta: {
        displayName: "Check Workspace",
        summary: "Read a workspace's status and how many free calls it has " +
            "left this month.",
        description: "Returns the same fields as the create call for one " +
            "workspace the connection created: slug, name, status, plan, " +
            "API URL, calls used this month and free calls left. " +
            "free_calls_left is how many of the buyer's free calls remain " +
            "this month, so a buyer can be told when they run out. Not " +
            "billed and not counted.",
        docsUrl: "https://postware.ai/docs/gateways",
        notes: [
            "An unknown slug, or one the connection did not create, " +
            "answers 404 not_found.",
        ],
    },
    request: { method: "GET", path: "/platform/agent/workspaces/{slug}" },
    input: { schema: { pathParams: zCheckWorkspacePathParams } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
