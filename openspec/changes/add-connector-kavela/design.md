# Design: add-connector-kavela

## D1. A lost answer never strands a page

A publish that is lost in transit, meets this run's earlier attempt
(`409 in_progress`), or gets a 408, a 429, a 5xx, or a 2xx without a page id
may have made the page. Settling there would leave a page with rent and no owner. The
run stays RUNNING, and the poll sends the same request under the same key. On
every try, the first one too (a host may run `start` again), only Kavela's word
on this publish settles it: a 2xx with a page id, a 400, 413 or 422 with a
code, or `409 key_used`.

The key is the run id. It is also kept in the state, so a poll in another
process sends it too.

## D2. Giving up

`stop` sends the key to `/release` as `publish_key`. Kavela removes what that
publish made, takes its charge back and closes the key, so a publish still on
its way makes nothing. Without that word the outcome is
UNRESOLVED.

## D3. Both books agree

`usage.consolidate` takes `charged_usd` from the answer when it is a number
above zero, else the card's price. Rent follows `rent_usd` from `/get`, else
the kind of page kept in the resource's data.

## D4. Gone only by name

`verify`, `refresh` and `release` read a page as gone only on `404 not_found`
or 410 `ended`, `claimed` or `expired`. Anything else throws and is asked
again: an inactive verdict cannot be undone.

## D5. Release and claim

The `/release` endpoint is an acknowledgement; the resource's own release runs
at the end of the paid month. A buyer's user can claim a page into their own
Kavela account; from then `verify` is inactive.

## D6. What a page buys

`credits` and `traffic` are metered by what the caller asks for (dollars,
packs) and settle on `charged_usd`. `domain` rents a resource of its own,
since a resource has one fixed rent. All three keep D1 and D2: the same key
on every try, and a stopped run is given up by its key, which gives back what
is unspent. `domain` answers `409 add_records` first, free, with the DNS
records to add; nothing is provisioned until the call that finds them.

## D7. One free `manage`

Kavela has about 100 owner actions. They are one endpoint with an action name
and its input, checked by Kavela, and not 100 endpoints: all are free, all act
on one owned page, and an unknown name answers with the list.
