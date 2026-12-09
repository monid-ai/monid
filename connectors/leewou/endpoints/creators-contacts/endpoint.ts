import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zContactsBody } from "./schema/inputs.ts";

/** POST /v1/creators/contacts — Get a creator's contact details */
export default defineEndpoint({
    meta: {
        displayName: "Leewou Creator Contacts",
        summary: "A creator's public emails, phone numbers and other channels.",
        description:
            "The public contact details of one Instagram, TikTok or YouTube " +
            "creator: emails, phone numbers and other channels (their other " +
            "social profiles, Linktree and similar). Returns empty arrays " +
            "when the creator lists none, and for a handle that does not " +
            "exist. Use it to reach out to creators found with " +
            "leewou#creators/search; set filters.creator.has_email there to " +
            "search only creators who list an email.",
        docsUrl:
            "https://api.leewou.com/docs#tag/creators/POST/v1/creators/contacts",
        categories: ["influencers", "instagram", "tiktok", "youtube"],
        notes: [
            "16 credits when at least one contact is found, else free.",
        ],
    },
    request: { method: "POST", path: "/creators/contacts" },
    input: { schema: { body: zContactsBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "contacts",
            description:
                "16 Leewou credits when at least one contact is found, else free",
        },
        /** Leewou's published 16, charged only when a contact is found. */
        estimate: () => ({ counts: { CREDIT: 16 } }),
    },
});
