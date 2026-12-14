# Add mdfromx

An agent with a public X link can read the post without opening a browser or
asking for an X login. `mdfromx#posts` calls `GET /api/v1/posts` and returns
both Markdown and the post records. A single post is the default so a link
preview doesn't fetch a whole conversation.

This uses the existing free usage model. Search and bulk imports have separate
limits and are out of scope.
