import {
    assert,
    assertAlmostEquals,
    assertEquals,
    assertRejects,
} from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";
import { DECISION_MODELS } from "./schema/inputs.ts";

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "telnyx#ai/typesafe/v1/systemone";
const FLASH = "telnyx/decision-flash";
const PRO = "telnyx/decision-pro";
const PER_FLASH = 0.000000035;
const PER_PRO = 0.0000002;
/** The fold is float arithmetic, so credits are compared within this. */
const EPS = 1e-15;

const NOUL = { type: "noul", instructions: "Is work blocked?" };
const BODY = {
    state: "Video export fails for everyone on our team.",
    questions: { blocked: NOUL },
};

const run = async (
    body: Record<string, Json>,
    fixture: string,
    res?: { status: number; body: Json },
) => {
    const chain = await loadFixture(`${FIXTURES}${fixture}.json`);
    if (res) chain.calls[0].res = res;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: chain,
    });
    return { result, recorded: chain.calls[0].res.body };
};

Deno.test("telnyx#ai/typesafe/v1/systemone: compiled wire form and one rate line per model", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        unit.doc.request.url,
        "https://api.telnyx.com/v2/ai/typesafe/v1/systemone",
    );
    assertEquals(unit.doc.request.method, "POST");
    const model = unit.doc.usage.model as {
        kind: string;
        components: Record<
            string,
            { unit: string; consumes: { credit: string; amount: number } }
        >;
    };
    assertEquals(model.kind, "COMPOSITE");
    // amounts are the live inference pricing rows (2026-12-30), per token
    assertEquals(
        Object.fromEntries(
            Object.entries(model.components).map((
                [id, line],
            ) => [id, [line.unit, line.consumes.credit, line.consumes.amount]]),
        ),
        {
            flash_token: ["TOKEN", "default", PER_FLASH],
            pro_token: ["TOKEN", "default", PER_PRO],
        },
    );
    // no vendor dollar receipt on the wire: the derived fold is the bill
    assertEquals(unit.doc.usage.consolidate, undefined);
    const body = unit.doc.input.schema.body as {
        additionalProperties: boolean;
        properties: { model: Record<string, Json> };
    };
    assertEquals(body.additionalProperties, false);
    assertEquals(body.properties.model.default, FLASH);
    // a model added to the enum needs its own line and its own test
    assertEquals([...DECISION_MODELS], [FLASH, PRO]);
});

Deno.test("telnyx#ai/typesafe/v1/systemone Flash (recorded 2026-12-30): input tokens settle, body passes through", async () => {
    const chain = await loadFixture(`${FIXTURES}decision-flash.json`);
    const { result, recorded } = await run(
        chain.calls[0].req.body as Record<string, Json>,
        "decision-flash",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    const charged = result.usage.credits.default;
    assertAlmostEquals(charged, 436 * PER_FLASH, EPS);
    assertEquals(result.usage, {
        credits: { default: charged },
        evidence: { flash_token: 436 },
    });
    // no `data` envelope: model, answers and usage all reach the caller
    assertEquals(result.output, recorded);
    const answers = (result.output as {
        answers: Record<string, Record<string, Json>>;
    }).answers;
    assertEquals(answers.team.choice, "technical_support");
    assert(typeof answers.production_incident.noul === "number");
    assert(typeof answers.urgency.score === "number");
});

Deno.test("telnyx#ai/typesafe/v1/systemone Pro (recorded 2026-12-30): the Pro line bills", async () => {
    const { result } = await run({ ...BODY, model: PRO }, "decision-pro");
    const charged = result.usage.credits.default;
    assertAlmostEquals(charged, 105 * PER_PRO, EPS);
    assertEquals(result.usage, {
        credits: { default: charged },
        evidence: { pro_token: 105 },
    });
});

Deno.test("telnyx#ai/typesafe/v1/systemone: an omitted model is sent as Flash", async () => {
    const unit = await testSealedUnit(ID);
    const sent: Json[] = [];
    const endpoint = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent.push(JSON.parse(String(init?.body)));
                return Promise.resolve(Response.json({
                    model: FLASH,
                    answers: { blocked: { type: "noul", noul: 0.9 } },
                    usage: { input_tokens: 126, output_tokens: 1 },
                }));
            },
        }),
    }).load(unit);
    const result = await endpoint.run({ body: BODY });
    assertEquals(sent, [{ ...BODY, model: FLASH }]);
    assertEquals(result.usage.evidence, { flash_token: 126 });
});

Deno.test("telnyx#ai/typesafe/v1/systemone: the settle bills the model that ran, and fails without a meter", async () => {
    const usage = { input_tokens: 10, output_tokens: 1 };
    const answers = { blocked: { type: "noul", noul: 0.5 } };
    const settle = (body: Json) =>
        run({ ...BODY, model: FLASH }, "decision-flash", {
            status: 200,
            body,
        });
    // asked for Flash, answered by Pro: the bill follows the answer
    const { result } = await settle({ model: PRO, answers, usage });
    assertEquals(result.usage.evidence, { pro_token: 10 });
    const broken: Json[] = [
        { model: FLASH, usage },
        { model: FLASH, answers },
        { model: FLASH, answers, usage: { input_tokens: null } },
        { answers, usage },
        { model: "telnyx/decision-max", answers, usage },
    ];
    for (const body of broken) {
        await assertRejects(
            () => settle(body),
            Error,
            undefined,
            JSON.stringify(body),
        );
    }
});

Deno.test("telnyx#ai/typesafe/v1/systemone estimate: reads per question and per model, never past the context", async () => {
    const unit = await testSealedUnit(ID);
    const estimate = async (body: Record<string, Json>) =>
        (await estimateEndpoint(unit, { body })).evidence;
    // the question's JSON is 49 bytes, and its 2 colons, comma and 2
    // braces count 5 each; the state is 44 bytes plus 2 quotes
    const read = 128 + 46;
    const question = read + 2 * (49 + 4 * 5) + 16 * 2;
    assertEquals(await estimate(BODY), { flash_token: question });
    assertEquals(await estimate({ ...BODY, questions: { a: NOUL, b: NOUL } }), {
        flash_token: 2 * question,
    });
    // Pro reads the state once more; the recorded settle was 105 tokens
    assertEquals(await estimate({ ...BODY, model: PRO }), {
        pro_token: read + question,
    });
    // UTF-8 bytes: é is 2, a CJK character 3, an emoji 4
    const bare = (await estimate({ ...BODY, state: "" })).flash_token;
    assertEquals(await estimate({ ...BODY, state: "é日\u{1F600}" }), {
        flash_token: bare + 9,
    });
    // each option adds 16; 6 colons, 4 commas and 4 braces count 5 each
    const choice = {
        type: "choice",
        instructions: "",
        criteria: { a: null, b: null, c: null },
    };
    assertEquals(await estimate({ state: "", questions: { q: choice } }), {
        flash_token: 130 + 2 * (JSON.stringify(choice).length + 4 * 14) +
            16 * 3,
    });
    // JSON state is read pretty-printed: 200 numbers on Flash billed 1,117
    const list = await estimate({
        state: Array.from({ length: 200 }, () => 7),
        questions: { q: { type: "noul", instructions: "x" } },
    });
    assertEquals(list, {
        flash_token: 128 + (401 + 4 * 201) + 2 * (34 + 4 * 5) + 16 * 2,
    });
    // one read is capped at the model's context
    const state = "x".repeat(300_000);
    assertEquals(await estimate({ ...BODY, state }), { flash_token: 16384 });
    assertEquals(await estimate({ ...BODY, state, model: PRO }), {
        pro_token: 2 * 262144,
    });
});

Deno.test("telnyx#ai/typesafe/v1/systemone errors: 422 past the context and 401 bill nothing", async () => {
    const long = await run(BODY, "decision-too-long");
    assertEquals(long.result.httpStatus, 422);
    assertEquals(long.result.isProviderError, true);
    assertEquals(long.result.usage, { credits: {}, evidence: {} });
    assertEquals(long.result.output, {
        message: "The classification service rejected the request.",
        raw: long.recorded,
    });
    const denied = await run(BODY, "unauthorized");
    assertEquals(denied.result.httpStatus, 401);
    assertEquals(denied.result.usage, { credits: {}, evidence: {} });
});

Deno.test("telnyx#ai/typesafe/v1/systemone: the schema gate, with passing near-twins", async () => {
    const unit = await testSealedUnit(ID);
    const ask = (q: Json) => ({ state: "text", questions: { q } });
    const many = (n: number) =>
        Object.fromEntries(
            Array.from({ length: n }, (_, i) => [`q${i}`, NOUL]),
        );
    const options = (n: number) =>
        Object.fromEntries(
            Array.from({ length: n }, (_, i) => [`o${i}`, null]),
        );
    const choice = (n: number) => ({
        type: "choice",
        instructions: "Pick",
        criteria: options(n),
    });
    const score = (n: number) => ({
        type: "score",
        instructions: "Rate",
        criteria: Array.from({ length: n }, (_, i) => `level ${i}`),
    });
    const bad: Record<string, Json>[] = [
        { state: "text" },
        { questions: { q: NOUL } },
        { ...BODY, state: 5 },
        { ...BODY, state: null },
        // only the two priced model names are admitted
        { ...BODY, model: "decision-flash" },
        { ...BODY, model: "telnyx/decision-max" },
        { ...BODY, temperature: 0 },
        { state: "text", questions: {} },
        { state: "text", questions: many(65) },
        ask({ type: "rank", instructions: "x" }),
        ask({ type: "noul" }),
        ask({ type: "noul", instructions: null }),
        ask({ ...NOUL, criteria: { true: null } }),
        ask({ ...NOUL, criteria: { maybe: "x" } }),
        ask(choice(1)),
        ask(choice(65)),
        ask(score(1)),
        ask(score(65)),
        ask({ ...score(2), criteria: ["low", null] }),
    ];
    for (const body of bad) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body).slice(0, 200),
        );
    }
    const good: Record<string, Json>[] = [
        { ...BODY, model: FLASH },
        { ...BODY, model: PRO },
        { ...BODY, state: { message: "hi", tries: 2 } },
        { ...BODY, state: ["a", 1] },
        { state: "text", questions: many(64) },
        ask({ ...NOUL, criteria: { true: "blocked" } }),
        ask({ type: "noul", instructions: { rule: "all met" } }),
        ask(choice(2)),
        ask(choice(64)),
        ask(score(2)),
        ask(score(64)),
    ];
    for (const body of good) {
        await estimateEndpoint(unit, { body });
    }
});

Deno.test({
    name: "telnyx#ai/typesafe/v1/systemone live (gated on TELNYX_API_KEY)",
    ignore: liveSkip("telnyx"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: BODY },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as {
            answers: { blocked: { noul: number } };
            usage: { input_tokens: number };
        };
        assert(typeof output.answers.blocked.noul === "number");
        assert(output.usage.input_tokens > 0);
        assertEquals(result.usage.evidence, {
            flash_token: output.usage.input_tokens,
        });
    },
});
