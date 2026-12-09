import { defineEndpoint } from "@shared/core";
import {
    zGetLogsPathParams,
    zGetLogsQueryParams,
} from "./schema/inputs.ts";

/**
 * Floo GET /apps/{app_id}/logs — runtime logs for one app. The MCP
 * twin is `get_logs`. Floo's public docs say the call filters by time,
 * severity, service, cron, search text, environment, and deploy, but
 * do not publish the filter parameter names, so this mirror ships the
 * unfiltered read first (see schema/inputs.ts).
 */
export default defineEndpoint({
    meta: {
        displayName: "Floo Get Logs",
        summary: "Read a Floo app's runtime logs.",
        description: "Read the runtime logs of one Floo app: what the " +
            "deployed services and scheduled jobs printed, for " +
            "debugging a failed deploy or a misbehaving app. The MCP " +
            "twin is get_logs. This first mirror returns the unfiltered " +
            "log read; Floo also supports filtering by time, severity, " +
            "service, cron, search text, environment, and deploy once " +
            "its OpenAPI spec names those parameters. Free through " +
            "Monid: Floo bills platform usage to the app owner's Floo " +
            "account, not per API call.",
        docsUrl: "https://getfloo.com/docs/guides/mcp",
        categories: ["app-deployment"],
    },
    endpoint: "/apps/logs",
    request: { method: "GET", path: "/apps/{app_id}/logs" },
    input: {
        schema: {
            pathParams: zGetLogsPathParams,
            queryParams: zGetLogsQueryParams,
        },
    },
});
