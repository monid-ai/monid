import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEnrichEmailBody } from "./schema/inputs.ts";

/**
 * `POST /enrich/email` — X handle → the person's verified work email.
 *
 * BILLING (repriced 2026-12-15, scrapely-final 62a1c89b): $0.05 from the
 * data balance per email returned with `emailValidity` `valid` or
 * `catchall` (price key `valid_email`). No email, an `unverified` email
 * (read from the bio), and a re-lookup of a handle the operator's
 * workspace already paid for are all free. The response now carries
 * `charged_usd` (the provider consolidate's claim) and `charged_credits`
 * (0|1 — a legacy enrichment credit spent instead; an operator workspace
 * holds none).
 *
 * A free re-lookup answers `charged_usd: 0`. A zero claim PRUNES (D27), and
 * an empty claim falls back to the derived fold — so the claim alone would
 * still bill $0.05 for it. The evidence therefore reads the same receipt as
 * a COUNTING rule: a billable email counts only when the vendor did not
 * report `charged_usd: 0`. A response without the field (older shape)
 * falls back to the validity rule.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrapely Email Finder",
        summary: "Turn an X (Twitter) handle into the person's verified " +
            "work email.",
        description: "Give one X handle and get the person's work email, " +
            "verified: Scrapely reads the profile, extracts the real first " +
            "and last name and the company, resolves the company domain, " +
            "then finds and verifies the address. Returns the email with " +
            "`emailValidity` ('valid' = deliverable, 'catchall' = the " +
            "domain accepts every address, 'unverified' = an address read " +
            "from the bio and not checked) plus the name, bio, website, " +
            "follower count, company name, company X handle and domain it " +
            "worked from. Paid per 'valid' or 'catchall' email; nothing " +
            "found, an 'unverified' email, or a repeat lookup of a handle " +
            "already paid for costs nothing. One handle per call, about 10 " +
            "seconds each. If you only need the company website, " +
            "scrapely#enrich/website is cheaper and takes 10 handles at " +
            "once.",
        docsUrl: "https://scrapely.co/documentation",
        categories: ["twitter", "people-enrichment"],
        notes: [
            "A 422 means the enrichment itself failed (profile not found, " +
            "no usable name); a 503 means an upstream data provider is " +
            "down — both free, and a 503 is worth retrying.",
            "A 402 `insufficient_balance` comes before the lookup when the " +
            "data balance is under one email's price, or after it (with " +
            "the email stripped) when the charge itself fails — free " +
            "either way.",
        ],
    },
    request: { method: "POST", path: "/enrich/email" },
    input: { schema: { body: zEnrichEmailBody } },
    timeouts: { requestMs: 90_000, runMs: 95_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "verified emails",
            description: "an email returned as valid or catchall and " +
                "charged (a repeat of a paid handle is free)",
            consumes: { credit: "default", amount: 0.05 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const email = utils.json.optionalGet(data.output, "$.email");
            const validity = utils.json.optionalGet(
                data.output,
                "$.emailValidity",
            );
            const charged = utils.json.optionalGet(
                data.output,
                "$.charged_usd",
            );
            const billable = typeof email === "string" && email !== "" &&
                (validity === "valid" || validity === "catchall") &&
                charged !== 0;
            return { counts: { RESULT: billable ? 1 : 0 } };
        },
    },
});
