import express from "express";
import routes from "./routes/index.js";

const app = express();

app.use("/api", routes);

app.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "API Gateway is running",
  });
});

export default app;
