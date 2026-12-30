import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUsptoTrademarkBatchSearchBody } from "./schema/inputs.ts";

/**
 * khadinakbar/uspto-trademark-batch-search — Search USPTO Trademarks.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search USPTO Trademarks",
        summary: "Batch trademark clearance on live USPTO data by phrase, " +
            "serial, registration, owner, lawyer or goods.",
        description:
            "Checks phrases, serial and registration numbers, owner names, " +
            "lawyer names or goods-and-services words against live USPTO " +
            "trademark records, with status, Nice class, match-mode and " +
            "filing-date filters. Returns one row per matching mark, or a " +
            "CLEAR or REVIEW row when a query finds no exact match. A daily " +
            "new-filing feed and a serial-number change watch are also " +
            "available.",
        docsUrl: "https://apify.com/khadinakbar/uspto-trademark-batch-search",
        categories: ["trademarks", "government-data"],
        notes: [
            "monitorNewFilings switches the run to the new-filing feed, " +
            "billed as new_filing_found instead of trademark_result.",
            "includeCorrespondentEmail, includeCorrespondentPhone, " +
            "includeDocumentList and includeProSeFlag (or onlySelfFilers) " +
            "each add a billed line per mark; all are off unless asked.",
        ],
    },
    endpoint: "/khadinakbar/uspto-trademark-batch-search",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~uspto-trademark-batch-search/runs",
    },
    input: {
        schema: {
            body: zUsptoTrademarkBatchSearchBody.extend({
                // per-QUERY cap, at the published range 1..50 and the
                // actor's published default 5
                maxResultsPerTerm: zUsptoTrademarkBatchSearchBody.shape
                    .maxResultsPerTerm.unwrap().min(1).max(50).default(5),
                // RUN total ("Hard cap on dataset rows for the whole run"),
                // at the published range 1..1000; default 100 (the actor's
                // published default 250, held to the 100 ceiling) so the
                // estimate is deducible (D25)
                maxResults: zUsptoTrademarkBatchSearchBody.shape.maxResults
                    .unwrap().min(1).max(1000).default(100),
                // mode switch and billed add-ons, off unless asked
                monitorNewFilings: zUsptoTrademarkBatchSearchBody.shape
                    .monitorNewFilings.unwrap().default(false),
                onlySelfFilers: zUsptoTrademarkBatchSearchBody.shape
                    .onlySelfFilers.unwrap().default(false),
                includeCorrespondentEmail: zUsptoTrademarkBatchSearchBody
                    .shape.includeCorrespondentEmail.unwrap().default(false),
                includeCorrespondentPhone: zUsptoTrademarkBatchSearchBody
                    .shape.includeCorrespondentPhone.unwrap().default(false),
                includeProSeFlag: zUsptoTrademarkBatchSearchBody.shape
                    .includeProSeFlag.unwrap().default(false),
                includeDocumentList: zUsptoTrademarkBatchSearchBody.shape
                    .includeDocumentList.unwrap().default(false),
            }),
        },
    },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                trademark_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "trademark rows",
                    description: "matching marks plus CLEAR and REVIEW rows",
                    // vendor charge event: "trademark-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.004 },
                },
                new_filing_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "new filings",
                    description: "monitorNewFilings feed",
                    // vendor charge event: "new-filing-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.003 },
                },
                contact_email_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "contact emails",
                    description: "includeCorrespondentEmail, per mark with " +
                        "an email",
                    // vendor charge event: "contact-email-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.0008 },
                },
                contact_phone_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "contact phones",
                    description: "includeCorrespondentPhone, per mark with " +
                        "a phone",
                    // vendor charge event: "contact-phone-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.0004 },
                },
                pro_se_flag: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "pro-se flags",
                    description: "includeProSeFlag or onlySelfFilers, per mark",
                    // vendor charge event: "pro-se-flag"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.0002 },
                },
                document_list_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "document lists",
                    description: "includeDocumentList, per mark with " +
                        "documents",
                    // vendor charge event: "document-list-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-25 GOLD tier
                    consumes: { credit: "default", amount: 0.0006 },
                },
            },
        },
        /** Search mode: maxResultsPerTerm rows per query (a CLEAR/REVIEW
         *  row is one row), capped by maxResults for the run. Feed mode:
         *  maxResults new filings. The data-dependent extras (email, phone,
         *  documents) are estimated at their upper bound, one per row. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const queries = (body.searchTerms ?? []).length +
                (body.serialNumbers ?? []).length +
                (body.registrationNumbers ?? []).length +
                (body.ownerNames ?? []).length +
                (body.goodsServicesTerms ?? []).length +
                (body.attorneyNames ?? []).length;
            const feed = body.monitorNewFilings;
            const rows = feed
                ? body.maxResults
                : Math.min(body.maxResults, queries * body.maxResultsPerTerm);
            const proSe = body.includeProSeFlag || body.onlySelfFilers;
            return {
                counts: {
                    trademark_result: feed ? 0 : rows,
                    new_filing_found: feed ? rows : 0,
                    contact_email_found: body.includeCorrespondentEmail
                        ? rows
                        : 0,
                    contact_phone_found: body.includeCorrespondentPhone
                        ? rows
                        : 0,
                    pro_se_flag: proSe ? rows : 0,
                    document_list_found: body.includeDocumentList ? rows : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence: every dataset row is one billed
         *  result on the mode's line. Email, phone and document add-ons
         *  count only marks where that data was found. pro-se-flag is one
         *  event per mark when its switch is on, including marks whose
         *  noAttorneyOfRecord is false. CLEAR and REVIEW rows
         *  (matchFound=false) are excluded from the add-ons. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body;
            const marks = rows.filter((row) =>
                utils.json.optionalGet(row, "$.matchFound") !== false
            );
            const feed = body.monitorNewFilings;
            const proSe = body.includeProSeFlag || body.onlySelfFilers;
            const emailFound = (row: (typeof rows)[number]): boolean => {
                const emails = utils.json.optionalGet(
                    row,
                    "$.correspondentEmails",
                );
                const attorney = utils.json.optionalGet(row, "$.attorneyEmail");
                return (Array.isArray(emails) && emails.length > 0) ||
                    (typeof attorney === "string" && attorney.length > 0);
            };
            const phoneFound = (row: (typeof rows)[number]): boolean => {
                const phone = utils.json.optionalGet(
                    row,
                    "$.correspondentPhone",
                );
                return typeof phone === "string" && phone.length > 0;
            };
            const docsFound = (row: (typeof rows)[number]): boolean => {
                const count = utils.json.optionalGet(row, "$.documentCount");
                if (typeof count === "number") return count > 0;
                const docs = utils.json.optionalGet(row, "$.documents");
                return Array.isArray(docs) && docs.length > 0;
            };
            return {
                counts: {
                    trademark_result: feed ? 0 : rows.length,
                    new_filing_found: feed ? rows.length : 0,
                    contact_email_found: body.includeCorrespondentEmail
                        ? marks.filter(emailFound).length
                        : 0,
                    contact_phone_found: body.includeCorrespondentPhone
                        ? marks.filter(phoneFound).length
                        : 0,
                    pro_se_flag: proSe ? marks.length : 0,
                    document_list_found: body.includeDocumentList
                        ? marks.filter(docsFound).length
                        : 0,
                },
            };
        },
    },
});
