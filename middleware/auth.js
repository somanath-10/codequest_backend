import jwt from "jsonwebtoken"

const auth=(req,res,next)=>{
    const token=req.headers.authorization?.split(" ")[1] || req.cookies?.token;
    try {
        const decoded=jwt.verify(token,process.env.JWT_SECRET)
        // Google sign-in tokens carry _id, password and OTP tokens carry id
        req.userid=decoded.id || decoded._id;
    } catch (error) {
        return res.status(401).json({success:false,message:"Please sign in again"});
    }
    next();
}
export default auth;
