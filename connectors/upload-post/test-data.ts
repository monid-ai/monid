import { assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, OwnedResource, RunInput, SealedUnit } from "@shared/core";
import {
    type Fixture,
    loadEndpoint,
    loadFixture,
    testSealedUnit,
} from "@shared/testing";

/**
 * Shared by the upload-post tests. Chains are SYNTHETIC, shaped on
 * Upload-Post's public docs. Ownership is the fixture's story: `resources`
 * seeds the reader, and a refusal with NO fixture proves the fn made no
 * upstream call at all.
 */

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
export const fixture = (name: string) => loadFixture(`${FIXTURES}${name}.json`);

export const PROFILE = "monid-run-1";
export const FOREIGN_PROFILE = "monid-run-other";
export const REQUEST = "7b2c2f5e-1234-4a6f-9f1d-a1b2c3d4e5f6";
export const JOB = "b1b2c3d4e5f67890a1b2c3d4e5f67890";
export const NO_USAGE = { credits: {}, evidence: {} };

export const OWNED: OwnedResource[] = [{
    resource: "upload-post/profile",
    externalId: PROFILE,
    data: { name: "Acme" },
}];

export const asRecord = (value: Json) => value as Record<string, Json>;

/** The schema gate, proven through the pure estimate: no fixture, no wire. */
export const rejects = async (id: string, input: RunInput) =>
    await assertRejects(
        async () =>
            (await loadEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "replay",
            })).estimate(input),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );

/** One upstream answer, for an endpoint's provider-error case. */
export const vendorAnswer = (
    unit: SealedUnit,
    method: string,
    path: string,
    status: number,
    body: Json,
): Fixture => ({
    name: `vendor-${status}`,
    description: `Upload-Post answers ${status} on ${method} ${path}`,
    calls: [{
        req: {
            method,
            url: `${new URL(unit.doc.request.url).origin}${path}`,
        },
        res: { status, body },
    }],
});
