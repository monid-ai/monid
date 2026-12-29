import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { submitMovie } from "./endpoint.ts";

/**
 * Render: submit, poll, settle on the movie's consumed_credits, the
 * duration estimate, and the schema gate.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "json2video#v2/movies";
const BODY = {
    resolution: "full-hd",
    scenes: [
        {
            duration: 6,
            elements: [{ type: "text", text: "Hello", style: "001" }],
        },
        {
            duration: 6.5,
            elements: [{
                type: "image",
                src: "https://example.com/photo.jpg",
            }],
        },
    ],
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

Deno.test("json2video#render: submit, poll, and settle the movie's charge", async () => {
    const result = await run(BODY, "synthetic-movie-done");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    // 12.34 s rounds to 12.3, billed as 13 seconds; the claim agrees
    assertEquals(result.usage, {
        credits: { default: 13 },
        evidence: { SECOND: 13 },
    });
    const movie = result.output as Record<string, Json>;
    assertEquals(movie.status, "done");
    assertEquals(movie.project, "JkGxEoPRF9EgRb32");
});

Deno.test("json2video#render: live recording, a 5-second render settles at 5 credits", async () => {
    const result = await run(
        {
            resolution: "sd",
            scenes: [{
                duration: 5,
                "background-color": "#1e3a8a",
                elements: [{
                    type: "text",
                    text: "Hello from Monid",
                    duration: 5,
                }],
            }],
        },
        "live-movie-done",
    );
    // the live submit answers 200, not 202
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 5 },
        evidence: { SECOND: 5 },
    });
    const movie = result.output as Record<string, Json>;
    assertEquals(movie.project, "YCkplNcz0DiofVST");
    // the operator's balance never reaches the caller
    assertEquals("remaining_quota" in movie, false);
});

Deno.test("json2video#render: AI generation in the movie is in the claim", async () => {
    const result = await run(BODY, "synthetic-movie-ai");
    assertEquals(result.httpStatus, 200);
    // 5 (image) + 10 (render): the vendor's claim wins over 10 seconds
    assertEquals(result.usage.credits, { default: 15 });
    assertEquals(result.usage.evidence, { SECOND: 10 });
});

Deno.test("json2video#render: a failed render is a 500 with the movie, and bills nothing", async () => {
    const result = await run(BODY, "synthetic-movie-error");
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).message,
        "Source file not found: https://example.com/missing.mp4",
    );
});

Deno.test("json2video#render: an invalid movie is a 400, and nothing is polled", async () => {
    const result = await run(BODY, "synthetic-movie-invalid");
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("json2video#render: a refusal of the operator's plan is neutral", async () => {
    const result = await run(BODY, "synthetic-movie-plan-refused");
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the operator's plan is not the caller's business
    assertEquals(result.output, {
        error: "provider_unavailable",
        message: "The video provider is temporarily unavailable. Try " +
            "again later.",
        retryable: true,
    });
});

Deno.test("json2video#render: the operator's saved keys and media library stay out of reach", async () => {
    const sent: Json[] = [];
    const utils = {
        request: (overrides: { body: Json }) => {
            sent.push(overrides.body);
            return Promise.resolve({
                status: 200,
                body: { success: true, project: "p1" },
            });
        },
        json: {
            optionalGet: (value: Record<string, Json>, path: string) =>
                path === "$.project" ? value.project : undefined,
        },
    };
    const outcome = await submitMovie(
        {
            data: {
                input: {
                    body: {
                        elements: [{ type: "voice", text: "Intro" }],
                        scenes: [{
                            elements: [
                                {
                                    type: "voice",
                                    text: "Hello",
                                    connection: "my-elevenlabs",
                                },
                                {
                                    type: "image",
                                    prompt: "a cat",
                                    connection: "my-fal",
                                },
                                {
                                    type: "text",
                                    text: "Hi",
                                    "save-to-media": true,
                                },
                            ],
                        }],
                    },
                },
            },
            utils,
            logger: { warn: () => {} },
        } as unknown as Parameters<typeof submitMovie>[0],
    );
    assertEquals(outcome, {
        kind: "RUNNING",
        state: { externalRunId: "p1" },
    });
    assertEquals(sent, [{
        elements: [{ type: "voice", text: "Intro", connection: "none" }],
        scenes: [{
            elements: [
                { type: "voice", text: "Hello", connection: "none" },
                { type: "image", prompt: "a cat", connection: "none" },
                { type: "text", text: "Hi" },
            ],
        }],
    }]);
});

Deno.test("json2video#render: the estimate sums stated scene durations", async () => {
    assertEquals(await estimate(BODY), { SECOND: 13 });
    // a scene sized by its content holds the 30-minute ceiling
    assertEquals(
        await estimate({
            scenes: [{ duration: -1, elements: [] }, { duration: 5 }],
        }),
        { SECOND: 1800 },
    );
    assertEquals(
        await estimate({ scenes: [{ elements: [] }] }),
        { SECOND: 1800 },
    );
    // an iterated scene repeats an unknown number of times
    assertEquals(
        await estimate({ scenes: [{ duration: 5, iterate: "rows" }] }),
        { SECOND: 1800 },
    );
    // no scenes: the movie-level elements are the movie
    assertEquals(
        await estimate({
            elements: [{ type: "video", src: "https://x.io/a" }],
        }),
        { SECOND: 1800 },
    );
});

Deno.test("json2video#render: the schema gate", async () => {
    // the account's templates and delivery destinations are not offered
    await rejects({ template: "abc123" });
    await rejects({ ...BODY, exports: [{ destinations: [] }] });
    // an element names its type
    await rejects({ scenes: [{ elements: [{ text: "no type" }] }] });
    await rejects({ ...BODY, resolution: "8k" });
});
