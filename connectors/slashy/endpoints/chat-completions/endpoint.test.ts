import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * Rate table, checked 2026-11-30:
 * - Input (uncached): $1.00 / 1M tokens — https://labs.slashy.com/docs/guides/limits
 * - Output:           $2.50 / 1M tokens — https://labs.slashy.com/docs/guides/limits
 * - Cached input:     $0.10 / 1M tokens (subset of `prompt_tokens` via
 *   `usage.prompt_tokens_details.cached_tokens`) — confirmed by Slashy Labs (2026-11-30).
 */
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "slashy#v1/chat/completions";

const BASE_BODY = {
    messages: [
        {
            role: "user",
            content:
                "Write a short email asking Sam whether Thursday morning works for a call.",
        },
    ],
};

Deno.test(`${ID}: sends OpenAI-compatible JSON with bearer auth, defaults, and references`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}synthetic-chat-ok.json`);
    const response = fixture.calls[0].res;
    const sent: {
        url: string;
        method: string;
        headers: Headers;
        body: unknown;
    }[] = [];

    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "slsh_live_test" }),
            fetch: (url, init) => {
                const req = init as RequestInit | undefined;
                sent.push({
                    url: String(url),
                    method: req?.method ?? "GET",
                    headers: new Headers(req?.headers),
                    body: JSON.parse(String(req?.body)),
                });
                return Promise.resolve(
                    Response.json(response.body, { status: response.status }),
                );
            },
        }),
    }).load(unit);

    const result = await loaded.run({
        body: {
            ...BASE_BODY,
            max_tokens: 512,
            references: [
                "https://x.com/mwseibel/status/1477701120319361026",
                { text: "Keep it direct and skip the filler.", author: "me" },
            ],
        },
    });

    assertEquals(sent.length, 1);
    assertEquals(sent[0].url, "https://api.slashy.com/v1/chat/completions");
    assertEquals(sent[0].method, "POST");
    assertEquals(sent[0].headers.get("authorization"), "Bearer slsh_live_test");
    assertEquals(sent[0].headers.get("content-type"), "application/json");
    assertEquals(sent[0].body, {
        model: "echo",
        ...BASE_BODY,
        max_tokens: 512,
        references: [
            "https://x.com/mwseibel/status/1477701120319361026",
            { text: "Keep it direct and skip the filler.", author: "me" },
        ],
        stream: false,
        n: 1,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.output, response.body);
    assertEquals(result.usage, {
        credits: { default: 0.0015 },
        evidence: {
            input_token: 1000,
            cached_input_token: 0,
            output_token: 200,
        },
    });
});

Deno.test(`${ID}: bills cached prompt tokens at $0.10/1M and uncached at $1.00/1M`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-chat-cached-ok.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { body: BASE_BODY },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.00078 },
        evidence: {
            input_token: 200,
            cached_input_token: 800,
            output_token: 200,
        },
    });
});

Deno.test(`${ID}: estimates input/output tokens pre-run including references`, async () => {
    const unit = await testSealedUnit(ID);
    const estimate = await estimateEndpoint(unit, {
        body: {
            ...BASE_BODY,
            max_completion_tokens: 300,
            references: [
                "https://example.com/post",
                { text: "Short voice sample." },
            ],
        },
    });
    assertEquals(estimate.evidence.cached_input_token, 0);
    assertEquals(estimate.evidence.output_token, 300);
    assert(estimate.evidence.input_token > 800);
});

Deno.test(`${ID}: provider errors preserve vendor bodies and settle at zero`, async () => {
    const unit = await testSealedUnit(ID);
    for (const name of ["chat-error-422", "chat-error-429"]) {
        const fixture = await loadFixture(`${FIXTURES}synthetic-${name}.json`);
        const result = await runEndpoint({
            unit,
            input: { body: BASE_BODY },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, fixture.calls[0].res.status);
        assertEquals(result.isProviderError, true);
        assertEquals(result.output, fixture.calls[0].res.body);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    }
});

Deno.test(`${ID}: rejects invalid or unsupported parameters before IO`, async () => {
    const unit = await testSealedUnit(ID);
    const invalid: RunInput["body"][] = [
        { messages: [] },
        { ...BASE_BODY, model: "gpt-4o" },
        { ...BASE_BODY, stream: true },
        { ...BASE_BODY, n: 2 },
        { ...BASE_BODY, tools: [] },
        { ...BASE_BODY, max_tokens: 4097 },
        { ...BASE_BODY, temperature: 2.5 },
        {
            ...BASE_BODY,
            references: ["a", "b", "c", "d", "e", "f"],
        },
    ];
    for (const body of invalid) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
    const accepted = await estimateEndpoint(unit, {
        body: {
            ...BASE_BODY,
            model: "echo",
            max_tokens: 4096,
            temperature: 2,
            references: ["a", "b", "c", "d", "e"],
        },
    });
    assertEquals(accepted.evidence.output_token, 4096);
});

Deno.test({
    name: `${ID}: live completion shape (gated on SLASHY_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("slashy"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: {
                body: {
                    messages: [
                        {
                            role: "user",
                            content: "Reply with two words: hello world.",
                        },
                    ],
                    max_tokens: 32,
                },
            },
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        const out = result.output as {
            choices?: { message?: { content?: string } }[];
            usage?: { prompt_tokens?: number; completion_tokens?: number };
        };
        assert(typeof out.choices?.[0]?.message?.content === "string");
        assert((out.usage?.prompt_tokens ?? 0) > 0);
        assert((out.usage?.completion_tokens ?? 0) > 0);
    },
});
