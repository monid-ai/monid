import {
    directTransport,
    type PreparedRequest,
    relayTransport,
} from "@monid/connector-engine";
const req: PreparedRequest = {
    provider: "ukiyo",
    method: "POST",
    url: "https://pay.u-kiyo.ai/api/machine/gpu-blocks",
    headers: {},
    query: {},
    body: {},
    timeouts: { requestMs: 30000 },
};
const response = await directTransport().execute(req);
const required = JSON.parse(
    atob(response.headers?.["payment-required"] ?? "e30="),
);
let relayError;
try {
    await relayTransport({
        relayUrl: "https://example.invalid",
        callerAuth: async () => "",
    }).execute(req);
} catch (e) {
    relayError = { code: (e as any).code, message: (e as Error).message };
}
const inspect = await fetch("https://api.monid.ai/v1/inspect", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
        provider: "ukiyo",
        endpoint: "/api/machine/gpu-blocks",
    }),
    redirect: "error",
});
const inspection = await inspect.text();
const catalog = await fetch(
    "https://api.monid.ai/public/v1/endpoints?q=ukiyo&limit=10",
);
console.log(JSON.stringify(
    {
        testedAt: new Date().toISOString(),
        spending: 0,
        signedPaymentsSent: 0,
        publicTransport: {
            httpStatus: response.status,
            x402Version: required.x402Version,
            indicative: required.accepts?.[0]?.extra?.ukiyoIndicative === true,
            note:
                "Empty-body discovery only; no binding quote, legal acceptance or purchase.",
        },
        publicHostedRelay: relayError,
        hostedInspect: { httpStatus: inspect.status, body: inspection },
        hostedCatalog: {
            httpStatus: catalog.status,
            body: await catalog.json(),
        },
    },
    null,
    2,
));
