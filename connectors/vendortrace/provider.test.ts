import { assertEquals } from "@std/assert";
import { runEndpoint, testSealedUnit } from "@shared/testing";

const cases: {
    endpoint: string;
    query: Record<string, string | boolean | number>;
    queryString: string;
    payload: Record<string, boolean | number | { credits_used: number }> & {
        meta: { credits_used: number };
    };
    credits: Record<string, number>;
    evidence: Record<string, number>;
}[] = [
    {
        endpoint: "v1/stack",
        query: { domain: "vanta.com" },
        queryString: "domain=vanta.com",
        payload: { resolved: true, meta: { credits_used: 1 } },
        credits: { default: 1 },
        evidence: { RESULT: 1 },
    },
    {
        endpoint: "v1/discover",
        query: { uses_ai: true, limit: 1 },
        queryString: "uses_ai=true&limit=1",
        payload: { returned: 1, meta: { credits_used: 2 } },
        credits: { default: 2 },
        evidence: { RESULT: 1 },
    },
    {
        endpoint: "v1/discover",
        query: { vendor: "no-such-vendor" },
        queryString: "vendor=no-such-vendor",
        payload: { returned: 0, meta: { credits_used: 0 } },
        credits: {},
        evidence: { RESULT: 0 },
    },
    {
        endpoint: "v1/discover/count",
        query: { uses_ai: true },
        queryString: "uses_ai=true",
        payload: { total_matches: 1, meta: { credits_used: 0 } },
        credits: {},
        evidence: {},
    },
];

for (const test of cases) {
    Deno.test(`${test.endpoint} settles ${test.payload.meta.credits_used} credits`, async () => {
        const unit = await testSealedUnit(`vendortrace#${test.endpoint}`);
        const result = await runEndpoint({
            unit,
            input: { queryParams: test.query },
            mode: "replay",
            fixture: {
                description:
                    "Synthetic API response for checking credit settlement.",
                name:
                    `synthetic-${test.endpoint}-${test.payload.meta.credits_used}`,
                calls: [{
                    req: {
                        method: "GET",
                        url: `https://vendortrace.dev/${test.endpoint}?${test.queryString}`,
                    },
                    res: { status: 200, body: test.payload },
                }],
            },
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage, {
            credits: test.credits,
            evidence: test.evidence,
        });
    });
}
