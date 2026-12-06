const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema({
  key:            { type: String, default: "store", unique: true },
  storeName:      { type: String, default: "Advantage Silchar" },
  gstin:          { type: String, default: "" },
  pan:            { type: String, default: "" },
  upiId:          { type: String, default: "" },
  upiName:        { type: String, default: "Advantage Silchar" },
  bankName:       { type: String, default: "" },
  accountNo:      { type: String, default: "" },
  ifsc:           { type: String, default: "" },
  defaultHsn:     { type: String, default: "8471" },
  serviceSac:     { type: String, default: "9987" },
  invoicePrefix:    { type: String, default: "ADV" },
  invoiceCounter:   { type: Number, default: 0 },
  quotationCounter: { type: Number, default: 0 },
  holidayClosed:          { type: Boolean, default: false },
  holidayReason:          { type: String, default: "" },
  storePhotos:            { type: [{ url: String, caption: { type: String, default: "" } }], default: [] },
  cloudinaryCloudName:    { type: String, default: "" },
  cloudinaryUploadPreset: { type: String, default: "" },
}, { timestamps: true });

module.exports = mongoose.models.Settings || mongoose.model("Settings", settingsSchema);
