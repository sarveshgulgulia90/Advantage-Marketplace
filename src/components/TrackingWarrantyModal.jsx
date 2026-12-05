import { useState, useEffect } from "react";
import { formatRupees } from "../utils/qr";

const NAVY = "#0B1F5E";
const RED = "#CC1A1A";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const REPAIR_COLORS = {
  "Received": "#d97706",
  "Diagnosed": "#0891b2",
  "In Progress": "#7c3aed",
  "Ready for Pickup": "#16a34a",
  "Completed": "#16a34a",
  "Cancelled": "#dc2626",
};

const ORDER_COLORS = {
  "Pending": "#d97706",
  "Confirmed": "#0284c7",
  "Ready for Pickup": "#7c3aed",
  "Out for Delivery": "#0891b2",
  "Delivered": "#16a34a",
  "Cancelled": "#dc2626",
};

function computeWarrantyStatus(createdAt, warrantyText = "") {
  if (!warrantyText || !createdAt) return null;
  const match = String(warrantyText).match(/(\d+)\s*(year|yr|month|mo)/i);
  if (!match) return null;
  const num = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const start = new Date(createdAt);
  if (isNaN(start.getTime())) return null;
  const expiry = new Date(start);
  if (unit.startsWith("y")) expiry.setFullYear(expiry.getFullYear() + num);
  else expiry.setMonth(expiry.getMonth() + num);
  const active = expiry.getTime() >= Date.now();
  return {
    active,
    expiryLabel: expiry.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
  };
}

export default function TrackingWarrantyModal({ initialTab = "repair", onClose }) {
  const [tab, setTab] = useState(initialTab); // "repair" | "order" | "warranty"
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [repairResults, setRepairResults] = useState([]);
  const [orderResults, setOrderResults] = useState([]);
  const [warrantyResults, setWarrantyResults] = useState([]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  function switchTab(nextTab) {
    setTab(nextTab);
    setError("");
    setRepairResults([]);
    setOrderResults([]);
    setWarrantyResults([]);
  }

  async function runLookup() {
    const q = query.trim();
    if (!q) return;

    // Auto-detect tab when user pastes a known ID prefix
    let activeTab = tab;
    const upper = q.toUpperCase();
    if (upper.startsWith("ORD-") && tab !== "order") {
      activeTab = "order";
      setTab("order");
    } else if (upper.startsWith("ADV-") && tab === "order") {
      activeTab = "repair";
      setTab("repair");
    }

    setLoading(true);
    setError("");
    setRepairResults([]);
    setOrderResults([]);
    setWarrantyResults([]);

    if (activeTab === "repair") {
      try {
        const res = await fetch(`${API}/service/track/${encodeURIComponent(q)}`);
        const d = await res.json();
        if (!res.ok) throw new Error(d.error || "Repair job not found");
        setRepairResults(Array.isArray(d.jobs) ? d.jobs : [d]);
      } catch (e) {
        setError(e.message || "Job ID or phone not found. Please check and try again.");
      }
    } else if (activeTab === "order") {
      let found = [];
      try {
        const res = await fetch(`${API}/orders/track/${encodeURIComponent(q)}`);
        const d = await res.json();
        if (res.ok && Array.isArray(d.orders)) found = d.orders;
      } catch {}

      // Merge localStorage fallback orders if matching
      try {
        const local = JSON.parse(localStorage.getItem("advantage_local_orders") || "[]");
        const digits = q.replace(/\D/g, "");
        const localMatches = local.filter(o =>
          (o.orderNumber && o.orderNumber.toUpperCase() === upper) ||
          (digits.length >= 10 && String(o.shippingAddress?.phone || "").replace(/\D/g, "").endsWith(digits.slice(-10)))
        );
        for (const lm of localMatches) {
          if (!found.some(f => f.orderNumber === lm.orderNumber)) {
            found.push({
              ...lm,
              customerName: (lm.shippingAddress?.name || "").split(/\s+/)[0] || "Customer",
            });
          }
        }
      } catch {}

      if (found.length > 0) setOrderResults(found);
      else setError("No order found for that Order No. (e.g. ORD-2026-1234) or phone number.");
    } else if (activeTab === "warranty") {
      let found = [];
      try {
        const res = await fetch(`${API}/invoices/warranty-lookup?q=${encodeURIComponent(q)}`);
        const d = await res.json();
        if (res.ok && Array.isArray(d.results)) found = d.results;
      } catch {}

      // Merge localStorage fallback invoices if matching
      try {
        const local = JSON.parse(localStorage.getItem("advantage_local_invoices") || "[]");
        const digits = q.replace(/\D/g, "");
        const localMatches = local.filter(inv =>
          (inv.invoiceNo && inv.invoiceNo.toUpperCase() === upper) ||
          (inv.items || []).some(it => it.serialNo && it.serialNo.trim().toUpperCase() === upper) ||
          (digits.length >= 10 && String(inv.phone || "").replace(/\D/g, "").endsWith(digits.slice(-10)))
        );
        for (const li of localMatches) {
          if (!found.some(f => f.invoiceNo === li.invoiceNo)) {
            found.push(li);
          }
        }
      } catch {}

      if (found.length > 0) setWarrantyResults(found);
      else setError("No invoice or warranty record found for that Serial No., Invoice No., or phone.");
    }

    setLoading(false);
  }

  const placeholder =
    tab === "repair"
      ? "Enter Job ID (e.g. ADV-2026-1234) or 10-digit phone"
      : tab === "order"
        ? "Enter Order No. (e.g. ORD-2026-1234) or 10-digit phone"
        : "Enter Serial No. / IMEI, Invoice No. (ADV-2026-0001), or phone";

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", width: "100%", maxWidth: 560, maxHeight: "90vh", display: "flex", flexDirection: "column", boxShadow: "0 20px 50px rgba(0,0,0,.25)" }}>
        {/* Header */}
        <div style={{ padding: "20px 26px 14px", borderBottom: "1px solid #eee", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: RED, marginBottom: 4 }}>Customer Portal</div>
            <div style={{ fontWeight: 800, fontSize: 20, color: NAVY }}>Track Order, Repair & Warranty</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 22, cursor: "pointer", color: "#aaa" }}>×</button>
        </div>

        {/* Mode Tabs */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", borderBottom: "1px solid #dde2f0", background: "#f8fafc", flexShrink: 0 }}>
          {[
            { id: "repair", label: "🔧 Repair Status" },
            { id: "order", label: "📦 Order Status" },
            { id: "warranty", label: "🛡️ Warranty Check" },
          ].map(t => (
            <button key={t.id} onClick={() => switchTab(t.id)}
              style={{
                padding: "12px 10px",
                background: tab === t.id ? "#fff" : "transparent",
                border: "none",
                borderBottom: "3px solid " + (tab === t.id ? RED : "transparent"),
                color: tab === t.id ? NAVY : "#64748b",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
                fontFamily: "inherit",
              }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div style={{ padding: "20px 26px 26px", overflowY: "auto", flex: 1 }}>
          <div style={{ fontSize: 12, color: "#666", marginBottom: 12 }}>
            {tab === "repair" && "Enter your Repair Job ID (ADV-...) or mobile number used at booking."}
            {tab === "order" && "Enter your Order Number (ORD-...) or mobile number to check pickup / delivery progress."}
            {tab === "warranty" && "Verify product warranty coverage using Serial No. / IMEI, Invoice No., or phone number."}
          </div>

          <div style={{ display: "flex", gap: 8, marginBottom: 18 }}>
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && runLookup()}
              placeholder={placeholder}
              autoFocus
              style={{ flex: 1, border: "1.5px solid #dde2f0", padding: "11px 14px", fontSize: 13, fontFamily: "inherit", outline: "none", color: "#111" }}
              onFocus={e => (e.target.style.borderColor = NAVY)}
              onBlur={e => (e.target.style.borderColor = "#dde2f0")}
            />
            <button onClick={runLookup} disabled={!query.trim() || loading}
              style={{ background: query.trim() ? NAVY : "#ccc", color: "#fff", border: "none", padding: "11px 20px", fontSize: 13, fontWeight: 700, cursor: query.trim() ? "pointer" : "not-allowed", fontFamily: "inherit" }}>
              {loading ? "..." : "Check"}
            </button>
          </div>

          {error && <div style={{ background: "#fff0f0", border: "1px solid #fecaca", padding: "12px 14px", fontSize: 13, color: "#dc2626", marginBottom: 14 }}>⚠️ {error}</div>}

          {/* Repair Results */}
          {repairResults.map((job, idx) => (
            <div key={job.jobId || idx} style={{ background: "#f5f7fa", border: "1px solid #dde2f0", padding: "18px", marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, color: NAVY }}>{job.deviceType} — {job.brand} {job.model}</div>
                  <div style={{ fontSize: 12, color: "#666", marginTop: 2 }}>Job ID: <strong style={{ fontFamily: "monospace" }}>{job.jobId}</strong></div>
                  {job.customerName && <div style={{ fontSize: 12, color: "#777", marginTop: 2 }}>{job.customerName}</div>}
                </div>
                <span style={{ background: REPAIR_COLORS[job.status] || "#888", color: "#fff", fontSize: 10, fontWeight: 700, padding: "4px 10px", letterSpacing: ".06em", textTransform: "uppercase" }}>
                  {job.status}
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {job.timeline?.map((t, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: i === job.timeline.length - 1 ? NAVY : "#ccc", flexShrink: 0, marginTop: 5 }} />
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: NAVY }}>{t.status}</div>
                      <div style={{ fontSize: 11, color: "#888" }}>{new Date(t.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</div>
                      {t.note && <div style={{ fontSize: 12, color: "#555", marginTop: 2 }}>{t.note}</div>}
                    </div>
                  </div>
                ))}
              </div>
              {job.estimatedCost > 0 && <div style={{ marginTop: 12, padding: "8px 12px", background: "#fff", border: "1px solid #e8e8e8", fontSize: 12 }}><strong>Estimated Cost:</strong> ₹{formatRupees(job.estimatedCost)}</div>}
              {job.status === "Ready for Pickup" && <div style={{ marginTop: 10, padding: "10px 12px", background: "#f0fdf4", border: "1px solid #86efac", fontSize: 12, color: "#15803d", fontWeight: 600 }}>Your device is ready for pickup at Anand Arcade, Silchar.</div>}
            </div>
          ))}

          {/* Order Results */}
          {orderResults.map((ord, idx) => {
            const steps = ord.fulfillmentType === "Local Delivery"
              ? ["Pending", "Confirmed", "Out for Delivery", "Delivered"]
              : ["Pending", "Confirmed", "Ready for Pickup", "Delivered"];
            const currentIdx = steps.indexOf(ord.status);
            return (
              <div key={ord.orderNumber || idx} style={{ background: "#f5f7fa", border: "1px solid #dde2f0", padding: "18px", marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 15, color: NAVY, fontFamily: "monospace" }}>{ord.orderNumber}</div>
                    <div style={{ fontSize: 12, color: "#666", marginTop: 2 }}>{ord.customerName} · {ord.fulfillmentType} · {ord.paymentMethod}</div>
                    <div style={{ fontSize: 11, color: "#888", marginTop: 2 }}>{ord.createdAt ? new Date(ord.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : ""}</div>
                  </div>
                  <span style={{ background: ORDER_COLORS[ord.status] || "#666", color: "#fff", fontSize: 10, fontWeight: 700, padding: "4px 10px", textTransform: "uppercase" }}>
                    {ord.status}
                  </span>
                </div>

                {ord.status !== "Cancelled" && (
                  <div style={{ display: "grid", gridTemplateColumns: `repeat(${steps.length},1fr)`, gap: 6, marginBottom: 14 }}>
                    {steps.map((st, sIdx) => {
                      const done = currentIdx >= sIdx;
                      return (
                        <div key={st} style={{ textAlign: "center" }}>
                          <div style={{ height: 4, background: done ? NAVY : "#dde2f0", borderRadius: 2, marginBottom: 4 }} />
                          <div style={{ fontSize: 10, fontWeight: done ? 700 : 500, color: done ? NAVY : "#94a3b8" }}>{st}</div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div style={{ background: "#fff", border: "1px solid #e2e8f0", padding: "10px 12px", fontSize: 12 }}>
                  {(ord.products || []).map((p, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "3px 0" }}>
                      <span>{p.name} × {p.quantity}</span>
                      <strong style={{ color: NAVY }}>₹{formatRupees((p.price || 0) * (p.quantity || 1))}</strong>
                    </div>
                  ))}
                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #eee", marginTop: 6, paddingTop: 6, fontWeight: 800, color: NAVY }}>
                    <span>Total (incl. GST)</span>
                    <span>₹{formatRupees(ord.totalAmount || 0)}</span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Warranty Results */}
          {warrantyResults.map((inv, idx) => (
            <div key={inv.invoiceNo || idx} style={{ background: "#f5f7fa", border: "1px solid #dde2f0", padding: "18px", marginBottom: 12 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12, flexWrap: "wrap", gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: NAVY, fontFamily: "monospace" }}>Invoice {inv.invoiceNo}</div>
                  <div style={{ fontSize: 12, color: "#666", marginTop: 2 }}>
                    {inv.customerName} {inv.phone ? `(${inv.phone})` : ""} · Purchased: <strong>{inv.date}</strong>
                  </div>
                </div>
                <span style={{ background: "#eff6ff", color: NAVY, border: "1px solid #bfdbfe", fontSize: 10, fontWeight: 700, padding: "3px 9px", textTransform: "uppercase" }}>
                  {inv.paymentStatus || "Verified"}
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {(inv.items || []).map((it, i) => {
                  const status = computeWarrantyStatus(inv.createdAt || inv.date, it.warranty);
                  return (
                    <div key={i} style={{ background: "#fff", border: "1px solid #e2e8f0", padding: "10px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: NAVY }}>{it.desc} {it.qty > 1 ? `×${it.qty}` : ""}</div>
                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                          {it.serialNo ? <>S/N: <strong style={{ fontFamily: "monospace", color: "#111" }}>{it.serialNo}</strong></> : "No Serial recorded"}
                          {it.warranty ? ` · Coverage: ${it.warranty}` : " · Manufacturer standard warranty"}
                        </div>
                      </div>
                      {status ? (
                        <div style={{ textAlign: "right" }}>
                          <span style={{
                            background: status.active ? "#dcfce7" : "#fee2e2",
                            color: status.active ? "#15803d" : "#dc2626",
                            border: "1px solid " + (status.active ? "#86efac" : "#fecaca"),
                            fontSize: 10,
                            fontWeight: 700,
                            padding: "3px 8px",
                            textTransform: "uppercase",
                          }}>
                            {status.active ? "Active Warranty" : "Expired"}
                          </span>
                          <div style={{ fontSize: 10, color: "#64748b", marginTop: 3 }}>Valid till: {status.expiryLabel}</div>
                        </div>
                      ) : (
                        <span style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Bill Verified</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <div style={{ marginTop: 14, padding: "12px 14px", background: "#f0f2f8", fontSize: 12, color: "#555" }}>
            <strong>Need help?</strong> Call or WhatsApp <strong style={{ color: NAVY }}>9435070738</strong> with your Order / Job / Invoice number.
          </div>
        </div>
      </div>
    </div>
  );
}
