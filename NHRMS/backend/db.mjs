import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";
const env = process.env;
export const db = mysql.createPool({
  host: env.DB_HOST || "127.0.0.1",
  port: Number(env.DB_PORT || 3317),
  user: "nhrms",
  password: env.DB_PASSWORD,
  database: "nhrms",
  dateStrings: true,
  connectionLimit: 6,
  ssl: env.DB_SSL === "false" ? undefined : { ca: readFileSync(env.DB_CA || "ca.pem") },
});
export async function transaction(fn) {
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    const result = await fn(c);
    await c.commit();
    return result;
  } catch (e) {
    await c.rollback();
    throw e;
  } finally {
    c.release();
  }
}
