import User from'../models/auth.js';
import transporter from '../config/nodemailer.js';
import bcrypt from "bcryptjs"
import jwt from 'jsonwebtoken';
import { randomInt } from 'crypto';

const MAX_OTP_ATTEMPTS = 5;
const OTP_LIFETIME_MS = 10 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;

// Including the current password hash makes a reset token stop working once it has been used,
// and means it can never be used as a sign-in token.
const resetSecret = (user) => process.env.JWT_SECRET + user.password;

export const requestOtp = async (req, res) => {
    try{
        const { email } = req.body;
        if (typeof email !== 'string') return res.status(400).json({ message: 'Email is required' });
        const user = await User.findOne({ email });

        if (!user) return res.status(404).json({ message: 'User not found' });

        const now = new Date();
        if (user.lastPasswordReset && now - user.lastPasswordReset < 24 * 60 * 60 * 1000) {
            return res.status(429).json({ message: 'You can only reset your password once per day.' });
        }

        // Each new code resets the attempt limit, so codes can't be requested back to back
        if (user.otpExpiresAt && user.otpExpiresAt - now > OTP_LIFETIME_MS - OTP_COOLDOWN_MS) {
            return res.status(429).json({ message: 'Please wait a minute before requesting another OTP.' });
        }

        const otp = randomInt(100000, 1000000).toString();
        const otpExpiresAt = new Date(now.getTime() + OTP_LIFETIME_MS);

        user.otp = otp;
        user.otpExpiresAt = otpExpiresAt;
        user.otpAttempts = 0;
        await user.save();

        await transporter.sendMail({
            from: 'somanathr2004@gmail.com',
            to: email,
            subject: 'Your Password Reset OTP',
            text: `Your OTP is: ${otp}. It will expire in 10 minutes.`,
        });


  res.json({success:true, message: 'OTP sent to your email.' });
    }
    catch(e){
        return res.status(500).json({
            success:false,
            message:e.message
        })
    }

};

export  const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;
  if (typeof email !== 'string' || typeof otp !== 'string') {
    return res.status(400).json({ message: 'Invalid or expired OTP.' });
  }

  try {
    // Count the attempt before checking it, so parallel guesses can't get past the limit
    const user = await User.findOneAndUpdate(
      { email, otpExpiresAt: { $gt: new Date() }, otpAttempts: { $not: { $gte: MAX_OTP_ATTEMPTS } } },
      { $inc: { otpAttempts: 1 } },
      { new: true }
    ).populate("friends");

    if (!user || !user.otp || user.otp !== otp.trim()) {
      return res.status(400).json({ message: 'Invalid or expired OTP.' });
    }

    const token = jwt.sign({ email: user.email, id: user._id }, process.env.JWT_SECRET, { expiresIn: "50h" });
    user.otp = null;
    user.otpExpiresAt = null;
    await user.save();

    const options={
        expires:new Date(Date.now()+3*24*60*60*1000),
        httpOnly:true,
    }
    return res.cookie("token",token,options).status(200).json({
        success:true,
        token,
        resetToken: jwt.sign({}, resetSecret(user), { subject: user.id, expiresIn: "10m" }),
        existingUser:user,
        message:"cookie created successfully"
    })
  } catch (error) {
    console.error("OTP check failed:", error.message);
    return res.status(500).json({ message: 'Could not verify OTP.' });
  }
};

export const resetPassword = async (req, res) => {
  const { email, newPassword, resetToken } = req.body;
  if ([email, newPassword, resetToken].some((value) => typeof value !== 'string')) {
    return res.status(400).json({ message: 'Please verify the OTP sent to your email first.' });
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.` });
  }

  try {
    const user = await User.findOne({ email });
    try {
      if (!user) throw new Error('Unknown user');
      jwt.verify(resetToken, resetSecret(user), { subject: user.id });
    } catch {
      return res.status(401).json({ message: 'This reset has expired. Please request a new OTP.' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.lastPasswordReset = new Date();
    user.otp = null;
    user.otpExpiresAt = null;
    await user.save();

    res.json({ success:true,message: 'Password successfully updated.' });
  } catch (error) {
    console.error("Password reset failed:", error.message);
    return res.status(500).json({ message: 'Could not reset password.' });
  }
};
