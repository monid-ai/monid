import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { DECISION_MODELS } from "./schema/inputs.ts";

/**
 * HeyGen Decision 1: the per-token card with the model as its selector,
 * the token ceiling the estimate reserves, and the request limits the
 * schema carries as JSON Schema keywords.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "heygen#v1/decision/heygen-decision-1";
const NOUL = { type: "noul", instructions: "Is work blocked?" };
const BODY = {
    state: "Video export fails for everyone on our team.",
    questions: { blocked: NOUL },
};
const media = (count: number, name: string) =>
    Object.fromEntries(
        Array.from({ length: count }, (_, i) => [`m${i}`, {
            type: "url",
            url: `https://cdn.example.com/${name}`,
        }]),
    );
const choice = (options: number) => ({
    type: "choice",
    criteria: Object.fromEntries(
        Array.from({ length: options }, (_, i) => [`o${i}`, `option ${i}`]),
    ),
});
const score = (levels: number) => ({
    type: "score",
    criteria: Array.from({ length: levels }, (_, i) => `level ${i}`),
});

const decide = async (body: RunInput["body"], fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

const estimate = async (body: RunInput["body"]) =>
    (await estimateEndpoint(await testSealedUnit(ID), { body })).evidence;

const rejects = async (body: RunInput["body"]) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), { body }),
        Error,
        "INVALID_INPUT",
        JSON.stringify(body).slice(0, 200),
    );

Deno.test("heygen#decision: bills HeyGen's own token count on the default model's line", async () => {
    const fixture = await loadFixture(`${FIXTURES}synthetic-decision-ok.json`);
    const result = await decide(BODY, "synthetic-decision-ok");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 3,681 tokens x $0.09 / 1,000,000
    assertEquals(result.usage, {
        credits: { default: 0.00033129 },
        evidence: { "turbo_token": 3681 },
    });
    // the answers and the receipt, not HeyGen's envelope
    assertEquals(
        result.output,
        (fixture.calls[0].res.body as Record<string, Json>).data,
    );
});

Deno.test("heygen#decision: EVERY accepted model has its own line and rate", async () => {
    // the fns name the Quality model as a literal (a closed term cannot
    // import the enum), so a model added to the schema without a line
    // would silently bill at the Turbo rate. This fails instead.
    assertEquals(
        [...DECISION_MODELS],
        ["heygen-decision-1-turbo", "heygen-decision-1"],
    );
    const quality = await decide(
        { ...BODY, model: "heygen-decision-1" },
        "synthetic-decision-ok",
    );
    // 3,681 tokens x $0.14 / 1,000,000
    assertEquals(quality.usage, {
        credits: { default: 0.00051534 },
        evidence: { "quality_token": 3681 },
    });
    const lines = [];
    for (const model of DECISION_MODELS) {
        lines.push(Object.keys(await estimate({ ...BODY, model }))[0]);
    }
    assertEquals(lines, ["turbo_token", "quality_token"]);
});

Deno.test("heygen#decision: a 200 with no readable token count bills zero", async () => {
    const unit = await testSealedUnit(ID);
    for (
        const usage of [undefined, { input_tokens: null }, { input_tokens: 0 }]
    ) {
        const result = await runEndpoint({
            unit,
            input: { body: BODY },
            mode: "replay",
            fixture: {
                name: "no-receipt",
                description:
                    "answers without a usable usage.input_tokens (absent, " +
                    "null, or the 0 of a fixed-answer request)",
                calls: [{
                    req: { method: "POST", url: unit.doc.request.url },
                    res: {
                        status: 200,
                        body: {
                            data: {
                                answers: {
                                    blocked: { type: "noul", noul: 0.5 },
                                },
                                ...(usage !== undefined ? { usage } : {}),
                            },
                        },
                    },
                }],
            },
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage, {
            credits: {},
            evidence: { "turbo_token": 0 },
        });
    }
});

Deno.test("heygen#decision: a refusal is provider data, zero usage", async () => {
    const result = await decide(BODY, "synthetic-decision-rejected");
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        ((result.output as Record<string, Json>).error as Record<string, Json>)
            .code,
        "context_length_exceeded",
    );
});

Deno.test("heygen#decision estimate: reads per question shape", async () => {
    const state = "x".repeat(1000);
    // one read: 256 (template) + 1,002 (the quoted state) + 3 ("q") + the
    // question's own JSON
    const read = (question: Json) =>
        256 + 1002 + 3 + JSON.stringify(question).length;
    const tokens = async (question: Json) =>
        (await estimate({ state, questions: { q: question } })).turbo_token;
    assertEquals(await tokens(NOUL), read(NOUL));
    // a choice or score may be read three times
    assertEquals(await tokens(choice(3)), 3 * read(choice(3)));
    assertEquals(await tokens(score(2)), 3 * read(score(2)));
    // a single option or level is a fixed answer: no read at all
    assertEquals(await tokens(choice(1)), 0);
    assertEquals(await tokens(score(1)), 0);
});

Deno.test("heygen#decision estimate: UTF-8 bytes, media allowances, and the context cap", async () => {
    // 2 CJK characters are 6 bytes, an emoji (one surrogate pair) is 4
    const base = (await estimate({ state: "", questions: { q: NOUL } }))
        .turbo_token;
    assertEquals(
        (await estimate({
            state: String.fromCharCode(0x4f60, 0x597d),
            questions: { q: NOUL },
        })).turbo_token,
        base + 6,
    );
    assertEquals(
        (await estimate({
            state: String.fromCodePoint(0x1f600),
            questions: { q: NOUL },
        })).turbo_token,
        base + 4,
    );
    // each item adds its allowance to every read
    assertEquals(
        (await estimate({
            state: "",
            assets: {
                images: media(2, "a.jpg"),
                videos: media(1, "a.mp4"),
                audios: media(1, "a.mp3"),
            },
            questions: { q: NOUL, r: NOUL },
        })).turbo_token,
        2 * (base + 2 * 1700 + 45000 + 25000),
    );
    // one read never exceeds the 262,144-token context
    assertEquals(
        (await estimate({
            state: "",
            assets: { videos: media(10, "a.mp4") },
            questions: { q: NOUL, r: choice(2) },
        })).turbo_token,
        (1 + 3) * 262144,
    );
});

Deno.test("heygen#decision: the schema gate, with passing near twins", async () => {
    const ask = (questions: Json) => ({ state: "text", questions });
    await rejects({ questions: { q: NOUL } });
    await rejects({ ...BODY, state: 5 });
    await rejects({ ...BODY, model: "heygen-decision-2" });
    await rejects(ask({}));
    // question names: no colon, no edge whitespace, at most 256 characters
    await rejects(ask({ "a:b": NOUL }));
    await rejects(ask({ " q": NOUL }));
    await rejects(ask({ ["q".repeat(257)]: NOUL }));
    await rejects(ask({ q: { type: "rank" } }));
    await rejects(ask({ q: { ...NOUL, temperature: 0 } }));
    await rejects(ask({ q: { type: "choice", criteria: {} } }));
    await rejects(ask({ q: choice(256) }));
    await rejects(ask({ q: score(11) }));
    await rejects(ask({ q: { type: "score", criteria: ["low", ""] } }));
    await rejects(
        ask(Object.fromEntries(
            Array.from({ length: 401 }, (_, i) => [`q${i}`, NOUL]),
        )),
    );
    // media: URL sources only, and HeyGen's count limits
    await rejects({ ...BODY, assets: { images: media(101, "a.jpg") } });
    await rejects({ ...BODY, assets: { videos: media(11, "a.mp4") } });
    await rejects({ ...BODY, assets: { audios: media(11, "a.mp3") } });
    await rejects({
        ...BODY,
        assets: { images: { a: { type: "asset_id", asset_id: "abc" } } },
    });
    await rejects({ ...BODY, assets: { documents: {} } });

    const unit = await testSealedUnit(ID);
    const accepted: Json[] = [
        {
            state: { message: "hi", at: "2026-11-20T10:00:00Z" },
            questions: { q: NOUL },
        },
        { state: ["a", 1], questions: { q: NOUL } },
        ask({ ["q".repeat(256)]: NOUL }),
        ask({ q: choice(255), r: score(10), s: choice(1) }),
        ask({
            q: {
                type: "noul",
                instructions: null,
                criteria: { true: { rule: "all met" }, false: null },
            },
        }),
        ask(Object.fromEntries(
            Array.from({ length: 400 }, (_, i) => [`q${i}`, NOUL]),
        )),
        { ...BODY, assets: null },
        {
            ...BODY,
            assets: {
                images: media(100, "a.jpg"),
                videos: media(10, "a.mp4"),
                audios: media(10, "a.mp3"),
            },
        },
    ];
    for (const body of accepted) {
        await assertInputAccepted({ unit, input: { body }, mode: "replay" });
    }
});

Deno.test({
    name: "heygen#decision live (gated on HEYGEN_API_KEY)",
    ignore: liveSkip("heygen"),
    fn: async () => {
        // one yes/no read of a short text: a few hundred tokens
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
        const data = result.output as Record<string, Json>;
        const answer = (data.answers as Record<string, Json>)
            .blocked as Record<string, Json>;
        assertEquals(answer.type, "noul");
        assert(typeof answer.noul === "number");
        // The settle reads zero for a count it cannot find, so a number
        // in the evidence proves nothing. This question is read by the
        // model, so HeyGen's own count is positive, and it is what bills.
        const reported = (data.usage as Record<string, Json> | undefined)
            ?.input_tokens;
        assert(
            typeof reported === "number" && reported > 0,
            JSON.stringify(data.usage),
        );
        assertEquals(result.usage.evidence, {
            "turbo_token": Math.ceil(reported),
        });
    },
});
