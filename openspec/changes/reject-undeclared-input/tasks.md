# Tasks: reject-undeclared-input

## 1. Engine

- [x] 1.1 `engine/request.ts` `validateInput`: with no `queryParams`
      schema, any caller query key fails `INVALID_INPUT`; omitted or
      empty passes
- [x] 1.2 `engine/request.ts` `validateInput`: with no `body` schema, any
      caller body other than absent, `null` or `{}` fails `INVALID_INPUT`,
      and an empty one is dropped rather than sent
- [x] 1.3 `engine/deno.json`: `0.6.1` → `0.6.3` (`0.6.2` stays unused; #347 takes `0.6.4`)

## 2. Connectors

- [x] 2.1 no schema file changes: mirrors stay vendor-faithful and
      tightening stays at the binding (AGENT.md, D25)
- [x] 2.2 channel3: the provider test's comment and task 9.4 point at
      this change

## 3. Tests

- [x] 3.1 a query key on an endpoint that declares none is
      `INVALID_INPUT` in `run` and `estimate`, and nothing reaches the
      transport; omitted and empty `queryParams` still run
- [x] 3.2 an object, array or string body on a POST that declares no
      body is `INVALID_INPUT` and nothing reaches the transport; absent,
      `null` and `{}` still run
- [x] 3.3 on a GET that declares no body, `null` and `{}` are not sent
      (checked through the real `Request` constructor)
- [x] 3.4 a lifecycle fn's own `utils.http` query still goes out on an
      endpoint with no query schema (existing list-spelling test)
- [x] 3.5 a probe of every compiled endpoint: an unknown query key reaches
      the transport only through the 9 open query schemas, and no
      schema-less non-GET endpoint sends a caller body
