const express   = require("express");
const router    = express.Router();
const Invoice   = require("../models/Invoice");
const Settings  = require("../models/Settings");
const adminAuth = require("../middleware/auth");
const { deductInventory } = require("../utils/inventory");

function maskName(name = "") {
  const parts = String(name).trim().split(/\s+/);
  if (!parts[0]) return "Customer";
  return parts.map((p, idx) => (idx === 0 ? p : p.charAt(0) + "***")).join(" ");
}

function maskPhone(phone = "") {
  const digits = String(phone).replace(/\D/g, "");
  return digits.length >= 4 ? "******" + digits.slice(-4) : "";
}

// GET /api/invoices/warranty-lookup?q=... — public warranty lookup by Serial No., Invoice No., or Phone
router.get("/warranty-lookup", async (req, res) => {
  try {
    const q = (req.query.q || "").trim();
    if (!q || q.length < 4) {
      return res.status(400).json({ error: "Enter a Serial No., Invoice No., or 10-digit phone number." });
    }
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const exactRe = new RegExp("^" + escaped + "$", "i");
    const digits = q.replace(/\D/g, "");

    const orClauses = [
      { invoiceNo: exactRe },
      { "items.serialNo": exactRe },
    ];
    if (digits.length >= 10) {
      orClauses.push({ phone: new RegExp(digits.slice(-10) + "$") });
    }

    const docs = await Invoice.find({ $or: orClauses }).sort({ createdAt: -1 }).limit(10);
    if (!docs.length) {
      return res.status(404).json({ error: "No warranty record found for this Serial No., Invoice No., or phone." });
    }

    const results = docs.map(inv => ({
      invoiceNo: inv.invoiceNo,
      date: inv.date,
      createdAt: inv.createdAt,
      customerName: maskName(inv.customerName),
      phone: maskPhone(inv.phone),
      paymentStatus: inv.paymentStatus,
      items: (inv.items || []).map(it => ({
        desc: it.desc,
        serialNo: it.serialNo || "",
        warranty: it.warranty || "",
        qty: it.qty || 1,
        hsn: it.hsn || "",
      })),
    }));

    res.json({ results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/invoices — list/search saved invoices
router.get("/", adminAuth, async (req, res) => {
  try {
    const { q, status } = req.query;
    const filter = {};
    if (status && status !== "All") filter.paymentStatus = status;
    if (q && q.trim()) {
      const re = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { invoiceNo: re },
        { customerName: re },
        { phone: re },
        { buyerGstin: re },
        { "items.serialNo": re },
        { "items.desc": re },
      ];
    }
    const list = await Invoice.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/invoices — save invoice with atomic sequential number & optional stock deduction
router.post("/", adminAuth, async (req, res) => {
  try {
    const {
      date, customerName, phone, email, buyerGstin,
      sourceType, sourceId, items, gst, paymentStatus,
      paidAmount, paymentMethod, notes, deductStock = true
    } = req.body;

    if (!customerName || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Customer name and at least one item are required" });
    }

    // Atomically increment sequential invoice counter
    const settings = await Settings.findOneAndUpdate(
      { key: "store" },
      { $inc: { invoiceCounter: 1 }, $setOnInsert: { key: "store" } },
      { new: true, upsert: true }
    );
    const prefix = (settings.invoicePrefix || "ADV").toUpperCase();
    const year = new Date().getFullYear();
    const seq = String(settings.invoiceCounter || 1).padStart(4, "0");
    let invoiceNo = `${prefix}-${year}-${seq}`;
    while (await Invoice.findOne({ invoiceNo })) {
      const next = await Settings.findOneAndUpdate(
        { key: "store" },
        { $inc: { invoiceCounter: 1 } },
        { new: true }
      );
      invoiceNo = `${prefix}-${year}-${String(next.invoiceCounter).padStart(4, "0")}`;
    }

    const cleanItems = items
      .filter(it => (it.desc || "").trim())
      .map(it => {
        const qty = Math.max(1, parseFloat(it.qty) || 1);
        const rate = parseFloat(it.rate) || 0;
        return {
          productId: it.productId || "",
          desc: String(it.desc).trim(),
          hsn: String(it.hsn || settings.defaultHsn || "8471").trim(),
          serialNo: String(it.serialNo || "").trim(),
          warranty: String(it.warranty || "").trim(),
          qty,
          rate,
          amount: Math.round(qty * rate * 100) / 100,
        };
      });

    if (cleanItems.length === 0) {
      return res.status(400).json({ error: "At least one valid line item is required" });
    }

    const useGst = gst !== false;
    const subtotal = cleanItems.reduce((s, it) => s + it.amount, 0);
    const cgstAmt = useGst ? Math.round(subtotal * 0.09 * 100) / 100 : 0;
    const sgstAmt = useGst ? Math.round(subtotal * 0.09 * 100) / 100 : 0;
    const gstAmt = cgstAmt + sgstAmt;
    const total = Math.round((subtotal + gstAmt) * 100) / 100;

    const status = ["Paid", "Partial", "Unpaid"].includes(paymentStatus) ? paymentStatus : "Paid";
    const resolvedPaid = status === "Paid" ? total : status === "Unpaid" ? 0 : (parseFloat(paidAmount) || 0);

    let updatedProducts = [];
    let didDeduct = false;
    if (deductStock) {
      updatedProducts = await deductInventory(cleanItems);
      didDeduct = true;
    }

    const doc = await Invoice.create({
      invoiceNo,
      date: date || new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
      customerName: customerName.trim(),
      phone: (phone || "").trim(),
      email: (email || "").trim(),
      buyerGstin: (buyerGstin || "").trim().toUpperCase(),
      storeGstin: settings.gstin || "",
      sourceType: sourceType || "Direct",
      sourceId: sourceId || "",
      items: cleanItems,
      subtotal,
      cgstAmt,
      sgstAmt,
      gstAmt,
      total,
      gst: useGst,
      paymentStatus: status,
      paidAmount: resolvedPaid,
      paymentMethod: paymentMethod || "Cash / UPI",
      notes: notes || "",
      stockDeducted: didDeduct,
    });

    res.status(201).json({ invoice: doc, updatedProducts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/invoices/:id — update payment status, notes, buyerGstin
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const inv = await Invoice.findById(req.params.id);
    if (!inv) return res.status(404).json({ error: "Invoice not found" });
    const { paymentStatus, paidAmount, paymentMethod, notes, buyerGstin } = req.body;
    if (paymentStatus && ["Paid", "Partial", "Unpaid"].includes(paymentStatus)) {
      inv.paymentStatus = paymentStatus;
      if (paymentStatus === "Paid") inv.paidAmount = inv.total;
      else if (paymentStatus === "Unpaid") inv.paidAmount = 0;
      else if (paidAmount !== undefined) inv.paidAmount = parseFloat(paidAmount) || 0;
    } else if (paidAmount !== undefined) {
      inv.paidAmount = parseFloat(paidAmount) || 0;
    }
    if (paymentMethod !== undefined) inv.paymentMethod = paymentMethod;
    if (notes !== undefined) inv.notes = notes;
    if (buyerGstin !== undefined) inv.buyerGstin = String(buyerGstin).trim().toUpperCase();
    await inv.save();
    res.json(inv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/invoices/:id
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    await Invoice.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
