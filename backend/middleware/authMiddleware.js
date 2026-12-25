import bcrypt from "bcrypt";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import db from "../config/db.js";

export const ensureAuthenticated = (req, res, next) => {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ message: "Unauthorized - please login" });
};

passport.use(
  new LocalStrategy({ usernameField: "email" }, async (email, password, done) => {
    try {
      const { rows } = await db.query("SELECT * FROM users WHERE email = $1", [email]);
      if (!rows[0] || !(await bcrypt.compare(password, rows[0].password))) {
        // Same message for both cases, so it doesn't reveal which emails exist.
        return done(null, false, { message: "Invalid email or password" });
      }
      const { id, name, pic } = rows[0];
      done(null, { id, name, email: rows[0].email, pic });
    } catch (err) {
      done(err);
    }
  })
);

passport.serializeUser((user, done) => done(null, user.id));

passport.deserializeUser(async (id, done) => {
  try {
    const { rows } = await db.query("SELECT id, name, email, pic FROM users WHERE id = $1", [id]);
    done(null, rows[0] || false);
  } catch (err) {
    done(err);
  }
});

export default passport;
