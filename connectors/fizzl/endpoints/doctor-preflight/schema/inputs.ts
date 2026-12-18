import { z } from "zod";

/** x402 Doctor GET /api/v1/preflight query params — a mirror of the
 *  published parameters (https://x402-doctor.fizzl.eu/openapi.json,
 *  checked 2026-12-16). */
export const zDoctorPreflightQueryParams = z.object({
    url: z.url().describe(
        "The x402 endpoint the agent is about to pay. Example: " +
            "https://ichimoku-signal.fizzl.eu/signal/BTC-USDT.",
    ),
    method: z.enum(["GET", "POST"]).optional().describe(
        "Method the agent will call it with; by default GET is tried, then " +
            "POST.",
    ),
    body: z.string().optional().describe(
        "Example JSON request body for a POST endpoint that checks its " +
            "input before answering 402; implies POST. Without it, {} is " +
            "sent and the requestBody example in the endpoint's " +
            "/openapi.json is tried.",
    ),
    max_usd: z.string().optional().describe(
        "The agent's budget per call in US dollars; above it the verdict " +
            "is no_go. Example: 0.05.",
    ),
    network: z.string().optional().describe(
        "CAIP-2 network the agent wants to pay on. Example: eip155:8453 " +
            "(Base).",
    ),
    client: z.enum(["gateway"]).optional().describe(
        "Set to gateway when the agent pays with Circle's Gateway client " +
            "from a Gateway balance: Gateway-only endpoints are then not a " +
            "caution, and Gateway options are recommended first.",
    ),
    pay_to: z.string().optional().describe(
        "The payout address (payTo) the agent was asked to pay, from the " +
            "402 it got. It is screened (OFAC SDN) and compared with the " +
            "address the seller showed x402 Doctor.",
    ),
});
