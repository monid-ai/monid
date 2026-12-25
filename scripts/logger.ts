import type { Logger } from "@shared/logging";

/**
 * The engine logger of the local CLIs: warnings and errors go to stderr
 * (stdout carries only the JSON result). A run that gives up on a live
 * vendor job says where it left it (stop verdict, externalRunId, runId)
 * only through its logger.
 */
export function stderrLogger(tag: string): Logger {
    const logger: Logger = {
        debug() {},
        info() {},
        warn: (message, fields) =>
            console.error(
                `[${tag}] warn: ${message}`,
                ...(fields ? [fields] : []),
            ),
        error: (message, fields) =>
            console.error(
                `[${tag}] error: ${message}`,
                ...(fields ? [fields] : []),
            ),
        child: () => logger,
    };
    return logger;
}
