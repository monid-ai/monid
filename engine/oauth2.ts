/**
 * OAuth 2.0 client credentials (RFC 6749 section 4.4) for a doc that declares
 * `auth.oauth2`: the injector trades the client ID and secret for a
 * short-lived access token and hands the auth fn that token as `apiKey`, so
 * the secret leaves only for the declared token URL and no connector fn ever
 * sees either.
 *
 * Runs wherever `applyAuth` runs (directTransport here; a hosted relay that
 * runs the same procedure). A token is kept until a minute before it expires,
 * and concurrent calls share one exchange.
 */
import { EngineError, EngineErrorCode } from "./errors.ts";

/** Returns an access token for the client at `tokenUrl`. */
export type TokenSource = (
    tokenUrl: string,
    params: Record<string, string>,
    opts: { provider: string; requestMs: number },
) => Promise<string>;

/** Refresh this long before the issuer's expiry. */
const EXPIRY_MARGIN_MS = 60_000;
/** Used when the issuer names no `expires_in`. */
const DEFAULT_LIFETIME_S = 300;
/** The exchange's own limit: it is shared, so no one caller's budget sets it. */
const EXCHANGE_MS = 30_000;

/** This caller's bound on a shared exchange, which runs on for the others. */
function within(
    exchange: Promise<string>,
    opts: { provider: string; requestMs: number },
): Promise<string> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => {
        timer = setTimeout(
            () =>
                reject(
                    new EngineError(
                        EngineErrorCode.EXECUTION_FAILED,
                        `token request timed out for ${opts.provider}`,
                    ),
                ),
            opts.requestMs,
        );
    });
    return Promise.race([exchange, late]).finally(() => clearTimeout(timer));
}

export function createTokenSource(
    fetchImpl: typeof fetch = (input, init) => fetch(input, init),
    now: () => number = Date.now,
): TokenSource {
    const tokens = new Map<string, { token: string; until: number }>();
    const pending = new Map<string, Promise<string>>();

    return (tokenUrl, params, opts) => {
        const { clientId, clientSecret } = params;
        const key = JSON.stringify([tokenUrl, clientId, clientSecret]);
        const held = tokens.get(key);
        if (held !== undefined && now() < held.until) {
            return Promise.resolve(held.token);
        }
        const running = pending.get(key);
        if (running !== undefined) return within(running, opts);

        const exchange = async (): Promise<string> => {
            // RFC 6749 section 2.3.1: each half is form-encoded before the
            // pair is base64-encoded.
            const basic = btoa(
                encodeURIComponent(clientId) + ":" +
                    encodeURIComponent(clientSecret),
            );
            // `expires_in` counts from when the issuer answered, which is
            // no earlier than now
            const asked = now();
            let status: number;
            let text: string;
            try {
                const response = await fetchImpl(tokenUrl, {
                    method: "POST",
                    headers: {
                        "authorization": "Basic " + basic,
                        "content-type": "application/x-www-form-urlencoded",
                        "accept": "application/json",
                    },
                    body: "grant_type=client_credentials",
                    // never carry the credentials to another address
                    redirect: "manual",
                    signal: AbortSignal.timeout(EXCHANGE_MS),
                });
                status = response.status;
                text = await response.text();
            } catch (error) {
                throw new EngineError(
                    EngineErrorCode.EXECUTION_FAILED,
                    `token request failed for ${opts.provider}: ${error}`,
                    { cause: error },
                );
            }
            // the body is never quoted: it can echo what was sent
            if (status === 429 || status >= 500) {
                throw new EngineError(
                    EngineErrorCode.EXECUTION_FAILED,
                    `token endpoint of ${opts.provider} answered HTTP ${status}`,
                );
            }
            let parsed: { access_token?: unknown; expires_in?: unknown } = {};
            try {
                parsed = JSON.parse(text);
            } catch {
                // handled below: no token
            }
            const token = parsed?.access_token;
            if (status !== 200 || typeof token !== "string" || token === "") {
                throw new EngineError(
                    EngineErrorCode.MISSING_CREDENTIAL,
                    `token endpoint of ${opts.provider} refused the client ` +
                        `credentials (HTTP ${status})`,
                );
            }
            const lifetime = typeof parsed.expires_in === "number"
                ? parsed.expires_in
                : DEFAULT_LIFETIME_S;
            tokens.set(key, {
                token,
                until: asked + lifetime * 1000 - EXPIRY_MARGIN_MS,
            });
            return token;
        };

        const started = exchange().finally(() => pending.delete(key));
        pending.set(key, started);
        return within(started, opts);
    };
}

/** The process-wide source a host gets when it names none. */
export const defaultTokenSource: TokenSource = createTokenSource();
