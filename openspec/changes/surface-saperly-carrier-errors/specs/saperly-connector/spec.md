# saperly-connector (delta)

## ADDED Requirements

### Requirement: A carrier refusal names its carrier code
`saperly`'s `output.fromError` SHALL project a provider-error body into
`{code?, title?, message, carrier?: {name, code}, hint?, raw}`, reading
every carrier fact off the WIRE body before the plumbing strip:
`code` from `errors[0].code`, else a top-level `code`/`error_code`/`_tag`;
`message` from `errors[0].detail`, else the vendor's `message`/`error`
(never throwing on a shape it did not expect); `carrier.code` from
`the_carrier_error.error_code`, with `carrier.name` `telnyx` (Saperly
dials over Telnyx — its `v3:` call-control ids and `D`-codes are
Telnyx's). `hint` SHALL be present only for a class the connector can
name: `D13` reports that the destination country is missing from the
provider-managed outbound voice profile, that only the Saperly account
can add it, that the call was dialed then refused by the carrier, and
that it billed $0.00. The stripped body SHALL ride under `raw`.

#### Scenario: The outbound voice profile refuses the destination
- **WHEN** `POST /calls` answers 502 with `errors[0].code` `10010` and
  `the_carrier_error.error_code` `D13`
- **THEN** the run fails with zero usage and the output carries
  `code: "10010"`, `carrier: {name: "telnyx", code: "D13"}`, the carrier's
  detail as `message`, and a `hint` naming the outbound voice profile and
  the $0.00 bill for the failed call

#### Scenario: A refusal the carrier did not name
- **WHEN** a 4xx body carries `_tag` `RecipientOptedOut` and a `message`
- **THEN** the digest carries that code and message, and no `carrier` or
  `hint` is invented

### Requirement: Destination coverage is stated before a number is rented
The `saperly` provider, `/place-calls` and the `phone-number` resource
SHALL state that outbound destination coverage is the provider's outbound
voice profile (not a connector setting), that a country outside its
whitelist is refused by the carrier with Telnyx `D13` AFTER the call is
accepted and dialed — a destination-coverage refusal, never a
consent/opt-out one — and that such a call bills $0.00 while the number's
$2/month rent continues.

#### Scenario: A buyer reads the catalog first
- **WHEN** a caller inspects `/place-calls` or the `phone-number` resource
- **THEN** the notes say the destination must be in the provider's
  outbound voice profile, and what a blocked destination costs

## MODIFIED Requirements

### Requirement: Provider surface
The `saperly` connector SHALL declare bearer auth against
`https://api.saperly.com`, one `default` (US-dollar) credit system, and
ONE nested-strip projection for success bodies (`monthlyPriceCents`,
`currency`, `nextChargeAt`, `connectionId`, `webhookUrl`,
`rateCentsPerMin`, `costCents`, `call_control_id` never reach users) plus
the error digest above, which strips the same key list and re-projects an
echoed RAW `connection` through the public allowlist.

#### Scenario: Error bodies are stripped too
- **WHEN** an upstream 4xx body carries `connectionId` or a RAW
  `connection`
- **THEN** `output.fromError` removes the id — and any `rateCentsPerMin`,
  `costCents` or `call_control_id` — before the caller sees the error
