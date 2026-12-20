import { testMonitor } from "../../monitor-preview-tests.ts";

testMonitor("patent-prior-art-timeline", 0.12, { cutoff_on: "invalid-date" });
