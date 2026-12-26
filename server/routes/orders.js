const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const Order = require("../models/Order");
const adminAuth = require("../middleware/auth");
const { deductInventory, restoreInventory } = require("../utils/inventory");

function getOptionalUserId(req) {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) return null;
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return null;
  try {
    const decoded = jwt.verify(h.slice(7).trim(), jwtSecret);
    return decoded.id || null;
  } catch {
    return null;
  }
}

async function generateOrderNumber() {
  const year = new Date().getFullYear();
  let orderNumber = "ORD-" + year + "-" + Math.floor(1000 + Math.random() * 9000);
  while (await Order.findOne({ orderNumber })) {
    orderNumber = "ORD-" + year + "-" + Math.floor(1000 + Math.random() * 9000);
  }
  return orderNumber;
}

// POST /api/orders/create — public or logged-in customer checkout + inventory deduction
router.post("/create", async (req, res) => {
  try {
    const { products, shippingAddress, fulfillmentType, paymentMethod, notes } = req.body;

    if (!products || !Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ error: "Please include at least one product in your cart" });
    }
    if (!shippingAddress || !shippingAddress.name || !shippingAddress.phone) {
      return res.status(400).json({ error: "Customer name and phone number are required" });
    }
    if (fulfillmentType === "Local Delivery" && !(shippingAddress.address || "").trim()) {
      return res.status(400).json({ error: "Delivery address is required for local delivery" });
    }

    const cleanProducts = products.map(p => ({
      productId: p.productId || p._id || (p.id ? String(p.id) : ""),
      name: p.name || "Product",
      cat: p.cat || "",
      quantity: Math.max(1, parseInt(p.quantity || p.qty, 10) || 1),
      price: parseFloat(p.price) || 0,
      image: p.image || "",
      specs: p.specs || {},
    }));

    const subtotal = cleanProducts.reduce((s, p) => s + p.price * p.quantity, 0);
    const cgstAmt = Math.round(subtotal * 0.09 * 100) / 100;
    const sgstAmt = Math.round(subtotal * 0.09 * 100) / 100;
    const totalAmount = Math.round((subtotal + cgstAmt + sgstAmt) * 100) / 100;

    const userId = getOptionalUserId(req);
    const orderNumber = await generateOrderNumber();

    const updatedProducts = await deductInventory(cleanProducts);

    const order = await Order.create({
      orderNumber,
      user: userId || undefined,
      products: cleanProducts,
      shippingAddress: {
        name: shippingAddress.name.trim(),
        phone: shippingAddress.phone.trim(),
        email: (shippingAddress.email || "").trim(),
        address: (shippingAddress.address || (fulfillmentType === "Pickup at Anand Arcade" ? "Store Pickup — Anand Arcade, Silchar" : "")).trim(),
        landmark: (shippingAddress.landmark || "").trim(),
        city: shippingAddress.city || "Silchar",
        state: shippingAddress.state || "Assam",
        postalCode: shippingAddress.postalCode || "788001",
      },
      fulfillmentType: fulfillmentType || "Pickup at Anand Arcade",
      paymentMethod: paymentMethod || "Pay at Store",
      subtotal,
      cgstAmt,
      sgstAmt,
      totalAmount,
      notes: (notes || "").trim(),
      stockDeducted: true,
      status: "Pending",
    });

    res.status(201).json({ order, updatedProducts });
  } catch (error) {
    console.error("Error creating order:", error.message);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/orders/my — logged in customer's orders
router.get("/my", async (req, res) => {
  try {
    const userId = getOptionalUserId(req);
    if (!userId) return res.status(401).json({ error: "Please sign in to view your orders" });
    const orders = await Order.find({ user: userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/orders/track/:orderNumber — public order tracking (by Order No. or 10-digit Phone)
router.get("/track/:orderNumber", async (req, res) => {
  try {
    const raw = req.params.orderNumber.trim();
    const digits = raw.replace(/\D/g, "");
    const sanitize = o => ({
      orderNumber: o.orderNumber,
      status: o.status,
      fulfillmentType: o.fulfillmentType,
      paymentMethod: o.paymentMethod,
      totalAmount: o.totalAmount,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
      customerName: (o.shippingAddress?.name || "").split(/\s+/)[0] || "Customer",
      products: (o.products || []).map(p => ({ name: p.name, quantity: p.quantity, price: p.price })),
    });

    if (digits.length >= 10 && !raw.toUpperCase().startsWith("ORD-")) {
      const list = await Order.find({ "shippingAddress.phone": new RegExp(digits.slice(-10) + "$") })
        .sort({ createdAt: -1 })
        .limit(10);
      if (!list.length) return res.status(404).json({ error: "No orders found for this phone number." });
      return res.json({ orders: list.map(sanitize) });
    }

    const order = await Order.findOne({ orderNumber: raw.toUpperCase() });
    if (!order) return res.status(404).json({ error: "Order not found. Please check your Order ID (e.g. ORD-2026-1234)." });
    res.json({ orders: [sanitize(order)] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/orders — all orders (Admin only)
router.get("/", adminAuth, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/orders/:id/status — update order status (Admin only; restores stock if cancelled)
router.put("/:id/status", adminAuth, async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ["Pending", "Confirmed", "Ready for Pickup", "Out for Delivery", "Delivered", "Cancelled"];
    if (!status || !valid.includes(status)) {
      return res.status(400).json({ error: "Valid order status is required" });
    }
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ error: "Order not found" });

    let updatedProducts = [];
    if (status === "Cancelled" && order.stockDeducted) {
      updatedProducts = await restoreInventory(order.products);
      order.stockDeducted = false;
    } else if (status !== "Cancelled" && order.status === "Cancelled" && !order.stockDeducted) {
      updatedProducts = await deductInventory(order.products);
      order.stockDeducted = true;
    }

    order.status = status;
    await order.save();
    res.json({ order, updatedProducts });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
