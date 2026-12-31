import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { type Json, type RunInput, UsageModelKind } from "@shared/core";
import type { Logger } from "@shared/logging";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * JobsPipe's rate card in credits per unit, as LITERALS (clay D7a: read
 * off the docs, they would make this a tautology). The source is
 * JobsPipe's API reference (docs.jobspipe.dev, read 2026-12-21) and the
 * credits it charged Monid's production calls the same day. A flat price
 * is a unit of 1 or 0 a call. `FREE` docs never bill.
 */
const CARD: Record<string, number | "FREE"> = {
    "jobspipe#apply/answers": 2,
    "jobspipe#apply/coverage": "FREE",
    "jobspipe#apply/form": 1,
    "jobspipe#apply/liveness": "FREE",
    "jobspipe#apply/queue": 1,
    "jobspipe#companies/search": 3,
    "jobspipe#companies/suggest": "FREE",
    "jobspipe#companies/{key}": 3,
    "jobspipe#companies/{key}/technologies": 3,
    "jobspipe#enrich/email": 25,
    "jobspipe#enrich/people": 45,
    "jobspipe#enrich/phone": 199,
    "jobspipe#enrich/verify": 3,
    "jobspipe#insights/industries": 3,
    "jobspipe#insights/industries/{division}/skills/trending": 3,
    "jobspipe#insights/occupations": 3,
    "jobspipe#insights/occupations/{code}": 3,
    "jobspipe#insights/occupations/{code}/compensation": 3,
    "jobspipe#insights/occupations/{code}/skills/top": 3,
    "jobspipe#insights/occupations/{code}/skills/trending": 3,
    "jobspipe#insights/salary/benchmark": 3,
    "jobspipe#insights/skills/{slug}/trend": 3,
    "jobspipe#insights/sources": 3,
    "jobspipe#insights/technology/ai-exposure": 3,
    "jobspipe#jobs/agentic-search": 20,
    "jobspipe#jobs/aggregate": 5,
    "jobspipe#jobs/companies": 3,
    "jobspipe#jobs/companies/{key}": 3,
    "jobspipe#jobs/companies/{key}/changes": 3,
    "jobspipe#jobs/companies/{key}/summary": "FREE",
    "jobspipe#jobs/export/estimate": "FREE",
    "jobspipe#jobs/plan": "FREE",
    "jobspipe#jobs/search": 1,
    "jobspipe#layoffs": 1,
    "jobspipe#stack/scan": 5,
    "jobspipe#technologies": 3,
    "jobspipe#technologies/resolve": "FREE",
    "jobspipe#technologies/{slug}": 3,
};

Deno.test("jobspipe: 38 docs on the card, one pool, shared auth, start and consolidate", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("jobspipe#")).sort();
    assertEquals(ids, Object.keys(CARD).sort());
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.lifecycle?.start?.$fn.key,
            first.lifecycle?.start?.$fn.key,
            id,
        );
        assertEquals(typeof doc.lifecycle?.start?.$fn.key, "string", id);
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            first.usage.consolidate?.$fn.key,
            id,
        );
        assertEquals(typeof doc.usage.consolidate?.$fn.key, "string", id);
        assertEquals(doc.output.fromError, undefined, id);
        const model = doc.usage.model;
        if (CARD[id] === "FREE") {
            assertEquals(model.kind, UsageModelKind.FREE, id);
            assertEquals(doc.usage.credits, {}, id);
            continue;
        }
        assertEquals(Object.keys(doc.usage.credits), ["default"], id);
        assert(model.kind === UsageModelKind.PER_UNIT, id);
        assertEquals(
            [model.unit, model.every, model.consumes],
            ["RESULT", 1, { credit: "default", amount: CARD[id] }],
            id,
        );
    }
});

const ENDPOINTS = fromFileUrl(new URL("./endpoints/", import.meta.url));

/** The endpoints these tests replay, with an input each fixture answers. */
type Folder =
    | "agentic-search"
    | "jobs-search"
    | "enrich-email"
    | "enrich-people"
    | "plan-search"
    | "apply-form";

const AT: Record<Folder, { id: string; input: RunInput }> = {
    "agentic-search": {
        id: "jobspipe#jobs/agentic-search",
        input: {
            body: {
                query: "senior backend engineer in Berlin, hybrid ok",
                limit: 2,
            },
        },
    },
    "jobs-search": {
        id: "jobspipe#jobs/search",
        input: {
            body: {
                job_title_or: ["data engineer"],
                job_country_code_or: ["US"],
                include_technologies: true,
                limit: 3,
            },
        },
    },
    "enrich-email": {
        id: "jobspipe#enrich/email",
        input: {
            body: {
                items: [
                    {
                        linkedin_url:
                            "https://www.linkedin.com/in/jane-doe-example",
                    },
                    { full_name: "John Roe", domain: "example.com" },
                ],
            },
        },
    },
    "enrich-people": {
        id: "jobspipe#enrich/people",
        input: { body: { q: "data engineers in Austin", limit: 2 } },
    },
    "plan-search": {
        id: "jobspipe#jobs/plan",
        input: {
            body: { query: "senior backend engineer in Berlin, hybrid ok" },
        },
    },
    "apply-form": {
        id: "jobspipe#apply/form",
        input: {
            queryParams: {
                url: "https://boards.example.com/example-corp/jobs/1001",
            },
        },
    },
};

interface Line {
    level: string;
    message: string;
    fields?: Record<string, unknown>;
}

/** A host logger that keeps every line (the fiber shape). */
function capture(): { lines: Line[]; logger: Logger } {
    const lines: Line[] = [];
    const at =
        (level: string) =>
        (message: string, fields?: Record<string, unknown>) => {
            lines.push({ level, message, ...(fields ? { fields } : {}) });
        };
    const logger: Logger = {
        debug: at("debug"),
        info: at("info"),
        warn: at("warn"),
        error: at("error"),
        child: () => logger,
    };
    return { lines, logger };
}

/** One replayed run of `folder`'s endpoint, JobsPipe answering `res`. */
async function replay(
    folder: Folder,
    res: { status: number; headers?: Record<string, string>; body: Json },
    logger?: Logger,
) {
    const fixture = await loadFixture(
        `${ENDPOINTS}${folder}/fixtures/synthetic-happy.json`,
    );
    fixture.calls[0].res = res;
    return runEndpoint({
        unit: await testSealedUnit(AT[folder].id),
        input: AT[folder].input,
        mode: "replay",
        fixture,
        ...(logger ? { logger } : {}),
    });
}

const UNAVAILABLE = {
    error: "provider_unavailable",
    message: "The provider is temporarily unavailable. Please try again later.",
};

Deno.test("jobspipe: 401, 402 and 403 answer 503 provider_unavailable, the vendor status kept, an error logged", async () => {
    for (const status of [401, 402, 403]) {
        const { lines, logger } = capture();
        const result = await replay("jobs-search", {
            status,
            body: {
                error: "insufficient_credits",
                message: "Top up at https://jobspipe.dev/billing",
                credits_remaining: 0,
            },
        }, logger);
        assertEquals(result.httpStatus, 503, String(status));
        assertEquals(result.providerHttpStatus, status, String(status));
        assertEquals(result.isProviderError, true, String(status));
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, UNAVAILABLE, String(status));
        assertEquals(
            lines.filter((line) => line.level === "error")
                .map((line) => line.fields),
            [{ apiPath: "/jobs/search", providerHttpStatus: status }],
            String(status),
        );
    }
});

Deno.test("jobspipe: a 503 is provider_unavailable from the contact lookups, relayed as sent elsewhere", async () => {
    const paused = {
        error: "lookups_paused",
        message: "Contact lookups are paused on this account",
    };
    const lookup = await replay("enrich-email", { status: 503, body: paused });
    assertEquals(lookup.httpStatus, 503);
    assertEquals(lookup.isProviderError, true);
    assertEquals(lookup.output, UNAVAILABLE);
    const search = await replay("jobs-search", {
        status: 503,
        body: { error: "service_unavailable" },
    });
    assertEquals(search.httpStatus, 503);
    assertEquals(search.isProviderError, true);
    assertEquals(search.output, { error: "service_unavailable" });
});

Deno.test("jobspipe: a 429 answers a neutral body with the wait in whole seconds", async () => {
    const cases: [Record<string, string> | undefined, Json, number][] = [
        // the body's retry_after_seconds wins, rounded up
        [{ "retry-after": "30" }, {
            error: "concurrency_limit",
            retry_after_seconds: 7.2,
        }, 8],
        // present but not a positive number: 2, the header unread
        [{ "retry-after": "30" }, {
            error: "rate_limited",
            retry_after_seconds: "soon",
        }, 2],
        // no body field: Retry-After in seconds
        [{ "retry-after": "30" }, { error: "monthly_quota" }, 30],
        // an HTTP-date Retry-After, or none: 2
        [{ "retry-after": "Wed, 23 Dec 2026 10:00:00 GMT" }, {
            error: "rate_limited",
        }, 2],
        [undefined, "Too Many Requests", 2],
    ];
    for (const [headers, body, wait] of cases) {
        const result = await replay("jobs-search", {
            status: 429,
            ...(headers ? { headers } : {}),
            body,
        });
        assertEquals(result.httpStatus, 429, JSON.stringify(body));
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, {
            error: "rate_limited",
            message: "The provider is busy with other requests right now. " +
                `Nothing was charged. Try again in ${wait} seconds.`,
            retry_after_seconds: wait,
        }, JSON.stringify(body));
    }
});

Deno.test("jobspipe: credits_in_use answers lookups_busy, a warning logged", async () => {
    const { lines, logger } = capture();
    const result = await replay("enrich-email", {
        status: 429,
        body: {
            error: "credits_in_use",
            message: "Other lookups hold your remaining credits",
            retry_after_seconds: 5,
        },
    }, logger);
    assertEquals(result.httpStatus, 429);
    assertEquals(result.output, {
        error: "lookups_busy",
        message: "Contact lookups are busy right now. Nothing was charged. " +
            "Try again in 5 seconds.",
        retry_after_seconds: 5,
    });
    assertEquals(
        lines.filter((line) => line.level === "warn").map((line) =>
            line.fields
        ),
        [{ apiPath: "/enrich/email" }],
    );
});

Deno.test("jobspipe: items JobsPipe refused on the account are logged as an error", async () => {
    const { lines, logger } = capture();
    const result = await replay("enrich-email", {
        status: 200,
        body: {
            results: [
                {
                    index: 0,
                    status: "insufficient_credits",
                    credits: 0,
                    cached: false,
                },
                {
                    index: 1,
                    status: "error",
                    message: "lookups paused on this account",
                    credits: 0,
                    cached: false,
                },
            ],
            found: 0,
            credits_charged: 0,
        },
    }, logger);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
    assertEquals(
        lines.filter((line) => line.level === "error").map((line) =>
            line.fields
        ),
        [{ apiPath: "/enrich/email", refusedItems: 2 }],
    );
});

Deno.test("jobspipe: the receipt settles; a malformed one is no receipt, billed by the card and logged receipt_missing", async () => {
    const people = [
        { full_name: "Jane Doe", title: "Data Engineer" },
        { full_name: "John Roe", title: "Data Engineer" },
    ];
    // 2 people at 45 credits; a receipt of 0 makes the call free
    const free = await replay("enrich-people", {
        status: 200,
        body: { people, credits_charged: 0 },
    });
    assertEquals(free.usage, { credits: {}, evidence: { RESULT: 0 } });
    for (const receipt of ["0", -1, 1.5, null]) {
        const { lines, logger } = capture();
        const result = await replay("enrich-people", {
            status: 200,
            body: { people, credits_charged: receipt },
        }, logger);
        assertEquals(
            result.usage,
            { credits: { default: 90 }, evidence: { RESULT: 2 } },
            JSON.stringify(receipt),
        );
        assert(
            lines.some((line) =>
                line.level === "warn" &&
                line.message.includes("receipt_missing")
            ),
            JSON.stringify(lines),
        );
    }
    const { lines, logger } = capture();
    await replay("enrich-people", {
        status: 200,
        body: { people, credits_charged: 90 },
    }, logger);
    assertEquals(lines.filter((line) => line.level === "warn"), []);
});

Deno.test("jobspipe: the receipt is metadata.credits_charged, then credits_charged, then X-Credits-Charged", async () => {
    const data = [{ id: "jp-0001" }, { id: "jp-0002" }, { id: "jp-0003" }];
    const both = await replay("jobs-search", {
        status: 200,
        headers: { "x-credits-charged": "9" },
        body: { metadata: { credits_charged: 2 }, data, credits_charged: 5 },
    });
    assertEquals(both.usage, {
        credits: { default: 2 },
        evidence: { RESULT: 2 },
    });
    const top = await replay("jobs-search", {
        status: 200,
        headers: { "x-credits-charged": "9" },
        body: { metadata: {}, data, credits_charged: 5 },
    });
    assertEquals(top.usage, {
        credits: { default: 5 },
        evidence: { RESULT: 5 },
    });
    const header = await replay("jobs-search", {
        status: 200,
        headers: { "x-credits-charged": "1" },
        body: { metadata: {}, data },
    });
    assertEquals(header.usage, {
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    });
});

Deno.test("jobspipe: a receipt that is no multiple of the unit price bills exactly the receipt", async () => {
    // agentic search is 20 credits a unit: 25 folds to ceil(1.25) × 20 =
    // 40, and the claim (25) wins
    const result = await replay("agentic-search", {
        status: 200,
        body: { metadata: { credits_charged: 25 }, data: [{ id: "jp-0001" }] },
    });
    assertEquals(result.usage.credits, { default: 25 });
});

Deno.test("jobspipe: an X-Credits-Charged that is no whole number is no receipt", async () => {
    const fixture = await loadFixture(
        `${ENDPOINTS}apply-form/fixtures/synthetic-happy.json`,
    );
    const body = fixture.calls[0].res.body;
    for (const raw of [" 0 ", "0.0", "-1", "free"]) {
        const result = await replay("apply-form", {
            status: 200,
            headers: { "x-credits-charged": raw },
            body,
        });
        assertEquals(
            result.usage,
            raw === " 0 "
                ? { credits: {}, evidence: { RESULT: 0 } }
                : { credits: { default: 1 }, evidence: { RESULT: 1 } },
            raw,
        );
    }
});

Deno.test("jobspipe: a FREE doc never claims, and loses the receipt too", async () => {
    const result = await replay("plan-search", {
        status: 200,
        body: {
            intent: { role: "backend engineer" },
            searches: [],
            credits_charged: 5,
            metadata: { credits_charged: 5, credits_remaining: 10 },
        },
    });
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        intent: { role: "backend engineer" },
        searches: [],
        metadata: {},
    });
});

Deno.test("jobspipe: the receipts and the account's fields of metadata never reach the caller", async () => {
    const result = await replay("jobs-search", {
        status: 200,
        body: {
            metadata: {
                total_results: 3,
                next_cursor: "c2",
                credits_charged: 1,
                credits_remaining: 99000,
                credits_allowance: 100000,
                jobs_already_paid: 2,
                technologies_credits_charged: 0,
                technologies_already_paid: 0,
                companies_already_paid: 0,
                notices_already_paid: 0,
            },
            data: [{ id: "jp-0001" }],
            credits_charged: 1,
        },
    });
    assertEquals(result.output, {
        metadata: { total_results: 3, next_cursor: "c2" },
        data: [{ id: "jp-0001" }],
    });
});
