import { assert, assertEquals } from "@std/assert";
import { liveSkip, runEndpoint, testSealedUnit } from "@shared/testing";
import {
    assertInvalid,
    assertProviderError,
    FREE,
    load,
    run,
} from "../../test-support.ts";

Deno.test("kookabox#list-images: every image passes through", async () => {
    const result = await run("list-images", {}, "list-images");
    assertEquals(result.httpStatus, 200);
    assertEquals(
        result.output,
        (await load("list-images")).calls[0].res.body,
    );
    assertEquals(result.usage, FREE);
});

Deno.test("kookabox#list-images: provider error", () =>
    assertProviderError("list-images", {}, "GET", "/images"));

Deno.test("kookabox#list-images: takes no input", () =>
    assertInvalid("list-images", { body: { name: "base" } }));

Deno.test({
    name: "kookabox#list-images live",
    ignore: liveSkip("kookabox"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("kookabox#list-images"),
            input: {},
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        const { data } = result.output as { data: { name: string }[] };
        assert(data.some((image) => image.name === "base"));
    },
});
