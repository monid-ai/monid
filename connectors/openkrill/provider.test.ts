import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const ENDPOINTS = fromFileUrl(new URL("./endpoints/", import.meta.url));

/** Endpoint folder per id. */
const FOLDERS: Record<string, string> = {
    "site/ai-crawler-access": "ai-crawler-access",
    "geo/citation-score": "citation-score",
    "jobs/company": "company-jobs",
    "security/cves": "cve-check",
    "security/dependency-triage": "dependency-triage",
    "domain/registration": "domain-registration",
    "security/recently-exploited": "exploited-recent",
    "site/landing-page": "landing-check",
    "site/page-tags": "page-tags",
    "site/trace-redirects": "redirect-trace",
    "jobs/remote": "remote-jobs-find",
    "seo/audit-page": "seo-audit-page",
    "seo/audit-site": "seo-audit-site",
    "us/class-action-settlements": "settlements-find",
    "us/vehicle-recalls": "vehicle-recalls",
    "us/vehicle-report": "vehicle-report",
};

/** A synthetic answer built in the test. */
const answered = (status: number, req: Json, body: Json) => ({
    name: "synthetic-inline",
    description: "Synthetic, not recorded.",
    calls: [{
        req: { method: "POST" as const, url: "{{request.url}}", body: req },
        res: { status, body },
    }],
});

/** Prices as literals, from https://api.openkrill.app/v1/prices, verified
 *  2026-12-30. */
const ROWS: { id: string; price: number; body: Record<string, Json> }[] = [
    {
        id: "openkrill#site/ai-crawler-access",
        price: 0.002,
        body: { url: "https://example.com" },
    },
    {
        id: "openkrill#geo/citation-score",
        price: 0.002,
        body: { url: "https://example.com" },
    },
    {
        id: "openkrill#jobs/company",
        price: 0.00015,
        body: { companies: ["Stripe"] },
    },
    {
        id: "openkrill#security/cves",
        price: 0.002,
        body: { cves: ["CVE-2021-44228"] },
    },
    {
        id: "openkrill#security/dependency-triage",
        price: 0.002,
        body: { manifest: "{}" },
    },
    {
        id: "openkrill#domain/registration",
        price: 0.002,
        body: { domain: "example.com" },
    },
    {
        id: "openkrill#security/recently-exploited",
        price: 0.002,
        body: { days: 7 },
    },
    {
        id: "openkrill#site/landing-page",
        price: 0.002,
        body: { url: "https://example.com" },
    },
    {
        id: "openkrill#site/page-tags",
        price: 0.002,
        body: { url: "https://example.com" },
    },
    {
        id: "openkrill#site/trace-redirects",
        price: 0.002,
        body: { url: "https://example.com" },
    },
    { id: "openkrill#jobs/remote", price: 0.00015, body: { country: "IN" } },
    {
        id: "openkrill#seo/audit-page",
        price: 0.00015,
        body: { url: "https://example.com" },
    },
    {
        id: "openkrill#seo/audit-site",
        price: 0.03,
        body: { domain: "example.com" },
    },
    {
        id: "openkrill#us/class-action-settlements",
        price: 0.002,
        body: { where: "US" },
    },
    {
        id: "openkrill#us/vehicle-recalls",
        price: 0.002,
        body: { year: 2018, make: "Toyota", model: "Camry" },
    },
    {
        id: "openkrill#us/vehicle-report",
        price: 0.002,
        body: { year: 2016, make: "Honda", model: "Civic" },
    },
];

Deno.test("openkrill: every endpoint has a row", async () => {
    const ids = Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("openkrill#"));
    assertEquals(ids.sort(), ROWS.map((row) => row.id).sort());
});

Deno.test("openkrill: auth and error fns are provider-shared", async () => {
    const { endpoints } = await testBundle();
    const first = endpoints[ROWS[0].id];
    for (const { id } of ROWS) {
        const doc = endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key);
        assertEquals(
            doc.output?.fromError?.$fn.key,
            first.output?.fromError?.$fn.key,
        );
    }
});

for (const row of ROWS) {
    Deno.test(`${row.id} a 200 costs the flat price`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(row.id),
            input: { body: row.body },
            mode: "replay",
            fixture: await loadFixture(
                `${ENDPOINTS}${
                    FOLDERS[row.id.split("#")[1]]
                }/fixtures/synthetic-happy.json`,
            ),
        });
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage.credits, { default: row.price });
    });

    Deno.test(`${row.id} a 401 bills nothing`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(row.id),
            input: { body: row.body },
            mode: "replay",
            fixture: await loadFixture(
                `${FIXTURES}synthetic-unauthorized.json`,
            ),
        });
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(
            (result.output as Record<string, Json>).code,
            "provider_unavailable",
        );
    });

    Deno.test(`${row.id} refuses an unknown field`, async () => {
        const unit = await testSealedUnit(row.id);
        await assertRejects(
            () =>
                estimateEndpoint(unit, { body: { ...row.body, extra: true } }),
            Error,
            "INVALID_INPUT",
        );
    });
}

Deno.test("openkrill#jobs/remote drops the quoted post text", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#jobs/remote"),
        input: { body: { country: "IN", keywords: "rust" } },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}synthetic-jobs-ok.json`),
    });
    assertEquals(result.output, {
        country: { code: "IN", name: "India" },
        jobs: [{
            title: "Engineer",
            company: "Example Co",
            matched: [{ keyword: "rust", field: "description" }],
        }],
        more: false,
    });
});

const UNREAD: [string, Json][] = [
    ["security/dependency-triage", { status: "unavailable" }],
    ["security/recently-exploited", { status: "rate_limited" }],
    ["security/cves", { results: [{ status: "deferred" }] }],
    ["us/vehicle-report", { status: "unavailable" }],
    ["us/vehicle-recalls", { status: "unavailable" }],
    ["domain/registration", { status: "unavailable" }],
    ["jobs/company", { companies: [{ status: "unavailable" }] }],
];

for (const [path, answer] of UNREAD) {
    Deno.test(`openkrill#${path} an unread source costs nothing`, async () => {
        const row = ROWS.find((r) => r.id === `openkrill#${path}`);
        const result = await runEndpoint({
            unit: await testSealedUnit(`openkrill#${path}`),
            input: { body: row?.body },
            mode: "replay",
            fixture: answered(200, row?.body ?? {}, answer),
        });
        assertEquals(result.usage.credits, {});
    });
}

const VIETNAM = [
    "VN",
    "vn",
    "VNM",
    "Vietnam",
    "VIET NAM",
    " viet  nam ",
    "Việt Nam",
    "V.N.",
    "vnm",
    "vietnam",
    "Viet Nam",
    "Viet-Nam",
    "VIỆT NAM",
    "Socialist Republic of Vietnam",
    "Socialist Republic of Viet Nam",
    "the socialist  republic of VIET NAM",
    "Vietnam, Socialist Republic of",
    "S.R. Vietnam",
    "Cộng hòa Xã hội Chủ nghĩa Việt Nam",
    "ＶＮ",
    "The VN",
];

for (const country of VIETNAM) {
    Deno.test(`openkrill#jobs/remote refuses ${country}`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("openkrill#jobs/remote"),
            input: { body: { country } },
            mode: "replay",
        });
        assertEquals(result.httpStatus, 400);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(
            (result.output as Record<string, Json>).message,
            "Not offered to users in Vietnam.",
        );
    });
}

Deno.test("openkrill#jobs/remote sends another country on", async () => {
    const body = { country: "Venezuela" };
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#jobs/remote"),
        input: { body },
        mode: "replay",
        fixture: answered(200, body, { jobs: [] }),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, { jobs: [] });
});

Deno.test("openkrill#jobs/company drops posting text", async () => {
    const body = { companies: ["Stripe"] };
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#jobs/company"),
        input: { body },
        mode: "replay",
        fixture: answered(200, body, {
            companies: [{
                status: "ok",
                jobs: [{ title: "Engineer", description: "a@example.com" }],
            }],
            feedback_ask: "x",
        }),
    });
    assertEquals(result.output, {
        companies: [{ status: "ok", jobs: [{ title: "Engineer" }] }],
    });
});

Deno.test("openkrill: the operator's balance is not shown", async () => {
    const body = { url: "https://example.com" };
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#site/page-tags"),
        input: { body },
        mode: "replay",
        fixture: answered(402, body, {
            error: { code: "insufficient_credit", message: "Top up at x" },
        }),
    });
    assertEquals(result.output, {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    });
});

Deno.test("openkrill: a refused input keeps the API's words", async () => {
    const body = { url: "https://example.com" };
    const result = await runEndpoint({
        unit: await testSealedUnit("openkrill#site/page-tags"),
        input: { body },
        mode: "replay",
        fixture: answered(400, body, { error: { code: "invalid_input" } }),
    });
    assertEquals(
        (result.output as Record<string, Json>).message,
        "OpenKrill API error",
    );
});

Deno.test({
    name: "openkrill#site/page-tags live (gated on OPENKRILL_API_KEY)",
    ignore: liveSkip("openkrill"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("openkrill#site/page-tags"),
            input: { body: { url: "https://example.com" } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
    },
});
