import { assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

Deno.test("vendortrace: usage & auth fn provenance across all 6 endpoints", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("vendortrace#"))
        .sort();
    assertEquals(ids, [
        "vendortrace#v1/changes",
        "vendortrace#v1/discover",
        "vendortrace#v1/discover/count",
        "vendortrace#v1/funding",
        "vendortrace#v1/launches",
        "vendortrace#v1/stack",
    ]);

    const paidIds = ids.filter((id) => id !== "vendortrace#v1/discover/count");
    const first = bundle.endpoints[paidIds[0]];
    const countDoc = bundle.endpoints["vendortrace#v1/discover/count"];

    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key);
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            first.usage.consolidate?.$fn.key,
        );
    }

    for (const id of paidIds) {
        const doc = bundle.endpoints[id];
        assertEquals(
            doc.usage.estimate.$fn.key,
            first.usage.estimate.$fn.key,
        );
        assertEquals(
            doc.usage.evidence.$fn.key,
            first.usage.evidence.$fn.key,
        );
    }

    assertEquals(
        countDoc.usage.estimate.$fn.key !== first.usage.estimate.$fn.key,
        true,
    );
    assertEquals(
        countDoc.usage.evidence.$fn.key !== first.usage.evidence.$fn.key,
        true,
    );
});
