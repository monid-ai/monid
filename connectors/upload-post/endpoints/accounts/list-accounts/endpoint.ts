import { z } from "zod";
import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zProfile } from "../../../schema/common.ts";

export const zListAccountsBody = z.object({
    profile: zProfile,
}).strict();

export default defineEndpoint({
    meta: {
        displayName: "List Connected Accounts",
        summary:
            "List the social accounts connected to a profile you own, and whether each needs reconnecting.",
        description:
            "List the social accounts connected to one of YOUR profiles: " +
            "platform (the value /create-post targets), the public handle, " +
            "display name, and reauthRequired. An account with " +
            "reauthRequired true cannot publish until its owner reconnects " +
            "it through a new /connect-account link. Call it after " +
            "sending a connect link to see when the accounts landed.",
        docsUrl:
            "https://docs.upload-post.com/api/user-profiles#get-a-specific-user-profile",
        categories: ["social-publishing"],
    },
    endpoint: "/list-accounts",
    request: { method: "GET", path: "/api/uploadposts/users/{profile}" },
    input: {
        schema: { body: zListAccountsBody },
        toRequest: ({ data }) => ({
            ...data.input,
            pathParams: {
                profile: String(
                    (data.input.body as Record<string, unknown>).profile,
                ),
            },
        }),
    },
    resources: {
        uses: [{ id: "upload-post/profile", key: "$.body.profile" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const body = data.input.body!;
            const res = await utils.http({
                method: "GET",
                path: "/api/uploadposts/users/" +
                    encodeURIComponent(body.profile),
            });
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const social = $.optionalGet(res.body, "$.profile.social_accounts");
            const entries = social !== undefined && social !== null &&
                    typeof social === "object" && !Array.isArray(social)
                ? Object.entries(social)
                : [];
            const items = entries
                .filter(([, account]) =>
                    account !== null && typeof account === "object" &&
                    !Array.isArray(account)
                )
                .map(([platform, account]) => ({
                    platform,
                    handle: $.optionalGet(account, "$.handle") ?? null,
                    displayName: $.optionalGet(account, "$.display_name") ??
                        null,
                    reauthRequired:
                        $.optionalGet(account, "$.reauth_required") === true,
                }));
            return {
                kind: "COMPLETED",
                httpStatus: 200,
                output: {
                    profile: body.profile,
                    accounts: items,
                } as Json,
            };
        },
    },
});
