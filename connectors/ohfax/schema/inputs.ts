import { z } from "zod";

const zFax = z.strictObject({
    to: z.string().describe(
        "Fax number in the US or Canada, such as 512-555-0123 or " +
            "+15125550123.",
    ),
    document_url: z.string().regex(/^https?:\/\//).describe(
        "Public URL of the PDF.",
    ),
    document_base64: z.string().min(1).describe(
        "The PDF as base64, when it has no public URL.",
    ),
});

/** `POST /api/v1/quotes` (JSON). One document, as a URL or as base64. */
export const zOhfaxDocumentBody = z.union([
    zFax.omit({ document_base64: true }),
    zFax.omit({ document_url: true }),
]);
