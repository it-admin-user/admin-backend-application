import type { Server } from "node:http";

const FORCE_EXIT_MS = 10_000;

export const registerProcessHandlers = (server: Server, cleanup: () => Promise<unknown>) => {
  let shuttingDown = false;

  const shutdown = (reason: string, exitCode: number) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Shutting down: ${reason}`);

    // 10 second me band na ho to force exit
    const forceExitTimer = setTimeout(() => {
      console.error("Graceful shutdown timed out");
      process.exit(1);
    }, FORCE_EXIT_MS);

    // Nayi requests band, chalu requests poori, phir DB band
    server.close(async (serverError) => {
      let finalExitCode = exitCode;

      if (serverError) {
        console.error("HTTP server close failed:", serverError);
        finalExitCode = 1;
      }
      try {
        await cleanup();
        console.log("Cleanup completed");
      } catch (error) {
        console.error("Cleanup failed:", error);
        finalExitCode = 1;
      }
      clearTimeout(forceExitTimer);
      process.exitCode = finalExitCode;
    });
  };

  process.once("uncaughtException", (error) => {
    console.error("Uncaught exception:", error);
    shutdown("uncaughtException", 1);
  });

  process.once("unhandledRejection", (reason) => {
    console.error("Unhandled rejection:", reason);
    shutdown("unhandledRejection", 1);
  });

  process.once("SIGTERM", () => shutdown("SIGTERM", 0));
  process.once("SIGINT", () => shutdown("SIGINT", 0));
};
