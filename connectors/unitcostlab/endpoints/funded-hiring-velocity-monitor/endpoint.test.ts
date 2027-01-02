import { testMonitor } from "../../monitor-preview-tests.ts";

testMonitor("funded-hiring-velocity-monitor", 0.08, {
    event: { kind: "funding" },
});
