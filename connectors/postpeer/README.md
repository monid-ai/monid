# PostPeer

50 fixed tools call the [PostPeer MCP server](https://mcp.postpeer.dev/mcp).
Each endpoint uses its MCP name, for example `postpeer#list_integrations`. The
caller supplies a connection ID and the tool's arguments. Tool names, transport
headers and the upstream address are fixed by the connector.

## Hosted activation

Keep this provider disabled until the host can bind a PostPeer OAuth grant to
the calling workspace. The connector does not implement OAuth enrollment. The
host needs to:

1. Let an authorized user select a project via PostPeer OAuth. Discover the
   issuer and supported scopes through
   [resource metadata](https://mcp.postpeer.dev/.well-known/oauth-protected-resource/mcp).
2. Assign a unique opaque connection ID. Store a `postpeer/connection` row with
   that external ID in the owning workspace. Set `data.write` only when the user
   approved write access. The row contains no secrets.
3. Resolve `connectionId` and `accessToken` together from that workspace's
   credential store at egress. Refresh expired tokens and remove the row and
   revoke the grant on disconnect. Never fall back to a shared key.

A missing ownership row fails before dispatch. A mismatched credential ID fails
at injection. The connector cannot validate how a hosted broker assigned the
token to the row. The initial model assumes one active grant per workspace.
Everyone with permission to use it acts on that project.

Monid usage is set to FREE for this proposal because PostPeer bills the
authorized project directly. Publishing, messaging, analytics and other tools
can consume PostPeer credits. See the [API docs](https://www.postpeer.dev/docs).

## Local read-only smoke test

Use a dedicated test project. Supply `POSTPEER_CREDENTIALS_ACCESS_TOKEN` through
your secret manager. For local development the server also accepts a PostPeer
API key as a bearer token. Never place tokens in request arguments, fixtures, or
resource rows.

```sh
export POSTPEER_CREDENTIALS_CONNECTION_ID=local-test
printf '%s\n' '[{"resource":"postpeer/connection","externalId":"local-test","data":{"write":false}}]' > /tmp/postpeer-example-resources.json
deno task engine:run 'postpeer#list_integrations' --resources /tmp/postpeer-example-resources.json \
  --body '{"connectionId":"local-test","arguments":{}}'
```

Use the returned integration ID as `accountId` on subsequent calls.
`get_oauth_url` connects a social network to the selected project and requires
write access. Review recipients and content before posting or sending messages.
Check state before retrying a write after a timeout.

Run `deno task test connectors/postpeer` for offline coverage. Synthetic inputs
exercise every tool against the compiled endpoint and a stub transport.
