import express from "express";
import { createPost, likePost,userpost,getPostById, commentPost, allposts, deletePost } from "../controller/postcontroller.js";

import auth from "../middleware/auth.js";

const router = express.Router();

router.post("/create", auth, createPost);
router.post("/like/:postId", auth, likePost);
router.post("/comment/:postId", auth, commentPost);
router.get("/allposts",allposts)
router.get('/:postId', getPostById);
router.get('/user/:userId',userpost);
router.delete('/user/delete/:postId', auth, deletePost);
export default router;
