const mongoose = require("mongoose");

const purchaseSchema = new mongoose.Schema({
  purchaseNo:        { type: String, required: true, unique: true },
  date:              { type: String, required: true },
  supplierName:      { type: String, required: true, trim: true },
  supplierPhone:     { type: String, default: "" },
  supplierGstin:     { type: String, default: "" },
  supplierInvoiceNo: { type: String, default: "" },
  items: [
    {
      productId:       { type: String, default: "" },
      desc:            { type: String, required: true },
      qty:             { type: Number, required: true, min: 1 },
      unitCost:        { type: Number, default: 0 },
      amount:          { type: Number, default: 0 },
      updateSellPrice: { type: String, default: "" },
    },
  ],
  totalAmount:       { type: Number, default: 0 },
  paymentStatus:     { type: String, enum: ["Paid", "Partial", "Credit / Due"], default: "Paid" },
  notes:             { type: String, default: "" },
  stockAdded:        { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.models.Purchase || mongoose.model("Purchase", purchaseSchema);
