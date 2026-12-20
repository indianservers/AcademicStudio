import mysql from "mysql2/promise";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
const config = join(
  process.env.LOCALAPPDATA || ".",
  "AcademicStudio",
  "library-mysql",
  "client.json",
);
export const available = !!process.env.LOCALAPPDATA && existsSync(config);
export const hash = (s) => createHash("sha256").update(s).digest("hex");
export function connect() {
  if (!available) throw Error("Start the MySQL library first");
  const { user, password, database } = JSON.parse(readFileSync(config, "utf8"));
  return mysql.createPool({
    user,
    password,
    database,
    host: "127.0.0.1",
    port: 33461,
    serverPublicKey: readFileSync(join(config, "..", "data", "public_key.pem")),
    charset: "utf8mb4",
    connectionLimit: 4,
  });
}
