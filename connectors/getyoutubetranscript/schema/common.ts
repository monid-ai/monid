import { z } from "zod";

/** A YouTube video reference, as every video-scoped route takes it. */
export const zVideoRef = z.string().min(1).describe(
    "YouTube video URL (watch, youtu.be, shorts or embed) or the " +
        "11-character video id. Example: dQw4w9WgXcQ.",
);

/** The opaque next-page cursor of the paginated routes. */
export const zContinuation = z.string().min(1).describe(
    "Opaque cursor from the previous page's continuation_token. Do not " +
        "construct or edit it. Expires after 24 hours.",
);

/** The note every paginated endpoint carries. */
export const PAGING_NOTE = "One run fetches one page. For the next page, " +
    "re-run with the cursor set to the output's continuation_token; " +
    "has_more is false (or continuation_token null) on the last page.";
