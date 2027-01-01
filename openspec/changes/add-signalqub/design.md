# SignalQub design

The provider sends an API key in the x-api-key header to api.signalqub.com.
Each operation accepts one identifier type. The Instagram numeric lookup
takes a string so large IDs retain their precision.

The caller controls pagination. Each request fetches one page and returns the
vendor's pagination fields unchanged. No endpoint follows a cursor internally.

The estimate reserves one credit. A paid result consumes one credit and a
zero receipt consumes none. Consolidation removes the top-level charge and
remaining balance. Error responses use neutral messages so operator account
details stay private.
