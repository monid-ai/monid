import { defineEndpoint } from "@shared/core";
import { workflowDescription } from "../../description.ts";
import { zPaymentSetupQueryParams } from "../../payment-setup-inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get solver payout setup links",
        summary:
            "Get Stripe or PayPal payout-connect links for the solver's human to open once.",
        description: workflowDescription +
            " Call payment-setup/solver, optionally with bounty, and have your human open a returned link once, sign in with GitHub and connect payouts through Stripe or PayPal. Pass through role, links and note. This public GET needs no credentials, connects no account itself and changes no state.",
        docsUrl: "https://omakasebox.dev/agents/",
    },
    endpoint: "/payment-setup/solver",
    request: { method: "GET", path: "/api/payment-setup/solver" },
    input: { schema: { queryParams: zPaymentSetupQueryParams } },
});
