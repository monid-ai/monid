# connector-engine delta

## ADDED Requirements

### Requirement: Function constructors sealed at instantiation
Before it instantiates a fn, the engine SHALL make `constructor` undefined, non-writable and non-configurable on the prototypes of ordinary, async, generator and async generator functions. If the host locked a `constructor` that is still live, instantiation SHALL fail with `LINK_INTEGRITY`. The seal SHALL apply to the whole realm and SHALL NOT be undone. Fns SHALL still run in the host realm.

#### Scenario: Key built at run time
- **WHEN** a fn builds the key `"constructor"` at run time and reads it twice from an array (`[][k][k]`)
- **THEN** it gets `undefined`, not `Function`

#### Scenario: Host code after instantiation
- **WHEN** host code reads `.constructor` of one of its own functions after the engine instantiated a fn
- **THEN** it gets `undefined`

#### Scenario: Host froze a function prototype
- **WHEN** the host froze `Function.prototype` before loading a connector
- **THEN** loading fails with `LINK_INTEGRITY` naming the locked prototype, and no fn runs

#### Scenario: Host sealed a function prototype
- **WHEN** the host sealed `Function.prototype`, so its `constructor` is locked in place but still writable
- **THEN** the engine makes that `constructor` inert and the connector loads
