import { assertEquals } from "@std/assert";
import { testBundle } from "@shared/testing";

Deno.test("leadiq: four endpoints, one auth fn, one error fn, no vendor claim; twin counting rules intern", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("leadiq#")
    ).sort();
    assertEquals(ids, [
        "leadiq#v1/credits",
        "leadiq#v1/emails/find",
        "leadiq#v1/emails/verify",
        "leadiq#v1/phones/find",
    ]);
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        // no LeadIQ response reports what it charged — the derived fold
        // settles, and the payload rides out untouched
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.output.fromResponse, undefined, id);
    }
    // the two `found`-billed routes share ONE evidence fn
    assertEquals(
        bundle.endpoints["leadiq#v1/phones/find"].usage.evidence.$fn.key,
        bundle.endpoints["leadiq#v1/emails/find"].usage.evidence.$fn.key,
    );
});

Deno.test("leadiq: every pool is one data point, drained 1:1; each doc narrows to its own", async () => {
    const bundle = await testBundle();
    const pools = (id: string) =>
        Object.keys(bundle.endpoints[id].usage.credits).sort();
    assertEquals(pools("leadiq#v1/credits"), []);
    assertEquals(pools("leadiq#v1/emails/find"), ["work_email"]);
    assertEquals(pools("leadiq#v1/phones/find"), ["phone"]);
    assertEquals(pools("leadiq#v1/emails/verify"), ["email_verification"]);
});
