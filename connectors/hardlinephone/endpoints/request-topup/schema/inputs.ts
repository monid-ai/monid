import { z } from "zod";
import { zHardlinephoneCrypto } from "../../../schema/crypto.ts";

/** `request_topup` — mirrors the vendor's MCP tool input schema. */
export const zRequestTopupBody = z.object({
    amount_usd: z.number().positive().describe(
        "USD amount to add (e.g. 100).",
    ),
    crypto: zHardlinephoneCrypto.describe(
        "Which cryptocurrency/chain to pay with.",
    ),
});
