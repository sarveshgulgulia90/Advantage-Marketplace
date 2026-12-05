const mongoose = require("mongoose");

const invoiceSchema = new mongoose.Schema({
  invoiceNo:     { type: String, required: true, unique: true },
  date:          { type: String, required: true },
  customerName:  { type: String, required: true },
  phone:         { type: String, default: "" },
  email:         { type: String, default: "" },
  buyerGstin:    { type: String, default: "" },
  storeGstin:    { type: String, default: "" },
  sourceType:    { type: String, enum: ["Enquiry", "Order", "Service", "Direct"], default: "Direct" },
  sourceId:      { type: String, default: "" },
  items: [
    {
      productId: { type: String, default: "" },
      desc:      { type: String, required: true },
      hsn:       { type: String, default: "8471" },
      serialNo:  { type: String, default: "" },
      warranty:  { type: String, default: "" },
      qty:       { type: Number, default: 1 },
      rate:      { type: Number, default: 0 },
      amount:    { type: Number, default: 0 },
    }
  ],
  subtotal:      { type: Number, default: 0 },
  cgstAmt:       { type: Number, default: 0 },
  sgstAmt:       { type: Number, default: 0 },
  gstAmt:        { type: Number, default: 0 },
  total:         { type: Number, default: 0 },
  gst:           { type: Boolean, default: true },
  paymentStatus: { type: String, enum: ["Paid", "Partial", "Unpaid"], default: "Paid" },
  paidAmount:    { type: Number, default: 0 },
  paymentMethod: { type: String, default: "Cash / UPI" },
  notes:         { type: String, default: "" },
  stockDeducted: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.models.Invoice || mongoose.model("Invoice", invoiceSchema);
