import { defineProvider, presets } from "@shared/core";

/**
 * run.cloud — cloud iOS simulators, Android emulators and Linux microVM
 * sandboxes for agents (https://api.run.cloud). Source of truth for every
 * route, body and response shape: the published TypeScript SDK
 * (`@run-cloud/sdk`, `SimulatorClient` and `cloud.sandboxes`) and
 * https://docs.run.cloud.
 *
 * Bearer-key REST on ONE pooled Monid account, the saperly posture: a
 * simulator session (`runcloud/simulator-session`) and a sandbox
 * (`runcloud/sandbox`) are OWNED resources, every session- or
 * sandbox-scoped endpoint gates its id against the workspace's ownership
 * window, and no endpoint lists the pooled account. One API key covers
 * both products.
 *
 * RATE CARD (https://run.cloud/pricing, read 2026-11-12): $0.02 per active
 * minute for iOS simulators and Android emulators alike, metered per second
 * from create until release or timeout. Every control call is free; the
 * whole cost is the session's active time, settled by the resource's
 * `reconcileUsage`.
 *
 * SANDBOX RATE CARD (https://run.cloud/pricing, read 2026-11-30): CPU
 * $0.00000492 per physical core-second, where one physical core is two
 * vCPUs, so $0.00000246 per vCPU-second; memory $0.00000083175 per
 * GiB-second. Both meter the reservation per second, and use above the
 * reservation bills at the same rates. Every sandbox call is free; the
 * whole cost is the `runcloud/sandbox` resource's two lines, read back
 * from run.cloud's per-sandbox cost record.
 */
export default defineProvider({
    name: "runcloud",
    meta: {
        displayName: "run.cloud",
        summary:
            "Cloud iOS simulators, Android emulators and Linux sandboxes an agent can start, drive and read.",
        description:
            "run.cloud gives an agent a real iOS simulator or Android " +
            "emulator in the cloud: start a session (optionally installing " +
            "an uploaded app), tap, swipe, type, press keys and hardware " +
            "buttons, open URLs and deep links, read the screen's " +
            "accessibility tree and the device logs, then stop it. Use it " +
            "to smoke-test a mobile app, reproduce a bug, or check a flow " +
            "end to end. Sessions are workspace-OWNED resources metered at " +
            "$0.02 per active minute, and they stop on their own after an " +
            "idle and a hard timeout. run.cloud also gives an agent an " +
            "isolated Linux microVM sandbox: create it, run commands, " +
            "write and read files, then destroy it. Sandboxes are owned " +
            "resources billed per second for the CPU and memory they " +
            "reserve, and they are destroyed at their timeout.",
        homepageUrl: "https://run.cloud",
        docsUrl: "https://docs.run.cloud",
        categories: ["mobile-simulators", "code-execution"],
        notes: [
            "Sessions and sandboxes are OWNED RESOURCES: session- and " +
            "sandbox-scoped endpoints only operate on ones this workspace " +
            "started; a foreign or unknown sessionId or sandboxId is a " +
            "uniform 404.",
            "Every session endpoint takes the `platform` and `sessionId` " +
            "that /start-session returned, as path parameters; a " +
            "mismatched platform answers 404.",
            "Session screen coordinates are normalized: x and y run from 0 " +
            "(left/top) to 1 (right/bottom). /read-screen returns each " +
            "element's normalized `center`, ready for /tap.",
            "A session interaction acknowledgement confirms dispatch, not that " +
            "the screen finished rendering; read the screen again if it " +
            "is still transitioning.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.run.cloud" },
    output: {
        // Monid's pooled org id, the session lease plumbing and the
        // sandbox placement fields never reach a workspace, on success or
        // error (deep omit).
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "orgId",
                "leaseId",
                "device",
                "hostId",
                "org_id",
                "host_id",
                "placement_class",
                "fleet_group",
            ]),
        fromError: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "orgId",
                "leaseId",
                "device",
                "hostId",
                "org_id",
                "host_id",
                "placement_class",
                "fleet_group",
            ]),
    },
});
