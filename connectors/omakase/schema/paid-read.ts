import type {
    HookLogger,
    LifecycleOutcome,
    LifecycleStartData,
    LifecycleUtils,
} from "@shared/core";

/**
 * The `lifecycle.start` of the two paid endpoints: send the read ONCE and
 * always end with a result. Omakase charges every read, a retry included,
 * and offers no idempotency key, so a second send is a second charge. (The provider's `Connection: close`
 * header stops the re-send Deno's fetch does by itself.)
 *
 *   - The engine never re-sends, but it throws every transport failure as
 *     `retriable`, which invites the host to. Here it becomes a 502 result.
 *     This also covers failures before the connection is made, which would
 *     be safe to retry: the transport does not tell them apart.
 *   - A body cut short can arrive as a complete one (HTTP/2), so a 2xx that
 *     is not a JSON object counts as lost too.
 */
export const startPaidRead = async (
    { data, utils, logger }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const res = await utils.request()
        .catch((error) => {
            // only a failure in transit: a missing key must still throw
            if (error?.retriable === true) return undefined;
            throw error;
        });
    const lost = res === undefined ||
        (res.status >= 200 && res.status < 300 &&
            (res.body === null || typeof res.body !== "object" ||
                Array.isArray(res.body)));
    if (lost) {
        logger.error(
            "Omakase's answer was lost: the caller is not charged, the " +
                "Omakase account may be",
            { url: data.request.url, status: res?.status ?? 0 },
        );
        return {
            kind: "COMPLETED",
            httpStatus: 502,
            output: {
                error: {
                    code: "incomplete_answer",
                    message: "The provider's answer did not arrive in full. " +
                        "The provider may have charged for this read, and " +
                        "charges again if it is sent again.",
                },
            },
        };
    }
    return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
};
