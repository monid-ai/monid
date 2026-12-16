import { z } from "zod";

/** x402 Doctor GET /api/v1/preflight query params (openapi.json, 2026-12-16). */
export const zDoctorPreflightQueryParams = z.object({
    url: z.url().describe(
        "The x402 endpoint the agent is about to pay. Example: " +
            "https://ichimoku-signal.fizzl.eu/signal/BTC-USDT.",
    ),
    method: z.enum(["GET", "POST"]).optional().describe(
        "Method the agent will call it with; by default GET is tried, then POST.",
    ),
    body: z.string().min(1).optional().describe(
        "Example JSON request body for a POST endpoint that checks its " +
            "input before answering 402; implies POST.",
    ),
    max_usd: z.string().regex(/^\d+(\.\d+)?$/).optional().describe(
        "The agent's budget per call in US dollars; above it the verdict " +
            "is no_go. Example: 0.05.",
    ),
    network: z.string().min(3).optional().describe(
        "CAIP-2 network the agent wants to pay on. Example: eip155:8453 (Base).",
    ),
    pay_to: z.string().min(3).optional().describe(
        "The payout address (payTo) from the 402 the agent got; it is " +
            "compared with the seller's record and screened against the OFAC list.",
    ),
});
