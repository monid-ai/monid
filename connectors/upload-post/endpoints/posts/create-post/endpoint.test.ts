import { assertEquals } from "@std/assert";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    asRecord,
    fixture,
    FOREIGN_PROFILE,
    JOB,
    NO_USAGE,
    OWNED,
    PROFILE,
    rejects,
    REQUEST,
    vendorAnswer,
} from "../../../test-data.ts";

const ID = "upload-post#create-post";

Deno.test("upload-post create-post: a text post is accepted and bills one post", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                profile: PROFILE,
                platforms: ["x", "linkedin"],
                text: "We just launched!",
            },
        },
        mode: "replay",
        fixture: await fixture("synthetic-create-post-now"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    const out = asRecord(result.output);
    assertEquals(out.status, "accepted");
    assertEquals(out.requestId, REQUEST);
    assertEquals(out.jobId, null);
});

Deno.test("upload-post create-post: a scheduled video answers with its jobId", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                profile: PROFILE,
                platforms: ["tiktok"],
                text: "Launch day",
                video: "https://example.com/launch.mp4",
                scheduledDate: "2026-12-24T10:00:00Z",
                options: { privacy_level: "SELF_ONLY" },
            },
        },
        mode: "replay",
        fixture: await fixture("synthetic-create-post-scheduled-video"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 202);
    const out = asRecord(result.output);
    assertEquals(out.status, "scheduled");
    assertEquals(out.jobId, JOB);
    assertEquals(out.requestId, null);
});

Deno.test("upload-post create-post: options cannot redirect the post to another profile", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                profile: PROFILE,
                platforms: ["x"],
                text: "hi",
                options: { user: FOREIGN_PROFILE },
            },
        },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.usage, NO_USAGE);
});

for (const key of ["profile", "profile_username", "username"]) {
    Deno.test(`upload-post create-post: options.${key} is refused before any call`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    profile: PROFILE,
                    platforms: ["x"],
                    text: "hi",
                    options: { [key]: FOREIGN_PROFILE },
                },
            },
            mode: "replay",
            resources: OWNED,
        });
        assertEquals(result.httpStatus, 400);
        assertEquals(result.usage, NO_USAGE);
    });
}

Deno.test("upload-post create-post: video and photos together are refused before any call", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: {
                profile: PROFILE,
                platforms: ["instagram"],
                text: "hi",
                video: "https://example.com/a.mp4",
                photos: ["https://example.com/a.jpg"],
            },
        },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.usage, NO_USAGE);
});

Deno.test("upload-post create-post: a foreign profile is the pre-gate 404 and bills nothing", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            body: { profile: FOREIGN_PROFILE, platforms: ["x"], text: "hi" },
        },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, NO_USAGE);
});

Deno.test(`${ID}: Upload-Post's refusal is provider data and bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { body: { profile: PROFILE, platforms: ["x"], text: "hi" } },
        mode: "replay",
        resources: OWNED,
        fixture: vendorAnswer(unit, "POST", "/api/upload_text", 400, {
            success: false,
            message: "Profile has no x account configured",
            error_code: "profile_platform_mapping_invalid",
        }),
    });
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, NO_USAGE);
});

Deno.test(`${ID}: the schema gate, with a passing near twin`, async () => {
    await rejects(ID, {
        body: { profile: PROFILE, platforms: [], text: "hi" },
    });
    await rejects(ID, {
        body: { profile: PROFILE, platforms: ["myspace"], text: "hi" },
    });
    await rejects(ID, {
        body: { profile: PROFILE, platforms: ["x"], text: "hi", user: "x" },
    });
    await assertInputAccepted({
        unit: await testSealedUnit(ID),
        input: { body: { profile: PROFILE, platforms: ["x"], text: "hi" } },
        mode: "replay",
        resources: OWNED,
    });
});

Deno.test({
    name:
        `${ID} live (gated on UPLOAD_POST_API_KEY): a profile it does not hold`,
    ignore: liveSkip("upload-post"),
    fn: async () => {
        // nothing can be published: Upload-Post refuses, and nothing is billed
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    profile: "monid-live-absent",
                    platforms: ["bluesky"],
                    text: "Monid live probe",
                    scheduledDate: "2030-01-01T10:00:00Z",
                },
            },
            mode: "live",
            resources: [{
                resource: "upload-post/profile",
                externalId: "monid-live-absent",
                data: { name: "absent" },
            }],
        });
        assertEquals(
            result.isProviderError,
            true,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, NO_USAGE);
    },
});
