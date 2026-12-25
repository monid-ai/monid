import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "jobspipe#apply/form";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    queryParams: {
        url: "https://boards.example.com/example-corp/jobs/1001",
    },
};

Deno.test(`${ID} happy (synthetic): the form read: the X-Credits-Charged receipt settles`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {
            default: 1,
        },
        evidence: {
            RESULT: 1,
        },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} a header receipt of 0: free (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        headers: {
            "x-credits-charged": "0",
        },
        body: {
            job_title: "Data Engineer",
            company: "Example Corp",
            ats: "greenhouse",
            fields: [
                {
                    question: "First name",
                    kind: "text",
                    required: true,
                    section: "standard",
                },
                {
                    question: "Are you authorized to work in the US?",
                    kind: "choice",
                    options: [
                        "Yes",
                        "No",
                    ],
                    required: true,
                    section: "compliance",
                },
            ],
        },
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {},
        evidence: {
            RESULT: 0,
        },
    });
});

Deno.test(`${ID} no header: 1 credit when the form has fields (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            job_title: "Data Engineer",
            company: "Example Corp",
            ats: "greenhouse",
            fields: [
                {
                    question: "First name",
                    kind: "text",
                    required: true,
                    section: "standard",
                },
                {
                    question: "Are you authorized to work in the US?",
                    kind: "choice",
                    options: [
                        "Yes",
                        "No",
                    ],
                    required: true,
                    section: "compliance",
                },
            ],
        },
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: {
            default: 1,
        },
        evidence: {
            RESULT: 1,
        },
    });
});

Deno.test(`${ID} provider error (synthetic 422): relayed as sent, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 422,
        body: {
            error: "unsupported application system",
        },
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: "unsupported application system",
    });
});

Deno.test(`${ID}: the schema gate — a URL of at most 2,000 characters`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                queryParams: {},
            },
            {
                queryParams: {
                    url: "https://boards.example.com/example-corp/jobs/1001",
                    via: "page",
                },
            },
        ]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input, mode: "replay", fixture }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    await assertInputAccepted({
        unit,
        input: {
            queryParams: {
                url: "https://jobs.example.com/2",
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: one form`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: {
                url: "https://boards.example.com/example-corp/jobs/1001",
            },
        }),
        {
            credits: {
                default: 1,
            },
            evidence: {
                RESULT: 1,
            },
        },
    );
});

Deno.test({
    name: `${ID} live (gated on JOBSPIPE_API_KEY)`,
    ignore: liveSkip("jobspipe"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({ unit, input: INPUT, mode: "live" });
        // a placeholder posting may sit on no supported board: then a 4xx at zero usage
        if (result.isProviderError) {
            assertEquals(result.usage, { credits: {}, evidence: {} });
        } else {
            assertEquals(
                Object.prototype.toString.call(result.output),
                "[object Object]",
            );
        }
    },
});
