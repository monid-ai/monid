import type { Transport } from "@monid/connector-engine";
import { type NativeHost, nativePaymentTransport } from "./transport.ts";
/** Install at Monid's existing transport construction seam, with a trusted,
 * customer-bound NativeHost. This is not a public account or registration API. */
export function bindUkiyoNativePayments(
    existing: Transport,
    host: NativeHost,
): Transport {
    const ukiyo = nativePaymentTransport(host);
    return {
        execute: (request) =>
            request.provider === "ukiyo"
                ? ukiyo.execute(request)
                : existing.execute(request),
    };
}
