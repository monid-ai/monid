# Add Douyin keyword search to Apify

## Why

Search public Douyin (抖音) video and image posts across keywords, retaining
overlapping matches and timestamped creator follower counts when available.

## What changes

Add `apify#plutonus/douyin-scraper` with the full keyword and per-term
ranges. Estimate one start plus the product of both inputs. Settle on
delivered rows through the existing Apify lifecycle. Exclude only the MP4
event from drift coverage because the binding rejects `media_max_items`
and the outbound allowlist omits it.

Allow 180 minutes for polling around the Actor's 150-minute default and
10 minutes per HTTP request for whole-Dataset delivery. These overrides
apply only to Douyin. Large batches can return partial results, omit
optional metadata, exceed the Actor's batch size limit or exhaust client
memory. No engine or shared contract changes.
