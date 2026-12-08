import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    zInstagramProfilePathParams,
    zInstagramProfileQueryParams,
} from "./schema/inputs.ts";

/**
 * GET /v2/instagram/profiles/{profile}: one Instagram profile, optionally
 * with its latest grid posts and its About this account details.
 *
 * Vendor price (`x-socialfetch-pricing`, read 2026-12-08): 1 credit, +1
 * for recentMedia and +1 for about, max 3, settlement `actual_credits`:
 * an extra that cannot be served comes back null and is not charged. So
 * the model is a COMPOSITE of a flat `lookup` and two metered extras, each
 * estimated from `include` and counted off the response (non null = 1).
 * The run is still charged what `meta.creditsCharged` says.
 *
 * The vendor reads `include` as one comma separated value, so this
 * endpoint joins the array before the wire (the engine's own spelling of
 * a list is a repeated key).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Instagram Profile",
        summary: "Get an Instagram profile by handle, profile URL or user id.",
        description: "Get an Instagram profile by handle, profile URL or " +
            "user id, optionally with its latest posts and About this " +
            "account details. Returns data.lookupStatus (found, private or " +
            "not_found) and the profile: user id, handle, display name, " +
            "avatar, verification, private flag, bio, profile URL, website " +
            "and bio links, category, account type, metrics (followers, " +
            "following and posts), highlight and story flags, and public " +
            "contact details when a business shows them. include " +
            "recentMedia adds the latest grid posts and Reels; include " +
            "about adds the country or region the account is based in, the " +
            "month it joined and how many usernames it has had before. List " +
            "more of the profile's posts with " +
            "socialfetch#v2/instagram/profiles/{profile}/media.",
        docsUrl:
            "https://www.socialfetch.dev/docs/api/v2/instagram/profiles/profile/get",
        categories: ["instagram"],
        notes: [
            "1 credit, plus 1 credit each for recentMedia and about, charged " +
            "only when returned. Max 3 credits.",
            "recentMedia and about are null when not asked for, and when " +
            "they cannot be served (a private account's grid, an " +
            "unavailable panel); then they are not charged. not_found has a " +
            "null profile.",
            'Extras go in queryParams as a list, e.g. {"include": ' +
            '["recentMedia", "about"]}.',
        ],
    },
    request: { method: "GET", path: "/v2/instagram/profiles/{profile}" },
    input: {
        schema: {
            pathParams: zInstagramProfilePathParams,
            queryParams: zInstagramProfileQueryParams,
        },
        /** `include` travels as one comma separated value. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: Object.fromEntries(
                Object.entries(data.input.queryParams ?? {}).map((
                    [key, value],
                ) => [key, Array.isArray(value) ? value.join(",") : value]),
            ),
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                lookup: {
                    kind: UsageModelKind.PER_CALL,
                    label: "profile lookup",
                    consumes: { credit: "default", amount: 1 },
                },
                recent_media: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "recent media",
                    description: "include=recentMedia, when returned",
                    consumes: { credit: "default", amount: 1 },
                },
                about: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "about this account",
                    description: "include=about, when returned",
                    consumes: { credit: "default", amount: 1 },
                },
            },
        },
        /** The most the call can cost: each extra asked for. */
        estimate: ({ data }) => {
            const include = data.input.queryParams?.include ?? [];
            return {
                counts: {
                    recent_media: include.includes("recentMedia") ? 1 : 0,
                    about: include.includes("about") ? 1 : 0,
                },
            };
        },
        /** What came back: an extra is charged only when it is not null. */
        evidence: ({ data, utils }) => {
            const recent = utils.json.optionalGet(
                data.output,
                "$.data.recentMedia",
            );
            const about = utils.json.optionalGet(data.output, "$.data.about");
            return {
                counts: {
                    recent_media: recent === null || recent === undefined
                        ? 0
                        : 1,
                    about: about === null || about === undefined ? 0 : 1,
                },
            };
        },
    },
});
