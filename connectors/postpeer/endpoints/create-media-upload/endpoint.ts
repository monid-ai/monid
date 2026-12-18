import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "create_media_upload",
    "Get a presigned S3 upload URL for a media file. The caller PUTs the bytes to `uploadUrl` (no auth header needed), then passes `publicUrl` as a `mediaItems[].url` on create_post. Image/*, video/*, and application/pdf MIME types are accepted. Skip this tool entirely if the user already has a public URL for the asset.",
    true,
    z.strictObject({
        filename: z.string().describe(
            "Original filename \u2014 used to derive the storage key extension.",
        ),
        mimeType: z.string().describe(
            "Content-Type, e.g. 'image/jpeg', 'video/mp4', or 'application/pdf'.",
        ),
    }),
);
