import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * THE realtyapi suite (the litescrape layout): 15 docs of ONE billing shape
 * — a PER_UNIT·RESULT line of one RealtyAPI request credit, settled 0|1 by
 * the provider's evidence — so the tests live once here and iterate the
 * catalog. Replay matches the exact wire URL, so every endpoint has its own
 * happy and miss chains in `fixtures/`, named after its id (slashes as
 * dashes); the key check's answer is one shared chain per status. Inputs come
 * from `test-inputs.json`, keyed by the id's path.
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const INPUTS = JSON.parse(
    await Deno.readTextFile(`${HERE}test-inputs.json`),
) as Record<string, RunInput>;

const pathOf = (id: string) => id.split("#")[1];

const inputFor = (id: string): RunInput => {
    const input = INPUTS[pathOf(id)];
    assert(input !== undefined, `${id}: no test input in test-inputs.json`);
    return input;
};

const fixtureFor = (id: string, shape: string) =>
    loadFixture(
        `${HERE}fixtures/synthetic-${
            pathOf(id).replaceAll("/", "-")
        }-${shape}.json`,
    );

/** Every endpoint, with its host and native wire path. Written as literals
 *  on purpose: a moved host or path must fail here, not follow the doc. */
const WIRE: Record<string, string> = {
    "realtyapi#realtor/details/byaddress":
        "https://realtor.realtyapi.io/details/byaddress",
    "realtyapi#realtor/details/byid":
        "https://realtor.realtyapi.io/details/byid",
    "realtyapi#realtor/search/bycoordinates":
        "https://realtor.realtyapi.io/search/bycoordinates",
    "realtyapi#realtor/search/bylocation":
        "https://realtor.realtyapi.io/search/bylocation",
    "realtyapi#redfin/detailsbyaddress":
        "https://redfin.realtyapi.io/detailsbyaddress",
    "realtyapi#redfin/detailsbyid": "https://redfin.realtyapi.io/detailsbyid",
    "realtyapi#redfin/housingmarkettrends":
        "https://redfin.realtyapi.io/housingMarketTrends",
    "realtyapi#redfin/search/bycoordinates":
        "https://redfin.realtyapi.io/search/bycoordinates",
    "realtyapi#zillow/autocomplete": "https://zillow.realtyapi.io/autocomplete",
    "realtyapi#zillow/byaddress": "https://zillow.realtyapi.io/byaddress",
    "realtyapi#zillow/pricehistory": "https://zillow.realtyapi.io/pricehistory",
    "realtyapi#zillow/pro/byaddress":
        "https://zillow.realtyapi.io/pro/byaddress",
    "realtyapi#zillow/pro/byzpid": "https://zillow.realtyapi.io/pro/byzpid",
    "realtyapi#zillow/search/byaddress":
        "https://zillow.realtyapi.io/search/byaddress",
    "realtyapi#zillow/search/bycoordinates":
        "https://zillow.realtyapi.io/search/bycoordinates",
};

const realtyapiIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("realtyapi#"))
        .sort();
};

const rejects = async (id: string, queryParams: Record<string, Json>) =>
    await assertRejects(
        async () =>
            await estimateEndpoint(await testSealedUnit(id), { queryParams }),
        Error,
        "INVALID_INPUT",
    );

// ---------------------------------------------------------------------------
// the catalog
// ---------------------------------------------------------------------------

Deno.test("realtyapi docs: the 15 endpoints, each on its own site's host", async () => {
    const bundle = await testBundle();
    const ids = await realtyapiIds();
    assertEquals(ids, Object.keys(WIRE).sort());
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.request.url, WIRE[id], id);
        assertEquals(doc.request.method, "GET", id);
        // the identity names the site first: the three hosts share paths
        assert(
            WIRE[id].startsWith(`https://${pathOf(id).split("/")[0]}.`),
            `${id}: identity and host name the same site`,
        );
        assertEquals(doc.meta.categories, ["real-estate"], id);
        assert(
            doc.meta.docsUrl?.startsWith("https://www.realtyapi.io/api/"),
            `${id}: docsUrl`,
        );
    }
});

Deno.test("realtyapi docs: one auth header, one error digest, one estimate, one evidence, no consolidate", async () => {
    const bundle = await testBundle();
    const ids = await realtyapiIds();
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assert(doc.output.fromError, `${id}: the error digest must run`);
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        // answers relay verbatim: no reshaping
        assertEquals(doc.output.fromResponse, undefined, id);
        assertEquals(doc.usage.consolidate, undefined, id);
        assertEquals(doc.lifecycle, undefined, id);
        assertEquals(doc.usage.model, {
            kind: "PER_UNIT",
            unit: "RESULT",
            every: 1,
            label: "calls with a result",
            description: "one call whose answer carried the endpoint's " +
                "result (a home, a non-empty result list, a price " +
                "history, suggestions, or market trends)",
            consumes: { credit: "default", amount: 1 },
        }, id);
        assertEquals(
            doc.usage.credits,
            { default: { label: "RealtyAPI request credits" } },
            id,
        );
        assertEquals(
            doc.usage.estimate.$fn.key,
            first.usage.estimate.$fn.key,
            id,
        );
        assertEquals(
            doc.usage.evidence.$fn.key,
            first.usage.evidence.$fn.key,
            id,
        );
        assertEquals(doc.timeouts, { requestMs: 60_000, runMs: 60_000 }, id);
    }
});

Deno.test("realtyapi meta: the provider's billing and id notes reach every doc", async () => {
    const bundle = await testBundle();
    for (const id of await realtyapiIds()) {
        const notes = (bundle.endpoints[id].meta.notes ?? []).join(" ");
        assert(notes.includes("it is not billed"), `${id}: miss note`);
        assert(notes.includes("Ids chain across"), `${id}: id note`);
    }
});

// ---------------------------------------------------------------------------
// the relays
// ---------------------------------------------------------------------------

Deno.test("realtyapi: every endpoint's happy run draws one credit and relays the body verbatim", async () => {
    for (const id of await realtyapiIds()) {
        const fixture = await fixtureFor(id, "ok");
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, {
            credits: { default: 1 },
            evidence: { RESULT: 1 },
        }, id);
        assertEquals(result.output, fixture.calls[0].res.body, id);
    }
});

Deno.test("realtyapi: every endpoint's miss is a 200 that records 0", async () => {
    for (const id of await realtyapiIds()) {
        const fixture = await fixtureFor(id, "miss");
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        assertEquals(result.usage, {
            credits: {},
            evidence: { RESULT: 0 },
        }, id);
        assertEquals(result.output, fixture.calls[0].res.body, id);
    }
});

Deno.test("realtyapi: a coded failure records 0 even with a partial result", async () => {
    const id = "realtyapi#redfin/detailsbyid";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture: await fixtureFor(id, "upstream-error"),
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

Deno.test("realtyapi: every endpoint's rejected key is data — zero usage, the {error} body digested", async () => {
    // The key check answers the same way on every endpoint of a site, so two
    // shared chains carry it: Zillow 402, Realtor.com and Redfin 401. Replay
    // matches the exact wire URL and a shared chain cannot carry each
    // endpoint's query string, so every endpoint replays the shared response
    // against its own wire request, taken from its ok chain.
    const shared = {
        402: await loadFixture(
            `${HERE}fixtures/synthetic-key-rejected-402.json`,
        ),
        401: await loadFixture(
            `${HERE}fixtures/synthetic-key-rejected-401.json`,
        ),
    };
    for (const id of await realtyapiIds()) {
        const status = id.startsWith("realtyapi#zillow/") ? 402 : 401;
        const chain = shared[status];
        const fixture = {
            ...chain,
            calls: [{
                req: (await fixtureFor(id, "ok")).calls[0].req,
                res: chain.calls[0].res,
            }],
        };
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, status, id);
        assertEquals(result.isProviderError, true, id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, id);
        assertEquals(result.output, {
            message: "No credits remaining",
            raw: chain.calls[0].res.body,
        }, id);
    }
});

// ---------------------------------------------------------------------------
// the gates
// ---------------------------------------------------------------------------

Deno.test("realtyapi: every input is strict and the estimate promises one credit", async () => {
    for (const id of await realtyapiIds()) {
        const input = inputFor(id).queryParams as Record<string, Json>;
        await rejects(id, { ...input, not_a_realtyapi_param: "1" });
        await rejects(id, {});
        const estimate = await estimateEndpoint(
            await testSealedUnit(id),
            inputFor(id),
        );
        assertEquals(estimate.evidence, { RESULT: 1 }, id);
        assertEquals(estimate.credits, { default: 1 }, id);
    }
});

Deno.test("realtyapi gates: ids, page bounds and the price-history handles", async () => {
    await rejects("realtyapi#zillow/pro/byzpid", { zpid: "zpid-44471319" });
    await rejects("realtyapi#zillow/search/byaddress", {
        location: "Austin, TX",
        listingStatus: "For_Sale",
        page: 6,
    });
    await rejects("realtyapi#zillow/search/byaddress", {
        location: "Austin, TX",
        listingStatus: "Pending",
    });
    await rejects("realtyapi#realtor/search/bylocation", {
        location: "Austin, TX",
        resultCount: 201,
    });
    await rejects("realtyapi#redfin/detailsbyid", { property_id: "20739181" });
    // the numeric ids are digits only
    await rejects("realtyapi#realtor/details/byid", { property_id: "abc" });
    await rejects("realtyapi#redfin/detailsbyid", {
        property_id: "abc",
        listing_id: "192575318",
    });
    await rejects("realtyapi#redfin/detailsbyid", {
        property_id: "20739181",
        listing_id: "abc",
    });
    await rejects("realtyapi#zillow/pricehistory", { byzpid: "abc" });
    // a price-history handle is never empty
    await rejects("realtyapi#zillow/pricehistory", { byurl: "" });
    await rejects("realtyapi#zillow/pricehistory", { byaddress: "" });
    // at least one of byzpid / byurl / byaddress
    await estimateEndpoint(
        await testSealedUnit("realtyapi#zillow/pricehistory"),
        { queryParams: { byaddress: "3 W Forest Dr, Rochester, NY 14624" } },
    );
    await estimateEndpoint(
        await testSealedUnit("realtyapi#zillow/search/byaddress"),
        {
            queryParams: {
                location: "Austin, TX",
                listingStatus: "Sold",
                page: 5,
                soldInLast: "90_days",
            },
        },
    );
});

// ---------------------------------------------------------------------------
// live (gated on REALTYAPI_API_KEY)
// ---------------------------------------------------------------------------

Deno.test({
    name:
        "realtyapi live: every endpoint answers, and its usage settles to 0 or 1",
    ignore: liveSkip("realtyapi"),
    fn: async () => {
        for (const id of await realtyapiIds()) {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input: inputFor(id),
                mode: "live",
            });
            assertEquals(
                result.isProviderError,
                false,
                `${id}: ${JSON.stringify(result.output).slice(0, 300)}`,
            );
            // Live listings come and go, so a test input can miss on the
            // day: check the answer's shape and that the evidence settled
            // to 0 or 1, not that it found something.
            const records = result.usage.evidence.RESULT;
            assert(records === 0 || records === 1, `${id}: RESULT ${records}`);
            assertEquals(
                result.usage.credits,
                records === 1 ? { default: 1 } : {},
                id,
            );
        }
    },
});
