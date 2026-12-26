import express from "express";
import {
  accessChat,
  addToGroup,
  createGroupChat,
  fetchChats,
  removeFromGroup,
  renameGroup,
} from "../controllers/chatControllers.js";
import { ensureAuthenticated } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(ensureAuthenticated);
router.get("/", fetchChats);
router.post("/", accessChat);
router.post("/group", createGroupChat);
router.put("/group-rename", renameGroup);
router.put("/group-add", addToGroup);
router.put("/group-remove", removeFromGroup);

export default router;
