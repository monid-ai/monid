import { assert, assertEquals, assertRejects } from "@std/assert";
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

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "telnyx#ai/openai/embeddings";
const PER_TOKEN = 0.0000001;

Deno.test("telnyx#ai/openai/embeddings: compiled wire form, linear per-token rate card, own fromResponse", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(
        unit.doc.request.url,
        "https://api.telnyx.com/v2/ai/openai/embeddings",
    );
    assertEquals(unit.doc.request.method, "POST");
    assertEquals(unit.doc.usage.model, {
        kind: "PER_UNIT",
        unit: "TOKEN",
        // linear: each token draws $0.0000001
        every: 1,
        label: "tokens",
        description: "input tokens the request consumed (usage.total_tokens)",
        consumes: { credit: "default", amount: PER_TOKEN },
    });
    // no vendor dollar receipt on the wire: the derived fold is the bill
    assertEquals(unit.doc.usage.consolidate, undefined);
    assertEquals(unit.doc.input.schema.body?.additionalProperties, false);
    assertEquals(unit.doc.input.schema.body?.required, ["input", "model"]);
});

Deno.test("telnyx: output fn provenance, shared fromError, embeddings owns fromResponse", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("telnyx#")
    );
    assert(ids.includes(ID));
    const fnKey = (id: string, hook: "fromResponse" | "fromError") => {
        const ref = bundle.endpoints[id].output[hook];
        assert(ref, `${id} has no output.${hook}`);
        return ref.$fn.key;
    };
    for (const id of ids) {
        const key = fnKey(id, "fromError");
        assertEquals(
            bundle.fnTable[key].provenance,
            "connectors/telnyx/provider.ts#output.fromError",
            id,
        );
    }
    // embeddings overrides the provider's `{data}` unwrap with its own
    // identity, because its OpenAI body has a top-level `data` ARRAY
    const ownKey = fnKey(ID, "fromResponse");
    assertEquals(
        bundle.fnTable[ownKey].provenance,
        "connectors/telnyx/endpoints/embeddings/endpoint.ts#output.fromResponse",
    );
    // every other telnyx endpoint inherits the one provider unwrap
    const inherited = new Set(
        ids.filter((id) => id !== ID).map((id) => fnKey(id, "fromResponse")),
    );
    assert(inherited.size <= 1, [...inherited].join(", "));
    assert(!inherited.has(ownKey));
});

Deno.test("telnyx#ai/openai/embeddings batch (recorded 2026-12-08): total_tokens settles, full OpenAI body kept", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}embeddings-batch.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                input: [
                    "solid-state battery suppliers",
                    "lithium iron phosphate cells",
                ],
                model: "thenlper/gte-large",
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 13 * PER_TOKEN },
        evidence: { TOKEN: 13 },
    });
    // the provider unwrap would have returned only the vector array; the
    // output is the recorded body whole, `model` and `usage` included
    assertEquals(result.output, fixture.calls[0].res.body);
    const output = result.output as {
        object: string;
        model: string;
        data: { index: number; embedding: number[] }[];
        usage: { total_tokens: number };
    };
    assertEquals(output.object, "list");
    assertEquals(output.model, "thenlper/gte-large");
    assertEquals(output.data.map((d) => d.index), [0, 1]);
    assertEquals(output.usage.total_tokens, 13);
});

Deno.test("telnyx#ai/openai/embeddings single string with dimensions (recorded 2026-12-08)", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}embeddings-dimensions.json`);
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                input: "bonjour le monde",
                model: "Qwen/Qwen3-Embedding-8B",
                dimensions: 8,
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 5 * PER_TOKEN },
        evidence: { TOKEN: 5 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test("telnyx#ai/openai/embeddings estimate: UTF-8 bytes plus 3 per item, never below the recorded settle", async () => {
    const unit = await testSealedUnit(ID);
    const cases: [Json, number][] = [
        // 29 + 28 bytes + 3 per item; the recorded settle was 13 tokens
        [["solid-state battery suppliers", "lithium iron phosphate cells"], 63],
        // 16 bytes + 3; the recorded settle was 5 tokens
        ["bonjour le monde", 19],
        // 2 + 3 + 4 bytes (é, a CJK character, an emoji) + 3
        ["é日\u{1F600}", 12],
        // an empty string still bills its special tokens
        ["", 3],
    ];
    for (const [input, tokens] of cases) {
        assertEquals(
            await estimateEndpoint(unit, {
                body: { input, model: "thenlper/gte-large" },
            }),
            {
                credits: { default: tokens * PER_TOKEN },
                evidence: { TOKEN: tokens },
            },
            JSON.stringify(input),
        );
    }
});

Deno.test("telnyx#ai/openai/embeddings 401 (recorded): gateway errors[] digested, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}unauthorized.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { input: "anything", model: "thenlper/gte-large" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message:
            "The API key looks malformed. Check that you copied it correctly.",
        raw: fixture.calls[0].res.body,
    });
});

Deno.test("telnyx#ai/openai/embeddings 400 (recorded): item past the 512-token context, zero usage", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${FIXTURES}embeddings-context-length.json`,
    );
    const result = await runEndpoint({
        unit,
        input: {
            body: {
                input:
                    "Solid-state batteries replace the liquid electrolyte with a solid one. "
                        .repeat(60),
                model: "thenlper/gte-large",
            },
        },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as { message: string }).message,
        "Input exceeds the maximum context length of 512 tokens for model " +
            "'thenlper/gte-large'. Upstream reported: Failed to fold " +
            "embeddings stream.",
    );
});

Deno.test("telnyx#ai/openai/embeddings: every Telnyx error shape yields its message", async () => {
    const unit = await testSealedUnit(ID);
    const cases: [Json, string][] = [
        [{ errors: [{ title: "Bad Request" }] }, "Bad Request"],
        [{ errors: { input: ["is invalid"] } }, "input: is invalid"],
        [
            {
                detail: [{
                    loc: ["body", "input"],
                    msg: "field required",
                    type: "missing",
                }],
            },
            "field required",
        ],
        [{ error: { message: "upstream failed" } }, "upstream failed"],
        ["<html>Bad Gateway</html>", "Telnyx error"],
    ];
    for (const [body, message] of cases) {
        const fixture = await loadFixture(`${FIXTURES}unauthorized.json`);
        fixture.calls[0].res = { status: 422, body };
        const result = await runEndpoint({
            unit,
            input: { body: { input: "x", model: "thenlper/gte-large" } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.usage, { credits: {}, evidence: {} });
        assertEquals(result.output, { message, raw: body });
    }
});

Deno.test("telnyx#ai/openai/embeddings: a 200 without usage.total_tokens fails instead of settling at zero", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}embeddings-dimensions.json`);
    fixture.calls[0].res.body = { object: "list", data: [] };
    await assertRejects(() =>
        runEndpoint({
            unit,
            input: {
                body: {
                    input: "bonjour le monde",
                    model: "Qwen/Qwen3-Embedding-8B",
                    dimensions: 8,
                },
            },
            mode: "replay",
            fixture,
        })
    );
});

Deno.test("telnyx#ai/openai/embeddings: schema bounds are enforced before the wire", async () => {
    const unit = await testSealedUnit(ID);
    const model = "thenlper/gte-large";
    const bad: Record<string, Json>[] = [
        { input: "x" },
        { model },
        { input: [], model },
        { input: Array.from({ length: 129 }, () => "x"), model },
        { input: "x", model: "text-embedding-3-small" },
        { input: "x", model, dimensions: 0 },
        { input: "x", model, dimensions: 4097 },
        { input: "x", model, encoding_format: "int8" },
        // a misspelled option must fail, not be dropped by the service
        { input: "x", model, dimension: 256 },
    ];
    for (const body of bad) {
        await assertRejects(
            () => estimateEndpoint(unit, { body }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    // the documented edges are accepted
    const good: Record<string, Json>[] = [
        { input: Array.from({ length: 128 }, () => "x"), model },
        { input: "x", model: "Qwen/Qwen3-Embedding-8B", dimensions: 4096 },
        { input: "x", model, encoding_format: "base64", user: "u-1" },
    ];
    for (const body of good) {
        await estimateEndpoint(unit, { body });
    }
});

Deno.test({
    name: "telnyx#ai/openai/embeddings live (gated on TELNYX_API_KEY)",
    ignore: liveSkip("telnyx"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    input: ["hello world", "bonjour le monde"],
                    model: "intfloat/multilingual-e5-large",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const output = result.output as {
            data: { embedding: number[] }[];
            usage: { total_tokens: number };
        };
        assertEquals(output.data.length, 2);
        assertEquals(output.data[0].embedding.length, 1024);
        assert(output.usage.total_tokens > 0);
        assertEquals(result.usage.evidence, {
            TOKEN: output.usage.total_tokens,
        });
    },
});
