import { assertEquals, assertNotEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { pollReel, submitReel } from "./endpoint.ts";

/**
 * Reels: submit, poll, settle on the reel's own credit meter, the
 * idempotent resubmit, and the schema gate.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const ID = "json2video#v2/reels";
const BODY = { idea: "Why octopuses are smarter than we think" };

const run = async (body: RunInput["body"], fixture: string) =>
    await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });

const rejects = async (body: RunInput["body"]) =>
    await assertRejects(
        async () => await estimateEndpoint(await testSealedUnit(ID), { body }),
        Error,
        "INVALID_INPUT",
        JSON.stringify(body),
    );

Deno.test("json2video#reels: submit, poll, and settle the reel's charge", async () => {
    const result = await run(BODY, "synthetic-reel-done");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 100 });
    // the caller gets the reel, not the {success, reel} envelope
    const reel = result.output as Record<string, Json>;
    assertEquals(reel.status, "done");
    assertEquals(
        (reel.video as Record<string, Json>).url,
        "https://assets.json2video.com/clients/synthetic/renders/2026-12-23-00001.mp4",
    );
});

Deno.test("json2video#reels: live recording, a 15-second reel settles at 100 credits", async () => {
    const result = await run(
        {
            idea: "Three surprising facts about octopuses",
            length: 15,
            language: "en",
        },
        "live-reel-done",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 100 });
    const reel = result.output as Record<string, Json>;
    assertEquals(reel.id, "r_hj7nkjjbacls");
    assertEquals(reel.status, "done");
    assertEquals(reel.credits, { charged: 100, refunded: 0 });
});

Deno.test("json2video#reels: the estimate is one photo reel at 100 credits", async () => {
    const estimate = await estimateEndpoint(await testSealedUnit(ID), {
        body: BODY,
    });
    assertEquals(estimate.credits, { default: 100 });
});

Deno.test("json2video#reels: a failed reel is a 500 with the reel, and bills nothing", async () => {
    const result = await run(BODY, "synthetic-reel-error");
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const reel = result.output as Record<string, Json>;
    assertEquals((reel.error as Record<string, Json>).code, "content_refused");
});

Deno.test("json2video#reels: a refusal of the operator's account is neutral and nothing is polled", async () => {
    const result = await run(BODY, "synthetic-reel-refused");
    assertEquals(result.httpStatus, 402);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    // the operator's balance is not the caller's business
    assertEquals(result.output, {
        error: "provider_unavailable",
        message: "The video provider is temporarily unavailable. Try " +
            "again later.",
        retryable: true,
    });
});

Deno.test("json2video#reels: an unanswered submit is sent again, then followed", async () => {
    const result = await run(
        { script: ["An octopus has nine brains.", "One in each arm."] },
        "synthetic-reel-submit-retry",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: 100 });
});

Deno.test("json2video#reels: the schema gate", async () => {
    // motion reels and the account's own things are not offered
    await rejects({ ...BODY, type: "motion" });
    await rejects({ ...BODY, webhook: "https://example.com/hook" });
    await rejects({ ...BODY, save_as_template: true });
    await rejects({ ...BODY, brand: true });
    await rejects({ ...BODY, until: "script" });
    // bounds the API states
    await rejects({ ...BODY, length: 91 });
    await rejects({ ...BODY, photos: ["http://example.com/a.jpg"] });
    await rejects({ ...BODY, subtitle_settings: { "font-size": 200 } });
    // exactly one narration source
    await rejects({});
    await rejects({ length: 30 });
    await rejects({ ...BODY, script: "Said word for word." });
});

Deno.test("json2video#reels: the idempotency key keeps the whole run id", async () => {
    const keyFor = async (runId: string, stage?: "submit") => {
        const sent: Record<string, Json>[] = [];
        const utils = {
            request: (overrides: { body: Record<string, Json> }) => {
                sent.push(overrides.body);
                return Promise.resolve({
                    status: 202,
                    body: { success: true, reel: { id: "r_1" } },
                });
            },
            json: {
                optionalGet: (value: Record<string, Json>, path: string) =>
                    path === "$.reel.id"
                        ? (value.reel as Record<string, Json>).id
                        : undefined,
            },
        };
        const data = {
            input: { body: BODY },
            run: { runId },
            lifecycle: { state: { stage } },
        };
        const ctx = { data, utils, logger: { warn: () => {} } };
        if (stage === "submit") {
            await pollReel(ctx as unknown as Parameters<typeof pollReel>[0]);
        } else {
            await submitReel(
                ctx as unknown as Parameters<typeof submitReel>[0],
            );
        }
        assertEquals(sent.length, 1);
        assertEquals(sent[0].idea, BODY.idea);
        return sent[0].client_request_id as string;
    };
    // a run id that fits is the key as it is
    const uuid = "6ea118a6-294e-4f88-827b-4a764eb97eda";
    assertEquals(await keyFor(uuid), uuid);
    // two long ids with the same first 64 characters get different keys
    const a = await keyFor("x".repeat(64) + "-a");
    const b = await keyFor("x".repeat(64) + "-b");
    assertEquals(a.length, 64);
    assertEquals(b.length, 64);
    assertNotEquals(a, b);
    // the resubmit from the poll uses the same key
    assertEquals(await keyFor("x".repeat(64) + "-a", "submit"), a);
});
