import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zAssetQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search images with recorded C2PA provenance",
        summary:
            "Search a public image provenance corpus and retrieve URLs and C2PA status.",
        description:
            "Find image provenance examples by signer, claim generator, domain, " +
            "or keywords. Returns a JSON page of image and source URLs, recorded " +
            "classification, signer, trust and validation status, plus the " +
            "methodology version and next_cursor for pagination. The page size " +
            "defaults to 100 and is limited to 1–1000. Free public API with no " +
            "vendor API key. Results come from the indexed corpus. This search " +
            "does not validate an uploaded file or fetch fresh source media. " +
            "Check validation_status before relying on a record; an absent " +
            "credential does not establish AI generation.",
    },
    request: { method: "GET", path: "/api/assets" },
    input: { schema: { queryParams: zAssetQuery } },
    output: {
        schema: z.looseObject({
            assets: z.array(z.looseObject({
                id: z.number().int(),
                url: z.string(),
                source_url: z.string(),
                signer: z.string().nullable(),
                claim_generator: z.string().nullable(),
                classification: z.string(),
                public_category: z.string(),
                trust_status: z.string().nullable(),
                validation_status: z.string(),
            })),
            filters: z.record(z.string(), z.unknown()),
            limit: z.number().int(),
            limit_clamped: z.boolean(),
            methodology_version: z.string(),
            next_cursor: z.string().nullable(),
        }),
    },
});
