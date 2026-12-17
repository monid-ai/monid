import { z } from "zod";
import {
    zCountry,
    zGl,
    zHl,
    zLocation,
    zPrompt,
    zUule,
} from "../../../schema/common.ts";

/** cloro POST /v1/monitor/aimode request body (OpenAPI mirror). cloro
 *  requires country or gl; a request with neither is a 400.
 *  include.expandProducts is gone from the spec: cloro ignores it since
 *  2026-10-23, and the strict object rejects it. */
export const zAimodeBody = z.strictObject({
    prompt: zPrompt.describe("The prompt to send to Google AI Mode."),
    country: zCountry.optional(),
    gl: zGl.optional(),
    hl: zHl.optional(),
    location: zLocation.optional(),
    uule: zUule.optional(),
    device: z.enum(["desktop", "mobile"]).optional().describe(
        "Device type. Default desktop.",
    ),
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include a URL to the full HTML of the response. The URL expires " +
                "after 24 hours.",
        ),
        markdown: z.boolean().optional().describe(
            "Include the answer as markdown.",
        ),
    }).optional(),
});
