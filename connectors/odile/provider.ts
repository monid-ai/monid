import { defineProvider, UsageModelKind } from "@shared/core";
import { z } from "zod";

/** The key is OPTIONAL: both endpoints answer without one (30 lookups per IP
 *  per hour); a key raises that to 10,000 per day. Absent means no header;
 *  an explicitly empty key is still refused (MISSING_CREDENTIAL). */
export const zOdileCredentials = z.object({
    apiKey: z.string().min(1).optional().describe(
        "Optional Odile Direct developer key (odl_live_...), free with no " +
            "card at https://odilelabs.com/developers#keys.",
    ),
});

/**
 * Odile Direct (odilelabs.com/a2a), by Odile Labs: a directory of businesses
 * that accept messages and bookings from AI agents, looked up by phone
 * number. Both endpoints here are FREE: Odile charges nothing for a lookup or
 * for reading a business card (pricing: https://api.odilelabs.com/a2a/v1/pricing).
 *
 * One wire surface, `https://api.odilelabs.com/a2a/v1/<path>`, Bearer auth.
 * The key is optional on Odile's side but sets the allowance: anonymous
 * lookups get 30 per IP per hour, a developer key 10,000 per key per day.
 * A key is self-serve and needs no card: https://odilelabs.com/developers#keys
 * (GET https://api.odilelabs.com/v1/onboarding returns the same facts).
 *
 * Sending a message or booking a time (paid per delivered task after a free
 * monthly allowance) is NOT ported here: those tasks carry thread tokens and
 * signed slots across calls, and run through Odile's MCP server
 * (https://odilelabs.com/mcp) today.
 */
export default defineProvider({
    name: "odile",
    meta: {
        displayName: "Odile Direct",
        summary: "Look up whether a business phone number takes messages " +
            "and bookings from AI agents.",
        description: "Odile Direct lists businesses that accept tasks from " +
            "AI agents (take a message, check availability, book or cancel " +
            "a time), keyed by their phone number. Look a number up for " +
            "free, then read the business card to see which tasks it " +
            "accepts, its hours, and whether the owner allows AI phone " +
            "calls. Only participating businesses and verified claimed " +
            "listings are returned.",
        homepageUrl: "https://odilelabs.com/a2a",
        docsUrl: "https://odilelabs.com/developers",
        categories: ["agentic-phone"],
        notes: [
            "Anonymous lookups are limited to 30 per IP per hour; a " +
            "developer key raises that to 10,000 per key per day. Keys are " +
            "free and need no card: https://odilelabs.com/developers#keys.",
            "A 404 from a lookup means the number is not on Odile Direct, " +
            "not that the business does not exist; the body carries a " +
            "claim link for the owner.",
        ],
    },
    auth: {
        credentials: zOdileCredentials,
        // Bearer only when a key is present; otherwise the request goes out
        // anonymous, which Odile answers within the per-IP allowance.
        inject: ({ data }) =>
            data.params.apiKey
                ? {
                    ...data.request,
                    headers: {
                        ...data.request.headers,
                        Authorization: "Bearer " + data.params.apiKey,
                    },
                }
                : data.request,
    },
    request: { baseUrl: "https://api.odilelabs.com/a2a/v1" },
    timeouts: { requestMs: 15_000, runMs: 20_000 },
    usage: {
        // FREE (designs D25/D27): Odile prices lookups and business cards
        // at zero on every plan ("price_cents": 0 in /v1/onboarding).
        model: { kind: UsageModelKind.FREE },
    },
});
