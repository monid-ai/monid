import { z } from "zod";

/** JobsPipe `POST /v1/stack/scan` request body (the vendor's OpenAPI of
 *  2026-12-20). */
export const zJobsPipeStackScanBody = z.strictObject({
    domain: z.string().min(1).describe(
        "The domain to scan, e.g. example.com.",
    ),
    mode: z.enum(["auto", "html", "render"]).optional().describe(
        "auto (the default) may answer from a recent scan of the same " +
            "domain; html fetches the page; render runs it in a browser " +
            "(slower, catches tools loaded by scripts).",
    ),
});
