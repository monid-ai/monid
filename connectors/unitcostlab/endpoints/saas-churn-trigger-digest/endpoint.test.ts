import { testMonitor } from "../../monitor-preview-tests.ts";

testMonitor("saas-churn-trigger-digest", 0.08, { products: ["only-one"] });
