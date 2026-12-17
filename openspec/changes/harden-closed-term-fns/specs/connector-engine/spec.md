# connector-engine delta

## ADDED Requirements

### Requirement: Function constructors sealed at instantiation
Before it instantiates a fn, the engine SHALL make `constructor` undefined, non-writable and non-configurable on the prototypes of ordinary, async, generator and async generator functions, unless that `constructor` is already non-configurable. The seal SHALL apply to the whole realm and SHALL NOT be undone. Fns SHALL still run in the host realm.

#### Scenario: Key built at run time
- **WHEN** a fn builds the key `"constructor"` at run time and reads it from an array
- **THEN** it gets `undefined`, not `Function`

#### Scenario: Host code after instantiation
- **WHEN** host code reads `.constructor` of one of its own functions after the engine instantiated a fn
- **THEN** it gets `undefined`

#### Scenario: Host froze its intrinsics
- **WHEN** the host froze `Function.prototype` before loading a connector
- **THEN** the connector loads, the frozen `constructor` is unchanged, and the other function prototypes are sealed
