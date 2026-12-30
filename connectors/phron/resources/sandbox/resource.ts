import { z } from "zod";
import { defineResource, Unit } from "@shared/core";

/**
 * phron/sandbox — one Sandbox this workspace created. One line bills it: what
 * Phron says it has cost up to now (`Sandbox.costToDate`: running seconds and
 * paused state). Phron's figure counts from the creation, and a Sandbox lives
 * at most 28 days, inside the first period, so it IS the period's cumulative
 * meter.
 */
export default defineResource({
    slug: "sandbox",
    meta: {
        displayName: "Sandbox",
        summary: "A Linux sandbox, billed by the second.",
        description:
            "A Phron Sandbox owned by your workspace. Billed by the second " +
            "while it runs, for its vCPUs, memory and disk, and for its kept " +
            "state while paused. Commands and file calls cost nothing extra. " +
            "The card price is a Standard Sandbox; a Devbox costs more " +
            "(https://phron.net/pricing/devbox/).",
        docsUrl: "https://phron.net/docs/sandboxes/billing/",
    },
    data: z.strictObject({
        name: z.string().optional(),
        location: z.string().optional(),
        vcpus: z.number().optional(),
        memoryGib: z.number().optional(),
    }),
    usage: {
        period: { unit: "MONTH", count: 1, anchor: "CREATION_TIME" },
        lines: {
            // for the card: an hour of a Standard Sandbox with 2 vCPU, 4 GiB
            // and 16 GiB of disk. A Devbox of that size costs more (0.011
            // Standard, 0.0152 Performance). The reconcile bills each
            // Sandbox's own cost.
            sandbox: {
                price: {
                    unit: Unit.SECOND,
                    every: 3600,
                    consumes: { credit: "default", amount: 0.0073 },
                },
            },
        },
    },
    reconcileUsage: {
        sandbox: {
            everyMs: 3_600_000,
            get: async ({ data, utils }) => {
                const $ = utils.json;
                const res = await utils.http({
                    method: "POST",
                    path: "/zonhoren.phron.v1.SandboxService/GetSandbox",
                    body: { sandboxId: data.resource.externalId },
                });
                // a failed read retries; it never settles 0
                if (res.status < 200 || res.status >= 300) {
                    throw new Error(
                        "phron sandbox read failed with HTTP " + res.status,
                    );
                }
                const cost = $.optionalStr(res.body, "$.sandbox.costToDate");
                const currency = $.optionalStr(res.body, "$.sandbox.currency");
                if (cost === undefined || currency !== "USD") {
                    throw new Error(
                        "phron sandbox has no US dollar cost to read (" +
                            (currency ?? "no currency") + ")",
                    );
                }
                const amount = Number(cost);
                if (!Number.isFinite(amount) || amount < 0) {
                    throw new Error("phron sandbox cost is not a number");
                }
                return { consumes: { credit: "default", amount } };
            },
        },
    },
    lifecycle: {
        verify: async ({ data, utils }) => {
            const $ = utils.json;
            const res = await utils.http({
                method: "POST",
                path: "/zonhoren.phron.v1.SandboxService/GetSandbox",
                body: { sandboxId: data.resource.externalId },
            });
            if (res.status === 404) {
                return { active: false, inactiveReason: "not_found" };
            }
            if (res.status < 200 || res.status >= 300) {
                throw new Error(
                    "phron sandbox verify failed with HTTP " + res.status,
                );
            }
            const state = $.optionalStr(res.body, "$.sandbox.state");
            if (
                state === "SANDBOX_STATE_DELETING" ||
                state === "SANDBOX_STATE_DELETED"
            ) {
                return { active: false, inactiveReason: state };
            }
            return { active: true };
        },
        release: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/zonhoren.phron.v1.SandboxService/DeleteSandbox",
                body: { sandboxId: data.resource.externalId },
            });
            // already gone is released
            if (res.status !== 404 && (res.status < 200 || res.status >= 300)) {
                throw new Error(
                    "phron sandbox delete failed with HTTP " + res.status,
                );
            }
            return { released: true };
        },
    },
});
