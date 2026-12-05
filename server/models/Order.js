// server/models/Order.js
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      unique: true,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    products: [
      {
        productId: { type: String, default: "" },
        name: { type: String, required: true },
        cat: { type: String, default: "" },
        quantity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true },
        image: { type: String, default: "" },
        specs: { type: mongoose.Schema.Types.Mixed, default: {} },
      },
    ],
    shippingAddress: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, default: "" },
      address: { type: String, default: "" },
      landmark: { type: String, default: "" },
      city: { type: String, default: "Silchar" },
      state: { type: String, default: "Assam" },
      postalCode: { type: String, default: "788001" },
    },
    fulfillmentType: {
      type: String,
      enum: ["Pickup at Anand Arcade", "Local Delivery"],
      default: "Pickup at Anand Arcade",
    },
    paymentMethod: {
      type: String,
      enum: ["Pay at Store", "UPI", "Cash on Delivery"],
      default: "Pay at Store",
    },
    subtotal: { type: Number, default: 0 },
    cgstAmt: { type: Number, default: 0 },
    sgstAmt: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true, default: 0 },
    notes: { type: String, default: "" },
    stockDeducted: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Ready for Pickup", "Out for Delivery", "Delivered", "Cancelled"],
      default: "Pending",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema);
