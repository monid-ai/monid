import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zWriteBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "PostPeer Social Media Caption Writer",
        summary:
            "Generate or rewrite one caption for your target social networks.",
        description:
            "Describe a post or supply existingContent with editing instructions in description. Pass platforms to target the strictest character limit across networks. Returns one caption in content. It does not save, schedule or publish the post.",
        docsUrl: "https://www.postpeer.dev/docs/api/ai/aiWriteContent",
        categories: [
            "linkedin",
            "instagram",
            "twitter",
            "youtube",
            "facebook",
            "tiktok",
        ],
        notes: ["2 PostPeer credits per successful generation."],
    },
    request: { method: "POST", path: "/v1/ai/write" },
    input: { schema: { body: zWriteBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "caption generations",
            consumes: { credit: "default", amount: 2 },
        },
    },
});
