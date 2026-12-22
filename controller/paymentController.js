import Razorpay from 'razorpay';
import crypto from 'crypto';
import User from '../models/auth.js';
import PaymentOrder from '../models/paymentOrder.js';
import sendInvoiceEmail from '../utils/sendInvoiceEmail.js';

import dotenv from "dotenv";
dotenv.config();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});


const PLANS = {
  free: { name: "Free", price: 0, dailyLimit: 1 },
  bronze: { name: "Bronze", price: 10000, dailyLimit: 5 }, // ₹100.00
  silver: { name: "Silver", price: 30000, dailyLimit: 10 }, // ₹300.00
  gold: { name: "Gold", price: 100000, dailyLimit: Infinity }, // ₹1000.00
};

const activatePlan = async (user, plan) => {
  user.subscription = {
    plan,
    dailyLimit: PLANS[plan].dailyLimit,
    questionsPostedToday: 0,
    lastResetDate: new Date(),
    startDate: new Date(),
  };
  await user.save();
};

const isValidSignature = (orderId, paymentId, signature) => {
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest();
  const received = Buffer.from(signature, 'hex');
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
};

export const createSubscriptionOrder = async (req, res) => {
  const { plan } = req.body;

  if (typeof plan !== 'string' || !Object.hasOwn(PLANS, plan)) {
    return res.status(400).json({ message: "Invalid plan selected" });
  }

  try {
    const user = await User.findById(req.userid);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (PLANS[plan].price === 0) {
      await activatePlan(user, plan);
      return res.status(200).json({ message: "Subscribed to Free plan" });
    }

    const order = await razorpay.orders.create({
      amount: PLANS[plan].price,
      currency: 'INR',
      receipt: `receipt_order_${Date.now()}`,
    });
    await PaymentOrder.create({ orderId: order.id, userId: user._id, plan });
    return res.status(200).json({ success: true, order, key: process.env.RAZORPAY_KEY_ID });
  } catch (err) {
    console.error("Could not create order:", err.message);
    return res.status(500).json({ message: "Error creating order" });
  }
};

export const verifyPayment = async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  const values = [razorpay_order_id, razorpay_payment_id, razorpay_signature];

  if (values.some((value) => typeof value !== 'string' || !value) || !isValidSignature(...values)) {
    return res.status(400).json({ success: false, message: "Invalid payment signature" });
  }

  try {
    const order = await PaymentOrder.findOne({ orderId: razorpay_order_id, userId: req.userid });
    if (!order) return res.status(404).json({ success: false, message: "Order not found" });

    // A repeated request must not restart the plan or reset today's question count.
    if (order.status !== "paid") {
      const user = await User.findById(req.userid);
      await activatePlan(user, order.plan);
      order.status = "paid";
      await order.save();

      try {
        await sendInvoiceEmail(user.email, {
          name: user.name,
          plan: PLANS[order.plan].name,
          amount: PLANS[order.plan].price / 100,
          date: new Date().toLocaleString('en-IN'),
        });
      } catch (err) {
        console.error("Invoice email failed:", err.message);
      }
    }
    return res.status(200).json({ success: true, message: "Payment verified and subscription activated" });
  } catch (err) {
    console.error("Could not activate subscription:", err.message);
    return res.status(500).json({ success: false, message: "Could not activate subscription" });
  }
};
