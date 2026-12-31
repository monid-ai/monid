import { assert, assertEquals } from "@std/assert";
import type { Json } from "@shared/core";
import {
    assertGated,
    assertInvalid,
    assertProviderError,
    FREE,
    ID,
    liveMissingBox,
    pathParams,
    run,
} from "../../test-support.ts";

Deno.test("kookabox#get-box: status and cost, without the account", async () => {
    const result = await run("get-box", { pathParams }, "get-box");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FREE);
    const box = result.output as Record<string, Json>;
    assertEquals(box.status, "running");
    assertEquals(box.price_per_hour, 0.007128);
    assert(!("created_by" in box));
});

Deno.test("kookabox#get-box: provider error", () =>
    assertProviderError("get-box", { pathParams }, "GET", `/boxes/${ID}`));

Deno.test("kookabox#get-box: another workspace's box", () =>
    assertGated("get-box", { pathParams }));

// the passing twin is the happy case above
Deno.test("kookabox#get-box: an id that is a path is refused", () =>
    assertInvalid("get-box", { pathParams: { box_id: "../balance" } }));

liveMissingBox("get-box", {});
