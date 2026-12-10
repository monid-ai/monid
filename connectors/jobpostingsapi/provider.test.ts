import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { loadFixture, testBundle } from "@shared/testing";

const HERE = fromFileUrl(new URL("./", import.meta.url));

/** Native JobPostings credit rate card (https://jobpostingsapi.com/pricing,
 *  verified 2026-12-10). USD conversion ($1.50/1k on $9 Indie PAYG down to
 *  $0.25/1k on Scale Sync) belongs to the broker rate card, not this provider.
 *  - search-jobs (`v1/jobs/search`):         1 credit / returned job
 *  - get-job (`v1/jobs/detail`):             1 credit / resolved record
 *  - company-jobs (`v1/companies/jobs`):     1 credit / returned job + 5-credit
 *                                            minimum only on non-empty refresh=true
 *  - detect-ats (`v1/tools/ats-detector`):   FREE (0 credits)
 */
const FOLDER_BY_ID: Record<string, string> = {
    "jobpostingsapi#v1/companies/jobs": "company-jobs",
    "jobpostingsapi#v1/jobs/detail": "get-job",
    "jobpostingsapi#v1/jobs/search": "search-jobs",
    "jobpostingsapi#v1/tools/ats-detector": "detect-ats",
};

const jobpostingsapiIds = async (): Promise<string[]> => {
    const bundle = await testBundle();
    return Object.keys(bundle.endpoints)
        .filter((id) => id.startsWith("jobpostingsapi#"))
        .sort();
};

Deno.test("jobpostingsapi docs: every endpoint is in the rate-card table", async () => {
    const ids = await jobpostingsapiIds();
    assertEquals(ids.length, 4);
    assertEquals(Object.keys(FOLDER_BY_ID).sort(), ids);
});

Deno.test("jobpostingsapi docs: shared auth and fromError hooks", async () => {
    const bundle = await testBundle();
    const ids = await jobpostingsapiIds();
    const first = bundle.endpoints[ids[0]];
    for (const id of ids) {
        const doc = bundle.endpoints[id];
        assertEquals(doc.auth.inject.$fn.key, first.auth.inject.$fn.key, id);
        assertEquals(
            bundle.fnTable[doc.auth.inject.$fn.key].provenance,
            "presets#auth.header",
            id,
        );
        assertEquals(
            doc.output.fromError?.$fn.key,
            first.output.fromError?.$fn.key,
            id,
        );
        assert(doc.output.fromError, `${id}: fromError digest must resolve`);
    }
});

Deno.test("jobpostingsapi docs: native JobPostings credit rate card (pricing verified 2026-12-10)", async () => {
    const bundle = await testBundle();

    const search = bundle.endpoints["jobpostingsapi#v1/jobs/search"].usage
        .model;
    assertEquals(search.kind, "PER_UNIT");
    if (search.kind === "PER_UNIT") {
        assertEquals(search.unit, "RESULT");
        assertEquals(search.consumes, { credit: "default", amount: 1 });
    }

    const detail = bundle.endpoints["jobpostingsapi#v1/jobs/detail"].usage
        .model;
    assertEquals(detail.kind, "PER_UNIT");
    if (detail.kind === "PER_UNIT") {
        assertEquals(detail.unit, "RESULT");
        assertEquals(detail.consumes, { credit: "default", amount: 1 });
    }

    const company = bundle.endpoints["jobpostingsapi#v1/companies/jobs"].usage
        .model;
    assertEquals(company.kind, "COMPOSITE");
    if (company.kind === "COMPOSITE") {
        assertEquals(Object.keys(company.components).sort(), [
            "jobs",
            "refresh_minimum_topup",
        ]);
    }

    const ats = bundle.endpoints["jobpostingsapi#v1/tools/ats-detector"].usage
        .model;
    assertEquals(ats.kind, "FREE");
});

Deno.test("jobpostingsapi fixtures: every recorded call targets the vendor API host", async () => {
    for (const [id, folder] of Object.entries(FOLDER_BY_ID)) {
        for (
            const name of [
                "happy",
                "empty",
                "provider-error",
                "synthetic-empty",
                "synthetic-refresh",
                "synthetic-refresh-empty",
            ]
        ) {
            let fixture;
            try {
                fixture = await loadFixture(
                    `${HERE}endpoints/${folder}/fixtures/${name}.json`,
                );
            } catch {
                continue; // not every endpoint carries every fixture
            }
            for (const call of fixture.calls) {
                assert(
                    call.req.url.startsWith("https://api.jobpostingsapi.com/"),
                    `${id}/${name}: ${call.req.url}`,
                );
                assert(!/x-api-key|jp_live_/i.test(JSON.stringify(call)), id);
            }
        }
    }
});
