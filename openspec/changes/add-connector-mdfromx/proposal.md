# Add mdfromx

An agent with a public X link can read the post without opening a browser or
asking for an X login. `mdfromx#posts` calls `GET /api/v1/posts` and returns
both Markdown and the post records. A single post is the default so a link
preview doesn't fetch a whole conversation.

The other six reads cover replies, profiles with recent posts, followers,
following, search and oEmbed. All seven use the free usage model. Only search
uses an optional mdfromx key for a higher allowance. Bulk imports stay out.
