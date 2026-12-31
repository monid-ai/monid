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

export const zFilesUrl = z.url({ protocol: /^https$/ }).describe(
    "HTTPS link to a .zip or .tar.gz archive (containing " +
        "index.html) instead of pasting files; Monid file storage " +
        "signed links work. Same file and size limits apply.",
);

/** One page, a built site or a link to one: exactly one of them. */
export const zPublishBody = z.union([
    z.strictObject({ html: zHtml, slug: zSlug }),
    z.strictObject({ files: zFiles, slug: zSlug }),
    z.strictObject({ filesUrl: zFilesUrl, slug: zSlug }),
]);

/** A page takes 50, an app 200: Kavela knows which one siteId names. */
export const zUpdateFiles = z.array(zFile).min(1).max(200).describe(
    "The whole site or app again, with an index.html.",
);

const zAppFiles = z.array(zFile).min(1).max(200).describe(
    "The built app: up to 200 files and 10 MB in all, with an index.html, " +
        "a kapp.json for its tables and an agents/agent.md for its assistant.",
);

export const zPublishAppBody = z.union([
    z.strictObject({ files: zAppFiles, slug: zSlug }),
    z.strictObject({ filesUrl: zFilesUrl, slug: zSlug }),
]);

export const zSiteBody = z.strictObject({ siteId: zSiteId });

export const zManageBody = z.strictObject({
    siteId: zSiteId,
    action: z.string().min(1).max(60).describe(
        "The management action to run (such as balance.set, data reads or writes, versions, secrets, access, schedules, WhatsApp, payments, or domain purchase); see docs for the full list.",
    ),
    input: z.record(z.string(), z.unknown()).optional().describe(
        "What the action takes, as the docs list it.",
    ),
});

export const zCreditsBody = z.strictObject({
    siteId: zSiteId,
    usd: z.int().min(1).max(50).describe("Whole US dollars to add."),
});

export const zTrafficBody = z.strictObject({
    siteId: zSiteId,
    packs: z.int().min(1).max(100).describe("Packs of 100,000 requests."),
});

export const zDomainBody = z.strictObject({
    siteId: zSiteId,
    hostname: z.string().min(4).max(253).describe(
        "A domain the user owns, as in shop.example.com.",
    ),
});

export const zDomainIdBody = z.strictObject({
    domainId: z.uuid().describe("The domain's domainId, from /domain."),
});

export const zWhatsappBody = z.strictObject({
    siteId: zSiteId,
    answers: z.enum(["customers", "everyone"]).optional().describe(
        "Who the agent answers: customers (default) leaves the owner's " +
            "own chats alone; everyone answers every message.",
    ),
});

export const zWhatsappIdBody = z.strictObject({
    whatsappId: z.uuid().describe("The agent's whatsappId, from /whatsapp."),
});
