import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, OwnedResource } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    loadResource,
    runEndpoint,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";

/**
 * Chains are SYNTHETIC, shaped on Upload-Post's public docs. Ownership is the
 * fixture's story: `resources` seeds the reader, and a refusal with NO
 * fixture proves the fn made no upstream call at all.
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const fixture = (name: string) => loadFixture(`${HERE}fixtures/${name}.json`);

const PROFILE = "monid-run-1";
const FOREIGN_PROFILE = "monid-run-other";
const REQUEST = "7b2c2f5e-1234-4a6f-9f1d-a1b2c3d4e5f6";
const JOB = "b1b2c3d4e5f67890a1b2c3d4e5f67890";

const OWNED: OwnedResource[] = [{
    resource: "upload-post/profile",
    externalId: PROFILE,
    data: { name: "Acme" },
}];

const asRecord = (value: Json) => value as Record<string, Json>;

Deno.test("upload-post create-profile: seeds the profile under the caller's name", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#create-profile"),
        input: { body: { name: "Acme" } },
        mode: "replay",
        fixture: await fixture("synthetic-create-profile"),
    });
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage.credits, {});
    const seed = result.resources?.provisions?.[0];
    assert(seed !== undefined, "expected a provision seed");
    assertEquals(seed.resource, "upload-post/profile");
    assertEquals(seed.externalId, PROFILE);
    assertEquals(seed.identifier, "Acme");
    assertEquals(seed.data, { name: "Acme" });
    const out = asRecord(result.output);
    assertEquals(out.profile, PROFILE);
    assertEquals(out.name, "Acme");
});

Deno.test("upload-post create-profile: a plan-limit refusal provisions nothing and leaks no account email", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#create-profile"),
        input: { body: { name: "Acme" } },
        mode: "replay",
        fixture: await fixture("synthetic-create-profile-limit"),
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.resources?.provisions ?? [], []);
    assertEquals(JSON.stringify(result.output).includes("pool@"), false);
});

Deno.test("upload-post list-profiles: served from the ownership window, no upstream call", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#list-profiles"),
        input: {},
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, [{ profile: PROFILE, name: "Acme" }]);
});

Deno.test("upload-post connect-account: returns the connect link for the account owner", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#connect-account"),
        input: { body: { profile: PROFILE, platforms: ["tiktok", "x"] } },
        mode: "replay",
        fixture: await fixture("synthetic-connect-account"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    const out = asRecord(result.output);
    assertEquals(
        out.url,
        "https://app.upload-post.com/connect?token=eyJhbGciOi.synthetic.token",
    );
    assertEquals(out.validFor, "48h");
});

Deno.test("upload-post connect-account: a foreign profile is the uniform pre-gate 404", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#connect-account"),
        input: { body: { profile: FOREIGN_PROFILE } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage.credits, {});
});

Deno.test("upload-post list-accounts: connected accounts only, with reauth flags", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#list-accounts"),
        input: { body: { profile: PROFILE } },
        mode: "replay",
        fixture: await fixture("synthetic-list-accounts"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        profile: PROFILE,
        accounts: [
            {
                platform: "tiktok",
                handle: "acme",
                displayName: "Acme",
                reauthRequired: false,
            },
            {
                platform: "instagram",
                handle: "acme.ig",
                displayName: "Acme IG",
                reauthRequired: true,
            },
        ],
    });
});

Deno.test("upload-post create-post: a text post is accepted and bills one post", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#create-post"),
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
    assertEquals(result.usage.credits, { default: 0.01 });
    const out = asRecord(result.output);
    assertEquals(out.status, "accepted");
    assertEquals(out.requestId, REQUEST);
    assertEquals(out.jobId, null);
});

Deno.test("upload-post create-post: a scheduled video answers with its jobId", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#create-post"),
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
        unit: await testSealedUnit("upload-post#create-post"),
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
    assertEquals(result.usage.credits, {});
});

for (const key of ["profile", "profile_username", "username"]) {
    Deno.test(`upload-post create-post: options.${key} is refused before any call`, async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("upload-post#create-post"),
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
        assertEquals(result.usage.credits, {});
    });
}

Deno.test("upload-post create-post: video and photos together are refused before any call", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#create-post"),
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
    assertEquals(result.usage.credits, {});
});

Deno.test("upload-post create-post: a foreign profile is the pre-gate 404 and bills nothing", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#create-post"),
        input: {
            body: { profile: FOREIGN_PROFILE, platforms: ["x"], text: "hi" },
        },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage.credits, {});
});

Deno.test("upload-post get-status: per-network results, no pooled fields", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#get-status"),
        input: { body: { profile: PROFILE, requestId: REQUEST } },
        mode: "replay",
        fixture: await fixture("synthetic-get-status"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    const out = asRecord(result.output);
    assertEquals(out.status, "completed");
    assertEquals(out.results, [
        {
            platform: "x",
            status: null,
            success: true,
            skipped: false,
            postUrl: "https://x.com/acme/status/1850",
            error: null,
            errorCode: null,
        },
        {
            platform: "linkedin",
            status: "skipped",
            success: false,
            skipped: true,
            postUrl: null,
            error: "Profile has no linkedin account configured",
            errorCode: "profile_platform_not_configured",
        },
    ]);
    assertEquals(JSON.stringify(result.output).includes("pool@"), false);
    assertEquals(JSON.stringify(result.output).includes("external_id"), false);
});

Deno.test("upload-post get-status: a post tagged for another profile answers 404", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#get-status"),
        input: { body: { profile: PROFILE, requestId: REQUEST } },
        mode: "replay",
        fixture: await fixture("synthetic-get-status-foreign"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
});

Deno.test("upload-post get-status: exactly one of requestId or jobId", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#get-status"),
        input: { body: { profile: PROFILE } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 400);
});

Deno.test("upload-post cancel-post: cancels a job on the gated profile", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#cancel-post"),
        input: { body: { profile: PROFILE, jobId: JOB } },
        mode: "replay",
        fixture: await fixture("synthetic-cancel-post"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        profile: PROFILE,
        jobId: JOB,
        status: "cancelled",
    });
});

Deno.test("upload-post cancel-post: a job on another profile is refused before the DELETE", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#cancel-post"),
        input: { body: { profile: PROFILE, jobId: JOB } },
        mode: "replay",
        fixture: await fixture("synthetic-cancel-post-foreign"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
});

Deno.test("upload-post release-profile: a local ack that marks the release", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("upload-post#release-profile"),
        input: { body: { profile: PROFILE } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.resources?.releases?.[0]?.externalId, PROFILE);
});

Deno.test("upload-post resource: release deletes the profile", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("upload-post/profile"),
        mode: "replay",
        fixture: await fixture("synthetic-profile-release"),
    });
    assertEquals(await resource.release(OWNED[0]), { released: true });
});

Deno.test("upload-post resource: verify on a deleted profile is inactive", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("upload-post/profile"),
        mode: "replay",
        fixture: await fixture("synthetic-profile-verify-gone"),
    });
    assertEquals(await resource.verify(OWNED[0]), {
        active: false,
        inactiveReason: "http_404",
    });
});

Deno.test({
    name: "upload-post live: an unknown status id is not found",
    ignore: liveSkip("upload-post"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("upload-post#get-status"),
            input: {
                body: { profile: PROFILE, requestId: "monid-live-probe" },
            },
            mode: "live",
            resources: OWNED,
        });
        assertEquals(result.httpStatus, 404);
    },
});
