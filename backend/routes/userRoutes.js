import express from "express";
import { loginUser, logoutUser, registerUser, searchUsers } from "../controllers/userControllers.js";
import { ensureAuthenticated } from "../middleware/authMiddleware.js";

const router = express.Router();

router.route("/").post(registerUser).get(ensureAuthenticated, searchUsers);
router.post("/login", loginUser);
router.post("/logout", logoutUser);

export default router;
