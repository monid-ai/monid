import { assert, assertEquals } from "@std/assert";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { OWNED, PROFILE, rejects } from "../../../test-data.ts";

const ID = "upload-post#list-profiles";

Deno.test("upload-post list-profiles: served from the ownership window, no upstream call", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {},
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, [{ profile: PROFILE, name: "Acme" }]);
});

// No schema gate: the endpoint takes no input.

// No provider-error case: the list is served from the ownership window and
// never calls Upload-Post.

Deno.test({
    name: `${ID} live (gated on UPLOAD_POST_API_KEY): no upstream call`,
    ignore: liveSkip("upload-post"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {},
            mode: "live",
            resources: OWNED,
        });
        assertEquals(result.isProviderError, false);
        assert(Array.isArray(result.output));
    },
});
