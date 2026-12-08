import { defineEndpoint } from "@shared/core";
import { zOdileBusinessCardPathParams } from "./schema/inputs.ts";

/**
 * Odile Direct business card:
 * `GET https://api.odilelabs.com/a2a/v1/b/{biz}/agent-card.json`.
 *
 * Free (A2A agent card). Read-only: no task is sent.
 */
export default defineEndpoint({
    meta: {
        displayName: "Odile Direct Business Card",
        summary: "Read which tasks a business on Odile Direct accepts, its " +
            "hours and its booking rules — free.",
        description: "Read a business's card on Odile Direct, in A2A " +
            "agent-card form. It lists the skills the business accepts " +
            "(for example take_message, check_availability, book, " +
            "book_first_available, cancel_booking), the credits each skill " +
            "costs when sent, its opening hours and town in 'description', " +
            "its booking policy, and the JSON-RPC URL where tasks go. Get " +
            "'biz' from the 'agent_card' URL that odile#resolve returns. " +
            "This endpoint only reads: it does not send a message or book a " +
            "time. To send a task, use Odile's MCP server at " +
            "https://odilelabs.com/mcp, which covers messages, availability " +
            "and bookings.",
        docsUrl: "https://odilelabs.com/developers",
        categories: ["agentic-phone"],
    },
    endpoint: "/business-card",
    request: { method: "GET", path: "/b/{biz}/agent-card.json" },
    input: { schema: { pathParams: zOdileBusinessCardPathParams } },
});
