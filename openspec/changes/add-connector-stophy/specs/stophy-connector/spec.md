# stophy-connector (delta)

## ADDED Requirements

### Requirement: The receipt settles the run
The provider SHALL lift `cost_usd` out of the answer and claim it on the
`default` US dollar pool. When it is not a number, the claim SHALL be
omitted so the derived fold decides.

#### Scenario: A call that returns data
- **WHEN** any endpoint answers 200 with `cost_usd: 0.001`
- **THEN** the run settles at 0.001 and the output has no `cost_usd`

#### Scenario: Nothing found
- **WHEN** a list endpoint answers 200 with an empty list, or any endpoint
  answers 404
- **THEN** the run settles at zero

### Requirement: Callers send only a tool's options
The nine site tool endpoints SHALL take the tool's options as the body and
SHALL send `POST /v1/scrape` with `tool.provider`, `tool.capability` and
`tool.options`.

#### Scenario: A YouTube transcript
- **WHEN** a caller runs `stophy#youtube/transcript` with `{"video": "x"}`
- **THEN** the request body is `{"tool": {"provider": "youtube",
  "capability": "transcript", "options": {"video": "x"}}}`
