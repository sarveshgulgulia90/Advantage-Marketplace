const express   = require("express");
const router    = express.Router();
const Purchase  = require("../models/Purchase");
const adminAuth = require("../middleware/auth");
const { restockInventory } = require("../utils/inventory");

async function generatePurchaseNo() {
  const year = new Date().getFullYear();
  const count = (await Purchase.countDocuments()) + 1;
  let no = `PUR-${year}-${String(count).padStart(4, "0")}`;
  let idx = count;
  while (await Purchase.findOne({ purchaseNo: no })) {
    idx++;
    no = `PUR-${year}-${String(idx).padStart(4, "0")}`;
  }
  return no;
}

// GET /api/purchases — list/search supplier purchase logs
router.get("/", adminAuth, async (req, res) => {
  try {
    const { q, status } = req.query;
    const filter = {};
    if (status && status !== "All") filter.paymentStatus = status;
    if (q && q.trim()) {
      const re = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { purchaseNo: re },
        { supplierName: re },
        { supplierInvoiceNo: re },
        { "items.desc": re },
      ];
    }
    const list = await Purchase.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/purchases — log supplier purchase & restock inventory
router.post("/", adminAuth, async (req, res) => {
  try {
    const {
      date, supplierName, supplierPhone, supplierGstin, supplierInvoiceNo,
      items, paymentStatus, notes, addToStock = true
    } = req.body;

    if (!supplierName || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Supplier name and at least one item are required" });
    }

    const cleanItems = items
      .filter(it => (it.desc || "").trim())
      .map(it => {
        const qty = Math.max(1, parseInt(it.qty, 10) || 1);
        const unitCost = parseFloat(it.unitCost) || 0;
        return {
          productId: it.productId || "",
          desc: String(it.desc).trim(),
          qty,
          unitCost,
          amount: Math.round(qty * unitCost * 100) / 100,
          updateSellPrice: String(it.updateSellPrice || "").trim(),
        };
      });

    if (cleanItems.length === 0) {
      return res.status(400).json({ error: "At least one valid item is required" });
    }

    const totalAmount = cleanItems.reduce((s, it) => s + it.amount, 0);
    const purchaseNo = await generatePurchaseNo();

    let updatedProducts = [];
    if (addToStock) {
      updatedProducts = await restockInventory(cleanItems);
    }

    const doc = await Purchase.create({
      purchaseNo,
      date: date || new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
      supplierName: supplierName.trim(),
      supplierPhone: (supplierPhone || "").trim(),
      supplierGstin: (supplierGstin || "").trim().toUpperCase(),
      supplierInvoiceNo: (supplierInvoiceNo || "").trim(),
      items: cleanItems,
      totalAmount,
      paymentStatus: ["Paid", "Partial", "Credit / Due"].includes(paymentStatus) ? paymentStatus : "Paid",
      notes: (notes || "").trim(),
      stockAdded: Boolean(addToStock),
    });

    res.status(201).json({ purchase: doc, updatedProducts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/purchases/:id — update payment status or notes
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const doc = await Purchase.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: "Purchase record not found" });
    const { paymentStatus, notes } = req.body;
    if (paymentStatus && ["Paid", "Partial", "Credit / Due"].includes(paymentStatus)) {
      doc.paymentStatus = paymentStatus;
    }
    if (notes !== undefined) doc.notes = notes;
    await doc.save();
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/purchases/:id
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    await Purchase.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
