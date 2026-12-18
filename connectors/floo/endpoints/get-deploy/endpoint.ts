import { defineEndpoint } from "@shared/core";
import {
    zGetDeployPathParams,
    zGetDeployQueryParams,
} from "./schema/inputs.ts";

/**
 * Floo GET /apps/{app_id}/deploys/{deploy_id} — read one deploy, with
 * an optional server-side wait. The MCP twin is `get_deploy`, which
 * Floo documents as waiting up to 25 seconds per call when `wait` is
 * passed; call again until the deploy is live or failed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Floo Get Deploy",
        summary: "Read one Floo deploy, optionally waiting for it to settle.",
        description: "Read the status of one deploy of a Floo app by " +
            "its deploy id (from floo#create-deploy). Pass `wait` to " +
            "have the server hold the answer until the deploy settles; " +
            "Floo documents up to 25 seconds of waiting per call, so " +
            "call again until the deploy reports live or failed. On " +
            "failure the answer names why and what to do next. Free " +
            "through Monid: Floo bills platform usage to the app " +
            "owner's Floo account, not per API call.",
        docsUrl: "https://getfloo.com/docs/guides/mcp",
        categories: ["app-deployment"],
    },
    endpoint: "/apps/deploys/show",
    request: { method: "GET", path: "/apps/{app_id}/deploys/{deploy_id}" },
    input: {
        schema: {
            pathParams: zGetDeployPathParams,
            queryParams: zGetDeployQueryParams,
        },
    },
});
