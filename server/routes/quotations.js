const express = require("express");
const router = express.Router();
const Quotation = require("../models/Quotation");
const Invoice = require("../models/Invoice");
const Order = require("../models/Order");
const Settings = require("../models/Settings");
const adminAuth = require("../middleware/auth");
const { deductInventory } = require("../utils/inventory");

function calcValidUntil(validDays) {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, Number(validDays) || 15));
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

function cleanLineItems(items = [], defaultHsn = "8471") {
  return items
    .filter(it => (it.desc || "").trim())
    .map(it => {
      const qty = Math.max(1, parseFloat(it.qty) || 1);
      const rate = parseFloat(it.rate) || 0;
      return {
        productId: it.productId || "",
        desc: String(it.desc).trim(),
        hsn: String(it.hsn || defaultHsn).trim(),
        warranty: String(it.warranty || "").trim(),
        qty,
        unit: String(it.unit || "Nos").trim(),
        rate,
        amount: Math.round(qty * rate * 100) / 100,
      };
    });
}

function calcTotals(cleanItems, useGst) {
  const subtotal = cleanItems.reduce((s, it) => s + it.amount, 0);
  const cgstAmt = useGst ? Math.round(subtotal * 0.09 * 100) / 100 : 0;
  const sgstAmt = useGst ? Math.round(subtotal * 0.09 * 100) / 100 : 0;
  const gstAmt = cgstAmt + sgstAmt;
  const total = Math.round((subtotal + gstAmt) * 100) / 100;
  return { subtotal, cgstAmt, sgstAmt, gstAmt, total };
}

// GET /api/quotations — list & search saved quotations
router.get("/", adminAuth, async (req, res) => {
  try {
    const { q, status } = req.query;
    const filter = {};
    if (status && status !== "All") filter.status = status;
    if (q && q.trim()) {
      const re = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { quotationNo: re },
        { customerName: re },
        { contactPerson: re },
        { phone: re },
        { buyerGstin: re },
        { "items.desc": re },
      ];
    }
    const list = await Quotation.find(filter).sort({ createdAt: -1 }).limit(200);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/quotations — save sequential QTN-YYYY-XXXX (never deducts stock)
router.post("/", adminAuth, async (req, res) => {
  try {
    const {
      date, validDays = 15, customerName, orgType, contactPerson, address,
      phone, email, buyerGstin, items, gst = true, notes, status = "Sent",
    } = req.body;

    if (!customerName || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Customer / Organisation name and at least one item are required" });
    }

    const settings = await Settings.findOneAndUpdate(
      { key: "store" },
      { $inc: { quotationCounter: 1 }, $setOnInsert: { key: "store" } },
      { new: true, upsert: true }
    );

    const year = new Date().getFullYear();
    let quotationNo = `QTN-${year}-${String(settings.quotationCounter || 1).padStart(4, "0")}`;
    while (await Quotation.findOne({ quotationNo })) {
      const next = await Settings.findOneAndUpdate(
        { key: "store" },
        { $inc: { quotationCounter: 1 } },
        { new: true }
      );
      quotationNo = `QTN-${year}-${String(next.quotationCounter).padStart(4, "0")}`;
    }

    const cleanItems = cleanLineItems(items, settings.defaultHsn || "8471");
    if (cleanItems.length === 0) {
      return res.status(400).json({ error: "At least one valid line item is required" });
    }

    const useGst = gst !== false;
    const totals = calcTotals(cleanItems, useGst);
    const daysNum = Math.max(1, Number(validDays) || 15);

    const doc = await Quotation.create({
      quotationNo,
      date: date || new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
      validDays: daysNum,
      validUntil: calcValidUntil(daysNum),
      customerName: String(customerName).trim(),
      orgType: String(orgType || "Individual / Office").trim(),
      contactPerson: String(contactPerson || "").trim(),
      address: String(address || "").trim(),
      phone: String(phone || "").trim(),
      email: String(email || "").trim(),
      buyerGstin: String(buyerGstin || "").trim().toUpperCase(),
      storeGstin: settings.gstin || "",
      items: cleanItems,
      ...totals,
      gst: useGst,
      notes: String(notes || "").trim(),
      status: ["Draft", "Sent", "Approved", "Converted", "Expired"].includes(status) ? status : "Sent",
    });

    res.status(201).json(doc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/quotations/:id — update quotation details/status (no stock change)
router.put("/:id", adminAuth, async (req, res) => {
  try {
    const qtn = await Quotation.findById(req.params.id);
    if (!qtn) return res.status(404).json({ error: "Quotation not found" });

    const {
      validDays, customerName, orgType, contactPerson, address,
      phone, email, buyerGstin, items, gst, notes, status,
    } = req.body;

    if (customerName !== undefined) qtn.customerName = String(customerName).trim();
    if (orgType !== undefined) qtn.orgType = String(orgType).trim();
    if (contactPerson !== undefined) qtn.contactPerson = String(contactPerson).trim();
    if (address !== undefined) qtn.address = String(address).trim();
    if (phone !== undefined) qtn.phone = String(phone).trim();
    if (email !== undefined) qtn.email = String(email).trim();
    if (buyerGstin !== undefined) qtn.buyerGstin = String(buyerGstin).trim().toUpperCase();
    if (notes !== undefined) qtn.notes = String(notes).trim();
    if (status && ["Draft", "Sent", "Approved", "Converted", "Expired"].includes(status)) qtn.status = status;

    if (validDays !== undefined) {
      qtn.validDays = Math.max(1, Number(validDays) || 15);
      qtn.validUntil = calcValidUntil(qtn.validDays);
    }
    if (gst !== undefined) qtn.gst = Boolean(gst);

    if (Array.isArray(items) && items.length > 0) {
      const cleanItems = cleanLineItems(items);
      if (cleanItems.length > 0) {
        qtn.items = cleanItems;
      }
    }

    const totals = calcTotals(qtn.items, qtn.gst);
    Object.assign(qtn, totals);
    await qtn.save();
    res.json(qtn);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/quotations/:id/convert-invoice — create Tax Invoice & deduct stock in 1 click
router.post("/:id/convert-invoice", adminAuth, async (req, res) => {
  try {
    const qtn = await Quotation.findById(req.params.id);
    if (!qtn) return res.status(404).json({ error: "Quotation not found" });
    if (qtn.convertedInvoiceNo) {
      return res.status(400).json({ error: `Already converted to Tax Invoice ${qtn.convertedInvoiceNo}` });
    }

    const settings = await Settings.findOneAndUpdate(
      { key: "store" },
      { $inc: { invoiceCounter: 1 }, $setOnInsert: { key: "store" } },
      { new: true, upsert: true }
    );
    const prefix = (settings.invoicePrefix || "ADV").toUpperCase();
    const year = new Date().getFullYear();
    let invoiceNo = `${prefix}-${year}-${String(settings.invoiceCounter || 1).padStart(4, "0")}`;
    while (await Invoice.findOne({ invoiceNo })) {
      const next = await Settings.findOneAndUpdate(
        { key: "store" },
        { $inc: { invoiceCounter: 1 } },
        { new: true }
      );
      invoiceNo = `${prefix}-${year}-${String(next.invoiceCounter).padStart(4, "0")}`;
    }

    const invoiceItems = (qtn.items || []).map(it => ({
      productId: it.productId || "",
      desc: it.desc,
      hsn: it.hsn || settings.defaultHsn || "8471",
      serialNo: "",
      warranty: it.warranty || "1 Year",
      qty: it.qty || 1,
      rate: it.rate || 0,
      amount: it.amount || 0,
    }));

    const updatedProducts = await deductInventory(invoiceItems);

    const invoice = await Invoice.create({
      invoiceNo,
      date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
      customerName: qtn.customerName,
      phone: qtn.phone || "",
      email: qtn.email || "",
      buyerGstin: qtn.buyerGstin || "",
      storeGstin: settings.gstin || qtn.storeGstin || "",
      sourceType: "Direct",
      sourceId: qtn.quotationNo,
      items: invoiceItems,
      subtotal: qtn.subtotal,
      cgstAmt: qtn.cgstAmt,
      sgstAmt: qtn.sgstAmt,
      gstAmt: qtn.gstAmt,
      total: qtn.total,
      gst: qtn.gst,
      paymentStatus: "Unpaid",
      paidAmount: 0,
      paymentMethod: "Bank / UPI",
      notes: `Converted from Quotation ${qtn.quotationNo}. ${qtn.notes || ""}`.trim(),
      stockDeducted: true,
    });

    qtn.status = "Converted";
    qtn.convertedInvoiceNo = invoiceNo;
    await qtn.save();

    res.status(201).json({ quotation: qtn, invoice, updatedProducts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/quotations/:id/convert-order — create Customer Order & deduct stock in 1 click
router.post("/:id/convert-order", adminAuth, async (req, res) => {
  try {
    const qtn = await Quotation.findById(req.params.id);
    if (!qtn) return res.status(404).json({ error: "Quotation not found" });
    if (qtn.convertedOrderNumber) {
      return res.status(400).json({ error: `Already converted to Order ${qtn.convertedOrderNumber}` });
    }

    const genOrderNo = () => "ORD-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 9000);
    let orderNumber = genOrderNo();
    while (await Order.findOne({ orderNumber })) { orderNumber = genOrderNo(); }

    const orderProducts = (qtn.items || []).map(it => ({
      productId: it.productId || "",
      name: it.desc,
      cat: qtn.orgType || "",
      quantity: it.qty || 1,
      price: it.rate || 0,
      image: "",
      specs: {},
    }));

    const updatedProducts = await deductInventory(orderProducts);

    const order = await Order.create({
      orderNumber,
      products: orderProducts,
      shippingAddress: {
        name: qtn.customerName,
        phone: qtn.phone || "9435070738",
        email: qtn.email || "",
        address: qtn.address || "Pickup at Anand Arcade, Silchar",
        city: "Silchar",
        state: "Assam",
        postalCode: "788001",
      },
      fulfillmentType: qtn.address ? "Local Delivery" : "Pickup at Anand Arcade",
      paymentMethod: "Pay at Store",
      subtotal: qtn.subtotal,
      cgstAmt: qtn.cgstAmt,
      sgstAmt: qtn.sgstAmt,
      totalAmount: qtn.total,
      notes: `Converted from Quotation ${qtn.quotationNo}${qtn.buyerGstin ? ` (GSTIN: ${qtn.buyerGstin})` : ""}`,
      stockDeducted: true,
      status: "Confirmed",
    });

    qtn.status = "Converted";
    qtn.convertedOrderNumber = orderNumber;
    await qtn.save();

    res.status(201).json({ quotation: qtn, order, updatedProducts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/quotations/:id
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    await Quotation.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
