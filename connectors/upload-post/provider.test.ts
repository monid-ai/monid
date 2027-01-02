import { assertEquals } from "@std/assert";
import { loadResource, testResourceUnit } from "@shared/testing";
import { fixture, OWNED } from "./test-data.ts";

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
