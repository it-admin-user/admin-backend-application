import mysql from "mysql2/promise";
import { env } from "./env";

export const db = mysql.createPool({
  ...env.db,
  waitForConnections: true,
  connectionLimit: 10,
});

export default db;
