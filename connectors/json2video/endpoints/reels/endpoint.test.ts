import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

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
