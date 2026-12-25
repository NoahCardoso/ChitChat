import express from "express";
import { ensureAuthenticated } from "../middleware/authMiddleware.js";
import { sendMessage, allMessages } from "../controllers/messageControllers.js";

const router = express.Router();

router.route("/:chatId").get(ensureAuthenticated,allMessages);
router.route("/").post(ensureAuthenticated,sendMessage);

export default router;