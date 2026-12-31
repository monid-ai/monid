import { z } from "zod";
import { zSaeroBasis, zSaeroWindow } from "../../../schema/common.ts";

/** Mirror of the widulex MCP tool `saero_position` input schema. */
export const zSaeroPositionBody = z.object({
    id: z.number().int().describe(
        "Position (NFT) id, e.g. 11935.",
    ).optional(),
    window: zSaeroWindow.optional().describe(
        "Primary window: 7d (default), 30d, or lifetime.",
    ),
    basis: zSaeroBasis.optional().describe(
        "total = fees + incentives (default); fee = swap fees only.",
    ),
    detail: z.boolean().describe(
        "Include daily series, allocation timeline, and recent moves.",
    ).optional(),
});
