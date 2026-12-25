import { fileURLToPath } from "url";
import env from "dotenv";
import pg from "pg";

env.config({ path: fileURLToPath(new URL("../../.env", import.meta.url)) });

const db = new pg.Pool({
  user: process.env.PG_USER,
  host: process.env.PG_HOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
});

// Without a listener, a dropped idle connection would crash the process.
db.on("error", (err) => console.error("Postgres pool error:", err.message));

export default db;
