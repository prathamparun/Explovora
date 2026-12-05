import "dotenv/config";
import { estimateVisitDurationsWithAI } from "../../modules/optimization/duration-estimation.service";

const destinations = [
  {
    id: "dest-1",
    name: "Red Fort",
    latitude: 28.6562,
    longitude: 77.241,
    priority: 5,
    required: true,
    openingHours: null,
  },
  {
    id: "dest-2",
    name: "National Museum",
    latitude: 28.6118,
    longitude: 77.2195,
    priority: 3,
    required: false,
    openingHours: null,
  },
  {
    id: "dest-3",
    name: "Lotus Temple",
    latitude: 28.5535,
    longitude: 77.2588,
    priority: 4,
    required: false,
    openingHours: null,
  },
];

async function testDurationEstimation() {
  const estimates = await estimateVisitDurationsWithAI(destinations);

  console.log("AI Visit Duration Estimates:");
  console.table(estimates);
}

testDurationEstimation().catch((error) => {
  console.error("Duration estimation failed:", error);
  process.exitCode = 1;
});