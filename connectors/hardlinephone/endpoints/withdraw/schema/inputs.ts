import { z } from "zod";

/** `withdraw` — mirrors the vendor's MCP tool input schema. */
export const zWithdrawBody = z.object({
    amount_usd: z.number().positive().describe("USD amount to withdraw."),
});
