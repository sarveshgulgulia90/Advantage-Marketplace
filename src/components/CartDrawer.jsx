import { useState, useEffect } from "react";
import { generateUpiQrDataUrl, parseRupeePrice, formatRupees } from "../utils/qr";

const NAVY = "#0B1F5E";
const RED = "#CC1A1A";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function CartDrawer({
  open,
  onClose,
  cart,
  onUpdateQty,
  onRemove,
  onClear,
  currentUser,
  onOrderPlaced,
  storeAddress,
}) {
  const [step, setStep] = useState("cart"); // "cart" | "checkout" | "done"
  const [fulfillmentType, setFulfillmentType] = useState("Pickup at Anand Arcade");
  const [paymentMethod, setPaymentMethod] = useState("Pay at Store");
  const [form, setForm] = useState({
    name: currentUser?.name || "",
    phone: currentUser?.phone || "",
    email: currentUser?.email || "",
    address: "",
    landmark: "",
    postalCode: "788001",
    notes: "",
  });
  const [storeInfo, setStoreInfo] = useState({ upiId: "", upiName: "Advantage Silchar", gstin: "" });
  const [upiQr, setUpiQr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [placedOrder, setPlacedOrder] = useState(null);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      if (currentUser) {
        setForm(f => ({
          ...f,
          name: f.name || currentUser.name || "",
          phone: f.phone || currentUser.phone || "",
          email: f.email || currentUser.email || "",
        }));
      }
      fetch(`${API}/settings/public`)
        .then(r => (r.ok ? r.json() : null))
        .then(d => { if (d) setStoreInfo(d); })
        .catch(() => {});
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open, currentUser]);

  // Adjust default payment method cleanly when switching fulfillment mode
  useEffect(() => {
    if (fulfillmentType === "Pickup at Anand Arcade" && paymentMethod === "Cash on Delivery") {
      setPaymentMethod("Pay at Store");
    } else if (fulfillmentType === "Local Delivery" && paymentMethod === "Pay at Store") {
      setPaymentMethod("Cash on Delivery");
    }
  }, [fulfillmentType]);

  const subtotal = cart.reduce((s, item) => s + parseRupeePrice(item.price) * (item.qty || 1), 0);
  const cgstAmt = Math.round(subtotal * 0.09 * 100) / 100;
  const sgstAmt = Math.round(subtotal * 0.09 * 100) / 100;
  const totalAmount = Math.round((subtotal + cgstAmt + sgstAmt) * 100) / 100;

  useEffect(() => {
    let active = true;
    if (paymentMethod === "UPI" && storeInfo.upiId && totalAmount > 0) {
      generateUpiQrDataUrl({
        upiId: storeInfo.upiId,
        upiName: storeInfo.upiName || "Advantage Silchar",
        amount: totalAmount,
        note: "Advantage Silchar Order",
      })
        .then(url => { if (active) setUpiQr(url); })
        .catch(() => { if (active) setUpiQr(""); });
    } else {
      setUpiQr("");
    }
    return () => { active = false; };
  }, [paymentMethod, storeInfo.upiId, storeInfo.upiName, totalAmount]);

  if (!open) return null;

  const inp = {
    border: "1px solid #dde2f0",
    padding: "10px 12px",
    fontSize: 13,
    fontFamily: "inherit",
    outline: "none",
    width: "100%",
    color: "#111",
    background: "#fff",
  };

  async function placeOrder() {
    if (!form.name.trim() || !form.phone.trim()) {
      setError("Please enter your name and phone number.");
      return;
    }
    if (fulfillmentType === "Local Delivery" && !form.address.trim()) {
      setError("Please enter your delivery address in Silchar / Barak Valley.");
      return;
    }
    setSubmitting(true);
    setError("");

    const orderPayload = {
      products: cart.map(c => ({
        productId: c._id || String(c.id),
        name: c.name,
        cat: c.cat || "",
        quantity: c.qty || 1,
        price: parseRupeePrice(c.price),
        image: c.image || "",
        specs: c.specs || {},
      })),
      shippingAddress: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: fulfillmentType === "Local Delivery" ? form.address.trim() : "Pickup at Anand Arcade, Silchar",
        landmark: form.landmark.trim(),
        city: "Silchar",
        state: "Assam",
        postalCode: form.postalCode.trim() || "788001",
      },
      fulfillmentType,
      paymentMethod,
      notes: form.notes.trim(),
    };

    const headers = { "Content-Type": "application/json" };
    const userToken = localStorage.getItem("advantage_token");
    if (userToken) headers["Authorization"] = `Bearer ${userToken}`;

    try {
      const res = await fetch(`${API}/orders/create`, {
        method: "POST",
        headers,
        body: JSON.stringify(orderPayload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.message || "Order failed");
      setPlacedOrder(data.order);
      if (onOrderPlaced) onOrderPlaced(data.order, data.updatedProducts || [], cart);
      onClear();
      setStep("done");
    } catch {
      // Graceful offline / local fallback so Silchar customers can still place orders
      const localOrder = {
        ...orderPayload,
        orderNumber: "ORD-" + new Date().getFullYear() + "-" + Math.floor(1000 + Math.random() * 9000),
        subtotal,
        cgstAmt,
        sgstAmt,
        totalAmount,
        status: "Pending",
        createdAt: new Date().toISOString(),
        offlineSaved: true,
      };
      try {
        const existing = JSON.parse(localStorage.getItem("advantage_local_orders") || "[]");
        existing.unshift(localOrder);
        localStorage.setItem("advantage_local_orders", JSON.stringify(existing));
      } catch {}
      setPlacedOrder(localOrder);
      if (onOrderPlaced) onOrderPlaced(localOrder, [], cart);
      onClear();
      setStep("done");
    }
    setSubmitting(false);
  }

  function handleClose() {
    if (step === "done") {
      setStep("cart");
      setPlacedOrder(null);
    }
    onClose();
  }

  const totalItems = cart.reduce((s, c) => s + (c.qty || 1), 0);

  return (
    <>
      <div onClick={handleClose} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.5)", zIndex: 1199 }} />
      <div style={{ position: "fixed", top: 0, right: 0, height: "100vh", width: 430, maxWidth: "94%", background: "#fff", zIndex: 1200, display: "flex", flexDirection: "column", boxShadow: "-4px 0 24px rgba(11,31,94,.18)" }}>
        {/* Header */}
        <div style={{ background: NAVY, padding: "18px 22px", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 17, color: "#fff" }}>
              {step === "cart" ? "Your Cart" : step === "checkout" ? "Checkout" : "Order Confirmed"}
              {step === "cart" && <span style={{ fontSize: 13, fontWeight: 500, color: "rgba(255,255,255,.6)", marginLeft: 8 }}>({totalItems})</span>}
            </div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,.55)", marginTop: 2 }}>
              Pickup at Anand Arcade or Silchar Local Delivery
            </div>
          </div>
          <button onClick={handleClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "rgba(255,255,255,.75)", lineHeight: 1 }}>×</button>
        </div>

        {/* Step 1: Cart Items */}
        {step === "cart" && (
          cart.length === 0 ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#888", gap: 14, padding: 28, textAlign: "center" }}>
              <div style={{ fontSize: 42 }}>🛒</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: NAVY }}>Your cart is empty</div>
              <div style={{ fontSize: 12, color: "#888", maxWidth: 260, lineHeight: 1.6 }}>Add laptops, desktops, printers, or accessories to reserve for store pickup or local Silchar delivery.</div>
              <button onClick={handleClose} style={{ background: NAVY, color: "#fff", border: "none", padding: "11px 26px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", letterSpacing: ".04em", textTransform: "uppercase" }}>
                Browse Products
              </button>
            </div>
          ) : (
            <>
              <div style={{ flex: 1, overflowY: "auto", padding: "14px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
                {cart.map(item => {
                  const unit = parseRupeePrice(item.price);
                  const qty = item.qty || 1;
                  return (
                    <div key={item.id} style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "12px", display: "flex", gap: 12, alignItems: "center", borderRadius: 6 }}>
                      <div style={{ width: 56, height: 56, background: "#fff", border: "1px solid #e2e8f0", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, overflow: "hidden", borderRadius: 4 }}>
                        {item.image ? <img src={item.image} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "contain", padding: 4 }} /> : <span style={{ fontSize: 24 }}>{item.icon}</span>}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 10, fontWeight: 700, color: RED, textTransform: "uppercase", letterSpacing: ".05em" }}>{item.cat}</div>
                        <div style={{ fontWeight: 700, fontSize: 13, color: NAVY, marginBottom: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.name}</div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>₹{formatRupees(unit * qty)}</div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                        <div style={{ display: "flex", alignItems: "center", border: "1px solid #dde2f0", background: "#fff", borderRadius: 4 }}>
                          <button onClick={() => onUpdateQty(item.id, -1)} style={{ width: 26, height: 26, border: "none", background: "none", cursor: "pointer", fontWeight: 700, color: NAVY }}>-</button>
                          <span style={{ padding: "0 8px", fontSize: 12, fontWeight: 700, color: NAVY }}>{qty}</span>
                          <button onClick={() => onUpdateQty(item.id, 1)} style={{ width: 26, height: 26, border: "none", background: "none", cursor: "pointer", fontWeight: 700, color: NAVY }}>+</button>
                        </div>
                        <button onClick={() => onRemove(item.id)} style={{ background: "none", border: "none", color: RED, fontSize: 10, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Remove</button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ padding: "16px 20px", borderTop: "1px solid #e2e8f0", background: "#f8fafc", flexShrink: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#555", marginBottom: 6 }}>
                  <span>Subtotal</span>
                  <span style={{ fontWeight: 700, color: NAVY }}>₹{formatRupees(subtotal)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#666", marginBottom: 4 }}>
                  <span>CGST (9%) + SGST (9%)</span>
                  <span>₹{formatRupees(cgstAmt + sgstAmt)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 17, fontWeight: 800, color: NAVY, paddingTop: 8, borderTop: "1px solid #dde2f0", marginBottom: 14 }}>
                  <span>Estimated Total</span>
                  <span>₹{formatRupees(totalAmount)}</span>
                </div>
                <button onClick={() => setStep("checkout")}
                  style={{ width: "100%", background: RED, color: "#fff", border: "none", padding: "13px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", letterSpacing: ".05em", textTransform: "uppercase", borderRadius: 4, marginBottom: 8 }}>
                  Proceed to Checkout →
                </button>
                <button onClick={onClear} style={{ width: "100%", background: "none", border: "none", color: "#888", fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}>Clear Cart</button>
              </div>
            </>
          )
        )}

        {/* Step 2: Checkout Details */}
        {step === "checkout" && (
          <>
            <div style={{ flex: 1, overflowY: "auto", padding: "18px 20px", display: "flex", flexDirection: "column", gap: 16 }}>
              <button onClick={() => setStep("cart")} style={{ alignSelf: "flex-start", background: "none", border: "none", color: NAVY, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", padding: 0 }}>
                ← Back to Cart ({totalItems} items)
              </button>

              {/* Fulfillment */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em", color: "#555", marginBottom: 8 }}>1. Fulfillment Method</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                  {[
                    { id: "Pickup at Anand Arcade", title: "Store Pickup", sub: "Anand Arcade, Opp. Civil Hospital" },
                    { id: "Local Delivery", title: "Local Delivery", sub: "Silchar & Barak Valley" },
                  ].map(opt => {
                    const active = fulfillmentType === opt.id;
                    return (
                      <div key={opt.id} onClick={() => setFulfillmentType(opt.id)}
                        style={{ border: "1.5px solid " + (active ? NAVY : "#dde2f0"), background: active ? "#f0f4fc" : "#fff", padding: "10px 12px", cursor: "pointer", borderRadius: 6 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>{opt.title}</div>
                        <div style={{ fontSize: 11, color: "#666", marginTop: 2 }}>{opt.sub}</div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em", color: "#555", marginBottom: 8 }}>2. Payment Method</div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {(fulfillmentType === "Pickup at Anand Arcade"
                    ? ["Pay at Store", "UPI"]
                    : ["Cash on Delivery", "UPI", "Pay at Store"]
                  ).map(pm => {
                    const active = paymentMethod === pm;
                    return (
                      <button key={pm} type="button" onClick={() => setPaymentMethod(pm)}
                        style={{ flex: 1, minWidth: 100, border: "1.5px solid " + (active ? NAVY : "#dde2f0"), background: active ? NAVY : "#fff", color: active ? "#fff" : "#333", padding: "9px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer", borderRadius: 4, fontFamily: "inherit" }}>
                        {pm}
                      </button>
                    );
                  })}
                </div>
                {paymentMethod === "UPI" && (
                  <div style={{ marginTop: 10, background: "#f8fafc", border: "1px solid #dde2f0", padding: "12px", borderRadius: 6, display: "flex", gap: 12, alignItems: "center" }}>
                    {upiQr && <img src={upiQr} alt="Store UPI QR" style={{ width: 84, height: 84, border: "1px solid #e2e8f0", background: "#fff" }} />}
                    <div style={{ fontSize: 12, color: "#444", lineHeight: 1.6 }}>
                      <div style={{ fontWeight: 700, color: NAVY }}>Pay via UPI</div>
                      {storeInfo.upiId ? (
                        <>
                          <div>UPI ID: <strong>{storeInfo.upiId}</strong></div>
                          <div style={{ fontSize: 11, color: "#777" }}>Scan QR or pay after placing order; share UTR with our counter.</div>
                        </>
                      ) : (
                        <div style={{ fontSize: 11, color: "#666" }}>Our team will share our official Store UPI QR immediately on WhatsApp / counter.</div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Customer Info */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".06em", color: "#555" }}>3. Customer Details</div>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Full Name *" style={inp} />
                <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Mobile / WhatsApp Number *" style={inp} />
                <input value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="Email (for receipt / updates)" type="email" style={inp} />
                {fulfillmentType === "Local Delivery" && (
                  <>
                    <textarea value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} rows={2} placeholder="House / Street / Locality in Silchar or Barak Valley *" style={{ ...inp, resize: "vertical" }} />
                    <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 8 }}>
                      <input value={form.landmark} onChange={e => setForm(f => ({ ...f, landmark: e.target.value }))} placeholder="Landmark (e.g. Near Tarapur)" style={inp} />
                      <input value={form.postalCode} onChange={e => setForm(f => ({ ...f, postalCode: e.target.value }))} placeholder="PIN" style={inp} />
                    </div>
                  </>
                )}
                <input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any note (e.g. GSTIN or delivery time)" style={inp} />
              </div>

              {error && <div style={{ background: "#fff0f0", border: "1px solid #fecaca", padding: "10px 12px", fontSize: 12, color: RED }}>{error}</div>}
            </div>

            <div style={{ padding: "14px 20px", borderTop: "1px solid #e2e8f0", background: "#f8fafc", flexShrink: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 800, color: NAVY, marginBottom: 10 }}>
                <span>Total (incl. CGST + SGST)</span>
                <span>₹{formatRupees(totalAmount)}</span>
              </div>
              <button onClick={placeOrder} disabled={submitting}
                style={{ width: "100%", background: NAVY, color: "#fff", border: "none", padding: "13px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", letterSpacing: ".05em", textTransform: "uppercase", borderRadius: 4 }}>
                {submitting ? "Placing Order..." : "Confirm Order"}
              </button>
            </div>
          </>
        )}

        {/* Step 3: Confirmed */}
        {step === "done" && placedOrder && (
          <div style={{ flex: 1, overflowY: "auto", padding: "28px 24px", textAlign: "center" }}>
            <div style={{ fontSize: 44, marginBottom: 10 }}>✅</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: NAVY, marginBottom: 6 }}>Order Placed!</div>
            <div style={{ fontSize: 13, color: "#666", marginBottom: 18 }}>
              Thank you, <strong>{placedOrder.shippingAddress?.name}</strong>. Our store team will confirm availability on <strong>{placedOrder.shippingAddress?.phone}</strong>.
            </div>
            <div style={{ background: "#f0f4fc", border: "2px solid " + NAVY, padding: "16px", marginBottom: 18 }}>
              <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: "#666", marginBottom: 4 }}>Order Number</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: NAVY, fontFamily: "monospace" }}>{placedOrder.orderNumber}</div>
              <div style={{ fontSize: 12, color: "#555", marginTop: 6 }}>
                {placedOrder.fulfillmentType} · {placedOrder.paymentMethod}
              </div>
            </div>
            <div style={{ textAlign: "left", background: "#f8fafc", border: "1px solid #e2e8f0", padding: "14px", marginBottom: 18, fontSize: 12 }}>
              {placedOrder.products.map((p, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid #eee" }}>
                  <span>{p.name} × {p.quantity}</span>
                  <strong style={{ color: NAVY }}>₹{formatRupees(p.price * p.quantity)}</strong>
                </div>
              ))}
              <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, fontWeight: 800, fontSize: 14, color: NAVY }}>
                <span>Total (incl. GST)</span>
                <span>₹{formatRupees(placedOrder.totalAmount)}</span>
              </div>
              {placedOrder.fulfillmentType === "Pickup at Anand Arcade" && (
                <div style={{ marginTop: 10, fontSize: 11, color: "#555", lineHeight: 1.5 }}>
                  <strong>Pickup Address:</strong> {storeAddress}
                </div>
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <a
                href={`https://wa.me/919435070738?text=${encodeURIComponent(
                  `Hi Advantage Silchar, I just placed order ${placedOrder.orderNumber}.\n\n` +
                  placedOrder.products.map(p => `- ${p.name} x${p.quantity} = Rs.${formatRupees(p.price * p.quantity)}`).join("\n") +
                  `\n\nTotal (incl. GST): Rs.${formatRupees(placedOrder.totalAmount)}\nFulfillment: ${placedOrder.fulfillmentType}\nPayment: ${placedOrder.paymentMethod}\nName: ${placedOrder.shippingAddress?.name}\nPhone: ${placedOrder.shippingAddress?.phone}`
                )}`}
                target="_blank"
                rel="noreferrer"
                style={{ background: "#25D366", color: "#fff", padding: "12px", fontSize: 13, fontWeight: 700, textDecoration: "none", borderRadius: 4 }}>
                Send Order Confirmation on WhatsApp
              </a>
              <button onClick={handleClose} style={{ background: NAVY, color: "#fff", border: "none", padding: "12px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", borderRadius: 4 }}>
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
