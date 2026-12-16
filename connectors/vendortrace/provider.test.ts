import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * Provider-wide facts, once (the per-endpoint suites cover each doc's own
 * behaviour): the identity set, the rate card, and the hooks every doc
 * shares.
 */

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

const IDS = [
    "vendortrace#v1/changes",
    "vendortrace#v1/discover",
    "vendortrace#v1/discover/count",
    "vendortrace#v1/funding",
    "vendortrace#v1/launches",
    "vendortrace#v1/stack",
];
/** The index endpoints: every filter is optional, so a bare call is valid
 *  input and one `{{request.url}}` chain serves all five. */
const INDEX_IDS = IDS.filter((id) => id !== "vendortrace#v1/stack");

Deno.test("vendortrace: six GETs on one host, one USD pool, the rate card in the docs", async () => {
    const bundle = await testBundle();
    const ids = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("vendortrace#")
    ).sort();
    assertEquals(ids, IDS);

    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.method, "GET", id);
        assertEquals(
            doc.request.url,
            `https://vendortrace.dev/${id.split("#")[1]}`,
            id,
        );
    }

    // stack: $0.0005 per complete lookup; the four index pages: $0.02 per
    // non-empty page; count: FREE
    const amounts: Record<string, number | undefined> = {
        "vendortrace#v1/changes": 0.02,
        "vendortrace#v1/discover": 0.02,
        "vendortrace#v1/discover/count": undefined,
        "vendortrace#v1/funding": 0.02,
        "vendortrace#v1/launches": 0.02,
        "vendortrace#v1/stack": 0.0005,
    };
    for (const id of ids) {
        const { model, credits } = bundle.endpoints[id].usage;
        if (amounts[id] === undefined) {
            assertEquals(model, { kind: "FREE" }, id);
            // a FREE doc drains no pool (the compiled doc narrows to the
            // pools its own lines drain)
            assertEquals(credits, {}, id);
            continue;
        }
        assertEquals(model.kind, "PER_UNIT", id);
        assertEquals("unit" in model ? model.unit : undefined, "RESULT", id);
        assertEquals("consumes" in model ? model.consumes : undefined, {
            credit: "default",
            amount: amounts[id],
        }, id);
        assertEquals(credits, { default: { label: "US dollars" } }, id);
    }

    // a live stack read is slower than an index query
    assertEquals(bundle.endpoints["vendortrace#v1/stack"].timeouts, {
        requestMs: 60_000,
        runMs: 60_000,
    });
    assertEquals(bundle.endpoints["vendortrace#v1/discover"].timeouts, {
        requestMs: 30_000,
        runMs: 60_000,
    });
});

Deno.test("vendortrace: one auth fn and one settle trio provider-wide; only stack rewrites its input", async () => {
    const bundle = await testBundle();
    const stack = bundle.endpoints["vendortrace#v1/stack"];
    for (const id of IDS) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, stack.auth.inject.$fn.key, id);
        // the receipt lives in the same place on every response, so the
        // three settle fns are the provider's on every doc — count
        // included (on a FREE model they lawfully count nothing)
        assertEquals(
            doc.usage.estimate.$fn.key,
            stack.usage.estimate.$fn.key,
            id,
        );
        assertEquals(
            doc.usage.evidence.$fn.key,
            stack.usage.evidence.$fn.key,
            id,
        );
        assertEquals(
            doc.usage.consolidate?.$fn.key,
            stack.usage.consolidate?.$fn.key,
            id,
        );
        // topics-as-JSON-text is stack's spelling alone
        assertEquals(
            doc.input.toRequest !== undefined,
            id === "vendortrace#v1/stack",
            id,
        );
    }
    assert(stack.usage.consolidate !== undefined, "consolidate resolves");
});

Deno.test("vendortrace: agent-facing meta names the entry point and each doc's next step", async () => {
    const bundle = await testBundle();
    const provider = bundle.providers.vendortrace;
    assertEquals(provider.meta.displayName, "VendorTrace");
    assertEquals(provider.meta.categories, [
        "company-enrichment",
        "company-news",
        "funding-data",
    ]);
    assert(
        provider.meta.description?.includes("vendortrace#v1/stack"),
        "provider description names the entry point",
    );

    const stack = bundle.endpoints["vendortrace#v1/stack"];
    assertEquals(stack.meta.categories, ["company-enrichment", "jobs"]);
    for (const word of ["topics", "verbatim", "$0.0005", "Will not"]) {
        assert(
            stack.meta.description?.includes(word),
            `stack description says "${word}"`,
        );
    }
    // every other doc points back at the per-company read
    for (const id of INDEX_IDS) {
        const doc = bundle.endpoints[id];
        assert(
            doc.meta.description?.includes("vendortrace#v1/stack"),
            `${id} description names vendortrace#v1/stack`,
        );
        // notes concatenate provider then endpoint: the three provider
        // caveats lead on every doc
        assertEquals(doc.meta.notes?.slice(0, 3), provider.meta.notes, id);
    }
    assertEquals(bundle.endpoints["vendortrace#v1/funding"].meta.categories, [
        "funding-data",
        "company-news",
    ]);
});

/** Positioning (2026-12-16): VendorTrace says who to email, which message
 *  and when. It is not a tool for writing the email, so no listing copy
 *  may sell it as one, and every doc stays in the upstream length range
 *  that discover ranks well. */
const BANNED_COPY = [
    /paste\s+into\s+an\s+email/i,
    /write\s+an\s+opener/i,
    /personali[sz]/i,
    /icebreaker/i,
    /ice-breaker/i,
    /quotable/i,
];

const words = (text: string | undefined) =>
    (text ?? "").split(/\s+/).filter(Boolean).length;

Deno.test("vendortrace: listing copy keeps the positioning and upstream lengths", async () => {
    const bundle = await testBundle();
    const docs = [
        ["provider", bundle.providers.vendortrace.meta],
        ...IDS.map((id) => [id, bundle.endpoints[id].meta] as const),
    ] as const;
    for (const [id, meta] of docs) {
        const copy = [
            meta.displayName,
            meta.summary,
            meta.description,
            ...(meta.notes ?? []),
        ].join("\n");
        for (const banned of BANNED_COPY) {
            assert(!banned.test(copy), `${id} copy matches ${banned}`);
        }
        const summary = words(meta.summary);
        assert(
            summary >= 8 && summary <= 14,
            `${id} summary: ${summary} words`,
        );
        const description = words(meta.description);
        assert(
            description >= 40 && description <= 120,
            `${id} description: ${description} words`,
        );
        assert(
            !meta.displayName.startsWith("VendorTrace "),
            `${id} name drops the brand prefix`,
        );
    }
    // the price leads: an agent sees it before the details
    for (const id of IDS) {
        const description = bundle.endpoints[id].meta.description ?? "";
        const expected = id === "vendortrace#v1/discover/count"
            ? "Free"
            : id === "vendortrace#v1/stack"
            ? "$0.0005"
            : "$0.02";
        const price = description.slice(0, 200).match(
            /\$\d+(?:\.\d+)?|\bFree\b/,
        );
        assertEquals(price?.[0], expected, `${id} names its price early`);
    }
});

/** The same 200 body with part of the receipt taken away. */
const NO_RECEIPT = [
    {
        why: "no meta at all",
        strip: ({ meta: _meta, ...rest }: Record<string, Json>) => rest,
    },
    {
        why: "a meta without credits_used and usd_cost",
        strip: (body: Record<string, Json>) => {
            const { credits_used: _used, usd_cost: _cost, ...meta } = body
                .meta as Record<string, Json>;
            return { ...body, meta } as Record<string, Json>;
        },
    },
];

for (
    const { id, name, input } of [
        {
            id: "vendortrace#v1/stack",
            name: "synthetic-stack-brief",
            input: { domain: "example.org", view: "brief" },
        },
        {
            id: "vendortrace#v1/discover",
            name: "synthetic-discover-page",
            input: {
                site_builder: "wordpress",
                has_online_booking: true,
                limit: 2,
            },
        },
    ]
) {
    for (const { why, strip } of NO_RECEIPT) {
        Deno.test(`${id} missing receipt (synthetic, ${why}): a 200 the API did not price settles at zero`, async () => {
            const unit = await testSealedUnit(id);
            const charged = await loadFixture(`${fixturesDir}${name}.json`);
            const call = charged.calls[0];
            const body = strip(call.res.body as Record<string, Json>);
            const result = await runEndpoint({
                unit,
                input: { queryParams: input },
                mode: "replay",
                fixture: {
                    ...charged,
                    calls: [{ ...call, res: { ...call.res, body } }],
                },
            });
            assertEquals(result.httpStatus, 200);
            assertEquals(result.isProviderError, false);
            // never a charge the API did not state: zero counted, no claim
            assertEquals(result.usage, {
                credits: {},
                evidence: { RESULT: 0 },
            });
            // the answer is untouched but for the account balance, which
            // leaves the output whether or not a charge came with it
            const expected = { ...body };
            if ("meta" in body) {
                const { balance_usd: _balance, ...meta } = body.meta as Record<
                    string,
                    Json
                >;
                expected.meta = meta;
            }
            assertEquals(result.output, expected);
        });
    }
}
