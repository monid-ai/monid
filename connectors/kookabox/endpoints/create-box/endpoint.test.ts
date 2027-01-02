import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { liveSkip, runEndpoint, testSealedUnit } from "@shared/testing";
import {
    answer,
    assertInvalid,
    assertProviderError,
    FREE,
    ID,
    run,
} from "../../test-support.ts";

Deno.test("kookabox#create-box: records the box, sleeps by default, hides the account", async () => {
    // the fixture's request body holds sleep_after_seconds: 900
    const result = await run(
        "create-box",
        { body: { name: "demo", resources: { cpu: 0.5, memory_mb: 512 } } },
        "create-box",
        [],
    );
    assertEquals(result.httpStatus, 201);
    assertEquals(result.usage, FREE);
    const seed = result.resources?.provisions?.[0];
    assertEquals(seed?.externalId, ID);
    assertEquals(seed?.identifier, "demo");
    assertEquals(seed?.data, {
        name: "demo",
        image: "base",
        cpu: 0.5,
        memory_mb: 512,
        preview_url_template: `https://{port}-${ID}.kookabox.app/`,
        created_at: 1798472393,
    });
    const box = result.output as Record<string, Json>;
    assertEquals(box.id, ID);
    assert(!("created_by" in box));
    assert(!JSON.stringify(box).includes("Account Owner"));
});

Deno.test("kookabox#create-box: a 201 without an id is an error, never nothing made", async () => {
    await assertRejects(() =>
        run(
            "create-box",
            { body: {} },
            answer("POST", "/boxes", 201, { object: "box" }),
            [],
        )
    );
});

Deno.test("kookabox#create-box: provider error", () =>
    assertProviderError("create-box", { body: {} }, "POST", "/boxes"));

Deno.test("kookabox#create-box: the schema gate, and its edges", async () => {
    await assertInvalid("create-box", { body: { sleep_after_seconds: 0 } });
    await assertInvalid("create-box", {
        body: { snapshot: "snap_a1b2c3d4e5f6" },
    });
    await assertInvalid("create-box", { body: { resources: { cpu: 5 } } });
    await assertInvalid("create-box", {
        body: { resources: { memory_mb: 8193 } },
    });
    await assertInvalid("create-box", {
        body: { resources: { disk_mb: 511 } },
    });
    for (
        const body of [
            {
                sleep_after_seconds: 60,
                resources: { cpu: 4, memory_mb: 8192, disk_mb: 102400 },
            },
            {
                sleep_after_seconds: 86400,
                resources: { cpu: 0.25, memory_mb: 256, disk_mb: 512 },
            },
        ]
    ) {
        const result = await run(
            "create-box",
            { body },
            answer("POST", "/boxes", 201, { id: ID, created_at: 1 }, body),
            [],
        );
        assertEquals(result.httpStatus, 201);
    }
});

Deno.test({
    name: "kookabox#create-box live: an image that isn't there makes nothing",
    ignore: liveSkip("kookabox"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("kookabox#create-box"),
            input: { body: { image: "no-such-image" } },
            mode: "live",
        });
        assertEquals(result.isProviderError, true);
        assertEquals(result.resources?.provisions ?? [], []);
    },
});
