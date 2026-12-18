import prisma from "./config/prisma";

async function main() {
  try {
    await prisma.$connect();

    console.log("✅ Prisma connected successfully!");

    const result = await prisma.$queryRaw`SELECT 1 AS result`;

    console.log("Database test:", result);
  } catch (error) {
    console.error("❌ Database connection failed:", error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
