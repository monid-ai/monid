import { assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

const HARBOR_IDS = [
    "harbor#public/categories",
    "harbor#public/listings",
    "harbor#public/listings/{idOrSlug}",
    "harbor#public/sellers",
] as const;

Deno.test("harbor: auth.inject and FREE usage are uniform across the four docs", async () => {
    const bundle = await testBundle();
    const first = bundle.endpoints[HARBOR_IDS[0]];
    assertEquals(
        Object.keys(
            (first.auth.credentials as { properties?: Record<string, unknown> })
                .properties ?? {},
        ).length,
        0,
    );
    const injectKey = first.auth.inject.$fn.key;
    for (const id of HARBOR_IDS) {
        const doc = bundle.endpoints[id];
        assertEquals(
            doc.request.url.startsWith("https://harbormarket.ai/"),
            true,
        );
        assertEquals(doc.usage.model.kind, "FREE");
        assertEquals(doc.usage.consolidate, undefined);
        assertEquals(doc.auth.inject.$fn.key, injectKey);
    }
});
