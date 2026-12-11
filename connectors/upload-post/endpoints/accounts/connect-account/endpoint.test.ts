import { assert, assertEquals } from "@std/assert";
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
    NO_USAGE,
    OWNED,
    PROFILE,
    rejects,
    vendorAnswer,
} from "../../../test-data.ts";

const ID = "upload-post#connect-account";

Deno.test("upload-post connect-account: returns the connect link for the account owner", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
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
        unit: await testSealedUnit(ID),
        input: { body: { profile: FOREIGN_PROFILE } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, NO_USAGE);
});

Deno.test(`${ID}: Upload-Post's own error is provider data, free`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { body: { profile: PROFILE } },
        mode: "replay",
        resources: OWNED,
        fixture: vendorAnswer(
            unit,
            "POST",
            "/api/uploadposts/users/generate-jwt",
            404,
            { success: false, message: "Profile not found" },
        ),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, NO_USAGE);
});

Deno.test(`${ID}: the schema gate, with a passing near twin`, async () => {
    await rejects(ID, { body: { profile: PROFILE, platforms: ["myspace"] } });
    await rejects(ID, { body: { profile: PROFILE, language: "xx" } });
    for (const platform of ["pinterest", "reddit", "bluesky"]) {
        await assertInputAccepted({
            unit: await testSealedUnit(ID),
            input: { body: { profile: PROFILE, platforms: [platform] } },
            mode: "replay",
            resources: OWNED,
        });
    }
});

Deno.test({
    name:
        `${ID} live (gated on UPLOAD_POST_API_KEY): a profile it does not hold`,
    ignore: liveSkip("upload-post"),
    fn: async () => {
        // owned in the window, absent upstream: Upload-Post's refusal as data
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { profile: "monid-live-absent" } },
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
        assert(typeof asRecord(result.output).message === "string");
    },
});
