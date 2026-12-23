import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_notifications",
    "List notification subscriptions for the project.",
    false,
    z.strictObject({}),
);
