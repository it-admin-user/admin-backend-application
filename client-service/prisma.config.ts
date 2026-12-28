import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

const databaseUrl = () =>
  `mysql://${encodeURIComponent(process.env.DB_USER || "root")}:${encodeURIComponent(process.env.DB_PASSWORD || "")}` +
  `@${process.env.DB_HOST || "localhost"}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME || "admin_backend"}`;

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
  },

  datasource: {
    url: databaseUrl(),
  },
});
