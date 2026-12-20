import { assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

/**
 * Provenance, once per provider: every ticketdesk doc carries the ONE
 * internal-key strip (provider output hooks, never overridden), so no
 * endpoint can leak `account_id` / `api_key` / `idempotency_key` on a
 * success or an error body. Per-endpoint behaviour lives in each
 * endpoint.test.ts.
 */
Deno.test("ticketdesk provenance: every doc shares the provider's strip on success AND error", async () => {
    const bundle = await testBundle();
    const docs = Object.values(bundle.endpoints).filter((doc) =>
        doc.id.startsWith("ticketdesk#")
    );
    assertEquals(docs.length, 10);
    const strip = docs[0].output.fromResponse;
    assertEquals(typeof strip?.$fn.key, "string");
    for (const doc of docs) {
        assertEquals(doc.output.fromResponse, strip, doc.id);
        // one fn for both surfaces: identical source interns to one key
        assertEquals(doc.output.fromError, strip, doc.id);
        assertEquals(doc.meta.categories, ["customer-support"], doc.id);
    }
});
