import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zXProfilesGetOptions } from "./schema/inputs.ts";

/**
 * x/profiles/get 1.2.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/x/profiles/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "X (Twitter): Get a profile",
        summary:
            "A profile on X (Twitter) by its handle: its name, bio, links, follower and tweet counts, verification, affiliation and images. No X account needed.",
        description:
            "You want who an account on X is and how big: pass its handle (nasa, @nasa) or its profile's address. One call, one profile. No X account is needed: the profile is read as x.com shows it to any visitor signed out, which gives everything but what X keeps for accounts (the tweets the profile liked, its professional profile's type, X's earlier verification). A protected profile is given as any other (`is_protected`): only its posts are kept from those who do not follow it.",
        docsUrl: "https://docs.lobstr.io/operations/x/profiles/get",
        categories: ["twitter"],
        notes: [
            "1 credit per call that returns the profile. A failed call (no such profile, a suspended one) and a busy account are free.",
            "Runs signed out, as a visitor's browser: the fields only a connected x account gets come back null.",
        ],
    },
    endpoint: "/x/profiles/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zXProfilesGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: handle, name, url, description, description_language, description_urls, location, website_url, created_at, follower_count, following_count, tweet_count, media_count, like_count, is_blue_verified, is_verified, verified_type, is_protected, is_possibly_sensitive, professional, avatar_url, banner_url, avatar_shape, pinned_tweet_ids, is_identity_verified, verified_since, verification_reason, affiliation, affiliate_count, parody_label, interstitial, highlighted_tweet_count, subscription_count, has_hidden_subscriptions, is_subscribable, subscriber_count, birthdate, observed_at.',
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
                source: "x",
                operation: "profiles/get",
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
