import { assert, assertEquals } from "@std/assert";
import {
    assertInputAccepted,
    liveSkip,
    loadResource,
    runEndpoint,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";
import {
    asRecord,
    fixture,
    NO_USAGE,
    PROFILE,
    rejects,
} from "../../../test-data.ts";

const ID = "upload-post#create-profile";

Deno.test("upload-post create-profile: seeds the profile under the caller's name", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body: { name: "Acme" } },
        mode: "replay",
        fixture: await fixture("synthetic-create-profile"),
    });
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage, NO_USAGE);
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
        unit: await testSealedUnit(ID),
        input: { body: { name: "Acme" } },
        mode: "replay",
        fixture: await fixture("synthetic-create-profile-limit"),
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.resources?.provisions ?? [], []);
    assertEquals(JSON.stringify(result.output).includes("pool@"), false);
});

Deno.test(`${ID}: the schema gate, with a passing near twin`, async () => {
    await rejects(ID, { body: {} });
    await rejects(ID, { body: { name: "Acme", username: "someone-else" } });
    await assertInputAccepted({
        unit: await testSealedUnit(ID),
        input: { body: { name: "Acme" } },
        mode: "replay",
        fixture: await fixture("synthetic-create-profile"),
    });
});

Deno.test({
    name: `${ID} live (gated on UPLOAD_POST_API_KEY): creates, then releases`,
    ignore: liveSkip("upload-post"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { body: { name: "Monid live probe" } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const seed = result.resources?.provisions?.[0];
        assert(seed !== undefined, "expected a provision seed");
        assert(typeof asRecord(result.output).profile === "string");
        const resource = await loadResource({
            unit: await testResourceUnit("upload-post/profile"),
            mode: "live",
        });
        assertEquals(
            await resource.release({
                resource: "upload-post/profile",
                externalId: seed.externalId,
                data: seed.data ?? {},
            }),
            { released: true },
        );
    },
});
