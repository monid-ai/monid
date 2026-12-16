import { assertEquals } from "@std/assert";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { NO_USAGE, OWNED, PROFILE, rejects } from "../../../test-data.ts";

const ID = "upload-post#release-profile";

Deno.test("upload-post release-profile: a local ack that marks the release", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { profile: PROFILE } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.resources?.releases?.[0]?.externalId, PROFILE);
});

Deno.test(`${ID}: the schema gate, with a passing near twin`, async () => {
    await rejects(ID, { body: {} });
    await rejects(ID, { body: { profile: "not a profile!" } });
    await assertInputAccepted({
        unit: await testSealedUnit(ID),
        input: { body: { profile: PROFILE } },
        mode: "replay",
        resources: OWNED,
    });
});

// No provider-error case: the endpoint only marks the release; the
// resource's release hook makes the DELETE (provider.test.ts).

Deno.test({
    name: `${ID} live (gated on UPLOAD_POST_API_KEY): a local ack`,
    ignore: liveSkip("upload-post"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { profile: PROFILE } },
            mode: "live",
            resources: OWNED,
        });
        assertEquals(result.httpStatus, 202);
        assertEquals(result.usage, NO_USAGE);
    },
});
