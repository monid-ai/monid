import { z } from "zod";

export const zSiteId = z.uuid().describe(
    "The page's siteId, from the publish call or /list.",
);
export const zHtml = z.string().min(1).describe(
    "One complete HTML page with its styles and scripts inline. Send this or files, not both.",
);
const zFile = z.strictObject({
    path: z.string().min(1).describe(
        "Path inside the site, for example index.html or img/logo.png.",
    ),
    content: z.string().describe("The file's content."),
    encoding: z.enum(["utf8", "base64"]).optional().describe(
        "base64 for pictures and fonts. Default utf8.",
    ),
});
export const zFiles = z.array(zFile).min(1).max(50).describe(
    "A built site: up to 50 files and 2 MB in all, with an index.html. Send this or html, not both.",
);

const zSlug = z.string().max(30).optional().describe(
    "Words for the address, for example q4-report. Six random characters are added.",
);

export const zPublishBody = z.strictObject({
    html: zHtml.optional(),
    files: zFiles.optional(),
    slug: zSlug,
});

/** A page takes 50, an app 200: Kavela knows which one siteId names. */
export const zUpdateFiles = z.array(zFile).min(1).max(200).describe(
    "The whole site or app again, with an index.html.",
);

const zAppFiles = z.array(zFile).min(1).max(200).describe(
    "The built app: up to 200 files and 10 MB in all, with an index.html, " +
        "a kapp.json for its tables and an agents/agent.md for its assistant.",
);

export const zPublishAppBody = z.strictObject({
    files: zAppFiles,
    slug: zSlug,
});

export const zSiteBody = z.strictObject({ siteId: zSiteId });
