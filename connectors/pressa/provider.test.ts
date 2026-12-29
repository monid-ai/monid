import { assert, assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

const COMPILE = "pressa#compile";
const LIST = "pressa#public_templates";
const READ = "pressa#public_templates/{slug}";
const RENDER = "pressa#public_templates/{slug}/render";

Deno.test("pressa: four endpoints, one auth fn, one error digest", async () => {
    const { endpoints } = await testBundle();
    const ids = Object.keys(endpoints)
        .filter((id) => id.startsWith("pressa#")).sort();
    assertEquals(ids, [COMPILE, LIST, READ, RENDER]);

    const first = endpoints[COMPILE];
    for (const id of ids) {
        const doc = endpoints[id];
        assertEquals(doc.meta.categories, ["document-generation"], id);
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        assertEquals(
            doc.request.url.startsWith("https://api.pressa.dev/api/v1/"),
            true,
            id,
        );
    }
});

Deno.test("pressa: the two calls that make a PDF share one output hook, and so do the two that read", async () => {
    const { endpoints } = await testBundle();
    const hook = (id: string) => endpoints[id].output.fromResponse?.$fn.key;
    assertEquals(hook(RENDER), hook(COMPILE));
    assertEquals(hook(READ), hook(LIST));
});

Deno.test("pressa: a call that makes a PDF outlives Pressa's own 60 s limit", async () => {
    const { endpoints } = await testBundle();
    for (const id of [COMPILE, RENDER]) {
        assert(endpoints[id].timeouts.requestMs > 60_000, id);
        assert(endpoints[id].timeouts.runMs > 60_000, id);
    }
});
