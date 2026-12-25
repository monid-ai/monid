# Add Douyin keyword search

- [x] Verify published schemas, default run options and Business rates.
- [x] Bind metadata search, set endpoint timeouts and lock the ID.
- [x] Replay input validation, the maximum request and estimate, overlaps,
      partial and empty delivery, profile observations and failure billing.
- [x] Replay late success and deadline cleanup.
- [x] Verify large Dataset retrieval separately. The original end-to-end
      call failed with HTTP 502 on a status poll before fetching the Dataset.
      After the same Actor run succeeded, a read-only poll returned all
      19,838 Dataset rows (HTTP 200) in 17.638 s, including 15.344 s for the
      Dataset read. Full live delivery of 100,000 rows remains unverified.
- [x] Check the compiled catalog and run targeted Apify drift checks.
- [x] Verify multi-keyword attribution and timestamped follower data locally.
