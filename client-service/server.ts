import { env } from "./src/config/env";
import "./src/config/db";
import cors from "cors";
import express from "express";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./src/config/swagger";
import applicationPermissionRoutes from "./src/modules/application-permission/application-permission.routes";
import clientRoutes from "./src/modules/client/client.routes";
import pnlRoutes from "./src/modules/pnl/pnl.routes";
import { errorHandler, notFoundHandler } from "./src/shared/middleware/error.middleware";

const app = express();

app.use(cors());
app.use(express.json({ limit: "10kb" }));

app.get("/api-docs.json", (_req, res) => {
  res.json(swaggerSpec);
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api/clients", clientRoutes);
app.use("/api/users", applicationPermissionRoutes);
app.use("/api/pnl", pnlRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`Client service running on http://localhost:${env.port}`);
});
