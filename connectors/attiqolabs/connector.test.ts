import { assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

const EXPECTED_IDS = [
    "attiqolabs#agri-mandi-prices",
    "attiqolabs#compliance-deadlines",
    "attiqolabs#identity-validate",
    "attiqolabs#markets-rates",
    "attiqolabs#regulatory-updates",
];

Deno.test("attiqolabs provenance: all five endpoints share auth and usage fn keys", async () => {
    const bundle = await testBundle();
    const docs = Object.values(bundle.endpoints)
        .filter((d) => d.id.startsWith("attiqolabs#"))
        .sort((a, b) => a.id.localeCompare(b.id));

    assertEquals(docs.map((d) => d.id), EXPECTED_IDS);

    const reference = docs[0];
    assertEquals(typeof reference.auth.inject?.$fn.key, "string");
    assertEquals(typeof reference.usage.consolidate?.$fn.key, "string");
    assertEquals(typeof reference.usage.estimate?.$fn.key, "string");
    assertEquals(typeof reference.usage.evidence?.$fn.key, "string");
    assertEquals(typeof reference.lifecycle?.start?.$fn.key, "string");

    for (const doc of docs) {
        assertEquals(doc.auth.inject, reference.auth.inject, doc.id);
        assertEquals(
            doc.usage.consolidate,
            reference.usage.consolidate,
            doc.id,
        );
        assertEquals(doc.usage.estimate, reference.usage.estimate, doc.id);
        assertEquals(doc.usage.evidence, reference.usage.evidence, doc.id);
        assertEquals(typeof doc.lifecycle?.start?.$fn.key, "string", doc.id);
    }
});
