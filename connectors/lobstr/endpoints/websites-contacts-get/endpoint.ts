import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zWebsitesContactsGetOptions } from "./schema/inputs.ts";

/**
 * websites/contacts/get 1.1.3: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/websites/contacts/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Websites: Get a website's contacts",
        summary:
            "The emails, phone numbers and profiles (social networks, directories) a company's website shows, each with its page.",
        description:
            "You have a company's website (a Google Maps place's `website_url`, a domain) and need how to reach it: its emails, phone numbers and its profiles elsewhere (Facebook, Instagram, LinkedIn, X, YouTube, TikTok, GitHub, Discord..., and directories: Google Maps, Yelp, Trustpilot, Tripadvisor). One call reads the home page and the site's contact, legal notice and about pages. Each email says whether it is on the site's own domain, at a free mailbox, or a role address (contact@): a legal notice also shows its web designer's or its chamber's. Nothing is verified with a third party.",
        docsUrl: "https://docs.lobstr.io/operations/websites/contacts/get",
        categories: ["company-enrichment", "web-extraction"],
        notes: [
            "1 credit a call, one website's contacts. A website that shows no contact or does not answer, and a failed call, are free.",
        ],
    },
    endpoint: "/websites/contacts/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zWebsitesContactsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: website, domain, emails, phones, profiles, pages, source_url, observed_at.',
                ).optional(),
                timeout_s: z.number().int().min(1).max(60).describe(
                    "Seconds to wait at most for the page (default 30, at most 60).",
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: "websites",
                operation: "contacts/get",
            }),
        }),
    },
    timeouts: { requestMs: 70000, runMs: 70000 },
    usage: {
        /** 1 credit per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 1 },
        },
    },
});
