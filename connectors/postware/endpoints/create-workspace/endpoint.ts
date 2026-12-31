import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCreateWorkspaceBody } from "./schema/inputs.ts";

/** POST /platform/agent/workspaces — one private workspace per buyer. */
export default defineEndpoint({
    meta: {
        displayName: "Create Workspace",
        summary: "Create a private Postware workspace for one buyer.",
        description: "Creates a private workspace with every model " +
            "(people, organizations, deals, invoices, subscriptions, " +
            "tickets and more) and returns its slug, status, plan, API " +
            "URL and the calls it has left free this month. The slug is " +
            "the buyer's workspace: pass it as the workspace path " +
            "parameter of every data endpoint, and as slug to Check " +
            "Workspace. The workspace " +
            "does not expire. Create it once per buyer, before the first " +
            "data call.",
        docsUrl: "https://postware.ai/docs/gateways",
        notes: [
            "The response carries no credential: the connection key is " +
            "used on every call.",
            "Creating the workspace is the first of its free calls for " +
            "the month.",
        ],
    },
    request: { method: "POST", path: "/platform/agent/workspaces" },
    input: { schema: { body: zCreateWorkspaceBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});
