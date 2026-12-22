import express from "express";
import Chat from "../models/chat.js";
import Message from "../models/Message.js";
import User from "../models/auth.js";
import auth from "../middleware/auth.js";

const router = express.Router();
router.use(auth);

const isMember = (chatId, userId) => Chat.exists({ _id: chatId, members: userId });

// Get all chats of the signed-in user
router.post("/chats", async (req, res) => {
  try {
    const chats = await Chat.find({ members: req.userid }).populate("members", "name");
    res.json({ chats });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Open (or create) a chat between the signed-in user and someone else
router.post("/chat", async (req, res) => {
  const { otherUserId } = req.body;
  const userId = String(req.userid);
  try {
    if (otherUserId === userId || !(await User.exists({ _id: otherUserId }))) {
      return res.status(404).json({ message: "User not found" });
    }
    let chat = await Chat.findOne({ members: { $all: [userId, otherUserId] } });
    if (!chat) {
      chat = await Chat.create({ members: [userId, otherUserId] });
    }
    chat = await chat.populate("members", "name");
    res.json({ chat });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post("/message", async (req, res) => {
  const { chatId, text } = req.body;
  try {
    if (!(await isMember(chatId, req.userid))) return res.status(404).json({ message: "Chat not found" });
    await Message.create({ chatId, text, sender: req.userid });
    res.sendStatus(200);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/messages/:chatId", async (req, res) => {
  try {
    if (!(await isMember(req.params.chatId, req.userid))) return res.status(404).json({ message: "Chat not found" });
    const messages = await Message.find({ chatId: req.params.chatId });
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
