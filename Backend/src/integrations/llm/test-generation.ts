import "dotenv/config";
import { llmService } from "./llm.service";

async function testGeneration() {
  try {
    const response = await llmService.generate(
      `Return a JSON object containing three tourist destinations in Delhi.
      
      Format:
      {
        "destinations": [
          {
            "name": "Destination name",
            "category": "Category"
          }
        ]
      }`,
    );

    console.log("Model:", response.model);
    console.log("Response:", response.text);
  } catch (error) {
    console.error("Generation test failed:", error);
    process.exitCode = 1;
  }
}

testGeneration();