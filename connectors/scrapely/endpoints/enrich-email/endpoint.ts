import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEnrichEmailBody } from "./schema/inputs.ts";

/**
 * `POST /enrich/email` — X handle → the person's verified work email.
 *
 * BILLING draws the SECOND pool, Scrapely enrichment credits (not the data
 * balance): 1 credit per email returned with `emailValidity` `valid` or
 * `catchall`. No email, an `unverified` email (read from the bio), and a
 * handle the operator's workspace already paid for are all free. The
 * response carries NO meter and does not say whether a lookup was a
 * free repeat, so there is no vendor claim to read: the derived fold
 * settles, and it bills a repeat lookup the vendor did not charge (the
 * hunterio dedupe posture — stated in `notes`).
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
            "worked from. Charged only for a 'valid' or 'catchall' email; " +
            "no email or an 'unverified' one costs nothing. One handle per " +
            "call, about 10 seconds each. If you only need the company " +
            "website, scrapely#enrich/website is cheaper and takes 10 " +
            "handles at once.",
        docsUrl: "https://scrapely.co/documentation",
        categories: ["twitter", "people-enrichment"],
        notes: [
            "A handle the operator's Scrapely workspace already paid for " +
            "is free upstream; the usage recorded here is the published " +
            "rate, not the deduplicated draw.",
            "A 422 means the enrichment itself failed (profile not found, " +
            "no usable name); a 503 means an upstream data provider is " +
            "down — both free, and a 503 is worth retrying.",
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
            description: "an email returned as valid or catchall",
            consumes: { credit: "enrichment", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const email = utils.json.optionalGet(data.output, "$.email");
            const validity = utils.json.optionalGet(
                data.output,
                "$.emailValidity",
            );
            const billable = typeof email === "string" && email !== "" &&
                (validity === "valid" || validity === "catchall");
            return { counts: { RESULT: billable ? 1 : 0 } };
        },
    },
});
