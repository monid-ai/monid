import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/** Pinned USD per-hit rates (design D26 / clay D7a literal guard):
 *  - search-jobs (`v1/jobs/search`):        $0.0015 / non-empty call
 *  - get-job (`v1/jobs/detail`):            $0.0010 / resolved job record
 *  - company-jobs (`v1/companies/jobs`):    $0.0015 / non-empty call
 *  - detect-ats (`v1/tools/ats-detector`):  $0.0010 / detected ATS board
 */
const RATE: Record<string, number> = {
    "jobpostingsapi#v1/companies/jobs": 0.0015,
    "jobpostingsapi#v1/jobs/detail": 0.0010,
    "jobpostingsapi#v1/jobs/search": 0.0015,
    "jobpostingsapi#v1/tools/ats-detector": 0.0010,
};

const FOLDER_BY_ID: Record<string, string> = {
    "jobpostingsapi#v1/companies/jobs": "company-jobs",
    "jobpostingsapi#v1/jobs/detail": "get-job",
    "jobpostingsapi#v1/jobs/search": "search-jobs",
    "jobpostingsapi#v1/tools/ats-detector": "detect-ats",
};

const HAPPY_INPUTS: Record<string, RunInput> = {
    "jobpostingsapi#v1/jobs/search": {
        queryParams: {
            q: "software engineer",
            country: "US",
            include_description: false,
            limit: 2,
        },
    },
    "jobpostingsapi#v1/jobs/detail": {
        pathParams: { id: "j_o77mgqbdikjahoh3" },
        queryParams: { include_description: false },
    },
    "jobpostingsapi#v1/companies/jobs": {
        pathParams: { slug: "stripe" },
        queryParams: { include_description: false, limit: 2 },
    },
    "jobpostingsapi#v1/tools/ats-detector": {
        queryParams: { company: "stripe.com" },
    },
};

const EMPTY_SCENARIOS: ReadonlyArray<{
    id: string;
    fixtureName: string;
    input: RunInput;
}> = [
    {
        id: "jobpostingsapi#v1/jobs/search",
        fixtureName: "empty",
        input: {
            queryParams: {
                q: "xyznonexistentjobtitle999111",
                country: "US",
                limit: 2,
            },
        },
    },
    {
        id: "jobpostingsapi#v1/jobs/detail",
        fixtureName: "synthetic-empty",
        input: {
            pathParams: { id: "j_empty_000000" },
        },
    },
    {
        id: "jobpostingsapi#v1/companies/jobs",
        fixtureName: "empty",
        input: {
            pathParams: { slug: "xyznonexistentcorp999111" },
            queryParams: { limit: 2 },
        },
    },
    {
        id: "jobpostingsapi#v1/tools/ats-detector",
        fixtureName: "empty",
        input: {
            queryParams: { company: "xyznonexistentcorp999111.invalid" },
        },
    },
];

const ERROR_SCENARIOS: ReadonlyArray<{
    id: string;
    expectedStatus: number;
    expectedCode?: string;
    input: RunInput;
}> = [
    {
        id: "jobpostingsapi#v1/jobs/search",
        expectedStatus: 422,
        expectedCode: "invalid_parameter",
        input: { queryParams: { posted_since: "20260230" } },
    },
    {
        id: "jobpostingsapi#v1/jobs/detail",
        expectedStatus: 404,
        expectedCode: "job_not_found",
        input: { pathParams: { id: "j_nonexistent_000000" } },
    },
    {
        id: "jobpostingsapi#v1/companies/jobs",
        expectedStatus: 422,
        expectedCode: "invalid_parameter",
        input: {
            pathParams: { slug: "stripe" },
            queryParams: { country: "Atlantis" },
        },
    },
    {
        id: "jobpostingsapi#v1/tools/ats-detector",
        expectedStatus: 400,
        input: { queryParams: { company: " " } },
    },
];

const jobpostingsapiIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("jobpostingsapi#"))
        .sort();
};

const fixtureFor = (id: string, name: string) =>
    loadFixture(
        `${HERE}endpoints/${FOLDER_BY_ID[id]}/fixtures/${name}.json`,
    );

const estimateWithoutIo = async (id: string, input: RunInput) => {
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not IO")),
        }),
    });
    const loaded = await engine.load(await testSealedUnit(id));
    return await loaded.estimate(input);
};

Deno.test("jobpostingsapi docs: every endpoint is in the literal rate table", async () => {
    const ids = await jobpostingsapiIds();
    assertEquals(ids.length, 4);
    assertEquals(Object.keys(RATE).sort(), ids);
});

Deno.test("jobpostingsapi docs: shared auth/estimate/fromError hooks and interned list evidence fn", async () => {
    const bundle = await testBundle();
    const ids = await jobpostingsapiIds();
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        assert(doc.output.fromError, `${id}: fromError digest must resolve`);
        assertEquals(
            doc.usage.estimate.$fn.key,
            first.usage.estimate.$fn.key,
            id,
        );
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.usage.model.kind, "PER_UNIT", id);
        if (doc.usage.model.kind === "PER_UNIT") {
            assertEquals(doc.usage.model.unit, "RESULT", id);
            assertEquals(doc.usage.model.consumes, {
                credit: "default",
                amount: RATE[id],
            }, id);
        }
    }

    // search-jobs and company-jobs share byte-identical $.data length evidence -> 1 fnTable entry
    assertEquals(
        bundle.endpoints["jobpostingsapi#v1/jobs/search"].usage.evidence.$fn
            .key,
        bundle.endpoints["jobpostingsapi#v1/companies/jobs"].usage.evidence.$fn
            .key,
    );
});

for (const [id, input] of Object.entries(HAPPY_INPUTS)) {
    Deno.test(`${id} estimate & happy replay: settles 1 RESULT at $${RATE[id]}`, async () => {
        const est = await estimateWithoutIo(id, input);
        assertEquals(est, {
            credits: { default: RATE[id] },
            evidence: { RESULT: 1 },
        });

        const unit = await testSealedUnit(id);
        const fixture = await fixtureFor(id, "happy");
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, {
            credits: { default: RATE[id] },
            evidence: { RESULT: 1 },
        });
        assertEquals(result.output, fixture.calls[0].res.body);
    });
}

for (const sc of EMPTY_SCENARIOS) {
    Deno.test(`${sc.id} empty replay: HTTP 200 with zero matches settles RESULT=0 ($0)`, async () => {
        const unit = await testSealedUnit(sc.id);
        const fixture = await fixtureFor(sc.id, sc.fixtureName);
        const result = await runEndpoint({
            unit,
            input: sc.input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, {
            credits: {},
            evidence: { RESULT: 0 },
        });
    });
}

for (const sc of ERROR_SCENARIOS) {
    Deno.test(`${sc.id} provider error (${sc.expectedStatus}): zero usage & structured fromError digest`, async () => {
        const unit = await testSealedUnit(sc.id);
        const fixture = await fixtureFor(sc.id, "provider-error");
        const result = await runEndpoint({
            unit,
            input: sc.input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, sc.expectedStatus);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
        const errOut = result.output as Record<string, Json>;
        assert(
            typeof errOut.message === "string" && errOut.message.length > 0,
        );
        if (sc.expectedCode) {
            assertEquals(errOut.error_code, sc.expectedCode);
        }
    });
}

Deno.test("jobpostingsapi schema gates: rejects invalid pagination, unknown fields, and missing required params", async () => {
    const badSearches: Array<Record<string, Json>> = [
        { limit: 0 },
        { limit: 101 },
        { page: 0 },
        { page: 1.5 },
        { unknown_param: "x" },
    ];
    for (const badSearch of badSearches) {
        await assertRejects(
            () =>
                estimateWithoutIo("jobpostingsapi#v1/jobs/search", {
                    queryParams: badSearch,
                }),
            Error,
            "INVALID_INPUT",
        );
    }

    await assertRejects(
        () =>
            estimateWithoutIo("jobpostingsapi#v1/tools/ats-detector", {
                queryParams: {},
            }),
        Error,
        "INVALID_INPUT",
    );

    await assertRejects(
        () =>
            estimateWithoutIo("jobpostingsapi#v1/jobs/detail", {
                pathParams: { id: "" },
            }),
        Error,
        "INVALID_INPUT",
    );

    await assertRejects(
        () =>
            estimateWithoutIo("jobpostingsapi#v1/companies/jobs", {
                pathParams: { slug: "" },
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name:
        "jobpostingsapi#v1/tools/ats-detector live (gated on JOBPOSTINGSAPI_API_KEY)",
    ignore: liveSkip("jobpostingsapi"),
    fn: async () => {
        const unit = await testSealedUnit(
            "jobpostingsapi#v1/tools/ats-detector",
        );
        const result = await runEndpoint({
            unit,
            input: { queryParams: { company: "stripe.com" } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, {
            credits: { default: 0.0010 },
            evidence: { RESULT: 1 },
        });
    },
});
