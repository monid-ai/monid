import { defineProvider, presets } from "@shared/core";

/**
 * LeadIQ (leadiq.com) — B2B contact data. Four synchronous JSON endpoints
 * on one host (`https://data.leadiq.com`), authenticated by an `X-API-Key`
 * header. Every write-shaped call is a POST with a JSON body; the one GET
 * is the free balance read.
 *
 * Absent values are omitted, never null.
 *
 * BILLING. LeadIQ charges by DATA POINT, and what a data point costs in
 * LeadIQ credits is a fact of the account's plan (`GET /v1/credits` lists
 * the prices for the key that asks). The responses carry no usage meter,
 * so there is no `usage.consolidate`: every charging endpoint COUNTS its
 * own data points from the response (`usage.evidence`), and the pools
 * below ARE those data points, each line `amount: 1` (the contactout
 * posture — the price of a data point is the broker card's job, not the
 * doc's). The derived fold is the bill; no `usage.mismatch.derived`
 * cross-check exists for LeadIQ.
 *
 * What is charged, everywhere: a contact FOUND or a verdict REACHED. A
 * miss is free and answers 200 (`found: false`). Non-2xx is never charged,
 * with one documented exception
 * the docs name on `emails/verify` (a timed-out batch).
 *
 * KNOWN GAP (open with LeadIQ before this goes live): a clue that matches
 * SEVERAL people answers `ambiguous` / `found: false` and may cost the
 * account the profile price for up to two of them. Nothing in the response
 * says whether it did, so `evidence` counts it as zero.
 */
export default defineProvider({
    name: "leadiq",
    meta: {
        displayName: "LeadIQ",
        summary:
            "B2B contact data: find a work email or a phone number for a person, and verify email deliverability.",
        description: "LeadIQ — B2B contact data for sales prospecting. " +
            "Find a single verified work email or a phone number for one " +
            "person, identified by a LinkedIn URL, an email or a name " +
            "plus company, built for waterfall use; verify the " +
            "deliverability of email addresses; and read the account's " +
            "credit balance. Charged only for what is returned: a contact " +
            "found or a verdict reached. Misses are free.",
        homepageUrl: "https://leadiq.com",
        docsUrl: "https://data.leadiq.com/docs",
        categories: ["people-enrichment"],
        notes: [
            "Absent values are omitted from responses, never returned as " +
            "null or as empty strings.",
            "Misses are free and answer 200 with `found: false`.",
            "Calls are also limited per account; over the limit the " +
            "whole call answers 429, is not charged, and can be retried " +
            "after a short wait.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: {
        baseUrl: "https://data.leadiq.com",
        headers: { Accept: "application/json" },
    },
    // every endpoint is sync
    timeouts: { requestMs: 60_000, runMs: 120_000 },
    usage: {
        /** THE credit systems: one pool per LeadIQ data point. The account
         *  holds a single LeadIQ credit balance and its plan prices each
         *  data point in those credits; the pools name the data points so
         *  the doc states WHAT was drawn and the broker card prices it. */
        credits: {
            work_email: {
                label: "work emails",
                description: "a person returned with a work email address",
            },
            phone: {
                label: "phone numbers",
                description: "a person returned with a phone number",
            },
            email_verification: {
                label: "email verifications",
                description: "a deliverability verdict for one address",
            },
        },
        // No `consolidate`: no LeadIQ response reports what it charged.
        // No provider-level model/estimate/evidence: the counting basis
        // differs per endpoint.
    },
    output: {
        /** THE error-digestion hook: every LeadIQ non-2xx is a flat
         *  `{code, message, details?}` (`code` a string such as
         *  `validation_error`, `insufficient_credits`, `rate_limited`).
         *  Runs only on provider errors, after zero-usage forcing; the raw
         *  body rides under `raw`. */
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(data.output, "$.message");
            const code = utils.json.optionalGet(data.output, "$.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "LeadIQ API error",
                ...(typeof code === "string" && code !== "" ? { code } : {}),
                raw: data.output,
            };
        },
    },
});
