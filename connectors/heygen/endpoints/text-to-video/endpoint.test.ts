import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * Text-to-video, and the clip card it shares with image-to-video: the
 * run protocol (submit, poll, settle), the short and long rate lines, and
 * this mode's own schema gate.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "heygen#v1/video/heygen-video-1-t2v";
const VIDEO_ID = "5ce1e0de000000000000000000000001";
const BODY = {
    prompt: "a harbour at dawn, gulls, no music",
    resolution: "480p",
};

const run = async (body: RunInput["body"], fixture: string) =>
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
        JSON.stringify(body),
    );

Deno.test("heygen#t2v: submit, poll, and settle HeyGen's resolved seconds", async () => {
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-video-completed.json`,
    );
    const result = await run(BODY, "synthetic-video-completed");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 5 seconds x $0.02
    assertEquals(result.usage, {
        credits: { default: 0.1 },
        evidence: { "480p_second": 5 },
    });
    // the caller gets the job itself, not HeyGen's envelope
    assertEquals(
        result.output,
        (fixture.calls[2].res.body as Record<string, Json>).data,
    );
});

Deno.test("heygen#t2v: past 15 seconds a clip bills at the same per-second rate", async () => {
    const result = await run(
        { ...BODY, resolution: "768p", duration: 16 },
        "synthetic-video-long",
    );
    // 16 seconds x $0.035: HeyGen has had no long-clip rate since
    // 2026-12-02
    assertEquals(result.usage, {
        credits: { default: 0.56 },
        evidence: { "768p_second": 16 },
    });
});

Deno.test("heygen#t2v: the estimate holds the requested length on the right line", async () => {
    // the omitted duration is HeyGen's default, materialized
    assertEquals(await estimate(BODY), { "480p_second": 5 });
    assertEquals(await estimate({ ...BODY, duration: 15 }), {
        "480p_second": 15,
    });
    assertEquals(await estimate({ ...BODY, duration: 16 }), {
        "480p_second": 16,
    });
    // auto can resolve up to the ceiling
    assertEquals(
        await estimate({ ...BODY, resolution: "2k", duration: "auto" }),
        { "2k_second": 30 },
    );
});

Deno.test("heygen#t2v: a failed job is a 500 with the job, and bills nothing", async () => {
    const result = await run(BODY, "synthetic-video-failed");
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).failure_code,
        "generation_failed",
    );
});

Deno.test("heygen#t2v: a refused submit is provider data and nothing is polled", async () => {
    const result = await run(
        { ...BODY, resolution: "1080p", aspect_ratio: "21:9" },
        "synthetic-video-submit-rejected",
    );
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        ((result.output as Record<string, Json>).error as Record<string, Json>)
            .code,
        "invalid_parameter",
    );
});

Deno.test("heygen#t2v: a failed read, or a status it does not know, keeps polling", async () => {
    const unit = await testSealedUnit(ID);
    const origin = new URL(unit.doc.request.url).origin;
    const read = (status: number, body: Json) => ({
        req: { method: "GET", url: `${origin}/v3/models/videos/${VIDEO_ID}` },
        res: { status, body },
    });
    const result = await runEndpoint({
        unit,
        input: { body: BODY },
        mode: "replay",
        fixture: {
            name: "transient-reads",
            description:
                "the job read answers 503, then 429, then a status HeyGen " +
                "does not document, before the job completes: none of " +
                "those says anything about the job, which HeyGen runs to " +
                "completion once submitted",
            calls: [
                {
                    req: { method: "POST", url: unit.doc.request.url },
                    res: {
                        status: 202,
                        body: { data: { video_id: VIDEO_ID } },
                    },
                },
                read(503, { error: { code: "service_unavailable" } }),
                read(429, { error: { code: "rate_limit_exceeded" } }),
                read(200, { data: { video_id: VIDEO_ID, status: "queued" } }),
                read(200, {
                    data: {
                        video_id: VIDEO_ID,
                        status: "completed",
                        duration: 8,
                    },
                }),
            ],
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, { "480p_second": 8 });
});

Deno.test("heygen#t2v: a rate-limited read waits out HeyGen's Retry-After before the next poll", async () => {
    const unit = await testSealedUnit(ID);
    const origin = new URL(unit.doc.request.url).origin;
    const read = (
        status: number,
        body: Json,
        headers?: Record<string, string>,
    ) => ({
        req: { method: "GET", url: `${origin}/v3/models/videos/${VIDEO_ID}` },
        res: { status, body, ...(headers ? { headers } : {}) },
    });
    const limited = { error: { code: "rate_limit_exceeded" } };
    // [the read's answer, the wait before the next poll]
    const reads: [ReturnType<typeof read>, number][] = [
        // the stated cooldown, in seconds
        [read(429, limited, { "retry-after": "45" }), 45_000],
        // never longer than two minutes, never shorter than one second
        [read(429, limited, { "retry-after": "600" }), 120_000],
        [read(429, limited, { "retry-after": "0.2" }), 1_000],
        // a fraction of a second is still a whole number of milliseconds
        [read(429, limited, { "retry-after": "1.2345" }), 1_235],
        // a 429 that states none, or states nonsense, backs off anyway
        [read(429, limited), 30_000],
        [read(429, limited, { "retry-after": "soon" }), 30_000],
        [read(429, limited, { "retry-after": "-5" }), 30_000],
        // a failed read that states a wait is believed too
        [read(503, {}, { "retry-after": "20" }), 20_000],
        // and one that states none keeps the doc's cadence
        [read(503, {}), 10_000],
        [
            read(200, { data: { video_id: VIDEO_ID, status: "processing" } }),
            10_000,
        ],
    ];
    const input = { body: BODY };
    const loaded = await loadEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: {
            name: "rate-limited-reads",
            description:
                "the job read is rate limited with and without a usable " +
                "Retry-After, then fails, before the job completes: each " +
                "answer sets how long the next poll waits",
            calls: [
                {
                    req: { method: "POST", url: unit.doc.request.url },
                    res: {
                        status: 202,
                        body: { data: { video_id: VIDEO_ID } },
                    },
                },
                ...reads.map(([call]) => call),
                read(200, {
                    data: {
                        video_id: VIDEO_ID,
                        status: "completed",
                        duration: 5,
                    },
                }),
            ],
        },
    });
    let tick = await loaded.start(input);
    assert(tick.kind === "RUNNING");
    assertEquals(tick.pollAfterMs, 10_000);
    for (const [call, wait] of reads) {
        tick = await loaded.poll(input, tick.state);
        assert(tick.kind === "RUNNING", JSON.stringify(call.res));
        assertEquals(tick.pollAfterMs, wait, JSON.stringify(call.res));
        // the job is still the one being followed
        assertEquals(tick.state.externalRunId, VIDEO_ID);
    }
    const done = await loaded.poll(input, tick.state);
    assert(done.kind === "COMPLETED");
    assertEquals(done.usage.evidence, { "480p_second": 5 });
});

Deno.test("heygen#t2v: a completed job reporting no duration bills zero", async () => {
    const unit = await testSealedUnit(ID);
    const origin = new URL(unit.doc.request.url).origin;
    const result = await runEndpoint({
        unit,
        input: { body: BODY },
        mode: "replay",
        fixture: {
            name: "completed-no-duration",
            description:
                "a completed job whose duration is null: the basis is " +
                "unreadable, so nothing is billed",
            calls: [
                {
                    req: { method: "POST", url: unit.doc.request.url },
                    res: {
                        status: 202,
                        body: { data: { video_id: VIDEO_ID } },
                    },
                },
                {
                    req: {
                        method: "GET",
                        url: `${origin}/v3/models/videos/${VIDEO_ID}`,
                    },
                    res: {
                        status: 200,
                        body: {
                            data: {
                                video_id: VIDEO_ID,
                                status: "completed",
                                duration: null,
                            },
                        },
                    },
                },
            ],
        },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: {},
        evidence: { "480p_second": 0 },
    });
});

Deno.test("heygen#t2v: the schema gate, with passing near twins", async () => {
    // the rate selector has no default: missing it is an error, not a guess
    await rejects({ prompt: "a harbour" });
    await rejects({ ...BODY, resolution: "720p" });
    await rejects({ ...BODY, duration: 4 });
    await rejects({ ...BODY, duration: 31 });
    await rejects({ ...BODY, duration: 7.5 });
    // adaptive belongs to reference-to-video
    await rejects({ ...BODY, aspect_ratio: "adaptive" });
    // the constants take their one value only
    await rejects({ ...BODY, mode: "image_to_video" });
    await rejects({ ...BODY, model: "heygen-video-2" });
    // not offered: HeyGen would post the result to a caller-chosen url
    await rejects({ ...BODY, callback_url: "https://example.com/hook" });

    // With a fixture: a submit that cannot be sent is left unanswered and
    // sent again (schema/video.ts), so an accepted input needs a wire to
    // reach, as it does in outbound-dev's batch suite.
    const accepted = await loadFixture(
        `${FIXTURES}synthetic-video-completed.json`,
    );
    const unit = await testSealedUnit(ID);
    for (
        const body of [
            { ...BODY, duration: 5 },
            { ...BODY, duration: 30 },
            { ...BODY, duration: "auto" },
            { ...BODY, aspect_ratio: "9:16", seed: 4294967295 },
            { ...BODY, mode: "text_to_video", model: "heygen-video-1" },
        ]
    ) {
        await assertInputAccepted({
            unit,
            input: { body },
            mode: "replay",
            fixture: accepted,
        });
    }
});

Deno.test({
    name: "heygen#t2v live (gated on HEYGEN_API_KEY)",
    ignore: liveSkip("heygen"),
    fn: async () => {
        // the cheapest clip HeyGen makes: 5 seconds at 480p, $0.10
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
        const job = result.output as Record<string, Json>;
        assertEquals(job.status, "completed");
        assert(typeof job.video_url === "string");
        assert(typeof result.usage.evidence["480p_second"] === "number");
    },
});
