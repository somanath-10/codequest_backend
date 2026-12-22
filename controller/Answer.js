import mongoose from "mongoose";
import Question from "../models/Question.js";
import User from "../models/auth.js";

// Counted from the stored answers, so the browser can't set it
const updateAnswerCount=(question)=>
    Question.findByIdAndUpdate(question._id,{$set:{noofanswers:question.answer.length}},{new:true});

export const postanswer=async(req,res)=>{
    const {id:_id}=req.params;
    const {answerbody}=req.body;
    if (!mongoose.Types.ObjectId.isValid(_id)) {
        return res.status(404).send("question unavailable...");
    }
    try {
        const user=await User.findById(req.userid);
        if (!user) return res.status(404).json({ message: "User not found" });
        const question=await Question.findByIdAndUpdate(_id,{
            $push:{answer:{answerbody,useranswered:user.name,userid:String(req.userid)}},
        },{new:true});
        if (!question) return res.status(404).json({ message: "question unavailable..." });
        res.status(200).json(await updateAnswerCount(question))
    } catch (error) {
        res.status(404).json({ message: "error in uploading" });
        return
    }
};

export const deleteanswer=async(req,res)=>{
    const {id:_id}=req.params;
    const {answerid}=req.body;
    if (!mongoose.Types.ObjectId.isValid(_id)) {
        return res.status(404).send("question unavailable...");
    }
    if (!mongoose.Types.ObjectId.isValid(answerid)) {
        return res.status(404).send("answer unavailable...");
    }
    try {
        const question=await Question.findOneAndUpdate(
            {_id,answer:{$elemMatch:{_id:answerid,userid:String(req.userid)}}},
            {$pull:{answer:{_id:answerid}}},
            {new:true}
        );
        if (!question) return res.status(403).json({ message: "You can only delete your own answers" });
        await updateAnswerCount(question);
        res.status(200).json({message:"successfully deleted.."})
    } catch (error) {
        res.status(404).json({ message: "error in deleting.." });
        return
    }
}
