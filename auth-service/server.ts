import { env } from "./src/config/env";
import "./src/config/db";
import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./src/config/swagger";
import authRoutes from "./src/modules/auth/auth.routes";
import { errorHandler, notFoundHandler } from "./src/shared/middleware/error.middleware";

const PORT = env.port;
const app = express();

app.use(cors());
app.use(express.json());

app.get("/api-docs.json", (_req, res) => {
  res.json(swaggerSpec);
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api/auth", authRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Auth service running on http://localhost:${PORT}`);
});
