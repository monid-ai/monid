# AXELVIQ Domain Intelligence

Use `axelviq#v1/domain` to check DNS, MX, SPF, DMARC and TLS together. Supply a
bare domain in the Monid input.

```json
{ "queryParams": { "domain": "example.com" } }
```

For live use configure `AXELVIQ_CREDENTIALS_API_KEY` with an
[API.market key](https://api.market/store/axelviq/domain-intelligence) entitled
to this API. Each successful request counts as one call in Monid. Check the plan
before use and pace calls at one per second. The connector does not enforce
pacing. The [direct API](https://api.axelviq.com/openapi.json) uses x402
payments separately. This connector never initiates a payment.

Check `checkedAt` and `cached` before repeating a lookup. Reports may be cached
for five minutes. Inspect `email.spfLookupStatus` and `email.dmarcLookupStatus`
before interpreting empty arrays. An error leaves the policy unknown. Check
`ssl.status` before relying on `ssl.daysRemaining`.

Run offline with synthetic data and no credentials.

```sh
deno test --allow-read --allow-env --allow-write connectors/axelviq
```
