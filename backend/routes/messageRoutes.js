import express from "express";
import { allMessages, sendMessage } from "../controllers/messageControllers.js";
import { ensureAuthenticated } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(ensureAuthenticated);
router.post("/", sendMessage);
router.get("/:chatId", allMessages);

export default router;
