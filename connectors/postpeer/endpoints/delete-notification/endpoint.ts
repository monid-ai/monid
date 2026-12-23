import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "delete_notification",
    "Delete a notification subscription.",
    true,
    z.strictObject({
        notificationId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/),
    }),
);
