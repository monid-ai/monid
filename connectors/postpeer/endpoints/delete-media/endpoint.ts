import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "delete_media",
    "Permanently delete a media file from your PostPeer storage (removes it from S3/CDN and frees the space from your project's storage usage). Pass the media URL returned by create_media_upload. The URL must belong to your project.",
    true,
    z.strictObject({
        url: z.string().describe(
            "The publicUrl returned by create_media_upload.",
        ),
    }),
);
