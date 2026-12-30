import { z } from "zod";

/** `list_plans` takes no arguments — the vendor's MCP tool schema is
 *  `{type:"object",properties:{}}`. */
export const zListPlansBody = z.object({});
