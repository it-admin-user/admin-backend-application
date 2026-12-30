import cors from "cors";
import express from "express";
import routes from "./routes/index.js";

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGINS?.split(",") ?? [],
    credentials: true,
  })
);

app.use("/api", routes);

app.get("/health", (_req, res) => {
  res.json({
    success: true,
    message: "API Gateway is running",
  });
});

export default app;
