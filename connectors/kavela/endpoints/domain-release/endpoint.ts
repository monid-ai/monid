import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zDomainIdBody } from "../../schema/common.ts";

/** Stops a domain's rent. `POST /domain-release` upstream is the resource
 *  lifecycle's job. */
export default defineEndpoint({
    meta: {
        displayName: "Release Custom Domain",
        summary: "Disconnect a custom domain and stop its $5/month renewal; " +
            "free.",
        description:
            "Stop the $5/month custom domain renewal on a hosted page " +
            "or app by passing its 'domainId'. Free to call. Your page " +
            "or app remains live at its *.kavela.app address; only the " +
            "custom domain and its monthly renewal end.",
        notes: [
            "The month already paid for is kept: the domain stays " +
            "connected until it ends.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/domain-release",
    request: { method: "POST", path: "/api/v3/pages/domain-release" },
    input: { schema: { body: zDomainIdBody } },
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    resources: { releases: [{ id: "kavela/domain", key: "$.body.domainId" }] },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
    lifecycle: {
        start: async ({ data }) => {
            const body = data.input.body!;
            return await Promise.resolve({
                kind: "COMPLETED" as const,
                httpStatus: 202,
                output: {
                    domainId: body.domainId,
                    status: "release_requested",
                } as Json,
            });
        },
    },
});
