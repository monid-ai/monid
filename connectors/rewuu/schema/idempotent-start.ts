import type {
    HookLogger,
    LifecycleOutcome,
    LifecycleStartData,
    LifecycleUtils,
} from "@shared/core";

/**
 * The start of the two POSTs, authored once so both docs intern ONE fn
 * table entry: send the compiled request with the run's own id as
 * `Idempotency-Key`.
 *
 * WHY: Rewuu's `POST /events` REQUIRES an Idempotency-Key (1 to 128 visible
 * ASCII characters, no commas or spaces), and `POST /forms` accepts one
 * (a UUID) so that a retry with the same key and settings returns the form
 * it already made. A declarative request cannot carry a caller-supplied
 * header, and a static one would make every run look like a retry of the
 * first. The engine mints a UUID per run and hands it in `data.run.runId`;
 * the key is therefore stable across a run's phases and unique across runs.
 *
 * Both keys stay within Rewuu's own rules: a UUID is 36 visible ASCII
 * characters with no commas, and is the exact shape POST /forms demands.
 *
 * The request itself is the doc's compiled `request` (method, URL, body and
 * static headers); auth is injected at egress for the same origin, as for
 * every lifecycle call.
 */
export const startWithIdempotencyKey = async (
    { data, utils }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const res = await utils.request({
        headers: { "Idempotency-Key": data.run.runId },
    });
    return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
};
