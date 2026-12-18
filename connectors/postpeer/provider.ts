import { defineProvider, presets } from "@shared/core";

export default defineProvider({
    name: "postpeer",
    meta: {
        displayName: "PostPeer",
        summary: "Write and revise captions for social media.",
        description:
            "PostPeer is a social media publishing API. This connector generates caption text without requiring a linked social account.",
        homepageUrl: "https://www.postpeer.dev",
        docsUrl: "https://www.postpeer.dev/docs",
        categories: [
            "linkedin",
            "instagram",
            "twitter",
            "youtube",
            "facebook",
            "tiktok",
        ],
    },
    auth: { inject: presets.auth.header("x-access-key") },
    request: { baseUrl: "https://api.postpeer.dev" },
    timeouts: { requestMs: 60_000, runMs: 65_000 },
    usage: {
        credits: { default: { label: "PostPeer credits" } },
        consolidate: ({ data, utils }) => {
            const charged = utils.json.optionalNum(
                data.output,
                "$.creditsCharged",
            );
            const { rest } = utils.json.pluck(data.output, "$.creditsCharged");
            return {
                credits: {
                    ...(charged === undefined ? {} : { default: charged }),
                },
                output: rest,
            };
        },
    },
});
