import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assembleUsage,
    flatLines,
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
    // ---- khadinakbar actors (add-apify-khadinakbar-actors): the shared
    // chain's two {id,title} rows land on the main line; input-gated
    // add-on lines stay 0 (their switches are off in test-inputs.json)
    "khadinakbar/aliexpress-all-in-one-scraper": {
        result: 2,
        detailed_result: 0,
    },
    "khadinakbar/cargurus-scraper": { listing_scraped: 2, details_added: 0 },
    "khadinakbar/etsy-all-in-one-scraper": {
        result_item: 2,
        product_detail: 0,
        review_history: 0,
    },
    "khadinakbar/foundit-jobs-scraper": { job_found: 2, job_enriched: 0 },
    "khadinakbar/github-deep-scraper": { result: 2, deep_result: 0 },
    "khadinakbar/google-patents-scraper": {
        patent_found: 2,
        patent_detailed: 0,
    },
    "khadinakbar/instagram-highlights-scraper": {
        story_item: 2,
        highlight_found: 0,
        active_story_lookup: 0,
    },
    "khadinakbar/monster-jobs-scraper": {
        job_found: 2,
        job_detail_enriched: 0,
    },
    "khadinakbar/myntra-product-scraper": {
        product_scraped: 2,
        product_detailed: 0,
    },
    "khadinakbar/search-bluesky-posts": {
        post_scraped: 2,
        profile_scraped: 0,
        follower_scraped: 0,
    },
    "khadinakbar/telegram-channel-scraper": { message: 2, channel_info: 0 },
    "khadinakbar/tiktok-shop-creators-scraper": {
        showcase_checked: 2,
        creator_scraped: 2,
        profile_enriched: 0,
    },
    "khadinakbar/tiktok-trending-hashtags-scraper": {
        hashtag_extracted: 2,
        hashtag_deep_dive: 0,
    },
    "khadinakbar/uspto-trademark-batch-search": {
        trademark_result: 2,
        new_filing_found: 0,
        contact_email_found: 0,
        contact_phone_found: 0,
        pro_se_flag: 0,
        document_list_found: 0,
    },
    "khadinakbar/visa-sponsored-jobs-scraper": {
        job_found: 2,
        job_fit_scored: 0,
        resume_matched: 0,
    },
    "khadinakbar/walmart-reviews-scraper": {
        review_extracted: 2,
        product_summary: 0,
    },
    "khadinakbar/x-twitter-search-scraper": {
        x_search_result: 2,
        x_reply: 0,
        x_follower: 0,
        x_trend: 0,
    },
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

// khadinakbar actors (add-apify-khadinakbar-actors): one estimate spot check
// per doc, deduced from the bounded knobs; gated add-on lines appear only
// when their switch is on
Deno.test("apify estimates: khadinakbar spot checks", async () => {
    const cases: Array<[string, RunInput["body"], Record<string, number>]> = [
        ["instagram-highlights-scraper", {
            usernames: ["instagram", "natgeo"],
            maxHighlightsPerUser: 3,
            maxStoriesPerHighlight: 5,
            maxTotalItems: 100,
        }, { story_item: 30, highlight_found: 0, active_story_lookup: 0 }],
        ["tiktok-trending-hashtags-scraper", {
            countries: ["US", "GB"],
            maxResults: 5,
            deepDive: true,
            deepDiveMax: 3,
        }, { hashtag_extracted: 10, hashtag_deep_dive: 3 }],
        ["tiktok-trending-videos-scraper", {
            regions: ["US", "GB"],
            maxResults: 5,
        }, { trending_video: 10 }],
        ["amazon-bestsellers-scraper", {
            chartType: "bestsellers",
            categories: ["electronics", "books"],
            maxItemsPerCategory: 5,
        }, { bestseller_product: 10 }],
        ["aliexpress-all-in-one-scraper", {
            searchQueries: ["phone case", "usb c cable"],
            maxResults: 5,
            includeReviews: true,
            maxReviews: 3,
        }, { result: 40, detailed_result: 0 }],
        ["google-patents-scraper", {
            mode: "search",
            searchQueries: ["perovskite solar cell", "sodium ion battery"],
            enrichmentDepth: "deep",
            maxResults: 30,
        }, { patent_found: 0, patent_detailed: 30 }],
        ["telegram-channel-scraper", {
            channels: ["durov", "telegram"],
            postUrls: ["https://t.me/durov/123"],
            maxMessagesPerChannel: 5,
            includeChannelInfo: true,
        }, { message: 11, channel_info: 2 }],
        ["pinterest-profile-scraper", {
            usernames: ["nike", "ikea", "marthastewart"],
            maxItems: 2,
        }, { profile_scraped: 2 }],
        ["cargurus-scraper", {
            country: "US",
            postalCodes: ["10001", "60601"],
            maxResults: 5,
            includeDetails: true,
        }, { listing_scraped: 5, details_added: 5 }],
        ["uspto-trademark-batch-search", {
            searchTerms: ["star wars", "just do it", "nike"],
            maxResultsPerTerm: 4,
            includeProSeFlag: true,
        }, {
            trademark_result: 12,
            new_filing_found: 0,
            contact_email_found: 0,
            contact_phone_found: 0,
            pro_se_flag: 12,
            document_list_found: 0,
        }],
        ["tiktok-ads-scraper", { keyword: "skincare", maxResults: 25 }, {
            ad_scraped: 25,
        }],
        ["walmart-reviews-scraper", {
            itemIds: ["17835006350", "17835006351"],
            maxReviewsPerProduct: 5,
            includeProductSummary: true,
        }, { review_extracted: 10, product_summary: 2 }],
        ["importyeti-scraper", {
            searchQueries: ["Patagonia", "Nike"],
            hsCodes: ["6110"],
            startUrls: [{
                url: "https://www.importyeti.com/company/patagonia",
            }],
            maxResultsPerQuery: 5,
        }, { profile_scraped: 16 }],
        ["myntra-product-scraper", {
            search: "nike running shoes",
            productIds: ["1234567"],
            maxItems: 5,
        }, { product_scraped: 4, product_detailed: 1 }],
        ["tiktok-shop-creators-scraper", {
            searchQueries: ["tiktok shop finds", "amazon finds"],
            maxProfilesPerQuery: 5,
            maxProfilesScanned: 8,
            maxTotalCreators: 3,
            enrichProfiles: true,
        }, { showcase_checked: 8, creator_scraped: 3, profile_enriched: 3 }],
        ["foundit-jobs-scraper", { keywords: "data engineer", maxResults: 5 }, {
            job_found: 5,
            job_enriched: 0,
        }],
        ["visa-sponsored-jobs-scraper", {
            searchQuery: "engineer",
            aiFitCheck: true,
            maxResults: 5,
        }, { job_found: 5, job_fit_scored: 5, resume_matched: 0 }],
        ["search-bluesky-posts", {
            searchQuery: "open source",
            searchQueries: ["bluesky"],
            sort: "top",
            maxResults: 150,
            authorHandles: ["bsky.app"],
            profileHandles: ["bsky.app"],
            peopleSearch: ["journalist"],
            maxPeople: 10,
            followersOf: ["bsky.app"],
            maxFollowers: 20,
        }, { post_scraped: 350, profile_scraped: 11, follower_scraped: 20 }],
        ["vk-groups-scraper", {
            targets: ["vk", "club1"],
            searchQueries: ["gaming"],
            maxGroups: 10,
            maxGroupsPerSearch: 5,
        }, { group_scraped: 7 }],
        ["telegram-keyword-search-scraper", {
            queries: ["bitcoin", "ethereum"],
            maxResultsPerQuery: 5,
        }, { result_found: 10 }],
        ["github-deep-scraper", {
            mode: "code-search",
            query: "mcp server",
            maxResults: 5,
        }, { result: 0, deep_result: 5 }],
        ["etsy-all-in-one-scraper", {
            searchQueries: ["vintage lamp"],
            maxResults: 5,
            includeProductDetails: true,
            includeReviews: true,
            maxReviewsPerProduct: 3,
        }, { result_item: 0, product_detail: 5, review_history: 0 }],
        ["monster-jobs-scraper", {
            searchQuery: "registered nurse",
            maxResults: 5,
            enrichDetails: true,
        }, { job_found: 5, job_detail_enriched: 5 }],
        ["reddit-posts-comments-scraper", {
            subredditUrls: ["r/MachineLearning", "r/Python"],
            maxPosts: 5,
            maxCommentsPerPost: 3,
        }, { result_found: 22 }],
        ["x-twitter-search-scraper", {
            queries: ["ai agents"],
            maxResults: 10,
            includeReplies: true,
            maxRepliesPerTweet: 3,
            followerHandles: ["openai"],
            maxFollowersPerHandle: 50,
            maxExtraRows: 40,
        }, { x_search_result: 10, x_reply: 30, x_follower: 10, x_trend: 0 }],
    ];
    assertEquals(cases.length, 25);
    for (const [slug, body, metered] of cases) {
        assertEquals(
            (await estimateFor(`apify#khadinakbar/${slug}`, body)).evidence,
            { ...metered, actor_start: 1 },
            slug,
        );
    }
});

// Settlement checks for the six billing-evidence findings on
// add-apify-khadinakbar-actors. Rows are typed from the small live runs
// saved under the task _runs folder, with personal fields removed.
const settleWithRows = async (
    id: string,
    body: RunInput["body"],
    rows: unknown[],
) => {
    const fixture = structuredClone(
        await loadFixture(HERE + "fixtures/run-succeeded.json"),
    );
    const dataset = fixture.calls.find((call) =>
        call.req.url.includes("/items")
    );
    if (!dataset) throw new Error("run-succeeded fixture has no dataset call");
    dataset.res.body = rows as typeof dataset.res.body;
    return await runEndpoint({
        unit: await testSealedUnit(id),
        input: { body },
        mode: "replay",
        fixture,
    });
};

Deno.test("apify#khadinakbar/x-twitter-search-scraper: replies and followers settle on their own lines", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/x-twitter-search-scraper",
        { queries: ["ai agents"], maxResults: 2 },
        [
            { recordType: "tweet", tweetId: "1" },
            { recordType: "tweet", tweetId: "2" },
            { recordType: "reply", parentTweetId: "1", tweetId: "3" },
            { recordType: "reply", parentTweetId: "1", tweetId: "4" },
            { recordType: "follower", targetHandle: "apify" },
            { recordType: "following", targetHandle: "apify" },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.00005 + 2 * 0.002 + 2 * 0.001 + 2 * 0.0002 },
        evidence: {
            actor_start: 1,
            x_search_result: 2,
            x_reply: 2,
            x_follower: 2,
            x_trend: 0,
        },
    });
});

Deno.test("apify#khadinakbar/reddit-posts-comments-scraper: threaded comments settle as results", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/reddit-posts-comments-scraper",
        {
            subredditUrls: ["https://www.reddit.com/r/MachineLearning"],
            maxPosts: 2,
            maxCommentsPerPost: 2,
            outputFormat: "threads",
        },
        [
            {
                type: "thread",
                comment_count: 2,
                comments: [{ type: "comment" }, { type: "comment" }],
            },
            {
                type: "thread",
                comment_count: 2,
                comments: [{ type: "comment" }, { type: "comment" }],
            },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 0.005 + 6 * 0.0012 },
        evidence: { actor_start: 1, result_found: 6 },
    });
});

Deno.test("apify#khadinakbar/uspto-trademark-batch-search: add-ons settle only when found", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/uspto-trademark-batch-search",
        {
            searchTerms: ["just do it"],
            maxResultsPerTerm: 2,
            maxResults: 2,
            includeCorrespondentEmail: true,
            includeCorrespondentPhone: true,
            includeProSeFlag: true,
            includeDocumentList: true,
        },
        [
            {
                matchFound: true,
                correspondentEmails: ["[redacted]", "[redacted]"],
                attorneyEmail: "[redacted]",
                correspondentPhone: "[redacted]",
                noAttorneyOfRecord: false,
                documentCount: 7,
            },
            {
                matchFound: true,
                correspondentEmails: ["[redacted]"],
                attorneyEmail: null,
                correspondentPhone: null,
                noAttorneyOfRecord: true,
                documentCount: 11,
            },
            { matchFound: false, recordStatus: "CLEAR" },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, {
        actor_start: 1,
        trademark_result: 3,
        new_filing_found: 0,
        contact_email_found: 2,
        contact_phone_found: 1,
        pro_se_flag: 2,
        document_list_found: 2,
    });
});

Deno.test("apify#khadinakbar/cargurus-scraper: details settle only where detailsAdded", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/cargurus-scraper",
        {
            country: "US",
            postalCode: "10001",
            maxResults: 3,
            includeDetails: true,
        },
        [
            { listingId: "1", detailsAdded: true, detailsStatus: "added" },
            {
                listingId: "2",
                detailsAdded: false,
                detailsStatus: "unavailable",
            },
            { listingId: "3", detailsAdded: true, detailsStatus: "added" },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, {
        actor_start: 1,
        listing_scraped: 3,
        details_added: 2,
    });
});

Deno.test("apify#khadinakbar/etsy-all-in-one-scraper: scrape_mode assigns each billing line", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/etsy-all-in-one-scraper",
        {
            startUrls: [{ url: "https://www.etsy.com/shop/ExampleShop" }],
            maxResults: 2,
            includeProductDetails: true,
            includeReviews: true,
            includeShopSummary: true,
            includeFullReviewHistory: true,
        },
        [
            { scrape_mode: "shop_summary" },
            { scrape_mode: "product", listing_id: "1" },
            { scrape_mode: "review", listing_id: "1" },
            { scrape_mode: "product", listing_id: "2" },
            { scrape_mode: "review", listing_id: "2" },
            { scrape_mode: "review_history", review_id: "h1" },
            { scrape_mode: "review_history", review_id: "h2" },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, {
        actor_start: 1,
        result_item: 1,
        product_detail: 2,
        review_history: 2,
    });
});

Deno.test("apify#khadinakbar/importyeti-scraper: unavailable profile rows are not charged", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/importyeti-scraper",
        { searchQueries: ["Patagonia"], maxResultsPerQuery: 2 },
        [
            { enrichmentStatus: "enriched", companyName: "Example" },
            { enrichmentStatus: "enriched", companyName: "Example" },
            { enrichmentStatus: "enriched", companyName: "Example" },
            { enrichmentStatus: "unavailable", companyName: "Example" },
            { enrichmentStatus: "not_requested", companyName: "Example" },
            { enrichmentStatus: "not_requested", companyName: "Example" },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, {
        actor_start: 1,
        profile_scraped: 5,
    });
});

// Review follow-ups on add-apify-khadinakbar-actors: free rows are not
// billed, mixed Bluesky runs bill each row type on its own line, and
// estimates with no source or only extras count no search results.
Deno.test("apify#khadinakbar/telegram-channel-scraper: free summary rows are not billed as messages", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/telegram-channel-scraper",
        { channels: ["durov"], maxMessagesPerChannel: 5 },
        [
            { record_type: "message", message_id: 1 },
            { record_type: "message", message_id: 2 },
            { record_type: "channel_summary" },
            { record_type: "contacts_summary" },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, {
        actor_start: 1,
        message: 2,
        channel_info: 0,
    });
});

Deno.test("apify#khadinakbar/github-deep-scraper: notice rows are not billed", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/github-deep-scraper",
        { mode: "repo", repos: ["facebook/react", "bad entry"], maxResults: 2 },
        [
            { fullName: "facebook/react" },
            { _note: "bad entry", _status: 404 },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, {
        actor_start: 1,
        result: 1,
        deep_result: 0,
    });
});

Deno.test("apify#khadinakbar/amazon-bestsellers-scraper: note rows are not billed", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/amazon-bestsellers-scraper",
        {
            startUrls: [{
                url: "https://www.amazon.com/gp/bestsellers/electronics",
            }],
            includeNoteRows: true,
            maxItemsTotal: 5,
        },
        [
            { recordType: "product", rank: 1 },
            { recordType: "product", rank: 2 },
            { recordType: "note" },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, {
        actor_start: 1,
        bestseller_product: 2,
    });
});

Deno.test("apify#khadinakbar/search-bluesky-posts: mixed profile and follower runs bill each row type", async () => {
    const result = await settleWithRows(
        "apify#khadinakbar/search-bluesky-posts",
        { profileHandles: ["bsky.app"], followersOf: ["bsky.app"] },
        [
            { recordType: "profile", handle: "bsky.app" },
            { recordType: "follower", relation: "follower", handle: "a" },
            { recordType: "follower", relation: "follower", handle: "b" },
            { recordType: "follower", relation: "follower", handle: "c" },
        ],
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.evidence, {
        actor_start: 1,
        post_scraped: 0,
        profile_scraped: 1,
        follower_scraped: 3,
    });
});

Deno.test("apify estimates: empty Etsy sources and extras-only X requests count no results", async () => {
    const etsy = await estimateFor(
        "apify#khadinakbar/etsy-all-in-one-scraper",
        {
            searchQueries: [],
            startUrls: [],
        },
    );
    assertEquals(etsy.evidence.result_item, 0);
    assertEquals(etsy.evidence.product_detail, 0);
    const x = await estimateFor("apify#khadinakbar/x-twitter-search-scraper", {
        queries: [],
        followerHandles: ["openai"],
        maxResults: 1000,
        maxFollowersPerHandle: 1,
        maxExtraRows: 1,
    });
    assertEquals(x.evidence.x_search_result, 0);
    assertEquals(x.evidence.x_follower, 1);
});

Deno.test("apify estimates: Amazon subcategoryDepth 0 wins over includeSubcategories", async () => {
    const base = {
        startUrls: [{
            url: "https://www.amazon.com/gp/bestsellers/electronics",
        }],
        maxItemsPerCategory: 1,
        maxItemsTotal: 1000,
        subcategoryDepth: 0,
    };
    const off = await estimateFor(
        "apify#khadinakbar/amazon-bestsellers-scraper",
        { ...base, includeSubcategories: false },
    );
    const on = await estimateFor(
        "apify#khadinakbar/amazon-bestsellers-scraper",
        { ...base, includeSubcategories: true },
    );
    assertEquals(off.evidence.bestseller_product, 1);
    assertEquals(on.evidence.bestseller_product, 1);
});

Deno.test("apify estimates: Instagram live stories take the shared cap first", async () => {
    const result = await estimateFor(
        "apify#khadinakbar/instagram-highlights-scraper",
        {
            usernames: ["natgeo"],
            includeStories: false,
            includeActiveStories: true,
            maxTotalItems: 1,
        },
    );
    assertEquals(result.evidence.story_item, 1);
    assertEquals(result.evidence.highlight_found, 0);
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
