import dotenv from "dotenv";
import { defineConfig, env } from "prisma/config";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

const databaseUrl = () =>
  `mysql://${encodeURIComponent(env("DB_USER"))}:${encodeURIComponent(env("DB_PASSWORD"))}` +
  `@${env("DB_HOST")}:${process.env.DB_PORT || 3306}/${env("DB_NAME")}`;

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
  },

  datasource: {
    url: databaseUrl(),
  },
});
