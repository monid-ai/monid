# connector-compiler delta

## ADDED Requirements

### Requirement: Closed-term lint closes routes to host globals
The closed-term lint SHALL resolve names lexically, so a declaration binds only where JavaScript binds it. It SHALL reject `constructor`, `prototype` and `__proto__` as a member access, a static string key or an object key, and SHALL reject `import()` and `import.meta`.

#### Scenario: Decoy declaration
- **WHEN** a fn declares `fetch` in an inner scope and reads `fetch` outside it
- **THEN** compilation fails with a closed-term error naming `fetch`

#### Scenario: Body var and parameter initializer
- **WHEN** a parameter initializer reads `fetch` and the function body declares `var fetch`
- **THEN** compilation fails with a closed-term error naming `fetch`

#### Scenario: Route to Function
- **WHEN** a fn contains `[].constructor`, `Object["constructor"]` or `({ constructor: F } = Object)`
- **THEN** compilation fails naming the route

#### Scenario: Dynamic import
- **WHEN** a fn calls `import(...)`
- **THEN** compilation fails

#### Scenario: Local named like a forbidden key
- **WHEN** a fn binds an array element or a rest element to a local named `constructor`
- **THEN** the closed-term lint passes
