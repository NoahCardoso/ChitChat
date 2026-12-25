import bcrypt from "bcrypt";
import db from "../config/db.js";
import passport from "../middleware/authMiddleware.js";
import { httpError } from "../middleware/errorMiddleware.js";

const SALT_ROUNDS = 10;

export const registerUser = async (req, res, next) => {
  const { name, email, password, pic } = req.body ?? {};
  if (!name || !email || !password) {
    throw httpError(400, "Please enter all the fields");
  }

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password, pic)
     SELECT $1, $2, $3, $4
     WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = $2)
     RETURNING id, name, email, pic`,
    [name, email, hash, pic]
  );
  if (!rows[0]) throw httpError(400, "User already exists");

  req.logIn(rows[0], (err) => {
    if (err) return next(err);
    res.status(201).json(rows[0]);
  });
};

export const loginUser = (req, res, next) => {
  passport.authenticate("local", (err, user, info) => {
    if (err) return next(err);
    if (!user) return next(httpError(401, info?.message || "Login failed"));

    req.logIn(user, (err) => {
      if (err) return next(err);
      res.json(user);
    });
  })(req, res, next);
};

export const logoutUser = (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.sendStatus(204);
  });
};

export const searchUsers = async (req, res) => {
  const { rows } = await db.query(
    `SELECT id, name, email, pic
     FROM users
     WHERE id != $1 AND (name ILIKE $2 OR email ILIKE $2)
     ORDER BY name`,
    [req.user.id, `%${req.query.search ?? ""}%`]
  );
  res.json(rows);
};
