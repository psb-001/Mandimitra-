import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Agmarknet publishes through the day; refresh live mandi prices every 3 hours.
crons.interval("refresh mandi prices", { hours: 3 }, internal.prices.refresh, {});

export default crons;
