import { defineEndpoint } from "@shared/core";
import {
    zCreateDeployBody,
    zCreateDeployPathParams,
} from "./schema/inputs.ts";

/**
 * Floo POST /apps/{app_id}/deploys — start a deploy of the app's
 * configured source. The MCP twin is `create_deploy`. Poll the returned
 * deploy with floo#get-deploy until it is live or failed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Floo Create Deploy",
        summary: "Start a deploy of an existing Floo app.",
        description: "Start a deploy of an existing Floo app from its " +
            "configured source: a push to its GitHub branch, or the " +
            "latest commit of its Floo-hosted code. Returns the new " +
            "deploy; poll floo#get-deploy with its deploy id until the " +
            "deploy is live or failed. Free through Monid: Floo bills " +
            "the app's own platform usage to the app owner's Floo " +
            "account, not per API call.",
        docsUrl: "https://getfloo.com/docs/guides/mcp",
        categories: ["app-deployment"],
    },
    endpoint: "/apps/deploys/create",
    request: { method: "POST", path: "/apps/{app_id}/deploys" },
    input: {
        schema: {
            pathParams: zCreateDeployPathParams,
            body: zCreateDeployBody,
        },
    },
});
