# Add DataRoute search suggestions

## Why

Agents can shortlist localized search terms before requesting full result pages.

## What changes

Add one GET endpoint with bearer authentication. Use the DataRoute receipt for the settled USD charge and keep account balances out of agent output.

## Impact

One new catalog entry. Existing engine and connector contracts are sufficient.
