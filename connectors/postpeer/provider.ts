import { defineProvider } from "@shared/core";
import { z } from "zod";

export default defineProvider({
    name: "postpeer",
    meta: {
        displayName: "PostPeer",
        summary:
            "Manage connected social accounts, posts, schedules, analytics and conversations.",
        description:
            "Use PostPeer's MCP tools with a workspace-owned connection to one PostPeer project.",
        homepageUrl: "https://www.postpeer.dev",
        docsUrl: "https://www.postpeer.dev/docs",
        categories: [
            "linkedin",
            "instagram",
            "twitter",
            "tiktok",
            "youtube",
            "facebook",
        ],
        notes: [
            "Requires a workspace connection. PostPeer charges the connected project according to its plan.",
        ],
    },
    request: { baseUrl: "https://mcp.postpeer.dev" },
    timeouts: { requestMs: 60000, runMs: 65000 },
    auth: {
        credentials: z.strictObject({
            connectionId: z.string().min(1),
            accessToken: z.string().min(1),
        }),
        inject: ({ data }) => {
            const { request, params } = data;
            if (
                !request.headers["x-postpeer-connection"] ||
                request.headers["x-postpeer-connection"] !== params.connectionId
            ) {
                throw new Error("Missing or mismatched PostPeer connection");
            }
            return {
                ...request,
                headers: {
                    authorization: "Bearer " + params.accessToken,
                    accept: "application/json, text/event-stream",
                    "mcp-protocol-version": "2025-06-18",
                },
            };
        },
    },
});
