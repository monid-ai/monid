import { assertEquals } from "@std/assert";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    fixture,
    NO_USAGE,
    OWNED,
    PROFILE,
    rejects,
    vendorAnswer,
} from "../../../test-data.ts";

const ID = "upload-post#list-accounts";

Deno.test("upload-post list-accounts: connected accounts only, with reauth flags", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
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

Deno.test(`${ID}: Upload-Post's own error is provider data, free`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { body: { profile: PROFILE } },
        mode: "replay",
        resources: OWNED,
        fixture: vendorAnswer(
            unit,
            "GET",
            `/api/uploadposts/users/${PROFILE}`,
            404,
            { success: false, message: "Profile not found" },
        ),
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, NO_USAGE);
});

Deno.test(`${ID}: the schema gate, with a passing near twin`, async () => {
    await rejects(ID, { body: {} });
    await rejects(ID, { body: { profile: PROFILE, email: "x@example.com" } });
    await assertInputAccepted({
        unit: await testSealedUnit(ID),
        input: { body: { profile: PROFILE } },
        mode: "replay",
        resources: OWNED,
    });
});

Deno.test({
    name:
        `${ID} live (gated on UPLOAD_POST_API_KEY): a profile it does not hold`,
    ignore: liveSkip("upload-post"),
    fn: async () => {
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
    },
});
