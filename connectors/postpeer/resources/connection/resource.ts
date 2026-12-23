import { defineResource, resourceUsage } from "@shared/core";
import { z } from "zod";

// The host grants ownership after PostPeer authorization. No endpoint
// may create a grant from a caller-supplied project or connection ID.
export default defineResource({
    slug: "connection",
    meta: {
        displayName: "PostPeer connection",
        summary: "Workspace authorization for one PostPeer project.",
    },
    data: z.strictObject({ write: z.boolean() }),
    usage: resourceUsage.free(),
    lifecycle: {
        verify: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/mcp",
                headers: { "x-postpeer-connection": data.resource.externalId },
                body: {
                    jsonrpc: "2.0",
                    id: 1,
                    method: "tools/list",
                    params: {},
                },
            });
            if (res.status === 401 || res.status === 403) {
                return {
                    active: false,
                    inactiveReason: "authorization_revoked",
                };
            }
            if (res.status !== 200) {
                throw new Error("PostPeer verification failed");
            }
            return { active: true };
        },
        // Disconnect only the Monid grant. The host owns token revocation.
        release: () => Promise.resolve({ released: true }),
    },
});
