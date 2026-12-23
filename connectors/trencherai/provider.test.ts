import { assertEquals } from "@std/assert";
import { testSealedUnit } from "@shared/testing";

Deno.test("trencherai auth: no credential exists, empty shape, nothing injected", async () => {
    const unit = await testSealedUnit("trencherai#api/ping");
    assertEquals(unit.doc.auth.credentials.properties, {});
    assertEquals(unit.doc.auth.credentials.required, undefined);
});
