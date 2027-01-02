import { assertEquals } from "@std/assert";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    fixture,
    JOB,
    NO_USAGE,
    OWNED,
    PROFILE,
    rejects,
    vendorAnswer,
} from "../../../test-data.ts";

const ID = "upload-post#cancel-post";

Deno.test("upload-post cancel-post: cancels a job on the gated profile", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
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
        unit: await testSealedUnit(ID),
        input: { body: { profile: PROFILE, jobId: JOB } },
        mode: "replay",
        fixture: await fixture("synthetic-cancel-post-foreign"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
});

Deno.test(`${ID}: Upload-Post's own 404 is provider data, free`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { body: { profile: PROFILE, jobId: JOB } },
        mode: "replay",
        resources: OWNED,
        fixture: vendorAnswer(
            unit,
            "GET",
            `/api/uploadposts/schedule/${JOB}`,
            404,
            { success: false, message: "Job not found" },
        ),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, NO_USAGE);
});

Deno.test(`${ID}: the schema gate, with a passing near twin`, async () => {
    await rejects(ID, { body: { profile: PROFILE } });
    await rejects(ID, { body: { profile: PROFILE, jobId: "" } });
    await assertInputAccepted({
        unit: await testSealedUnit(ID),
        input: { body: { profile: PROFILE, jobId: JOB } },
        mode: "replay",
        resources: OWNED,
    });
});

Deno.test({
    name: `${ID} live (gated on UPLOAD_POST_API_KEY): an unknown job`,
    ignore: liveSkip("upload-post"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { profile: PROFILE, jobId: "monid-live-probe" } },
            mode: "live",
            resources: OWNED,
        });
        assertEquals(
            result.isProviderError,
            true,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, NO_USAGE);
    },
});
