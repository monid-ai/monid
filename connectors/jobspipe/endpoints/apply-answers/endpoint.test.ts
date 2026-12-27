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

const ID = "jobspipe#apply/answers";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    body: {
        profile: {
            name: "Jane Doe",
        },
        job: {
            title: "Data Engineer",
            company: "Example Corp",
        },
        questions: [
            {
                ref: "q1",
                question: "Why this role?",
                kind: "textarea",
            },
            {
                ref: "q2",
                question: "Expected salary",
                kind: "number",
            },
        ],
    },
};

Deno.test(`${ID} happy (synthetic): one drafted answer: the X-Credits-Charged receipt settles`, async () => {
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
            default: 2,
        },
        evidence: {
            RESULT: 1,
        },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} no header: 2 credits per drafted answer (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 200,
        body: {
            answers: [
                {
                    ref: "q1",
                    status: "draft",
                    value: "I built data pipelines for five years.",
                    confidence: 0.8,
                    basis: [
                        "Data Engineer, Example Corp, 2021-2026",
                    ],
                    why: "drafted from the CV",
                },
                {
                    ref: "q2",
                    status: "human",
                    value: "",
                    confidence: 0,
                    basis: [],
                    why: "pay is left to the person",
                },
            ],
            model: "jobspipe-apply-1",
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
            default: 2,
        },
        evidence: {
            RESULT: 1,
        },
    });
});

Deno.test(`${ID} no header: a choice bills as a draft does, a human answer is free, and nothing bills when model is null (synthetic)`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    const answers = ["choice", "choice", "draft", "human"].map((
        status,
        i,
    ) => ({
        ref: `q${i + 1}`,
        status,
        value: status === "human" ? "" : "2 weeks",
        confidence: 0.8,
        basis: [],
        why: "synthetic",
    }));
    for (
        const { model, usage } of [
            {
                model: "jobspipe-apply-1",
                usage: { credits: { default: 6 }, evidence: { RESULT: 3 } },
            },
            {
                model: null,
                usage: { credits: {}, evidence: { RESULT: 0 } },
            },
        ]
    ) {
        fixture.calls[0].res = { status: 200, body: { answers, model } };
        const result = await runEndpoint({
            unit,
            input: INPUT,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, usage);
    }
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
            answers: [
                {
                    ref: "q1",
                    status: "draft",
                    value: "I built data pipelines for five years.",
                    confidence: 0.8,
                    basis: [
                        "Data Engineer, Example Corp, 2021-2026",
                    ],
                    why: "drafted from the CV",
                },
                {
                    ref: "q2",
                    status: "human",
                    value: "",
                    confidence: 0,
                    basis: [],
                    why: "pay is left to the person",
                },
            ],
            model: "jobspipe-apply-1",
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

Deno.test(`${ID} provider error (synthetic 400): relayed as sent, zero usage`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    fixture.calls[0].res = {
        status: 400,
        body: {
            error: "questions must hold 1 to 100 entries",
        },
    };
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        error: "questions must hold 1 to 100 entries",
    });
});

Deno.test(`${ID}: the schema gate — a job and 1 to 100 questions of the vendor's kinds`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}synthetic-happy.json`);
    for (
        const input of <RunInput[]> [
            {
                body: {
                    profile: {},
                    job: {
                        title: "x",
                        company: "y",
                    },
                    questions: [],
                },
            },
            {
                body: {
                    profile: {},
                    questions: [
                        {
                            ref: "q1",
                            question: "x",
                            kind: "text",
                        },
                    ],
                },
            },
            {
                body: {
                    profile: {},
                    job: {
                        title: "x",
                        company: "y",
                    },
                    questions: [
                        {
                            ref: "q1",
                            question: "When?",
                            kind: "date",
                        },
                    ],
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
            body: {
                profile: {},
                job: {
                    title: "x",
                    company: "y",
                },
                questions: [
                    {
                        ref: "q1",
                        question: "x",
                        kind: "choice",
                        options: [
                            "Yes",
                            "No",
                        ],
                    },
                ],
            },
        },
        mode: "replay",
        fixture,
    });
});

Deno.test(`${ID} estimate: 2 credits per question sent`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        await estimateEndpoint(unit, {
            body: {
                profile: {},
                job: {
                    title: "x",
                    company: "y",
                },
                questions: [
                    {
                        ref: "a",
                        question: "x",
                        kind: "text",
                    },
                    {
                        ref: "b",
                        question: "y",
                        kind: "text",
                    },
                    {
                        ref: "c",
                        question: "z",
                        kind: "text",
                    },
                ],
            },
        }),
        {
            credits: {
                default: 6,
            },
            evidence: {
                RESULT: 3,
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
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output).slice(0, 500),
        );
        assertEquals(
            Object.prototype.toString.call(result.output),
            "[object Object]",
        );
        assertEquals(
            "answers" in (result.output as Record<string, unknown>),
            true,
        );
    },
});
