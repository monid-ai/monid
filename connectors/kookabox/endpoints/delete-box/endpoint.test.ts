import { assertEquals } from "@std/assert";
import {
    assertGated,
    assertInvalid,
    FREE,
    ID,
    pathParams,
    run,
} from "../../test-support.ts";

// It never calls KookaBox, so it has no provider error and no live case. The
// delete itself is the resource's release: resources/box/resource.test.ts.
Deno.test("kookabox#delete-box: acknowledges and leaves the delete to the host", async () => {
    // no fixture: a call to KookaBox would fail the test
    const result = await run("delete-box", { pathParams });
    assertEquals(result.httpStatus, 202);
    assertEquals(result.output, { box_id: ID, status: "delete_requested" });
    assertEquals(result.usage, FREE);
    assertEquals(result.resources?.releases?.[0].externalId, ID);
});

Deno.test("kookabox#delete-box: another workspace's box", () =>
    assertGated("delete-box", { pathParams }));

Deno.test("kookabox#delete-box: an id that is a path is refused", () =>
    assertInvalid("delete-box", { pathParams: { box_id: "../balance" } }));
