import { z } from "zod";

/**
 * GET /v1/stack query parameters.
 *
 * `topics` is the one field that is not the wire shape: the API reads it
 * as JSON text in the query string, and it is authored here as the object
 * that text encodes, so its limits compile into the JSON Schema and are
 * enforced before the wire. The endpoint's `input.toRequest` serializes
 * it. The limits are the API's own: at most 8 topics, 1-10 phrases per
 * topic, 2-40 characters per phrase, and topic names of 1-40 letters,
 * digits, `_` or `-` starting with a letter or digit (the API lowercases
 * them). The count limit rides `.meta()`, which `z.toJSONSchema` emits
 * verbatim (the heygen decision posture).
 *
 * Not mirrored: `share` (opts a result into VendorTrace's shared index;
 * lookups made through this connector are never contributed).
 */
const zTopicPhrase = z.string().min(2).max(40);

export const zStackTopics = z.record(
    z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/),
    z.array(zTopicPhrase).min(1).max(10),
).meta({ maxProperties: 8 }).describe(
    "Phrases that matter for your offer, as topic name -> literal " +
        "phrases. Up to 8 topics, 1-10 phrases each, 2-40 characters " +
        "per phrase. Example: " +
        '{"expansion": ["second location", "new facility"], ' +
        '"hiring": ["now hiring", "join our team"]}. Matching is ' +
        "whole-word and case-insensitive; end a phrase with * to match " +
        "a word prefix (certif*). Prefer specific multi-word " +
        "phrases: a broad single word matches unrelated copy. The " +
        "response gains topic_evidence: per topic a status (found, " +
        "not_found or unknown) and up to 3 verbatim sentences with " +
        "their page URL, page kind and flags. Same price; never makes " +
        "a result partial.",
);

export const zStackQueryParams = z.object({
    domain: z.string().min(1).describe(
        "Company domain or URL. A URL is reduced to its domain. " +
            "Example: example.com or https://www.example.com/pricing.",
    ),
    topics: zStackTopics.optional(),
    view: z.enum(["full", "brief"]).describe(
        "Response shape. 'full' (default) returns every signal with " +
            "its evidence. 'brief' returns a compact account brief: " +
            "vendors in use, hiring, a funding match, recent changes " +
            "and ranked why-now angles with evidence URLs. Same price.",
    ).optional(),
    refresh: z.boolean().describe(
        "Read the company live now instead of returning a stored " +
            "result. Without it a result can be up to 7 days old, or up " +
            "to 30 days old on a free repeat. Default false.",
    ).optional(),
    include_subprocessors: z.boolean().describe(
        "Include trust-center and subprocessor disclosures. Default " +
            "true. Turning it off disables the free repeat.",
    ).optional(),
}).strict();
