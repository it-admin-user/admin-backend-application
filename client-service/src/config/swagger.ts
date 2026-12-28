import { env } from "./env";

export const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Client Service API",
    version: "1.0.0",
    description:
      "Client management for online-game-backend. Get an access token from auth-service login.",
  },
  servers: [{ url: `http://localhost:${env.port}`, description: "Local development server" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  paths: {
    "/api/clients": {
      post: {
        tags: ["Clients"],
        summary: "Create a client account",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["accountType", "username", "password", "masterPassword"],
                properties: {
                  accountType: {
                    type: "integer",
                    example: 6,
                    description:
                      "role_type below your own: 2 = ADMIN, 3 = SUPER_MASTER, 4 = SUB_SUPER_MASTER, 5 = MASTER, 6 = CLIENT",
                  },
                  username: { type: "string", example: "player_01" },
                  password: { type: "string", example: "secret123", minLength: 8 },
                  masterPassword: {
                    type: "string",
                    example: "your-own-password",
                    description:
                      "Your own login password, to confirm it is you creating the account",
                  },
                  deposit: {
                    type: "number",
                    example: 1000,
                    description: "Starting balance, default 0",
                  },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Client created" },
          "400": { description: "Validation error" },
          "401": { description: "Missing or invalid access token" },
          "403": {
            description: "Invalid master password, or not allowed to create this account type",
          },
          "409": { description: "Username already exists" },
          "500": { description: "Server error" },
        },
      },
    },
    "/api/clients/{id}": {
      get: {
        tags: ["Clients"],
        summary: "Get one of your clients",
        description:
          "Returns a user anywhere in your downline (child, grandchild, ...). Users outside your tree, and yourself, return 404.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer", example: 19 },
            description: "The user's id",
          },
        ],
        responses: {
          "200": { description: "Client fetched" },
          "401": { description: "Missing or invalid access token" },
          "403": { description: "Your account is disabled" },
          "404": { description: "Client not found" },
          "500": { description: "Server error" },
        },
      },
    },
    "/api/clients/{id}/status": {
      patch: {
        tags: ["Clients"],
        summary: "Switch a user on or off",
        description:
          "Only someone above the user in the tree can do this, never on themselves. A switched-off user cannot log in or use the API. Their downline is not affected.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer", example: 19 },
            description: "The user's id",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["userStatus"],
                properties: {
                  userStatus: {
                    type: "boolean",
                    example: false,
                    description: "false = off, true = on",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Status updated" },
          "400": { description: "Invalid id or userStatus, or your own account" },
          "401": { description: "Missing or invalid access token" },
          "403": { description: "Your account is disabled" },
          "404": { description: "User not found in your downline" },
          "500": { description: "Server error" },
        },
      },
    },
    "/api/users/{id}/application-permissions": {
      put: {
        tags: ["Users"],
        summary: "Set a user's permissions",
        description:
          "Replaces the user's whole list of permissions (ids from the permissions table). Only the user's direct parent can do this, never on themselves. You can only grant permissions you have yourself (SUPER_ADMIN can grant any). A permission taken away from the user is also taken away from everyone below them.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer", example: 19 },
            description: "The user's id",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["permissions"],
                properties: {
                  permissions: {
                    type: "array",
                    items: { type: "integer" },
                    maxItems: 100,
                    example: [1, 2, 3],
                    description:
                      "The full list of permission ids. An empty array removes all permissions.",
                  },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Permissions assigned" },
          "400": {
            description:
              "Invalid id or permissions (must be unique positive integers), unknown permission id, or your own account",
          },
          "401": { description: "Missing or invalid access token" },
          "403": {
            description:
              "Your account is disabled, you are not the user's direct parent, or a permission you do not have",
          },
          "404": { description: "User not found" },
          "500": { description: "Server error" },
        },
      },
    },
    "/api/pnl/my-summary": {
      get: {
        tags: ["P&L"],
        summary: "Your P&L summary",
        description:
          "Always for the logged-in user, taken from the access token; query parameters are rejected. Amounts are strings with 2 decimals: positive = you receive (lena), negative = you pay (dena). upLine is your settlement with your parent (parent is null at the top of the tree). downLine is the total with your direct children, broken down in children (only children with P&L in their branch, disabled ones included). currentPnl = upLine + downLine, and myPnl is your partnership share. available and exposure are not calculated yet and are always 0.00.",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": { description: "P&L summary fetched" },
          "400": { description: "Query parameters were sent" },
          "401": { description: "Missing or invalid access token" },
          "403": { description: "Client account, or your account is disabled" },
          "500": { description: "Server error" },
        },
      },
    },
  },
};
