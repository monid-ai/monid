# maildignity-connector (delta)

## ADDED Requirements

### Requirement: MailDignity provider definition
The provider SHALL declare name `maildignity`, Bearer authentication,
`https://maildignity.com/api/public/v1` as its base URL, timeouts of 30 s
request / 30 s run, the category `decision-models`, and one credit pool named
`default` for MailDignity checks. The usage model SHALL be per call, consuming
one check per successful call. A provider-level `output.fromError` SHALL map
the vendor's `error` or `message` field to the error message.

#### Scenario: A successful check costs one credit
- **WHEN** the check endpoint receives a 2xx response
- **THEN** usage settles as one MailDignity check

#### Scenario: A vendor error is not billed
- **WHEN** MailDignity answers 401 `{error: "Invalid or missing API key"}`
- **THEN** `isProviderError` is true, usage is zero, and the message is the
  vendor's error text

### Requirement: MailDignity check endpoint
The connector SHALL provide `maildignity#check` as a POST to `/check`. Input
SHALL require a non-empty `email_text`, accept an optional strict `prospect`
object with optional `name`, `company` and `role`, and accept `mode` as `full`
or `fast`, defaulting to `full`. Undeclared fields SHALL be rejected. Both modes
SHALL cost one check per call.

#### Scenario: A full check passes
- **WHEN** a caller submits `{email_text}` without `mode` and MailDignity returns verdict
  `PASS`
- **THEN** the wire request defaults `mode` to `full` and usage is one check

#### Scenario: A full check needs review
- **WHEN** MailDignity returns verdict `REVIEW` in `full` mode
- **THEN** the output carries the flagged issues with snippets, reasons and
  rewrites, and a `repaired_body`

#### Scenario: A fast check returns only the verdict and rules
- **WHEN** a caller submits `{email_text, mode: "fast"}`
- **THEN** the output carries `verdict` and `flagged` rules with scores, with no
  snippets, rewrites or `repaired_body`
- **AND** usage is one check

#### Scenario: Invalid input is rejected before the call
- **WHEN** `email_text` is empty, `mode` is not `full` or `fast`, or an
  undeclared field is present
- **THEN** the input is rejected and no request is sent
