// routes/publicChat.js
import express from "express";
import PublicMessage from "../models/publicChat.js";
import auth from "../middleware/auth.js";

const router = express.Router();

// Get all messages
router.get("/", async (req, res) => {
  const messages = await PublicMessage.find()
    .populate("sender", "name")
    .sort({ createdAt: 1 });
  res.json({ messages });
});

// Post a new message
router.post("/", auth, async (req, res) => {
  const { text } = req.body;
  if (typeof text !== "string" || !text) return res.status(400).json({ msg: "Message text is required" });
  try {
    const message = await PublicMessage.create({ sender: req.userid, text });
    res.status(201).json({ message });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
