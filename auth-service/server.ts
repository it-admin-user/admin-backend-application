import { env } from "./src/config/env";
import "./src/config/db";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { registerProcessHandlers } from "./src/config/processHandlers";
import { swaggerSpec } from "./src/config/swagger";
import authRoutes from "./src/modules/auth/auth.routes";
import { errorHandler, notFoundHandler } from "./src/shared/middleware/error.middleware";

const PORT = env.port;
const app = express();

app.use(express.json());

app.get("/api-docs.json", (_req, res) => {
  res.json(swaggerSpec);
});

app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api/auth", authRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`Auth service running on http://localhost:${PORT}`);
});

// async () => {} abhi ke liye khali hai. DB pool ho to uski jagah () => db.end() likh dena, taaki band hote waqt DB connection bhi band ho.
registerProcessHandlers(server, async () => {});
