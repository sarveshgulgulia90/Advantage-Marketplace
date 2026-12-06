const express   = require("express");
const router    = express.Router();
const Settings  = require("../models/Settings");
const adminAuth = require("../middleware/auth");

async function getOrCreateSettings() {
  let doc = await Settings.findOne({ key: "store" });
  if (!doc) doc = await Settings.create({ key: "store" });
  return doc;
}

// GET /api/settings/public — safe store billing/UPI info for receipts & checkout
router.get("/public", async (req, res) => {
  try {
    const s = await getOrCreateSettings();
    res.json({
      storeName: s.storeName,
      gstin: s.gstin,
      upiId: s.upiId,
      upiName: s.upiName,
      bankName: s.bankName,
      accountNo: s.accountNo,
      ifsc: s.ifsc,
      defaultHsn: s.defaultHsn,
      serviceSac: s.serviceSac,
      holidayClosed: Boolean(s.holidayClosed),
      holidayReason: s.holidayReason || "",
      storePhotos: Array.isArray(s.storePhotos) ? s.storePhotos : [],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/settings — full settings for Admin
router.get("/", adminAuth, async (req, res) => {
  try {
    const s = await getOrCreateSettings();
    res.json(s);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/settings — update store billing, GSTIN, Bank/UPI settings
router.put("/", adminAuth, async (req, res) => {
  try {
    const allowed = [
      "storeName", "gstin", "pan", "upiId", "upiName",
      "bankName", "accountNo", "ifsc", "defaultHsn", "serviceSac", "invoicePrefix", "holidayReason",
      "cloudinaryCloudName", "cloudinaryUploadPreset"
    ];
    const update = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) update[k] = String(req.body[k]).trim();
    }
    if (Array.isArray(req.body.storePhotos)) {
      update.storePhotos = req.body.storePhotos
        .filter(p => p && p.url)
        .map(p => ({ url: String(p.url).trim(), caption: String(p.caption || "").trim() }))
        .slice(0, 12);
    }
    if (req.body.holidayClosed !== undefined) {
      update.holidayClosed = Boolean(req.body.holidayClosed);
    }
    if (req.body.invoiceCounter !== undefined && !isNaN(Number(req.body.invoiceCounter))) {
      update.invoiceCounter = Math.max(0, Number(req.body.invoiceCounter));
    }
    const s = await Settings.findOneAndUpdate(
      { key: "store" },
      { $set: update, $setOnInsert: { key: "store" } },
      { new: true, upsert: true }
    );
    res.json(s);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
