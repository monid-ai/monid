import { defineEndpoint } from "@shared/core";
import { zOdileResolveQueryParams } from "./schema/inputs.ts";

/**
 * Odile Direct lookup: `GET https://api.odilelabs.com/a2a/v1/resolve`.
 *
 * Free. Usage falls back to the provider's FREE model. A 404 is a normal
 * answer ("not on Odile Direct yet") and relays verbatim as a provider
 * error with Odile's own message and claim link.
 */
export default defineEndpoint({
    meta: {
        displayName: "Odile Direct Lookup",
        summary: "Check whether a phone number belongs to a business that " +
            "takes AI-agent tasks — free.",
        description: "Look up one business phone number (E.164, e.g. " +
            "+15613752995) on Odile Direct. On a match it returns the " +
            "business name, its trade, its town, 'ai_calls' (whether the " +
            "owner allows AI phone calls: 'allowed', 'data_only' or " +
            "'not_stated'), and 'agent_card', the URL of the business card. " +
            "Only participating businesses and verified claimed listings " +
            "are returned: a 404 means the number is not on Odile Direct, " +
            "not that the business does not exist, and its body carries a " +
            "claim link to pass to the owner. This endpoint does not call " +
            "the number or send anything. Next step: read the card with " +
            "odile#business-card, passing the id that follows /b/ in " +
            "'agent_card' (for example 'odile-labs'), to see which tasks the " +
            "business accepts.",
        docsUrl: "https://odilelabs.com/developers",
        categories: ["agentic-phone"],
    },
    endpoint: "/resolve",
    request: { method: "GET", path: "/resolve" },
    input: { schema: { queryParams: zOdileResolveQueryParams } },
});
