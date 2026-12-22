import express from "express";
import { sendFriendRequest, acceptFriendRequest, rejectFriendRequest, getfriendrequests } from "../controller/friendController.js";
import auth from "../middleware/auth.js";

const router = express.Router();

router.post("/send-request", auth, sendFriendRequest);
router.post("/accept-request", auth, acceptFriendRequest);
router.post("/reject-request", auth, rejectFriendRequest);
router.post("/requests",auth, getfriendrequests);

export default router;
