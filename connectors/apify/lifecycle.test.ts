import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assembleUsage,
    flatLines,
    type Json,
    type RunInput,
    type UsageModel,
} from "@shared/core";
import {
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * THE apify test suite (fixture strategy v2): FOUR minimal shared shape
 * chains (fixtures/*.json) exercise every endpoint of the provider —
 * per-endpoint fixtures and tests are gone. `{{request.url}}` /
 * `{{request.origin}}` bind each chain to the endpoint under test;
 * `test-inputs.json` carries one schema-valid input per endpoint (the
 * curated record-table inputs).
 *
 * Custom-billing endpoints get their OWN cases against the pay-per-event
 * chain (linkedin-profile-search: page reconstruction from LIVE run-record
 * rates — finding 5).
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const INPUTS = JSON.parse(
    await Deno.readTextFile(`${HERE}test-inputs.json`),
) as Record<string, RunInput["body"]>;

/** Endpoints whose usage.evidence is NOT the provider default (they
 *  still inherit the provider's usageTotalUsd consolidate). */
const CUSTOM_BILLING = new Set([
    "harvestapi/linkedin-profile-search",
    "harvestapi/linkedin-profile-search-by-name",
    "harvestapi/linkedin-profile-search-by-services",
]);

const endpointIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("apify#"))
        .sort();
};

/**
 * Hand-computed fn counts the run-succeeded chain settles per
 * MULTI-METERED doc (design D29): the shared chain delivers 2 plain
 * items (`{id, title}` — no type/duration/receipt fields) and the
 * curated test input (test-inputs.json) gates each add-on line, so the
 * expected counts are folded BY HAND from each doc's own model + that
 * input. Docs not listed stay on the generic rule (single billed key →
 * {key: 2}; flat-only → {}); flat 1s are engine-appended by
 * assembleUsage either way.
 */
const CHAIN_COUNTS: Record<string, Record<string, number>> = {
    // input has no onlyCommentsNewerThan → the per-POST date add-on
    // stays off; 2 items = 2 comments
    "apify/facebook-comments-scraper": { comment: 2 },
    // no onlyPostsNewerThan → no filter_applied; 2 items = 2 posts
    "apify/facebook-groups-scraper": { post: 2 },
    // directUrls active, no `search`, no date filter → url-mode line
    "apify/instagram-api-scraper": { result: 2 },
    // dataDetailLevel is absent in the input and the actor's own
    // default is detailedData → post_details bills BY DEFAULT (D29)
    "apify/instagram-post-scraper": { post: 2, post_details: 2 },
    // includeAboutSection defaults false → no about_account line
    "apify/instagram-profile-scraper": { profile: 2 },
    // liveSearch absent → the standard-search line
    "apify/instagram-search-scraper": { result: 2 },
    // downloads/transcription off (binding defaults) → base line only
    "clockworks/tiktok-video-scraper": { result: 2 },
    // scrape_fresh_emails defaults false → no force-fresh surcharge
    "dataovercoffee/youtube-channel-business-email-scraper": {
        default_dataset_item: 2,
    },
    // input mode "Short ($4 per 1k)" selects the short-profile line
    "harvestapi/linkedin-company-employees": { short_profile: 2 },
    // chain items carry no `type` → all 2 count as base posts;
    // reactions/comments off, profile modes default "short" (free)
    "harvestapi/linkedin-post-search": { post: 2 },
    "harvestapi/linkedin-profile-posts": { post: 2 },
    // no oldestPostDate, no AI toggles, no transcription mode; chain
    // items carry no duration → base videos only
    "streamers/youtube-scraper": { result: 2 },
    // ---- johnvc actors (add-apify-johnvc-actors): every card also
    // carries the platform's per-row default_dataset_item line (D5), so
    // the 2 chain rows settle it alongside the actor's own metered line
    // product_ids → 2 reviews
    "johnvc/apple-app-store-reviews-api": {
        review: 2,
        default_dataset_item: 2,
    },
    // pre-charged from the input cap: max_pagination 1 → 1 page (D3)
    "johnvc/baidu-search-scraper": {
        page_processed: 1,
        default_dataset_item: 2,
    },
    // the actor fetches one page; chain items carry no events[] → 0 events
    "johnvc/google-events-api---access-google-events-data": {
        page_processed: 2,
        event_returned: 0,
        default_dataset_item: 2,
    },
    // fetch_booking_options off (binding default) → no booking line
    "johnvc/google-flights-data-scraper-flight-and-price-search": {
        page_processed: 2,
        default_dataset_item: 2,
    },
    // search mode (binding default); chain items carry no properties →
    // they are not the empty-page marker, so both bill as pages
    "johnvc/google-hotels-search-scraper": {
        page_processed: 2,
        default_dataset_item: 2,
    },
    "johnvc/google-images-api": { image_scraped: 2, default_dataset_item: 2 },
    // rows are jobs (~10 per page): 2 jobs under num_results 10 → 1 page
    "johnvc/google-jobs-scraper": {
        page_processed: 1,
        default_dataset_item: 2,
    },
    // search_type visual_matches (binding default) selects the line; the
    // actor's per-image minimum (50 visual) tops the 2 rows up to 50
    "johnvc/google-lens-api": {
        visual_match_returned: 50,
        default_dataset_item: 2,
    },
    // no dataCid in the input → the location lookup billed once
    "johnvc/google-local-services-api": {
        business_returned: 2,
        location_resolved: 1,
    },
    "johnvc/google-maps-directions-api": {
        directions_processed: 2,
        default_dataset_item: 2,
    },
    // mode search, max_pages 1: 2 rows under a 10-per-page size → 1 page
    "johnvc/google-scholar-api": { query_executed: 1, default_dataset_item: 2 },
    // chain rows carry no query echo → the input's one query
    "johnvc/naver-search-api": {
        query_searched: 1,
        result_scraped: 2,
        default_dataset_item: 2,
    },
    // rows carry page_number; chain rows do not → one page when anything
    // was delivered
    "johnvc/scrape-yandex": { page_processed: 1, default_dataset_item: 2 },
    // pre-charged from the input cap: Max_Results 2 (D3)
    "johnvc/us-congress-financial-disclosures-and-stock-trading-data": {
        transaction_processed: 2,
        default_dataset_item: 2,
    },
    // blocks of 10: 2 rows → one started block (D4)
    "johnvc/yandex-reverse-image-search": {
        result_returned: 10,
        default_dataset_item: 2,
    },
    // include_metadata false in the input → one videoprocessed per row
    "johnvc/youtubetranscripts": {
        videoprocessed: 2,
        default_dataset_item: 2,
    },
    // ---- studio001 actors (add-apify-studio001-commerce-korea): multi-metered
    // docs settle on their base line for the 2 plain chain rows (no add-on
    // toggles switched on in test-inputs.json)
    "studio001/coupang-search-detail-pro-api": { product_scraped: 2 },
    "studio001/google-ads-transparency-direct-rpc": { ad_scraped: 2 },
    "studio001/shopify-app-store-intel-api": { app_extracted: 2 },
    "studio001/tiktok-shop-products-sellers-api": { product_scraped: 2 },
    "studio001/tiktok-shop-seller-store-scraper": { store_product_scraped: 2 },
};

const inputFor = (id: string): RunInput => {
    const body = INPUTS[id.split("#")[1]];
    assert(body !== undefined, `${id}: no test input in test-inputs.json`);
    return { body };
};

Deno.test("apify: every endpoint completes the run-succeeded chain (2 items, derived fold settles)", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/run-succeeded.json`);
    const bundle = await testBundle();
    for (const id of await endpointIds()) {
        if (CUSTOM_BILLING.has(id.split("#")[1])) continue;
        const unit = await testSealedUnit(id);
        const result = await runEndpoint({
            unit,
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200, id);
        assertEquals(result.isProviderError, false, id);
        // the COMPLETE evidence vector (design D24/D26): the metered keys
        // settle the dataset item count AND every flat component bills 1
        // (engine-appended), and usage.credits IS the derived fold —
        // there is no consolidate anywhere in this connector (the run
        // record's usageTotalUsd lags completion; the declared model
        // prices the run). The chain's $0.01 usageTotalUsd is deliberately
        // IGNORED. Multi-metered D29 docs carry hand-computed counts
        // (CHAIN_COUNTS); the rest stay generic.
        const model = bundle.endpoints[id].usage.model!;
        const keys = billedKeys(model);
        const derived = assembleUsage(
            model,
            CHAIN_COUNTS[id.split("#")[1]] ??
                (keys.length === 1 ? { [keys[0]]: 2 } : {}),
        );
        assertEquals(result.usage, derived, id);
        assertEquals((result.output as unknown[]).length, 2, id);
        // engine-stamped provider timing: one still-running poll + terminal
        assertEquals(result.timing.attempts, 2, id);
    }
});

Deno.test("apify: actor failure chain — synthesized 500, zero usage, digested error", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/run-failed.json`);
    const id = "apify#apidojo/tweet-scraper";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.httpStatus, 500);
    assertEquals(result.providerHttpStatus, 200); // ours/theirs (D12)
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.message, "Actor exited with error");
    assert("raw" in output); // digest, never hide
});

Deno.test("apify: start-rejected chain — vendor 404 is DATA, digested", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/start-rejected.json`);
    const id = "apify#damilo/google-maps-scraper";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.message, "Actor was not found");
    assertEquals(output.type, "actor-not-found");
});

Deno.test("apify#harvestapi/linkedin-profile-search: pages reconstructed from LIVE run-record rates (finding 5)", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/pay-per-event.json`);
    const id = "apify#harvestapi/linkedin-profile-search";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    // usageTotalUsd $0.04 at the LIVE $0.02 page rate ⇒ 2 pages; the baked
    // $0.05 fallback would have yielded 1 — proves the run-record read
    // (the total is used ONLY for the count reconstruction, never as a
    // claim). "Short" mode ⇒ profiles are free: only the page line is
    // evidenced (the mode-selected profile keys stay absent — design
    // D19), and the derived fold over the PINNED card settles: 2 pages ×
    // $0.05 = $0.10.
    assertEquals(result.usage, {
        credits: { default: 0.1 },
        evidence: { search_page: 2 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.searchPages, 2);
    assertEquals(output.profileCount, 2);
});

Deno.test("apify#harvestapi/linkedin-profile-search: zero-profile success still bills one page", async () => {
    const fixture = await loadFixture(
        `${HERE}fixtures/pay-per-event-zero-profiles.json`,
    );
    const id = "apify#harvestapi/linkedin-profile-search";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    // no usage total on the record, no profiles in the dataset — the
    // vendor still charges one search page for any successful search:
    // floor = max(1, ceil(0/25)) = 1, folded at the pinned $0.05
    assertEquals(result.usage, {
        credits: { default: 0.05 },
        evidence: { search_page: 1 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.searchPages, 1);
    assertEquals(output.profileCount, 0);
});

Deno.test("apify#harvestapi/linkedin-profile-search: lagging total — delivered profiles floor the page count", async () => {
    const fixture = await loadFixture(
        `${HERE}fixtures/pay-per-event-lagging-pages.json`,
    );
    const id = "apify#harvestapi/linkedin-profile-search";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    // reconstruction from the lagging $0.0001 total computes ~0 pages,
    // but 60 delivered profiles PROVE ceil(60/25) = 3 charged pages (a
    // page yields at most 25) — the lag-independent floor wins and the
    // fold settles 3 × $0.05. "Short" mode ⇒ profiles are free.
    assertEquals(result.usage, {
        credits: { default: 0.05 * 3 },
        evidence: { search_page: 3 },
    });
    const output = result.output as Record<string, unknown>;
    assertEquals(output.searchPages, 3);
    assertEquals(output.profileCount, 60);
});

Deno.test("apify: a lagging PAY_PER_EVENT total is ignored — the derived fold settles (no settle-wait)", async () => {
    const fixture = await loadFixture(
        `${HERE}fixtures/pay-per-event-lagging.json`,
    );
    const id = "apify#apify/facebook-events-scraper";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    // The terminal poll caught the usage aggregation mid-flight:
    // usageTotalUsd $0.001 covers only the actor-start charge while 2
    // items already exist. Live-measured lag (n=8): the total trails
    // SUCCEEDED by mean 6.4s / p95 ~9.6s. It does not matter: the run
    // record's total is never read for billing — the derived fold over
    // the pinned card settles ($0.001 start + 2 × $0.007 = $0.015) and
    // the run is never held back.
    assertEquals(result.usage, {
        credits: { default: 0.015 },
        evidence: { actor_start: 1, event: 2 },
    });
});

Deno.test("apify#harvestapi/linkedin-profile-search-by-name: mode-selected settle (run-succeeded chain)", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/run-succeeded.json`);
    const id = "apify#harvestapi/linkedin-profile-search-by-name";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    // 2 delivered profiles in "Short" mode ⇒ ceil(2/10) = 1 page +
    // 2 main-profile results; the derived fold settles: 1 × $0.003 +
    // 2 × $0.0015 (written as the same left-to-right arithmetic
    // creditsOf performs — a 0.006 literal is float dust off). The
    // chain's usageTotalUsd is ignored (no consolidate).
    assertEquals(result.usage, {
        credits: { default: 0.003 + 2 * 0.0015 },
        evidence: { search_page: 1, main_profile: 2 },
    });
});

Deno.test("apify#harvestapi/linkedin-profile-search-by-services: mode-selected settle (run-succeeded chain)", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/run-succeeded.json`);
    const id = "apify#harvestapi/linkedin-profile-search-by-services";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    // no page event on this actor's card: 2 delivered profiles in
    // "Short" mode evidence the mode-selected line only, and the derived
    // fold settles: 2 × $0.001 = $0.002. The chain's usageTotalUsd is
    // ignored (no consolidate).
    assertEquals(result.usage, {
        credits: { default: 0.002 },
        evidence: { short_profile: 2 },
    });
});

Deno.test("apify: PAY_PER_EVENT chain — the derived fold settles; usageTotalUsd is ignored", async () => {
    const fixture = await loadFixture(`${HERE}fixtures/pay-per-event.json`);
    const id = "apify#apify/instagram-profile-scraper";
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: inputFor(id),
        mode: "replay",
        fixture,
    });
    // D29 remodel: the doc's own evidence keys the 2 dataset items by
    // the card's `profile` line (includeAboutSection defaults false, so
    // the about_account add-on stays absent), and the derived fold
    // settles: 2 × $0.0016 = $0.0032. The chain's usageTotalUsd $0.04 is
    // ignored (no consolidate).
    assertEquals(result.usage, {
        credits: { default: 0.0032 },
        evidence: { profile: 2 },
    });
});

// ---------------------------------------------------------------------------
// doc surface: typed state + usage.model on every compiled doc
// ---------------------------------------------------------------------------

Deno.test("apify docs: every doc carries lifecycle.stateSchema + usage.model", async () => {
    const bundle = await testBundle();
    for (const id of await endpointIds()) {
        const doc = bundle.endpoints[id];
        assert(doc.lifecycle, `${id}: lifecycle missing`);
        assert(
            doc.lifecycle.stateSchema,
            `${id}: typed state (lifecycle.stateSchema) missing`,
        );
        assert(doc.usage.model, `${id}: usage.model missing`);
        // D26: the provider's one dollar pool resolves onto every doc
        assert(
            doc.usage.credits.default,
            `${id}: usage.credits.default missing`,
        );
        assertEquals(doc.timeouts.pollMs, 2_000, id);
    }
});

// ---------------------------------------------------------------------------
// usage.estimate — the v1 EstimationLabel port, engine-executed (no IO)
// ---------------------------------------------------------------------------

async function estimateFor(id: string, body: RunInput["body"]) {
    const unit = await testSealedUnit(id);
    const engine = new Engine({
        // estimate is PURE — a transport that rejects proves no IO happens
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("estimate must not do IO")),
        }),
    });
    const loaded = await engine.load(unit);
    return loaded.estimate({ body });
}

/** The counts KEYS a model BILLS (the metered card rows services
 *  multiplies): PER_CALL bills the flat charge (no count); a leaf keys by
 *  its unit; a composite keys by its metered component ids (design D19). */
function billedKeys(model: UsageModel): string[] {
    switch (model.kind) {
        case "FREE":
        case "PER_CALL":
            return [];
        case "PER_UNIT":
            return [model.unit];
        case "COMPOSITE":
            return Object.entries(model.components)
                .filter(([, component]) => component.kind === "PER_UNIT")
                .map(([id]) => id);
        default:
            // EXHAUSTIVENESS: a new model kind fails `deno task check` here
            model satisfies never;
            throw new Error("unknown model kind");
    }
}

Deno.test("apify estimates: the card invariant — estimate covers every billed unit, no IO", async () => {
    const bundle = await testBundle();
    for (const id of await endpointIds()) {
        const model = bundle.endpoints[id].usage.model;
        assert(model, `${id}: usage.model missing`);
        const estimated = await estimateFor(id, inputFor(id).body);
        for (const amount of Object.values(estimated.evidence)) {
            assert(amount >= 0, id);
        }
        const keys = billedKeys(model);
        const flat = flatLines(model);
        // every flat component is evidenced at exactly 1 (engine-appended
        // complete vector — design D24/D26)
        for (const [flatKey, one] of Object.entries(flat)) {
            assertEquals(
                estimated.evidence[flatKey],
                one,
                `${id}: estimate misses flat key ${flatKey}`,
            );
        }
        if (keys.length === 0) {
            // flat-only doc: the vector IS the flat 1s (design D24)
            assertEquals(estimated.evidence, flat, id);
            continue;
        }
        // the card invariant, key-shaped (design D19/D24): every estimated
        // key must be a billed one (same card row prices estimate + settle),
        // and a metered model must promise SOMETHING beyond the flat 1s.
        // Full metered coverage is only demanded of single-metered docs — a
        // multi-metered composite may legitimately promise a subset
        // (linkedin: the input mode SELECTS which profile component bills;
        // "Short" selects none).
        const meteredEstimated = Object.keys(estimated.evidence)
            .filter((key) => !(key in flat));
        assert(
            meteredEstimated.length > 0,
            `${id}: estimate promises nothing for a metered model`,
        );
        for (const key of meteredEstimated) {
            assert(
                keys.includes(key),
                `${id}: estimate key ${key} is not billed by the model`,
            );
        }
        if (keys.length === 1) {
            assert(
                estimated.evidence[keys[0]] !== undefined,
                `${id}: estimate misses billed key ${keys[0]} — one card ` +
                    `row must price both the estimate and the settle`,
            );
        }
    }
});

Deno.test("apify settles: the card invariant + estimate accuracy (shared chain)", async () => {
    const bundle = await testBundle();
    const fixture = await loadFixture(`${HERE}fixtures/run-succeeded.json`);
    for (const id of await endpointIds()) {
        if (CUSTOM_BILLING.has(id.split("#")[1])) continue;
        const model = bundle.endpoints[id].usage.model;
        assert(model, id);
        const estimated = await estimateFor(id, inputFor(id).body);
        const settled = await runEndpoint({
            unit: await testSealedUnit(id),
            input: inputFor(id),
            mode: "replay",
            fixture,
        });
        // the card invariant, key-shaped at settle (design D19/D29):
        // every flat line settles as the engine-appended 1; every
        // settled metered key must be a billed one; a single-metered
        // doc must settle its one key, while a multi-metered composite
        // may legitimately settle a subset (D29 gated add-ons only
        // bill when their input switched them on) — but never nothing.
        const keys = billedKeys(model);
        const flat = flatLines(model);
        for (const [flatKey, one] of Object.entries(flat)) {
            assertEquals(
                settled.usage.evidence[flatKey],
                one,
                `${id}: settle misses flat key ${flatKey}`,
            );
        }
        const meteredSettled = Object.keys(settled.usage.evidence)
            .filter((key) => !(key in flat));
        for (const key of meteredSettled) {
            assert(
                keys.includes(key),
                `${id}: settled key ${key} is not billed by the model`,
            );
        }
        if (keys.length === 1) {
            assert(
                settled.usage.evidence[keys[0]] !== undefined,
                `${id}: settle misses billed key ${keys[0]}`,
            );
        } else if (keys.length > 1) {
            assert(
                meteredSettled.length > 0,
                `${id}: settle evidences nothing for a metered model`,
            );
        }
        // v1 estimateAccuracy posture: visible, not asserted (the shared
        // chain is synthetic — 2 items regardless of the estimate input)
        console.log(
            `[estimate-accuracy] ${id}: estimated=${
                JSON.stringify(estimated.evidence)
            } settled=${JSON.stringify(settled.usage.evidence)}`,
        );
    }
});

Deno.test("apify estimates: label spot checks (v1 parity)", async () => {
    // LIMIT_IS_EXACT: maxItems IS the count (leaf doc → unit-keyed);
    // 7 × the pinned $0.0004/result
    assertEquals(
        await estimateFor("apify#apidojo/tweet-scraper", {
            searchTerms: ["a"],
            maxItems: 7,
        }),
        { credits: { default: 0.0028 }, evidence: { RESULT: 7 } },
    );
    // ONE_PER_QUERY: one per multiplier entry; 3 × $0.0016 — the D29
    // remodel keys the base line by the card's `profile` component
    // (includeAboutSection defaults false: no about_account line)
    assertEquals(
        await estimateFor("apify#apify/instagram-profile-scraper", {
            usernames: ["a", "b", "c"],
        }),
        { credits: { default: 3 * 0.0016 }, evidence: { profile: 3 } },
    );
    // PER_QUERY_LIMIT: limit × queries; 8 × $0.0024 — keyed by the D29
    // card's `result` component (no gating input on: base line only)
    assertEquals(
        await estimateFor("apify#streamers/youtube-scraper", {
            searchQueries: ["x", "y"],
            maxResults: 4,
        }),
        { credits: { default: 0.0192 }, evidence: { result: 8 } },
    );
    // NO fallback constants (design D24): a body without the limiting knob
    // is REJECTED at validation — the estimate is deduced or the run never
    // starts (v1's DEFAULT_ESTIMATED_RESULTS = 3 posture is dead)
    {
        const unit = await testSealedUnit("apify#apidojo/tweet-scraper");
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({}),
                fetch: () => Promise.reject(new Error("no IO in estimate")),
            }),
        });
        const loaded = await engine.load(unit);
        let rejected = false;
        try {
            loaded.estimate({ body: { searchTerms: ["a"] } });
        } catch {
            rejected = true;
        }
        assert(rejected, "missing maxItems must reject, not fall back");
    }
    // flat-only endpoints: no metered promise — the engine derives the
    // whole vector from the model (leaf PER_CALL → the reserved CALL key,
    // D24) and folds the flat $0.002 request fee
    assertEquals(
        await estimateFor("apify#scraptik/tiktok-api", {
            type: "SEARCH",
            region: "US",
            url: "https://www.tiktok.com/@tiktok",
            keywords: ["deno"],
        }),
        { credits: { default: 0.002 }, evidence: { CALL: 1 } },
    );
    // linkedin-profile-search (maxItems 2 → ceil(2/25) = 1 page): "Short"
    // mode bills pages ONLY — no profile component selected (design D19);
    // 1 page × $0.05
    assertEquals(
        await estimateFor("apify#harvestapi/linkedin-profile-search", {
            profileScraperMode: "Short",
            searchQuery: "deno developer",
            maxItems: 2,
        }),
        { credits: { default: 0.05 }, evidence: { search_page: 1 } },
    );
    // the mode SELECTS the profile component: "Full" ⇒ full_profile
    // ($0.05 page + 2 × $0.0032 profiles)
    assertEquals(
        await estimateFor("apify#harvestapi/linkedin-profile-search", {
            profileScraperMode: "Full",
            searchQuery: "deno developer",
            maxItems: 2,
        }),
        {
            credits: { default: 0.05 + 2 * 0.0032 },
            evidence: { search_page: 1, full_profile: 2 },
        },
    );
    // …and "Full + email search" ⇒ full_profile_with_email
    // ($0.05 page + 2 × $0.008 profiles)
    assertEquals(
        await estimateFor("apify#harvestapi/linkedin-profile-search", {
            profileScraperMode: "Full + email search",
            searchQuery: "deno developer",
            maxItems: 2,
        }),
        {
            credits: { default: 0.066 },
            evidence: { search_page: 1, full_profile_with_email: 2 },
        },
    );
});

Deno.test("apify estimates: D29 gating spot checks (input-switched add-on lines)", async () => {
    // youtube-scraper: the base line is deduced (10 × 1 query) while the
    // two switched-on per-MINUTE lines appear at the D24 floor 0 (video
    // durations are unknowable pre-run — the line still shows, so holds
    // acknowledge the add-on). Credits fold: 10 × $0.0024 (the 0-minute
    // lines draw nothing); written as the same arithmetic creditsOf
    // performs — a 0.024 literal is float dust off.
    assertEquals(
        await estimateFor("apify#streamers/youtube-scraper", {
            searchQueries: ["x"],
            maxResults: 10,
            transcriptionAndSubtitle: "ALWAYS_TRANSCRIBE",
            aiVideoSummary: true,
        }),
        {
            credits: { default: 10 * 0.0024 },
            evidence: {
                result: 10,
                transcribe_minute: 0,
                ai_video_summary: 0,
            },
        },
    );
    // instagram-api-scraper: the two run modes bill at DIFFERENT rates
    // (the D29 fix — search items are NOT `result` items). Search mode:
    // 5 × $0.0035 under search_result + the $0.001 actor_start flat.
    assertEquals(
        await estimateFor("apify#apify/instagram-api-scraper", {
            search: "coffee",
            searchLimit: 5,
            resultsLimit: 1,
        }),
        {
            credits: { default: 0.001 + 5 * 0.0035 },
            evidence: { search_result: 5, actor_start: 1 },
        },
    );
    // …url mode: the SAME 5 items bill 5 × $0.0014 under `result`.
    assertEquals(
        await estimateFor("apify#apify/instagram-api-scraper", {
            directUrls: ["https://www.instagram.com/instagram/"],
            resultsLimit: 5,
            searchLimit: 1,
        }),
        {
            credits: { default: 0.001 + 5 * 0.0014 },
            evidence: { result: 5, actor_start: 1 },
        },
    );
    // linkedin-company-employees: the profileScraperMode enum (the
    // vendor's literal price-bearing strings) SELECTS the profile line.
    // Absent → the binding pins the actor's own default
    // "Full ($8 per 1k)" → full_profile ($0.015 start + 2 × $0.004).
    assertEquals(
        await estimateFor("apify#harvestapi/linkedin-company-employees", {
            companies: ["https://www.linkedin.com/company/microsoft"],
            maxItems: 2,
        }),
        {
            credits: { default: 0.015 + 2 * 0.004 },
            evidence: { full_profile: 2, actor_start: 1 },
        },
    );
    // "Short ($4 per 1k)" → short_profile at the $0.0015 Business rate
    assertEquals(
        await estimateFor("apify#harvestapi/linkedin-company-employees", {
            companies: ["https://www.linkedin.com/company/microsoft"],
            profileScraperMode: "Short ($4 per 1k)",
            maxItems: 2,
        }),
        {
            credits: { default: 0.015 + 2 * 0.0015 },
            evidence: { short_profile: 2, actor_start: 1 },
        },
    );
    // "Full + email search ($12 per 1k)" → full_profile_with_email
    assertEquals(
        await estimateFor("apify#harvestapi/linkedin-company-employees", {
            companies: ["https://www.linkedin.com/company/microsoft"],
            profileScraperMode: "Full + email search ($12 per 1k)",
            maxItems: 2,
        }),
        {
            credits: { default: 0.015 + 2 * 0.008 },
            evidence: { full_profile_with_email: 2, actor_start: 1 },
        },
    );
});

// ---------------------------------------------------------------------------
// johnvc actors (add-apify-johnvc-actors): one estimate spot check per
// archetype, plus the input-gated lines
// ---------------------------------------------------------------------------

Deno.test("apify estimates: johnvc archetype spot checks", async () => {
    // A3 (Google Jobs): rows are jobs, ~10 per page — num_results 25 with
    // no page cap → 3 pages × $0.035 + 25 rows × $0.00001 + the start flat
    assertEquals(
        await estimateFor("apify#johnvc/google-jobs-scraper", {
            query: "software engineer",
            num_results: 25,
        }),
        {
            credits: { default: 3 * 0.035 + 25 * 0.00001 + 0.00001 },
            evidence: {
                page_processed: 3,
                default_dataset_item: 25,
                actor_start: 1,
            },
        },
    );
    // …and max_pagination caps the pages (2 of the 3)
    assertEquals(
        (await estimateFor("apify#johnvc/google-jobs-scraper", {
            query: "software engineer",
            num_results: 25,
            max_pagination: 2,
        })).evidence,
        { page_processed: 2, default_dataset_item: 20, actor_start: 1 },
    );
    // B (Google Images): cap × queries, the actor's own floor of 50 per
    // query applied — 2 queries at a requested 10 → 100 images
    assertEquals(
        (await estimateFor("apify#johnvc/google-images-api", {
            queries: ["a", "b"],
            maxResultsPerQuery: 10,
        })).evidence,
        { image_scraped: 100, default_dataset_item: 100, actor_start: 1 },
    );
    // C leaf (fuelprices): no cap knob → the D24 floor 0 on the one key
    // (a zero draw prunes out of the credits fold)
    assertEquals(
        await estimateFor("apify#johnvc/fuelprices", { search: "11507" }),
        { credits: {}, evidence: { RESULT: 0 } },
    );
    // E (Scholar): a non-paginated mode is ONE query regardless of max_pages
    assertEquals(
        (await estimateFor("apify#johnvc/google-scholar-api", {
            mode: "author_profile",
            author_id: "x",
            max_pages: 5,
        })).evidence,
        {
            query_executed: 1,
            default_dataset_item: 1,
            actor_start: 1,
            setup: 1,
        },
    );
    // D4 (Yandex reverse image): blocks of 10 — 23 requested → 30 billed
    assertEquals(
        (await estimateFor("apify#johnvc/yandex-reverse-image-search", {
            image_url: "https://example.com/a.jpg",
            max_results: 23,
        })).evidence,
        { result_returned: 30, default_dataset_item: 23, actor_start: 1 },
    );
    // A2 (Scrape-Yandex): pages × (1 + each vertical switched on) — 2 pages
    // with image search on → 4 pages
    assertEquals(
        (await estimateFor("apify#johnvc/scrape-yandex", {
            text: "python",
            max_pages: 2,
            include_image_search: true,
        })).evidence,
        { page_processed: 4, default_dataset_item: 4, setup: 1 },
    );
    // D3 (us-congress): pre-charged from the cap — the estimate IS the cap
    assertEquals(
        (await estimateFor(
            "apify#johnvc/us-congress-financial-disclosures-and-stock-trading-data",
            {
                Max_Results: 7,
            },
        )).evidence,
        { transaction_processed: 7, default_dataset_item: 7, setup: 1 },
    );
});

Deno.test("apify estimates: johnvc D29 gating spot checks (input-switched lines)", async () => {
    // Google Lens: search_type SELECTS the billed line; images come through
    // one door (uploads win over base64 over the URL); a request below the
    // actor's per-image minimum (40 exact) is held at the floor — 2 uploads
    // × max(5, 40) = 80 billed, 10 rows
    assertEquals(
        (await estimateFor("apify#johnvc/google-lens-api", {
            image_upload: ["f1", "f2"],
            image_url: "https://example.com/ignored.jpg",
            search_type: "exact_matches",
            max_results: 5,
        })).evidence,
        { exact_match_returned: 80, default_dataset_item: 10 },
    );
    // …and above the floor the request itself is the estimate (60 visual)
    assertEquals(
        (await estimateFor("apify#johnvc/google-lens-api", {
            image_url: "https://example.com/a.jpg",
            max_results: 60,
        })).evidence,
        { visual_match_returned: 60, default_dataset_item: 60 },
    );
    // Google Flights: fetch_booking_options promises the option line at the
    // D24 floor 0 (unknowable pre-run); off (the default) → no line
    assertEquals(
        (await estimateFor(
            "apify#johnvc/google-flights-data-scraper-flight-and-price-search",
            {
                departure_id: "LAX",
                arrival_id: "JFK",
                outbound_date: "2026-12-01",
                max_pages: 2,
                fetch_booking_options: true,
            },
        )).evidence,
        {
            page_processed: 2,
            default_dataset_item: 2,
            booking_option_processed: 0,
            actor_start: 1,
            setup: 1,
        },
    );
    // Google Local Services: a dataCid skips the location lookup
    assertEquals(
        (await estimateFor("apify#johnvc/google-local-services-api", {
            queries: ["plumber", "electrician"],
            dataCid: "123",
            maxResultsPerQuery: 4,
        })).evidence,
        { business_returned: 8, location_resolved: 0 },
    );
    // Google Hotels: the reviews mode switches to its per-item line
    // (promised at the floor 0 — the count is unknowable pre-run)
    assertEquals(
        (await estimateFor("apify#johnvc/google-hotels-search-scraper", {
            search_type: "reviews",
            property_token: "tok",
        })).evidence,
        {
            review_returned: 0,
            default_dataset_item: 0,
            actor_start: 1,
            setup: 1,
        },
    );
    // YouTube transcripts: basic metadata (the actor's default) is free;
    // include_extended_metadata promises one videometadata per video;
    // list_only bills none
    assertEquals(
        (await estimateFor("apify#johnvc/youtubetranscripts", {
            youtube_url: ["https://youtu.be/a", "https://youtu.be/b"],
        })).evidence,
        { videoprocessed: 2, default_dataset_item: 2, actor_start: 1 },
    );
    assertEquals(
        (await estimateFor("apify#johnvc/youtubetranscripts", {
            youtube_url: ["https://youtu.be/a", "https://youtu.be/b"],
            include_extended_metadata: true,
        })).evidence,
        {
            videoprocessed: 2,
            videometadata: 2,
            default_dataset_item: 2,
            actor_start: 1,
        },
    );
    assertEquals(
        (await estimateFor("apify#johnvc/youtubetranscripts", {
            channel: "@somechannel",
            list_only: true,
            max_videos: 5,
        })).evidence,
        { videoprocessed: 0, default_dataset_item: 5, actor_start: 1 },
    );
    // App Store reviews: a rating sort SELECTS the pricier review line; the
    // other sorts (and none) stay on the plain one
    for (const sort of ["mostfavorable", "mostcritical"]) {
        assertEquals(
            await estimateFor("apify#johnvc/apple-app-store-reviews-api", {
                product_ids: ["1", "2"],
                max_reviews: 10,
                sort,
            }),
            {
                credits: {
                    default: 20 * 0.00125 + 20 * 0.00001 + 0.00005 + 0.0175,
                },
                evidence: {
                    rating_sorted_review: 20,
                    default_dataset_item: 20,
                    actor_start: 1,
                    setup: 1,
                },
            },
        );
    }
    for (const sort of [undefined, "mostrecent", "mosthelpful"]) {
        assertEquals(
            (await estimateFor("apify#johnvc/apple-app-store-reviews-api", {
                product_ids: ["1", "2"],
                max_reviews: 10,
                ...(sort !== undefined ? { sort } : {}),
            })).evidence,
            { review: 20, default_dataset_item: 20, actor_start: 1, setup: 1 },
        );
    }
});

Deno.test("apify#johnvc/apple-app-store-reviews-api: a rating sort bills iOS rows on their own line", async () => {
    const id = "apify#johnvc/apple-app-store-reviews-api";
    const settle = async (sort: string) => {
        const fixture = structuredClone(
            await loadFixture(`${HERE}fixtures/run-succeeded.json`),
        );
        // the chain's last call returns the dataset rows
        fixture.calls[fixture.calls.length - 1].res.body = [
            { review_id: "1", app_platform: "ios" },
            { review_id: "2", app_platform: "ios" },
            { review_id: "3", app_platform: "macos" },
            { error: "app not found" },
        ];
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input: { body: { product_ids: ["1", "2", "3"], sort } },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        return result.usage;
    };
    // macOS rows bill as plain reviews; the error row bills only as stored
    assertEquals(await settle("mostcritical"), {
        credits: {
            default: 0.0006 + 2 * 0.00125 + 4 * 0.00001 + 0.00005 + 0.0175,
        },
        evidence: {
            review: 1,
            rating_sorted_review: 2,
            default_dataset_item: 4,
            actor_start: 1,
            setup: 1,
        },
    });
    assertEquals(await settle("mostrecent"), {
        credits: { default: 3 * 0.0006 + 4 * 0.00001 + 0.00005 + 0.0175 },
        evidence: {
            review: 3,
            default_dataset_item: 4,
            actor_start: 1,
            setup: 1,
        },
    });
});

// ---------------------------------------------------------------------------
// studio001 actors (add-apify-studio001-commerce-korea): estimate, D29 gating
// and zero-charge error-row settle checks
// ---------------------------------------------------------------------------

Deno.test("apify estimates: studio001 commerce & Korea spot checks", async () => {
    // TikTok Shop Products & Sellers: category listing mode vs PDP enrichment
    // vs direct product URL mode
    assertEquals(
        await estimateFor("apify#studio001/tiktok-shop-products-sellers-api", {
            mode: "category",
            categoryUrls: [
                "https://shop.tiktok.com/us/c/beauty-personal-care/601450",
            ],
            maxProductsPerTarget: 5,
        }),
        {
            credits: { default: 0.00005 + 5 * 0.0024 },
            evidence: { product_scraped: 5, actor_start: 1 },
        },
    );
    assertEquals(
        await estimateFor("apify#studio001/tiktok-shop-products-sellers-api", {
            mode: "category",
            categoryUrls: ["601450"],
            maxProductsPerTarget: 3,
            includeProductDetails: true,
        }),
        {
            credits: { default: 0.00005 + 3 * 0.0045 },
            evidence: { product_detail_scraped: 3, actor_start: 1 },
        },
    );
    assertEquals(
        (await estimateFor("apify#studio001/tiktok-shop-products-sellers-api", {
            mode: "auto",
            productUrls: ["1729400000000000001", "1729400000000000002"],
        })).evidence,
        { product_detail_scraped: 2, actor_start: 1 },
    );

    // TikTok Shop Best Sellers: curated preset expansion ('fashion' = 5 L1s)
    assertEquals(
        await estimateFor("apify#studio001/tiktok-shop-best-sellers-scraper", {
            categories: ["fashion"],
            maxProductsPerCategory: 10,
        }),
        {
            credits: { default: 0.00005 + 50 * 0.0018 },
            evidence: { bestseller_scraped: 50, actor_start: 1 },
        },
    );

    // TikTok Shop Seller Store: base storefront vs includeSkuDetails PDP line
    assertEquals(
        await estimateFor("apify#studio001/tiktok-shop-seller-store-scraper", {
            storeUrls: [
                "https://shop.tiktok.com/us/store/medicube-us/7495514739648989419",
            ],
            maxProductsPerStore: 4,
            includeSkuDetails: true,
        }),
        {
            credits: { default: 0.00005 + 4 * 0.0038 },
            evidence: { store_pdp_enriched: 4, actor_start: 1 },
        },
    );

    // Coupang: search, detail, and mixed search + productUrls
    assertEquals(
        await estimateFor("apify#studio001/coupang-search-detail-pro-api", {
            mode: "detail",
            productUrls: ["6137107869", "1473062788"],
        }),
        {
            credits: { default: 0.00005 + 2 * 0.0055 },
            evidence: { product_detail: 2, actor_start: 1 },
        },
    );
    assertEquals(
        (await estimateFor("apify#studio001/coupang-search-detail-pro-api", {
            mode: "search",
            queries: ["선크림"],
            productUrls: ["6137107869"],
            maxProductsPerQuery: 5,
        })).evidence,
        { product_scraped: 5, product_detail: 1, actor_start: 1 },
    );

    // Olive Young: storefront="both" doubles search queries; popular_keywords
    // has no cap knob → D24 floor 0
    assertEquals(
        await estimateFor("apify#studio001/oliveyoung-global-kr-beauty-api", {
            mode: "search",
            storefront: "both",
            queries: ["serum", "sunscreen"],
            maxProductsPerQuery: 10,
        }),
        {
            credits: { default: 0.00005 + 40 * 0.00079 },
            evidence: { product_extracted: 40, actor_start: 1 },
        },
    );
    assertEquals(
        await estimateFor("apify#studio001/oliveyoung-global-kr-beauty-api", {
            mode: "popular_keywords",
        }),
        {
            credits: { default: 0.00005 },
            evidence: { product_extracted: 0, actor_start: 1 },
        },
    );

    // Naver Blog & Cafe: default sources=["blog","cafe"] bills per source
    assertEquals(
        await estimateFor("apify#studio001/naver-blog-cafe-pro-scraper", {
            queries: ["올리브영 세럼"],
            maxPostsPerQuery: 5,
        }),
        {
            credits: { default: 0.00005 + 10 * 0.0014 },
            evidence: { post_extracted: 10, actor_start: 1 },
        },
    );

    // Shopify App Store: mixed search keyword + direct app handle + reviews
    assertEquals(
        await estimateFor("apify#studio001/shopify-app-store-intel-api", {
            targets: ["email marketing", "klaviyo-email-marketing"],
            maxAppsPerTarget: 5,
            includeReviews: true,
            maxReviewsPerApp: 4,
        }),
        {
            credits: { default: 0.00005 + 6 * 0.00075 + 24 * 0.0004 },
            evidence: {
                app_extracted: 6,
                review_extracted: 24,
                actor_start: 1,
            },
        },
    );

    // Google Ads Transparency: base ads vs extractCreativeAssets add-on
    assertEquals(
        await estimateFor(
            "apify#studio001/google-ads-transparency-direct-rpc",
            {
                domains: ["shopify.com"],
                searchQueries: ["Stripe"],
                maxAdsPerTarget: 10,
                extractCreativeAssets: true,
            },
        ),
        {
            credits: { default: 0.00005 + 20 * 0.0007 + 20 * 0.0014 },
            evidence: {
                ad_scraped: 20,
                creative_assets_extracted: 20,
                actor_start: 1,
            },
        },
    );
});

Deno.test("apify settles: studio001 zero-charge diagnostic rows bill $0 on metered lines", async () => {
    const base = await loadFixture(`${HERE}fixtures/run-succeeded.json`);
    const datasetRows: Json = [
        { status: "ok", recordType: "app", handle: "a" },
        {
            status: "blocked",
            recordType: "app",
            error: "WAF",
        },
        {
            status: "ok",
            recordType: "review",
            reviewId: "r1",
        },
    ];
    const errorFixture = {
        ...base,
        calls: base.calls.map((call, idx) =>
            idx === base.calls.length - 1
                ? {
                    ...call,
                    res: {
                        ...call.res,
                        body: datasetRows,
                    },
                }
                : call
        ),
    };
    const result = await runEndpoint({
        unit: await testSealedUnit(
            "apify#studio001/shopify-app-store-intel-api",
        ),
        input: inputFor("apify#studio001/shopify-app-store-intel-api"),
        mode: "replay",
        fixture: errorFixture,
    });
    assertEquals(result.httpStatus, 200);
    // 1 ok app + 1 ok review billed; the blocked row is $0
    assertEquals(result.usage, {
        credits: { default: 0.00005 + 0.00075 + 0.0004 },
        evidence: {
            app_extracted: 1,
            review_extracted: 1,
            actor_start: 1,
        },
    });
});

Deno.test("apify estimates: studio001 empty arrays estimate 0 metered items", async () => {
    assertEquals(
        await estimateFor(
            "apify#studio001/google-ads-transparency-direct-rpc",
            { domains: [] },
        ),
        {
            credits: { default: 0.00005 },
            evidence: { ad_scraped: 0, actor_start: 1 },
        },
    );
    assertEquals(
        await estimateFor("apify#studio001/naver-blog-cafe-pro-scraper", {
            queries: [],
            sources: ["blog"],
            maxPostsPerQuery: 5,
        }),
        {
            credits: { default: 0.00005 },
            evidence: { post_extracted: 0, actor_start: 1 },
        },
    );
    assertEquals(
        await estimateFor("apify#studio001/naver-blog-cafe-pro-scraper", {
            queries: ["올리브영 세럼"],
            sources: [],
            maxPostsPerQuery: 5,
        }),
        {
            credits: { default: 0.00005 },
            evidence: { post_extracted: 0, actor_start: 1 },
        },
    );
    for (
        const body of [{ mode: "search", queries: [] }, {
            mode: "search",
        }] as Json[]
    ) {
        assertEquals(
            await estimateFor(
                "apify#studio001/oliveyoung-global-kr-beauty-api",
                body,
            ),
            {
                credits: { default: 0.00005 },
                evidence: { product_extracted: 0, actor_start: 1 },
            },
        );
    }
    assertEquals(
        await estimateFor("apify#studio001/tiktok-shop-best-sellers-scraper", {
            categories: [],
            queries: [],
        }),
        {
            credits: { default: 0.00005 },
            evidence: { bestseller_scraped: 0, actor_start: 1 },
        },
    );
    assertEquals(
        await estimateFor("apify#studio001/tiktok-shop-products-sellers-api", {
            mode: "category",
            categoryUrls: [],
        }),
        {
            credits: { default: 0.00005 },
            evidence: { product_scraped: 0, actor_start: 1 },
        },
    );
    assertEquals(
        await estimateFor("apify#studio001/tiktok-shop-seller-store-scraper", {
            storeUrls: [],
        }),
        {
            credits: { default: 0.00005 },
            evidence: { store_product_scraped: 0, actor_start: 1 },
        },
    );
    for (
        const body of [{ mode: "search", queries: [] }, {
            mode: "search",
        }] as Json[]
    ) {
        assertEquals(
            await estimateFor(
                "apify#studio001/coupang-search-detail-pro-api",
                body,
            ),
            {
                credits: { default: 0.00005 },
                evidence: { product_scraped: 0, actor_start: 1 },
            },
        );
    }
    for (const body of [{ targets: [] }, {}] as Json[]) {
        assertEquals(
            await estimateFor(
                "apify#studio001/shopify-app-store-intel-api",
                body,
            ),
            {
                credits: { default: 0.00005 },
                evidence: { app_extracted: 0, actor_start: 1 },
            },
        );
    }
});

Deno.test("apify inputs: studio001 published numeric bounds enforced", async () => {
    const rejects = async (id: string, body: RunInput["body"]) => {
        const unit = await testSealedUnit(id);
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({}),
                fetch: () => Promise.reject(new Error("no IO in estimate")),
            }),
        });
        const loaded = await engine.load(unit);
        let rejected = false;
        try {
            loaded.estimate({ body });
        } catch (error) {
            rejected = String(error).includes("INVALID_INPUT");
        }
        assert(
            rejected,
            `${id}: expected INVALID_INPUT for ${JSON.stringify(body)}`,
        );
    };

    // maxTotalChargeUsd minimum 0 across studio001 actors (0 stays valid)
    await rejects("apify#studio001/google-ads-transparency-direct-rpc", {
        domains: ["shopify.com"],
        maxTotalChargeUsd: -1,
    });
    assertEquals(
        (await estimateFor(
            "apify#studio001/google-ads-transparency-direct-rpc",
            {
                domains: ["shopify.com"],
                maxAdsPerTarget: 2,
                maxTotalChargeUsd: 0,
            },
        )).evidence,
        { ad_scraped: 2, actor_start: 1 },
    );

    // minRating 0..5 and maxTotalChargeUsd >= 0 on Shopify App Store
    await rejects("apify#studio001/shopify-app-store-intel-api", {
        targets: ["email marketing"],
        minRating: 6,
    });
    await rejects("apify#studio001/shopify-app-store-intel-api", {
        targets: ["email marketing"],
        minRating: -0.1,
    });
    await rejects("apify#studio001/shopify-app-store-intel-api", {
        targets: ["email marketing"],
        maxTotalChargeUsd: -1,
    });
    assertEquals(
        (await estimateFor("apify#studio001/shopify-app-store-intel-api", {
            targets: ["klaviyo-email-marketing"],
            minRating: 5,
            maxTotalChargeUsd: 0,
        })).evidence,
        { app_extracted: 1, actor_start: 1 },
    );

    // Sibling actors preserve the same published bounds
    await rejects("apify#studio001/tiktok-shop-best-sellers-scraper", {
        categories: ["601450"],
        maxPriceUsd: -1,
    });
    await rejects("apify#studio001/tiktok-shop-best-sellers-scraper", {
        categories: ["601450"],
        minRating: 6,
    });
    await rejects("apify#studio001/coupang-search-detail-pro-api", {
        queries: ["선크림"],
        minRating: 5.5,
    });
    await rejects("apify#studio001/naver-blog-cafe-pro-scraper", {
        queries: ["올리브영 세럼"],
        maxTotalChargeUsd: -1,
    });
    await rejects("apify#studio001/oliveyoung-global-kr-beauty-api", {
        mode: "search",
        queries: ["serum"],
        maxTotalChargeUsd: -1,
    });
    await rejects("apify#studio001/tiktok-shop-products-sellers-api", {
        mode: "category",
        categoryUrls: ["601450"],
        minRating: 6,
    });
    await rejects("apify#studio001/tiktok-shop-seller-store-scraper", {
        storeUrls: ["7495514739648989419"],
        minRating: 6,
    });
});

// ---------------------------------------------------------------------------
// typed state: the doc's stateSchema rejects malformed state.data per tick
// ---------------------------------------------------------------------------

Deno.test("apify typed state: a poll fed corrupt state.data fails closed (INVALID_INPUT)", async () => {
    const unit = await testSealedUnit("apify#apidojo/tweet-scraper");
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: () => Promise.reject(new Error("must not reach the wire")),
        }),
    });
    const loaded = await engine.load(unit);
    let threw = false;
    try {
        await loaded.poll(inputFor("apify#apidojo/tweet-scraper"), {
            externalRunId: "RUN1",
            data: { datasetId: 42 } as never, // schema says string
            timing: {
                startedAt: "2026-01-01T00:00:00.000Z",
                startRequestMs: 5,
                attempts: 0,
                pollMsTotal: 0,
                deadlineAt: "2026-01-01T00:05:00.000Z",
            },
        });
    } catch (error) {
        threw = true;
        assert(String(error).includes("INVALID_INPUT"), String(error));
    }
    assert(threw, "corrupt state.data must fail closed");
});

Deno.test("apify: caller run-control query parameters are rejected before IO", async () => {
    const { assertRejects } = await import("@std/assert");
    for (const id of await endpointIds()) {
        const unit = await testSealedUnit(id);
        const loaded = await new Engine({
            transport: {
                execute: () => Promise.reject(new Error("unexpected IO")),
            },
        }).load(unit);
        loaded.estimate({ body: INPUTS[id.split("#")[1]], queryParams: {} });
        for (
            const key of [
                "memory",
                "timeout",
                "maxTotalChargeUsd",
                "webhooks",
                "build",
            ]
        ) {
            await assertRejects(
                async () =>
                    loaded.estimate({
                        body: INPUTS[id.split("#")[1]],
                        queryParams: { [key]: "test" },
                    }),
                Error,
                "INVALID_INPUT",
            );
        }
    }
});
