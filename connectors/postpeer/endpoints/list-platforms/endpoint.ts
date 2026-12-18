import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_platforms",
    "List all social-media platforms PostPeer supports, with their availability tier (prod/beta/dev) for the current account. Useful before starting a connect flow.",
    false,
    z.strictObject({}),
);
