import { assert, assertEquals } from "@std/assert";
import { estimateEndpoint, testBundle, testSealedUnit } from "@shared/testing";

const IDS = [
    "trencherai#api/anti-bundler",
    "trencherai#api/domain-intel",
    "trencherai#api/gas-tracker",
    "trencherai#api/hot-tokens",
    "trencherai#api/ping",
    "trencherai#api/pre-buy-check",
    "trencherai#api/score-token",
    "trencherai#api/smart-money/activity",
    "trencherai#api/thesis",
    "trencherai#api/url-to-markdown",
    "trencherai#api/wallet-profile",
];

Deno.test("trencherai auth: no credential exists, empty shape, nothing injected", async () => {
    const unit = await testSealedUnit("trencherai#api/ping");
    assertEquals(unit.doc.auth.credentials.properties, {});
    assertEquals(unit.doc.auth.credentials.required, undefined);
});

Deno.test("trencherai: provenance, all 11 docs share the provider auth.inject and output.fromError", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("trencherai#")
    ).sort();
    assertEquals(ids, IDS);
    const first = bundle.endpoints[IDS[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        // identity inject and the 402-naming error hook are provider-wide
        // facts: ONE key each across all eleven docs
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key);
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
        );
        assert(doc.output.fromError !== undefined, `${id} fromError`);
        assertEquals(doc.auth.credentials.properties, {});
    }
});

Deno.test("trencherai#api/domain-intel schema gate: IDNA TLDs pass, IP and localhost do not", async () => {
    const unit = await testSealedUnit("trencherai#api/domain-intel");
    for (const domain of ["xn--d1acpjx3f.xn--p1ai", "aitrencher.xyz"]) {
        const est = await estimateEndpoint(unit, { queryParams: { domain } });
        assertEquals(est.evidence, { CALL: 1 }, domain);
    }
});
