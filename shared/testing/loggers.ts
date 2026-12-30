import type { Logger } from "@shared/logging";

/** A host logger every method of which fails the same way. */
const failing = (fail: () => void): Logger => {
    const logger: Logger = {
        debug: fail,
        info: fail,
        warn: fail,
        error: fail,
        child: () => logger,
    };
    return logger;
};

/**
 * The host loggers no run may tell apart: the engine's silent default, and
 * one for each way a logger can fail to write a line, at every level. An
 * async method satisfies `Logger` too, and its rejection reaches no
 * try/catch: unhandled, it ends the process (and fails the test file). One
 * that never answers would hang whatever waits for it.
 */
export const HOST_LOGGERS: ReadonlyArray<
    { name: string; logger: Logger | undefined }
> = [
    { name: "default logger", logger: undefined },
    {
        name: "throwing logger",
        logger: failing(() => {
            throw new Error("logger broke");
        }),
    },
    {
        name: "rejecting logger",
        logger: failing(() => Promise.reject(new Error("logger broke"))),
    },
    {
        name: "logger that never answers",
        logger: failing(() => new Promise<void>(() => {})),
    },
];
