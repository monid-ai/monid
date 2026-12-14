import { z } from "zod";

/**
 * AdmiralCapy/academic-research — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-07 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zAcademicResearchOutputItem = z.object({
    "doi": z.any().describe(
        "The DOI, lower case, without the https://doi.org/ prefix.",
    ).optional(),
    "openAlexId": z.any().describe("The OpenAlex id, such as W3186179742.")
        .optional(),
    "pmid": z.any().describe("The PubMed id.").optional(),
    "pmcid": z.any().describe("The PubMed Central id.").optional(),
    "relation": z.enum(["match", "reference", "citation"]).describe(
        "Why the row is in the run: found by the search, given in the DOI list, followed, cited by the followed paper, or citing it.",
    ).optional(),
    "title": z.string().optional(),
    "abstract": z.any().describe(
        "The abstract as text, at most 5,000 characters.",
    ).optional(),
    "authors": z.array(z.string()).describe("Author names, up to 20.")
        .optional(),
    "authorDetails": z.array(z.object({
        "name": z.string().optional(),
        "orcid": z.any().optional(),
        "institutions": z.array(z.string()).optional(),
    })).describe(
        "The authors in the same order as authors, each with an ORCID and institutions when OpenAlex knows them.",
    ).optional(),
    "authorCount": z.any().describe("How many authors the paper has.")
        .optional(),
    "year": z.any().optional(),
    "publicationDate": z.any().optional(),
    "venue": z.any().describe("The journal or other venue.").optional(),
    "publisher": z.any().optional(),
    "type": z.any().describe(
        "The source's work type, such as article or journal-article.",
    ).optional(),
    "language": z.any().optional(),
    "citedByCount": z.any().describe(
        "Citations counted by OpenAlex, else Crossref.",
    ).optional(),
    "referenceCount": z.any().optional(),
    "isOpenAccess": z.any().describe(
        "Whether OpenAlex knows an open-access copy; null when OpenAlex had no record.",
    ).optional(),
    "openAccessStatus": z.any().describe(
        "gold, green, hybrid, bronze or closed.",
    ).optional(),
    "openAccessUrl": z.any().describe("The open-access PDF or landing page.")
        .optional(),
    "isRetracted": z.any().optional(),
    "topics": z.array(z.string()).describe("OpenAlex topics, up to 5.")
        .optional(),
    "landingUrl": z.any().describe(
        "The DOI link, else the OpenAlex page, else the PubMed page.",
    ).optional(),
    "foundIn": z.array(z.enum(["openalex", "crossref", "pubmed"])).describe(
        "Every source that returned the paper, in the order openalex, crossref, pubmed.",
    ).optional(),
    "scrapedAt": z.string().describe(
        "When the run read the sources, ISO 8601 UTC.",
    ).optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zAcademicResearchOutput = z.array(
    zAcademicResearchOutputItem.or(z.record(z.string(), z.unknown())),
);
