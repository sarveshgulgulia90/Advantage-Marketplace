const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name:        { type: String, required: true, trim: true },
  cat:         { type: String, required: true, enum: ["Laptops","Desktops","Printers","Accessories","Security & CCTV"] },
  price:       { type: String, required: true },
  icon:        { type: String, default: "💻" },
  image:       { type: String, default: "" },
  images:      { type: [String], default: [] },
  newArrival:  { type: Boolean, default: false },
  isNew:       { type: Boolean, default: false },
  inStock:     { type: Boolean, default: true },
  onOrder:     { type: Boolean, default: false },
  orderDays:   { type: String, default: "3-5" },
  badge:       { type: String, default: "" },
  quantity:    { type: Number, default: null },
  lowStockAt:  { type: Number, default: 3 },
  useCases:    { type: [String], default: [] },
  studentPick:     { type: Boolean, default: false },
  studentNote:     { type: String, default: "" },
  recommended:     { type: Boolean, default: false },
  recommendedNote: { type: String, default: "" },
  spec:        { type: String, default: "" },
  specs:       { type: Map, of: String, default: {} },
  highlights:  { type: [String], default: [] },
  faqs:        { type: Array, default: [] },
  priceHistory:{ type: Array, default: [] },
  visible:     { type: Boolean, default: true },
  order:       { type: Number, default: 0 },
}, { timestamps: true, suppressReservedKeysWarning: true });

module.exports = mongoose.models.Product || mongoose.model("Product", productSchema);
