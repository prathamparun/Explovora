// import "dotenv/config";
// import { llmClient } from "./llm.config";

// async function listModels() {
//   try {
//     const response = await llmClient.models.list();

//     for await (const model of response) {
//       console.log(model.id);
//     }
//   } catch (error) {
//     console.error("Failed to retrieve Bedrock models:", error);
//     process.exitCode = 1;
//   }
// }

// listModels();