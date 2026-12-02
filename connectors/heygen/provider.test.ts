import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json, OwnedResource, RunInput } from "@shared/core";
import { fixtureReader, testBundle, testSealedUnit } from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * Provider-wide facts, once: the identity set and the rate table, which
 * docs share which fn, what goes on the wire (replay never records request
 * headers and never compares request bodies), and the voice gate, which
 * three endpoints share as one fn. Each endpoint's own behaviour is in its
 * `endpoint.test.ts`.
 *
 * HeyGen reports no charge, so there is no `consolidate`: the derived fold
 * is the bill and the table below is all that stands between a typo and a
 * wrong one.
 */

const BASE = "https://api.heygen.com";
const KEY = "hg_TESTKEY0123456789";
const RUN = { runId: "run-7f3c" };
const PUBLIC_VOICE = "83548de556df48ba8c09c42a57c51d85";
const CLONE = "c10e0000000000000000000000000001";
const VOICES = `${BASE}/v3/models/audio/voices`;

const OWNED: OwnedResource[] = [{
    resource: "heygen/voice",
    externalId: CLONE,
    data: { name: "Brand narrator (English)" },
}];

/** Text-to-video and image-to-video, per second, at any length. */
const CLIP_LINES = {
    "480p_second": 0.02,
    "768p_second": 0.035,
    "1080p_second": 0.075,
    "2k_second": 0.075,
};

/**
 * HeyGen's list rates in US dollars. The video, reference-to-video and
 * text-to-speech rates are HeyGen's notice of the rates in force from
 * 2026-12-02 (Linear MON-773); Voice's $15 per million characters is also
 * confirmed by a receipt of 2026-12-01. The reference image,
 * speech-to-speech and Decision rates are not in that notice: the first
 * two are as the v1 adaptor carried them on 2026-11-20, Decision is the
 * rate in force from 2026-12-01 and has no receipt. Literals on purpose:
 * deriving them from each doc's model would make the test a tautology. A
 * new endpoint states its row here.
 */
const RATE: Record<
    string,
    { kind: string; unit?: string; lines?: Record<string, number> }
> = {
    "heygen#v1/video/heygen-video-1-t2v": {
        kind: "COMPOSITE",
        lines: CLIP_LINES,
    },
    "heygen#v1/video/heygen-video-1-i2v": {
        kind: "COMPOSITE",
        lines: CLIP_LINES,
    },
    "heygen#v1/video/heygen-video-1-r2v": {
        kind: "COMPOSITE",
        lines: {
            "480p_second": 0.025,
            "768p_second": 0.05,
            "1080p_second": 0.08,
            "2k_second": 0.095,
            "reference_image": 0.04,
        },
    },
    "heygen#text-to-speech": {
        kind: "COMPOSITE",
        // $0.015 and $0.004 per 1,000 characters
        lines: {
            "voice_1_character": 0.000015,
            "voice_1_turbo_character": 0.000004,
        },
    },
    // $0.12 per minute
    "heygen#speech-to-speech": {
        kind: "PER_UNIT",
        unit: "SECOND",
        lines: { "SECOND": 0.002 },
    },
    "heygen#v1/decision/heygen-decision-1": {
        kind: "COMPOSITE",
        // $0.09 and $0.14 per 1,000,000 input tokens
        lines: { "turbo_token": 9e-8, "quality_token": 1.4e-7 },
    },
    "heygen#voices": { kind: "FREE" },
    "heygen#voices/get": { kind: "FREE" },
    "heygen#voices/clone": { kind: "FREE" },
    "heygen#voices/delete": { kind: "FREE" },
};

const VIDEO = [
    "heygen#v1/video/heygen-video-1-i2v",
    "heygen#v1/video/heygen-video-1-r2v",
    "heygen#v1/video/heygen-video-1-t2v",
];
const SPEECH = ["heygen#speech-to-speech", "heygen#text-to-speech"];
const GATED = [...SPEECH, "heygen#voices/get"];

/** A valid input per gated endpoint, speaking with `voiceId`. */
const gatedInput = (id: string, voiceId: string): RunInput =>
    id === "heygen#text-to-speech"
        ? { body: { voice_id: voiceId, text: "The tide came in slow." } }
        : id === "heygen#speech-to-speech"
        ? {
            body: {
                voice_id: voiceId,
                audio: {
                    type: "url",
                    url: "https://cdn.example.com/take.wav",
                },
            },
        }
        : { pathParams: { voice_id: voiceId } };

const heygenIds = async (): Promise<string[]> =>
    Object.keys((await testBundle()).endpoints)
        .filter((id) => id.startsWith("heygen#"))
        .sort();

type Sent = { method: string; url: string; headers: Headers; body: unknown };
type Answer = { status: number; body: unknown };

/** An engine whose fetch answers `responses` in order and records every
 *  request it was asked to send. `owned` seeds the ownership window. */
const fake = (responses: Answer[], owned: OwnedResource[] = []) => {
    const seen: Sent[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: KEY }),
            fetch: (target, init) => {
                seen.push({
                    method: init?.method ?? "GET",
                    url: target instanceof Request
                        ? target.url
                        : String(target),
                    headers: new Headers(init?.headers),
                    body: init?.body
                        ? JSON.parse(String(init.body))
                        : undefined,
                });
                const next = responses[seen.length - 1];
                if (next === undefined) {
                    return Promise.reject(
                        new Error(`unexpected request ${seen.length}`),
                    );
                }
                return Promise.resolve(
                    new Response(JSON.stringify(next.body), {
                        status: next.status,
                        headers: { "content-type": "application/json" },
                    }),
                );
            },
        }),
        sleep: () => Promise.resolve(),
        resources: fixtureReader(owned),
    });
    return { engine, seen };
};

/** Start one endpoint under a fixed run id; return the outcome and every
 *  request the engine sent. */
const started = async (
    id: string,
    input: RunInput,
    responses: Answer[],
    owned: OwnedResource[] = [],
) => {
    const { engine, seen } = fake(responses, owned);
    const loaded = await engine.load(await testSealedUnit(id));
    return { result: await loaded.start(input, RUN), seen };
};

const voicePage = (
    ids: string[],
    next?: string,
): Answer => ({
    status: 200,
    body: {
        data: ids.map((voice_id) => ({ voice_id, status: "ACTIVE" })),
        has_more: next !== undefined,
        next_token: next ?? null,
    },
});
/** HeyGen's answer to `GET voices/{id}` for a voice it has, named `name`. */
const voiceRead = (voice_id: string, name: string): Answer => ({
    status: 200,
    body: {
        data: {
            voice_id,
            name,
            mode: "instant",
            language: "en",
            status: "ACTIVE",
        },
    },
});
/** A public voice's display name, as HeyGen gives it. */
const PUBLIC_NAME = "Nadine - Calm & Gentle";
/** What the gate answers for a clone that is not the caller's. */
const NOT_FOUND = {
    error: { code: "voice_not_found", message: "Voice not found." },
};
const SPOKEN: Answer = {
    status: 200,
    body: { data: { audio_url: "https://files.example.com/a.wav" } },
};

// ---------------------------------------------------------------------------
// the catalog
// ---------------------------------------------------------------------------

Deno.test("heygen docs: the ten ids are exactly the rate table, plus one resource", async () => {
    assertEquals(await heygenIds(), Object.keys(RATE).sort());
    assertEquals(
        Object.keys((await testBundle()).resources ?? {})
            .filter((id) => id.startsWith("heygen/")),
        ["heygen/voice"],
    );
});

Deno.test("heygen docs: one host, one header, no meter, and every rate as stated", async () => {
    const bundle = await testBundle();
    for (const id of await heygenIds()) {
        const doc = bundle.endpoints[id];
        assert(doc.request.url.startsWith(`${BASE}/v3/models/`), id);
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assertEquals(doc.auth.inject.$fn.args, ["X-Api-Key"], id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.output.fromError, undefined, id);
        // a stray query parameter is refused rather than forwarded
        assertEquals(
            (doc.input.schema.queryParams as Record<string, Json>)
                .additionalProperties,
            false,
            id,
        );
        const rate = RATE[id];
        const model = doc.usage.model as Record<string, Json>;
        assertEquals(model.kind, rate.kind, id);
        if (rate.lines === undefined) continue;
        assertEquals(doc.usage.credits, {
            default: { label: "US dollars" },
        }, id);
        const lines = rate.kind === "COMPOSITE"
            ? model.components as Record<string, Record<string, Json>>
            : { [rate.unit as string]: model };
        assertEquals(
            Object.fromEntries(
                Object.entries(lines).map(([line, card]) => [
                    line,
                    (card.consumes as Record<string, Json>).amount,
                ]),
            ),
            rate.lines,
            id,
        );
        for (const [line, card] of Object.entries(lines)) {
            // a per-unit rate, never a block: 41 seconds is not a minute
            assertEquals(card.every, 1, `${id} ${line}`);
            assertEquals(
                (card.consumes as Record<string, Json>).credit,
                "default",
                `${id} ${line}`,
            );
        }
    }
});

Deno.test("heygen docs: v1's time budgets, and only the video docs poll", async () => {
    const bundle = await testBundle();
    for (const id of await heygenIds()) {
        const doc = bundle.endpoints[id];
        assertEquals(
            doc.timeouts,
            VIDEO.includes(id)
                ? { requestMs: 30_000, runMs: 1_800_000, pollMs: 10_000 }
                : SPEECH.includes(id)
                ? { requestMs: 180_000, runMs: 240_000 }
                : { requestMs: 60_000, runMs: 120_000 },
            id,
        );
        assertEquals(doc.lifecycle?.poll !== undefined, VIDEO.includes(id), id);
        // HeyGen has no cancel for model videos
        assertEquals(doc.lifecycle?.stop, undefined, id);
    }
});

Deno.test("heygen fns: one voice gate, one video submit and poll, one clip card", async () => {
    const bundle = await testBundle();
    const doc = (id: string) => bundle.endpoints[id];
    const start = (id: string) => doc(id).lifecycle?.start?.$fn.key;
    // the tenancy gate is provably the same code on all three
    assertEquals(new Set(GATED.map(start)).size, 1);
    assertEquals(new Set(VIDEO.map(start)).size, 1);
    assertEquals(
        new Set(VIDEO.map((id) => doc(id).lifecycle?.poll?.$fn.key)).size,
        1,
    );
    assert(start(GATED[0]) !== start(VIDEO[0]));
    // the declarative two carry no lifecycle at all
    for (
        const id of ["heygen#voices", "heygen#v1/decision/heygen-decision-1"]
    ) {
        assertEquals(doc(id).lifecycle, undefined, id);
    }
    const [i2v, r2v, t2v] = VIDEO.map((id) => doc(id).usage);
    assertEquals(t2v.estimate.$fn.key, i2v.estimate.$fn.key);
    assertEquals(t2v.evidence.$fn.key, i2v.evidence.$fn.key);
    assert(r2v.estimate.$fn.key !== t2v.estimate.$fn.key);
    assert(r2v.evidence.$fn.key !== t2v.evidence.$fn.key);
    // every doc unwraps through the provider's hook but the clone, which
    // answers with the caller's own label
    for (const id of await heygenIds()) {
        const ref = doc(id).output.fromResponse;
        assert(ref, id);
        assertEquals(
            bundle.fnTable[ref.$fn.key].provenance,
            id === "heygen#voices/clone"
                ? "connectors/heygen/endpoints/voices-clone/endpoint.ts#output.fromResponse"
                : "connectors/heygen/provider.ts#output.fromResponse",
            id,
        );
    }
});

Deno.test("heygen meta: live documentation and nothing internal in the copy", async () => {
    const bundle = await testBundle();
    const copy = (meta: Record<string, unknown>) =>
        [meta.summary, meta.description, ...(meta.notes as string[] ?? [])]
            .join(" ");
    const metas: [string, Record<string, unknown>][] = [
        ["provider", bundle.providers["heygen"].meta],
        ["heygen/voice", (bundle.resources ?? {})["heygen/voice"].meta],
        ...(await heygenIds()).map((id): [string, Record<string, unknown>] => [
            id,
            bundle.endpoints[id].meta,
        ]),
    ];
    for (const [id, meta] of metas) {
        assert(
            String(meta.docsUrl).startsWith(
                "https://developers.heygen.com/docs",
            ),
            id,
        );
        for (
            const word of [
                /\bv1\b/i,
                /monid/i,
                /\bdrill/i,
                /launch/i,
                /promo/i,
                /turbo.free/i,
                /discount/i,
            ]
        ) {
            assertEquals(word.test(copy(meta)), false, `${id}: ${word}`);
        }
    }
    for (const id of await heygenIds()) {
        assert(
            (bundle.endpoints[id].meta.notes ?? []).includes(
                "An error from HeyGen is returned as provider data and is " +
                    "not charged.",
            ),
            id,
        );
    }
});

// ---------------------------------------------------------------------------
// the wire
// ---------------------------------------------------------------------------

Deno.test("heygen wire: a video submit names model and mode and is keyed on the run", async () => {
    const accepted: Answer = {
        status: 202,
        body: { data: { video_id: "5ce1e0de000000000000000000000001" } },
    };
    const asset = (name: string) => ({
        type: "url",
        url: `https://cdn.example.com/${name}`,
    });
    const cases: [string, string, Record<string, Json>][] = [
        ["heygen#v1/video/heygen-video-1-t2v", "text_to_video", {}],
        ["heygen#v1/video/heygen-video-1-i2v", "image_to_video", {
            image: asset("first.png"),
        }],
        ["heygen#v1/video/heygen-video-1-r2v", "reference_to_video", {
            reference_images: [asset("a.jpg")],
        }],
    ];
    for (const [id, mode, extra] of cases) {
        const body = {
            prompt: "a harbour at dawn",
            resolution: "480p",
            ...extra,
        };
        const { result, seen } = await started(id, { body }, [accepted]);
        assertEquals(seen.length, 1, id);
        assertEquals(seen[0].method, "POST", id);
        assertEquals(seen[0].url, `${BASE}/v3/models/videos`, id);
        assertEquals(seen[0].headers.get("x-api-key"), KEY, id);
        assertEquals(
            seen[0].headers.get("idempotency-key"),
            "run-7f3c:submit",
            id,
        );
        // the caller named neither constant; HeyGen's duration default
        // is sent so the estimate priced what went out
        assertEquals(
            seen[0].body,
            { ...body, model: "heygen-video-1", mode, duration: 5 },
            id,
        );
        assertEquals(result.kind, "RUNNING", id);
    }
});

Deno.test("heygen wire: speech-to-speech is keyed on the run, text-to-speech is not", async () => {
    const sts = await started(
        "heygen#speech-to-speech",
        gatedInput("heygen#speech-to-speech", CLONE),
        [SPOKEN],
        OWNED,
    );
    assertEquals(sts.seen.length, 1);
    assertEquals(sts.seen[0].url, `${BASE}/v3/models/audio/sts`);
    assertEquals(sts.seen[0].headers.get("idempotency-key"), "run-7f3c:sts");
    assertEquals(
        sts.seen[0].body,
        gatedInput("heygen#speech-to-speech", CLONE).body,
    );

    const tts = await started(
        "heygen#text-to-speech",
        gatedInput("heygen#text-to-speech", CLONE),
        [SPOKEN],
        OWNED,
    );
    assertEquals(tts.seen[0].url, `${BASE}/v3/models/audio/tts`);
    // HeyGen deduplicates no speech request, so none is promised
    assertEquals(tts.seen[0].headers.get("idempotency-key"), null);
    // the rate selector's default is on the wire
    assertEquals(tts.seen[0].body, {
        voice_id: CLONE,
        text: "The tide came in slow.",
        model: "heygen-voice-1",
    });
});

Deno.test("heygen wire: the public voice list always asks for type=public", async () => {
    const page = voicePage([PUBLIC_VOICE]);
    for (
        const [input, query] of [
            [{}, "type=public"],
            [
                { queryParams: { limit: 1, token: "tok" } },
                "limit=1&token=tok&type=public",
            ],
        ] as [RunInput, string][]
    ) {
        const { seen } = await started("heygen#voices", input, [page]);
        assertEquals(seen.length, 1);
        assertEquals(seen[0].method, "GET");
        assertEquals(seen[0].url, `${VOICES}?${query}`);
        assertEquals(seen[0].body, undefined);
    }
    // HeyGen's own default lists every caller's clones, and nothing a
    // caller sends can select it
    const { engine, seen } = fake([page]);
    const loaded = await engine.load(await testSealedUnit("heygen#voices"));
    await assertRejects(
        () => loaded.run({ queryParams: { type: "private" } }),
        Error,
        "INVALID_INPUT",
    );
    assertEquals(seen.length, 0);
});

Deno.test("heygen wire: a clone goes out as an instant voice named monid- and the run", async () => {
    const audio = [{ type: "url", url: "https://cdn.example.com/me.wav" }];
    const { seen } = await started(
        "heygen#voices/clone",
        {
            body: {
                name: "Brand narrator (English)",
                audio,
                similarity: "max",
            },
        },
        [{ status: 202, body: { data: { voice_id: CLONE } } }],
    );
    assertEquals(seen.length, 1);
    assertEquals(seen[0].url, VOICES);
    assertEquals(seen[0].headers.get("idempotency-key"), "run-7f3c:clone");
    // the caller's label never reaches the shared workspace, and the
    // prefix is what the voice gate knows a clone by
    assertEquals(seen[0].body, {
        audio,
        similarity: "max",
        mode: "instant",
        name: "monid-run-7f3c",
    });
});

Deno.test("heygen wire: Decision always names its model, and deleting a voice sends nothing", async () => {
    const body = {
        state: "Export fails for the whole team.",
        questions: { blocked: { type: "noul" } },
    };
    const decision = await started(
        "heygen#v1/decision/heygen-decision-1",
        { body },
        [{ status: 200, body: { data: { answers: {} } } }],
    );
    assertEquals(decision.seen[0].url, `${BASE}/v3/models/decisions`);
    assertEquals(decision.seen[0].body, {
        ...body,
        model: "heygen-decision-1-turbo",
    });
    assertEquals(decision.seen[0].headers.get("idempotency-key"), null);

    // the delete is the resource lifecycle's call, not the run's
    const deleted = await started(
        "heygen#voices/delete",
        { pathParams: { voice_id: CLONE } },
        [],
        OWNED,
    );
    assertEquals(deleted.seen.length, 0);
});

// ---------------------------------------------------------------------------
// the voice gate
// ---------------------------------------------------------------------------

Deno.test("heygen voice gate: an owned voice costs no extra read", async () => {
    for (const id of GATED) {
        const { result, seen } = await started(
            id,
            gatedInput(id, CLONE),
            [SPOKEN],
            OWNED,
        );
        assertEquals(seen.length, 1, id);
        assertEquals(
            seen[0].url,
            id === "heygen#voices/get" ? `${VOICES}/${CLONE}` : bundleUrl(id),
            id,
        );
        // the read is a GET with no body
        assertEquals(
            seen[0].body === undefined,
            id === "heygen#voices/get",
            id,
        );
        assertEquals(result.kind === "COMPLETED" && result.httpStatus, 200, id);
    }
});

Deno.test("heygen voice gate: a public voice costs one read by id, which is voices/get's answer", async () => {
    for (const id of GATED) {
        const read = voiceRead(PUBLIC_VOICE, PUBLIC_NAME);
        const isGet = id === "heygen#voices/get";
        const { result, seen } = await started(
            id,
            gatedInput(id, PUBLIC_VOICE),
            isGet ? [read] : [read, SPOKEN],
        );
        // never the public list: one read of this id, then the call
        assertEquals(
            seen.map((request) => `${request.method} ${request.url}`),
            isGet
                ? [`GET ${VOICES}/${PUBLIC_VOICE}`]
                : [`GET ${VOICES}/${PUBLIC_VOICE}`, `POST ${bundleUrl(id)}`],
            id,
        );
        assertEquals(seen[0].body, undefined, id);
        assert(result.kind === "COMPLETED", id);
        assertEquals(result.httpStatus, 200, id);
        // unwrapped as any answer is: the voice read itself for voices/get
        assertEquals(
            result.output,
            ((isGet ? read : SPOKEN).body as { data: Json }).data,
            id,
        );
    }
});

Deno.test("heygen voice gate: another workspace's clone is a 404 voice_not_found, before the call", async () => {
    // CLONE exists upstream, and the key could use it: nobody here owns
    // it, so it answers not-found and is never sent. A clone is known by
    // the upstream name only Monid writes: this connector's
    // `monid-<run id>`, and v1's run id (a ULID) or `monid-voice`. The
    // body is the gate's own, not HeyGen's (design D3).
    for (
        const name of [
            "monid-run-0002",
            "01JF8ZQ4X5Y6W7V8T9S0R1Q2P3",
            "monid-voice",
        ]
    ) {
        for (const id of GATED) {
            const { engine, seen } = fake([voiceRead(CLONE, name)]);
            const loaded = await engine.load(await testSealedUnit(id));
            const result = await loaded.run(gatedInput(id, CLONE));
            assertEquals(
                seen.map((request) => `${request.method} ${request.url}`),
                [`GET ${VOICES}/${CLONE}`],
                `${id} ${name}`,
            );
            assertEquals(result.httpStatus, 404, `${id} ${name}`);
            assertEquals(result.isProviderError, true, `${id} ${name}`);
            assertEquals(
                result.usage,
                { credits: {}, evidence: {} },
                `${id} ${name}`,
            );
            assertEquals(result.output, NOT_FOUND, `${id} ${name}`);
        }
    }
});

Deno.test("heygen voice gate: only the exact marks are a clone; near twins are public names", async () => {
    for (
        const name of [
            "Monid - Narrator",
            "monid",
            "Simonid-x",
            // a ULID's shape, but lowercase, one short, one long, or with
            // a letter Crockford base32 leaves out
            "01jf8zq4x5y6w7v8t9s0r1q2p3",
            "01JF8ZQ4X5Y6W7V8T9S0R1Q2P",
            "01JF8ZQ4X5Y6W7V8T9S0R1Q2P3A",
            "01JF8ZQ4X5Y6W7V8T9S0R1Q2PU",
        ]
    ) {
        const { result, seen } = await started(
            "heygen#text-to-speech",
            gatedInput("heygen#text-to-speech", PUBLIC_VOICE),
            [voiceRead(PUBLIC_VOICE, name), SPOKEN],
        );
        assertEquals(seen.length, 2, name);
        assertEquals(
            result.kind === "COMPLETED" && result.httpStatus,
            200,
            name,
        );
    }
});

Deno.test("heygen voice gate: a read without a name is refused, never passed as public", async () => {
    // HeyGen's contract makes `name` a required string. The verdict rests
    // on it, so a 2xx read that lacks one is refused as a clone is: the
    // call that would bill is never sent.
    const read = { voice_id: CLONE, mode: "instant", status: "ACTIVE" };
    for (
        const [what, voice] of [
            ["absent", read],
            ["null", { ...read, name: null }],
            ["empty", { ...read, name: "" }],
            ["not a string", { ...read, name: 7 }],
        ] as const
    ) {
        for (const id of GATED) {
            const { engine, seen } = fake([
                { status: 200, body: { data: voice } },
            ]);
            const loaded = await engine.load(await testSealedUnit(id));
            const result = await loaded.run(gatedInput(id, CLONE));
            assertEquals(
                seen.map((request) => `${request.method} ${request.url}`),
                [`GET ${VOICES}/${CLONE}`],
                `${id} ${what}`,
            );
            assertEquals(result.httpStatus, 404, `${id} ${what}`);
            assertEquals(
                result.usage,
                { credits: {}, evidence: {} },
                `${id} ${what}`,
            );
            assertEquals(result.output, NOT_FOUND, `${id} ${what}`);
        }
    }
});

Deno.test("heygen voice gate: an id HeyGen does not have is HeyGen's own 404, relayed", async () => {
    // HeyGen's answer for an unknown voice id, recorded 2026-12-02 (the
    // request id zeroed)
    const missing = {
        error: {
            code: "voice_not_found",
            doc_url:
                "https://developers.heygen.com/docs/error-codes#voice-not-found",
            message: "Voice not found",
            request_id: "00000000000000000000000000000000",
        },
    };
    for (const id of GATED) {
        const { engine, seen } = fake([{ status: 404, body: missing }]);
        const loaded = await engine.load(await testSealedUnit(id));
        const result = await loaded.run(gatedInput(id, PUBLIC_VOICE));
        assertEquals(seen.length, 1, id);
        assertEquals(result.httpStatus, 404, id);
        assertEquals(result.output, missing, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
    }
});

Deno.test("heygen voice gate: the id that is checked is the id that is sent", async () => {
    // A speech POST names its voice in the body. A stray path parameter
    // naming a public voice must not be the one the gate looks up while
    // another workspace's clone goes out in the body.
    for (const id of SPEECH) {
        const { engine, seen } = fake([voiceRead(CLONE, "monid-run-0002")]);
        const loaded = await engine.load(await testSealedUnit(id));
        const result = await loaded.run({
            ...gatedInput(id, CLONE),
            pathParams: { voice_id: PUBLIC_VOICE },
        });
        assertEquals(result.httpStatus, 404, id);
        assertEquals(seen.length, 1, id);
        assertEquals(seen[0].url, `${VOICES}/${CLONE}`, id);
    }
});

Deno.test("heygen voice gate: a failed voice read is relayed, never a verdict", async () => {
    const busy = {
        error: { code: "rate_limit_exceeded", message: "Slow down." },
    };
    for (const id of GATED) {
        const { engine, seen } = fake([{ status: 429, body: busy }]);
        const loaded = await engine.load(await testSealedUnit(id));
        const result = await loaded.run(gatedInput(id, PUBLIC_VOICE));
        assertEquals(seen.length, 1, id);
        assertEquals(result.httpStatus, 429, id);
        assertEquals(result.output, busy, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
    }
});

/** The compiled request url of a doc without path parameters. */
function bundleUrl(id: string): string {
    return id === "heygen#text-to-speech"
        ? `${BASE}/v3/models/audio/tts`
        : `${BASE}/v3/models/audio/sts`;
}
