# Clean up failed async runs

A polling or sleep failure currently abandons an already submitted job. Poll again after a retriable failure, as the hosted workflow does; when the run gives up, attempt best-effort stop with the last known state, log where the job was left, and propagate the original error.
