import "dotenv/config";
import * as v from "valibot";

const envSchema = v.object({
  NODE_ENV: v.optional(v.picklist(["development", "production", "test"]), "development"),

  PORT: v.optional(v.pipe(v.string(), v.transform(Number), v.number()), "4000"),

  USER_SERVICE_URL: v.pipe(v.string(), v.url()),

  CLIENT_SERVICE_URL: v.pipe(v.string(), v.url()),

  CORS_ORIGIN: v.pipe(v.string(), v.url()),
});

const result = v.safeParse(envSchema, process.env);

if (!result.success) {
  console.error("Environment validation failed:");
  console.error(result.issues);

  process.exit(1);
}

export const env = result.output;
