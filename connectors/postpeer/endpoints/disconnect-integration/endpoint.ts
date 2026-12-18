import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "disconnect_integration",
    "Disconnect (delete) a social integration by its integration ID. Removes the stored OAuth tokens; users would need to reconnect to use that account again.",
    true,
    z.strictObject({
        integrationId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Integration ID to disconnect",
        ),
    }),
);
