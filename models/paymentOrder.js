import mongoose from "mongoose";

// Records the plan each Razorpay order was for, so verification never trusts the browser.
const paymentOrderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  plan: { type: String, required: true },
  status: { type: String, enum: ["created", "paid"], default: "created" },
}, { timestamps: true });

export default mongoose.model("PaymentOrder", paymentOrderSchema);
