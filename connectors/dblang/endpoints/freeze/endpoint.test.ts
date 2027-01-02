import { assertEquals } from "@std/assert";
import endpoint from "./endpoint.ts";
import ok from "./fixtures/freeze-ok.json" with { type: "json" };
import refused from "./fixtures/freeze-refused.json" with { type: "json" };

// Synthetic fixtures (row 24 example). Maintainer: please re-record with
// the test harness and regenerate ids.lock.json before merge.
Deno.test("dblang freeze fixture parses", () => {
  assertEquals(endpoint.outputs.parse(ok).status, "FROZEN");
  assertEquals(endpoint.outputs.parse(refused).status, "REFUSED");
});
