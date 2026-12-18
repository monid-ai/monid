import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_tiktok_creator_info",
    "Fetch the connected TikTok creator's posting constraints (allowed privacy levels, comment/duet/stitch toggles, max video duration). REQUIRED by TikTok's Content Sharing Guidelines before publishing \u2014 use the returned `privacyLevelOptions` to pick a valid value for `platformSpecificData.privacyLevel`, and respect `maxVideoPostDurationSec` and the disabled-interaction flags.",
    false,
    z.strictObject({
        accountId: z.string().describe(
            "Integration ID of the TikTok account. If omitted, uses the first connected TikTok account.",
        ).optional(),
    }),
);
