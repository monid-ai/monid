import { assertEquals } from "@std/assert";
import endpoint from "./endpoint.ts";
import ok from "./fixtures/recount-ok.json" with { type: "json" };

Deno.test("dblang recount fixture parses", () => {
  assertEquals(endpoint.outputs.parse(ok).status, "RECOUNT");
});
