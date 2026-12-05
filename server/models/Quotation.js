const mongoose = require("mongoose");

const quotationSchema = new mongoose.Schema({
  quotationNo:          { type: String, required: true, unique: true },
  date:                 { type: String, required: true },
  validDays:            { type: Number, default: 15 },
  validUntil:           { type: String, default: "" },
  customerName:         { type: String, required: true },
  orgType:              { type: String, default: "Individual / Office" },
  contactPerson:        { type: String, default: "" },
  address:              { type: String, default: "" },
  phone:                { type: String, default: "" },
  email:                { type: String, default: "" },
  buyerGstin:           { type: String, default: "" },
  storeGstin:           { type: String, default: "" },
  items: [
    {
      productId: { type: String, default: "" },
      desc:      { type: String, required: true },
      hsn:       { type: String, default: "8471" },
      warranty:  { type: String, default: "" },
      qty:       { type: Number, default: 1 },
      unit:      { type: String, default: "Nos" },
      rate:      { type: Number, default: 0 },
      amount:    { type: Number, default: 0 },
    },
  ],
  subtotal:             { type: Number, default: 0 },
  cgstAmt:              { type: Number, default: 0 },
  sgstAmt:              { type: Number, default: 0 },
  gstAmt:               { type: Number, default: 0 },
  total:                { type: Number, default: 0 },
  gst:                  { type: Boolean, default: true },
  notes:                { type: String, default: "" },
  status:               { type: String, enum: ["Draft", "Sent", "Approved", "Converted", "Expired"], default: "Sent" },
  convertedInvoiceNo:   { type: String, default: "" },
  convertedOrderNumber: { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.models.Quotation || mongoose.model("Quotation", quotationSchema);
