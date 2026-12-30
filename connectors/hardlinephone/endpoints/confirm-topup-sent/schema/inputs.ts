import { z } from "zod";
import { zHardlinephoneCrypto } from "../../../schema/crypto.ts";

/** `confirm_topup_sent` — mirrors the vendor's MCP tool input schema. */
export const zConfirmTopupSentBody = z.object({
    amount_usd: z.number().positive().describe("USD amount you sent."),
    crypto: zHardlinephoneCrypto.describe(
        "Which cryptocurrency/chain you sent it with.",
    ),
});
