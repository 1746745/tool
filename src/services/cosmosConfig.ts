export interface CosmosConfig {
  endpoint: string;
  key: string;
  databaseId: string;
  containerId: string;
}

export const cosmosConfig: CosmosConfig = {
  endpoint: process.env.REACT_APP_COSMOS_ENDPOINT || "https://localhost:8081",
  key:
    process.env.REACT_APP_COSMOS_KEY ||
    "C2y6yDjf5/R+ob0N8A7Cgv30VRDJIWEHLM+4QDU5DE2nQ9nDuVTqobD4b8mGGyPMbIZnqyMsEcaGQy67XIw/Jw==",
  databaseId: process.env.REACT_APP_COSMOS_DATABASE_ID || "PaintToolDB",
  containerId: process.env.REACT_APP_COSMOS_CONTAINER_ID || "Canvases",
};
