
import env from "dotenv";
import path from "path";
import pg from "pg";


env.config({
  path: path.resolve(process.cwd(), "/home/ncard/bootcamp/projects/PERN/.env"),
});

const db = new pg.Client({
  user: process.env.PG_USER,
  host: process.env.PG_USERHOST,
  database: process.env.PG_DATABASE,
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT,
});

export default db;