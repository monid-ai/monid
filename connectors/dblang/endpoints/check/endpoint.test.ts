import { assertEquals } from "@std/assert";
import endpoint from "./endpoint.ts";
import ok from "./fixtures/check-ok.json" with { type: "json" };
import noDeal from "./fixtures/check-no-deal.json" with { type: "json" };

Deno.test("dblang check fixture parses", () => {
  assertEquals(endpoint.outputs.parse(ok).status, "CHECKED");
  assertEquals(endpoint.outputs.parse(noDeal).status, "NO DEAL");
});
