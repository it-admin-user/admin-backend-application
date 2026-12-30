import { Router } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import { authenticate } from "../middleware/auth.middleware";

const router = Router();

// Auth Service
router.use(
  "/auth",
  createProxyMiddleware({
    target: "http://localhost:5001",
    changeOrigin: true,
    pathRewrite: {
      "^/": "/api/auth/",
    },
  })
);

// User Service
router.use(
  "/users",
  authenticate,
  createProxyMiddleware({
    target: "http://localhost:5002",
    changeOrigin: true,
    pathRewrite: {
      "^/": "/api/users/",
    },
  })
);

// Client Service
router.use(
  "/clients",
  authenticate,
  createProxyMiddleware({
    target: "http://localhost:5002",
    changeOrigin: true,
    pathRewrite: {
      "^/": "/api/clients/",
    },
    on: {
      proxyReq: (proxyReq, req) => {
        const user = (req as import("express").Request).authUser;

        if (!user) {
          proxyReq.destroy();
          return;
        }

        proxyReq.removeHeader("x-user-id");
        proxyReq.removeHeader("x-user-role");
        proxyReq.removeHeader("x-internal-secret");

        // Add trusted headers
        proxyReq.setHeader("x-user-id", user.id);
        proxyReq.setHeader("x-user-role", user.role);
        proxyReq.setHeader("x-internal-secret", process.env.INTERNAL_SERVICE_SECRET!);
      },
    },
  })
);

// P&L (client service)
router.use(
  "/pnl",
  authenticate,
  createProxyMiddleware({
    target: "http://localhost:5002",
    changeOrigin: true,
    pathRewrite: {
      "^/": "/api/pnl/",
    },
  })
);

export default router;
