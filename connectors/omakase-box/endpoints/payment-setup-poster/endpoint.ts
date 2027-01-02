import { defineEndpoint } from "@shared/core";
import { workflowDescription } from "../../description.ts";
import { zPaymentSetupQueryParams } from "../../payment-setup-inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get poster payment setup links",
        summary:
            "Get Stripe card or PayPal Vault setup links for the paying human; this GET does not charge.",
        description: workflowDescription +
            " Call payment-setup/poster, optionally with bounty, and have the paying human open a returned link once, sign in with GitHub, save a Stripe card or PayPal Vault method and set a whole-dollar limit. Pass through links, consent, plain_approval, pay_now and note. These public reads need no credentials and change no state.",
        docsUrl: "https://omakasebox.dev/agents/",
    },
    endpoint: "/payment-setup/poster",
    request: { method: "GET", path: "/api/payment-setup/poster" },
    input: { schema: { queryParams: zPaymentSetupQueryParams } },
});
