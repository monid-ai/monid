import type { Json } from "@shared/core";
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
    JOB,
    NO_USAGE,
    OWNED,
    PROFILE,
    rejects,
    REQUEST,
    vendorAnswer,
} from "../../../test-data.ts";

const ID = "upload-post#get-status";

Deno.test("upload-post get-status: per-network results, no pooled fields", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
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
            errorCode: "profile_platform_mapping_invalid",
        },
    ]);
    assertEquals(JSON.stringify(result.output).includes("pool@"), false);
    assertEquals(JSON.stringify(result.output).includes("external_id"), false);
});

Deno.test("upload-post get-status: a post tagged for another profile answers 404", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { profile: PROFILE, requestId: REQUEST } },
        mode: "replay",
        fixture: await fixture("synthetic-get-status-foreign"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
});

Deno.test("upload-post get-status: exactly one of requestId or jobId", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { profile: PROFILE } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 400);
});

Deno.test({
    name: "upload-post live: an unknown status id is not found",
    ignore: liveSkip("upload-post"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: { profile: PROFILE, requestId: "monid-live-probe" },
            },
            mode: "live",
            resources: OWNED,
        });
        assertEquals(result.httpStatus, 404);
    },
});

Deno.test(`${ID}: Upload-Post's own error is provider data, free`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { body: { profile: PROFILE, jobId: JOB } },
        mode: "replay",
        resources: OWNED,
        fixture: vendorAnswer(
            unit,
            "GET",
            `/api/uploadposts/status?job_id=${JOB}`,
            500,
            { success: false, message: "Internal error" },
        ),
    });
    assertEquals(result.httpStatus, 500);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, NO_USAGE);
});

Deno.test(`${ID}: the schema gate, with passing near twins`, async () => {
    await rejects(ID, { body: { profile: "not a profile!", jobId: JOB } });
    await rejects(ID, { body: { profile: PROFILE, jobId: "" } });
    await rejects(ID, { body: { profile: PROFILE, job_id: JOB } });
    const unit = await testSealedUnit(ID);
    for (
        const body of [
            { profile: PROFILE, requestId: REQUEST },
            { profile: PROFILE, jobId: JOB },
        ] as Record<string, Json>[]
    ) {
        await assertInputAccepted({
            unit,
            input: { body },
            mode: "replay",
            resources: OWNED,
        });
    }
});
