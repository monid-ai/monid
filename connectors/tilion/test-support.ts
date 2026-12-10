import type { OwnedResource } from "@shared/core";
import {
    loadResource,
    runEndpoint,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";

/**
 * Shared fixtures of the Tilion replay tests: the ONE session every chain
 * in this connector was captured on (Tilion prod, 2026-12-07, team key),
 * its owned-resource row for the ownership gate, and a foreign id that
 * must answer the uniform 404.
 */
export const SESSION_ID = "sess_c3d0eb594c1049f6aca0c1800b889019";
export const FOREIGN_SESSION_ID = "sess_00000000000000000000000000000000";

export const OWNED: OwnedResource[] = [{
    resource: "tilion/browser-session",
    externalId: SESSION_ID,
    data: {
        session_id: SESSION_ID,
        region: "us",
        exit_tier: "datacenter",
        persona: "tenant-314e5055eb398f3f9fd71446",
        created_at: 1796626755.4034765,
        expires_at: 1796627055.413898,
    },
    syncedAt: "2026-12-07T06:59:15.000Z",
}];

export const ZERO_USAGE = { credits: {}, evidence: {} };

/**
 * One live session for a credential-gated live test: opened through the
 * compiled Open Browser unit on example.com, handed to `fn` as its owned
 * row, and released through the resource's release op (the real DELETE)
 * whatever `fn` does.
 */
export async function withLiveSession(
    fn: (owned: OwnedResource[], sessionId: string) => Promise<void>,
): Promise<void> {
    const opened = await runEndpoint({
        unit: await testSealedUnit("tilion#session"),
        input: { body: { start_url: "https://example.com/" } },
        mode: "live",
        resources: [],
    });
    const seed = opened.resources?.provisions?.[0];
    if (!seed) {
        throw new Error(
            "live open failed: " + JSON.stringify(opened.output),
        );
    }
    const row: OwnedResource = {
        resource: seed.resource,
        externalId: seed.externalId,
        data: seed.data,
        syncedAt: new Date().toISOString(),
    };
    try {
        await fn([row], seed.externalId);
    } finally {
        const resource = await loadResource({
            unit: await testResourceUnit("tilion/browser-session"),
            mode: "live",
        });
        await resource.release(row);
    }
}
