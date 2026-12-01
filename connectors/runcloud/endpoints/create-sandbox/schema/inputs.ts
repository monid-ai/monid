import { z } from "zod";
import { zSandboxEnv } from "../../../schema/common.ts";

/**
 * POST /run-cloud/sandboxes body — the fields this connector sends
 * (https://docs.run.cloud/sandboxes/run-sandbox). The lifetime knobs
 * `idlePauseSeconds` and `onTimeout` are not caller fields here: the
 * endpoint fixes them (see endpoint.ts).
 */
export const zCreateSandboxBody = z.object({
    image: z.string().min(1).describe(
        "The base image to boot. Default runcloud/agent-base (Ubuntu 24.04 " +
            "with bash, python3, node and curl).",
    ).optional(),
    size: z.enum(["s-0.125", "s-0.25", "s-0.5", "s-1", "s-2", "s-4", "s-8"])
        .describe(
            "A size preset: s-0.125 is 0.125 vCPU and 512 MiB, s-0.25 is " +
                "0.25 vCPU and 512 MiB, s-0.5 is 0.5 vCPU and 1 GiB, s-1 is " +
                "1 vCPU and 2 GiB, s-2 is 2 vCPU and 4 GiB, s-4 is 4 vCPU " +
                "and 8 GiB, s-8 is 8 vCPU and 16 GiB. Omitted: 0.125 vCPU " +
                "and 128 MiB, the cheapest reservation.",
        ).optional(),
    name: z.string().max(128).describe(
        "A label you choose (at most 128 characters). Names are not unique.",
    ).optional(),
    env: zSandboxEnv.describe(
        "Environment variables for every command in the sandbox. Names " +
            "that start with SBX_ are reserved.",
    ).optional(),
    tags: z.record(
        z.string().min(1).max(64).regex(/^(?!newly\.|monid\.)[^:]+$/),
        z.string().max(256),
    ).describe(
        "Up to 32 key/value labels. Keys are 1-64 characters without ':' " +
            "and do not start with 'newly.' or 'monid.' (reserved); values are at most " +
            "256 characters.",
    ).optional(),
    timeoutSeconds: z.number().int().min(0).max(86_400).describe(
        "The sandbox lifetime in seconds. The sandbox is destroyed when it " +
            "ends.",
    ).optional(),
}).strict();
