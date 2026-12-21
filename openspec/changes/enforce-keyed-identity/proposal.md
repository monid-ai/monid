# Fix gate failure

A reader returning unrelated rows can open a keyed ownership gate.
The same reader can hand a hook another instance through `utils.resources.owned`.
