import { env } from "./env";

const PORT = env.port;

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Auth Service API",
    version: "1.0.0",
    description: "OpenAPI documentation for auth-service",
  },
  servers: [
    {
      url: `http://localhost:${PORT}`,
      description: "Local development server",
    },
  ],
  paths: {
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login with userId and password",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["userId", "password"],
                properties: {
                  userId: { type: "string", example: "superadmin" },
                  password: { type: "string", example: "secret123" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Login successful" },
          "400": { description: "Validation error" },
          "401": { description: "Invalid userId or password" },
          "500": { description: "Server error" },
        },
      },
    },
  },
};
