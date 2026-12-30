import { z } from "zod";

/**
 * The vendor's crypto/chain keys, shared by `request_topup` and
 * `confirm_topup_sent` (both endpoints accept the same `crypto` enum). Per
 * https://hardlinephone.com/mcp-docs / `Hardline.PaymentAddresses.keys()`.
 */
export const zHardlinephoneCrypto = z.enum([
    "bitcoin",
    "lightning",
    "monero",
    "usdc_erc20",
    "usdc_trc20",
    "usdc_sol",
    "usdt_trc20",
    "usdt_erc20",
    "usdt_sol",
    "usdt_binance",
]);
