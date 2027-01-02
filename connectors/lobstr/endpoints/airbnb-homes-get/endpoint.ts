import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zAirbnbHomesGetOptions } from "./schema/inputs.ts";

/**
 * airbnb/homes/get 1.2.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/airbnb/homes/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Airbnb: Get a home",
        summary:
            "One Airbnb home whole, as its page shows it: its description, rooms, beds and photos, every amenity, its rating and what guests say, the host, the house rules, where it is, and its price for your dates.",
        description:
            "You want everything Airbnb's page says about one home, given as `home`: its id (a search's `id`) or its page's address (https://www.airbnb.com/rooms/<id>, from any of Airbnb's sites). You get its name and description (in `locale`, and as the host wrote them), its type, capacity, rooms and beds, its photos by room with their captions, every amenity (and those it lacks), its rating with its six categories and how the stars are spread, what guests mention most, its host and co-hosts, the house rules and safety notes, the area's description, and, for a stay with dates (`checkin`, `checkout`, guests), whether it is free, its total price and the lines that make it, and the cancellation. A property of several units (a host's apartments in one building) also gives each unit with its price. Without dates there is no price: Airbnb prices nothing without them. For the homes of a search, use lobstr#airbnb/homes/search.",
        docsUrl: "https://docs.lobstr.io/operations/airbnb/homes/get",
        categories: ["hotels"],
        notes: [
            "1 credit per call that returns the home. A home that does not exist and a failed call are free.",
        ],
    },
    endpoint: "/airbnb/homes/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zAirbnbHomesGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, name, name_original, kind, type, property_type, space_type, room_type, summary, details, capacity, guests, description, description_original, language, highlights, location, rating, listing_rating, review_tags, amenities, rooms, sleeping, photos, cover_photo_url, host, cohosts, house_rules, things_to_know, cancellation_policy, safety, property, booking_requirements, guidebook_url, price, booking, stay, units, source_url, observed_at.',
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
                source: "airbnb",
                operation: "homes/get",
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
