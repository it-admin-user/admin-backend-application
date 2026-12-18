import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client";
import { env } from "./env";

const adapter = new PrismaMariaDb({
  ...env.db,
  connectionLimit: 10,
  connectTimeout: 10_000,
  allowPublicKeyRetrieval: true,
});

const prisma = new PrismaClient({ adapter });

export default prisma;
