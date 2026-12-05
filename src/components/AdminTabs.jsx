import { useState, useEffect } from "react";
import { generateUpiQrDataUrl, formatRupees } from "../utils/qr";

const NAVY = "#0B1F5E";
const RED = "#CC1A1A";
const BORDER = "#e2e4ea";

const ORDER_STATUSES = ["Pending", "Confirmed", "Ready for Pickup", "Out for Delivery", "Delivered", "Cancelled"];
const ORDER_COLOR = {
  "Pending": "#d97706",
  "Confirmed": "#0284c7",
  "Ready for Pickup": "#7c3aed",
  "Out for Delivery": "#0891b2",
  "Delivered": "#16a34a",
  "Cancelled": "#dc2626",
};

export function OrdersTab({ orders, loading, onRefresh, onUpdateStatus, onGenerateInvoice }) {
  const [filter, setFilter] = useState("All");
  const visible = filter === "All" ? orders : orders.filter(o => o.status === filter);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: NAVY }}>Customer Orders ({orders.length})</div>
          <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>Manage store pickups and Silchar local deliveries. Stock is auto-deducted on order placement and restored on cancellation.</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <select value={filter} onChange={e => setFilter(e.target.value)} style={{ border: "1px solid " + BORDER, padding: "7px 12px", fontSize: 12, background: "#fff" }}>
            {["All", ...ORDER_STATUSES].map(s => <option key={s}>{s}</option>)}
          </select>
          <button onClick={onRefresh} style={{ background: "#fff", color: NAVY, border: "1px solid " + BORDER, padding: "7px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Refresh</button>
        </div>
      </div>

      {loading && <div style={{ textAlign: "center", padding: 40, color: "#aaa", fontSize: 13 }}>Loading orders...</div>}
      {!loading && visible.length === 0 && (
        <div style={{ textAlign: "center", padding: "48px", background: "#fff", border: "1px solid " + BORDER, color: "#aaa", fontSize: 13 }}>No orders yet.</div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {visible.map((ord, idx) => (
          <div key={ord._id || ord.orderNumber || idx} style={{ background: "#fff", border: "1px solid " + BORDER, padding: "16px 18px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 240 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
                  <span style={{ fontWeight: 800, fontSize: 14, color: NAVY, fontFamily: "monospace" }}>{ord.orderNumber || "ORD"}</span>
                  <span style={{ background: ORDER_COLOR[ord.status] || "#666", color: "#fff", fontSize: 10, fontWeight: 700, padding: "2px 8px", textTransform: "uppercase" }}>{ord.status}</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: NAVY, background: "#f0f4fc", padding: "2px 8px", border: "1px solid #dde2f0" }}>{ord.fulfillmentType}</span>
                  <span style={{ fontSize: 11, color: "#666" }}>{ord.paymentMethod}</span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#222", marginBottom: 4 }}>
                  {ord.shippingAddress?.name} · {ord.shippingAddress?.phone} {ord.shippingAddress?.email ? `· ${ord.shippingAddress.email}` : ""}
                </div>
                {ord.fulfillmentType === "Local Delivery" && (
                  <div style={{ fontSize: 12, color: "#555", marginBottom: 6 }}>
                    Delivery: {ord.shippingAddress?.address}{ord.shippingAddress?.landmark ? ` (${ord.shippingAddress.landmark})` : ""} — {ord.shippingAddress?.postalCode}
                  </div>
                )}
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", padding: "8px 12px", fontSize: 12, marginBottom: 6 }}>
                  {(ord.products || []).map((p, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
                      <span>{p.name} × {p.quantity}</span>
                      <strong>₹{formatRupees((p.price || 0) * (p.quantity || 1))}</strong>
                    </div>
                  ))}
                  <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #dde2f0", marginTop: 4, paddingTop: 4, fontWeight: 800, color: NAVY }}>
                    <span>Total (incl. GST)</span>
                    <span>₹{formatRupees(ord.totalAmount || 0)}</span>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: "#aaa" }}>
                  Placed: {ord.createdAt ? new Date(ord.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 165 }}>
                <select value={ord.status} onChange={e => onUpdateStatus(ord, e.target.value)}
                  style={{ border: "1px solid " + NAVY, padding: "7px 8px", fontSize: 12, fontWeight: 600, color: NAVY, background: "#fff", cursor: "pointer" }}>
                  {ORDER_STATUSES.map(s => <option key={s}>{s}</option>)}
                </select>
                <button onClick={() => onGenerateInvoice(ord)}
                  style={{ background: NAVY, color: "#fff", border: "none", padding: "7px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  Generate Tax Invoice
                </button>
                <a
                  href={`https://wa.me/91${(ord.shippingAddress?.phone || "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                    `Hi ${ord.shippingAddress?.name}, update on your Advantage Silchar order ${ord.orderNumber}: Status is now "${ord.status}". Total: Rs.${formatRupees(ord.totalAmount || 0)}. Call 9435070738 for assistance.`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ background: "#25D366", color: "#fff", padding: "7px 12px", fontSize: 11, fontWeight: 700, textDecoration: "none", textAlign: "center" }}>
                  Notify WhatsApp
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InvoicesTab({
  invoices,
  loading,
  onSearch,
  onOpenInvoice,
  onNewInvoice,
  onUpdateStatus,
  onDelete,
}) {
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered = invoices.filter(inv => {
    if (statusFilter !== "All" && inv.paymentStatus !== statusFilter) return false;
    if (!q.trim()) return true;
    const term = q.trim().toLowerCase();
    return (
      (inv.invoiceNo || "").toLowerCase().includes(term) ||
      (inv.customerName || "").toLowerCase().includes(term) ||
      (inv.phone || "").toLowerCase().includes(term) ||
      (inv.buyerGstin || "").toLowerCase().includes(term) ||
      (inv.items || []).some(it => (it.serialNo || "").toLowerCase().includes(term) || (it.desc || "").toLowerCase().includes(term))
    );
  });

  const badgeStyle = st => ({
    background: st === "Paid" ? "#dcfce7" : st === "Partial" ? "#fef9c3" : "#fee2e2",
    color: st === "Paid" ? "#15803d" : st === "Partial" ? "#854d0e" : "#dc2626",
    border: "1px solid " + (st === "Paid" ? "#86efac" : st === "Partial" ? "#fde047" : "#fecaca"),
    fontSize: 10,
    fontWeight: 700,
    padding: "2px 8px",
    textTransform: "uppercase",
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: NAVY }}>Saved Invoices ({invoices.length})</div>
          <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>Search by Invoice No, Customer, Phone, GSTIN, or Serial/IMEI number. Re-print PDFs or update payment status anytime.</div>
        </div>
        <button onClick={onNewInvoice}
          style={{ background: RED, color: "#fff", border: "none", padding: "9px 18px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
          + New Tax Invoice
        </button>
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <input
          value={q}
          onChange={e => { setQ(e.target.value); if (onSearch) onSearch(e.target.value); }}
          placeholder="Search invoice no, customer, phone, GSTIN, or Serial No..."
          style={{ flex: 1, minWidth: 220, border: "1px solid " + BORDER, padding: "9px 12px", fontSize: 13, fontFamily: "inherit", outline: "none" }}
        />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          style={{ border: "1px solid " + BORDER, padding: "9px 12px", fontSize: 12, background: "#fff" }}>
          {["All", "Paid", "Partial", "Unpaid"].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      {loading && <div style={{ textAlign: "center", padding: 40, color: "#aaa", fontSize: 13 }}>Loading invoices...</div>}
      {!loading && filtered.length === 0 && (
        <div style={{ textAlign: "center", padding: "48px", background: "#fff", border: "1px solid " + BORDER, color: "#aaa", fontSize: 13 }}>
          No matching invoices saved yet.
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {filtered.map(inv => (
          <div key={inv._id || inv.invoiceNo} style={{ background: "#fff", border: "1px solid " + BORDER, padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 800, fontSize: 14, color: NAVY, fontFamily: "monospace" }}>{inv.invoiceNo}</span>
                <span style={badgeStyle(inv.paymentStatus)}>{inv.paymentStatus}</span>
                <span style={{ fontSize: 11, color: "#888" }}>{inv.date}</span>
                {inv.buyerGstin && <span style={{ fontSize: 10, background: "#f0f4fc", color: NAVY, padding: "2px 7px", fontWeight: 700 }}>GSTIN: {inv.buyerGstin}</span>}
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: "#222" }}>
                {inv.customerName} {inv.phone ? `· ${inv.phone}` : ""}
              </div>
              <div style={{ fontSize: 12, color: "#666", marginTop: 3 }}>
                {(inv.items || []).map(it => `${it.desc}${it.serialNo ? ` [S/N: ${it.serialNo}]` : ""} ×${it.qty}`).join(" · ")}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ textAlign: "right", marginRight: 6 }}>
                <div style={{ fontWeight: 800, fontSize: 16, color: NAVY }}>₹{formatRupees(inv.total || 0)}</div>
                {inv.paymentStatus === "Partial" && <div style={{ fontSize: 10, color: "#d97706" }}>Paid: ₹{formatRupees(inv.paidAmount || 0)}</div>}
              </div>
              <select value={inv.paymentStatus} onChange={e => onUpdateStatus(inv, e.target.value)}
                style={{ border: "1px solid " + BORDER, padding: "6px 8px", fontSize: 11, fontWeight: 600, background: "#fff" }}>
                {["Paid", "Partial", "Unpaid"].map(s => <option key={s}>{s}</option>)}
              </select>
              <button onClick={() => onOpenInvoice({ ...inv, isSaved: true })}
                style={{ background: NAVY, color: "#fff", border: "none", padding: "7px 14px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                View / Print PDF
              </button>
              <button onClick={() => window.confirm(`Delete invoice ${inv.invoiceNo}?`) && onDelete(inv)}
                style={{ background: "#fff", color: RED, border: "1px solid " + BORDER, padding: "7px 10px", fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function StoreSettingsTab({ settings, onSave, saving }) {
  const [form, setForm] = useState(settings);
  const [qrPreview, setQrPreview] = useState("");

  useEffect(() => { setForm(settings); }, [settings]);

  useEffect(() => {
    let active = true;
    if (form.upiId) {
      generateUpiQrDataUrl({ upiId: form.upiId, upiName: form.upiName || "Advantage Silchar" })
        .then(url => { if (active) setQrPreview(url); })
        .catch(() => { if (active) setQrPreview(""); });
    } else {
      setQrPreview("");
    }
    return () => { active = false; };
  }, [form.upiId, form.upiName]);

  const inp = { width: "100%", border: "1px solid " + BORDER, padding: "9px 12px", fontSize: 13, fontFamily: "inherit", outline: "none", color: "#111", background: "#fff" };
  const lbl = { fontSize: 10, fontWeight: 700, color: "#777", textTransform: "uppercase", letterSpacing: ".06em", display: "block", marginBottom: 5 };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.4fr 0.8fr", gap: 20, alignItems: "start" }}>
      <div style={{ background: "#fff", border: "1px solid " + BORDER, padding: 22 }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: NAVY, marginBottom: 4 }}>Store Billing, GSTIN & UPI Settings</div>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 18 }}>Printed automatically on every Tax Invoice and shown in Checkout UPI payment.</div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={lbl}>Firm / Store Name</label>
            <input value={form.storeName || ""} onChange={e => setForm(f => ({ ...f, storeName: e.target.value }))} style={inp} />
          </div>
          <div>
            <label style={lbl}>Store GSTIN</label>
            <input value={form.gstin || ""} onChange={e => setForm(f => ({ ...f, gstin: e.target.value.toUpperCase() }))} placeholder="18XXXXXXXXXXXXX" style={inp} />
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 12 }}>
          <div>
            <label style={lbl}>Default Hardware HSN</label>
            <input value={form.defaultHsn || "8471"} onChange={e => setForm(f => ({ ...f, defaultHsn: e.target.value }))} style={inp} />
          </div>
          <div>
            <label style={lbl}>Repair / Service SAC</label>
            <input value={form.serviceSac || "9987"} onChange={e => setForm(f => ({ ...f, serviceSac: e.target.value }))} style={inp} />
          </div>
          <div>
            <label style={lbl}>Invoice Prefix</label>
            <input value={form.invoicePrefix || "ADV"} onChange={e => setForm(f => ({ ...f, invoicePrefix: e.target.value.toUpperCase() }))} style={inp} />
          </div>
        </div>

        <div style={{ borderTop: "1px solid " + BORDER, paddingTop: 14, marginTop: 14, marginBottom: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: NAVY, textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 10 }}>UPI & Bank Details</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
            <div>
              <label style={lbl}>UPI ID (for QR Code)</label>
              <input value={form.upiId || ""} onChange={e => setForm(f => ({ ...f, upiId: e.target.value }))} placeholder="storename@okaxis" style={inp} />
            </div>
            <div>
              <label style={lbl}>UPI Payee Name</label>
              <input value={form.upiName || "Advantage Silchar"} onChange={e => setForm(f => ({ ...f, upiName: e.target.value }))} style={inp} />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <div>
              <label style={lbl}>Bank Name</label>
              <input value={form.bankName || ""} onChange={e => setForm(f => ({ ...f, bankName: e.target.value }))} placeholder="e.g. State Bank of India" style={inp} />
            </div>
            <div>
              <label style={lbl}>Account Number</label>
              <input value={form.accountNo || ""} onChange={e => setForm(f => ({ ...f, accountNo: e.target.value }))} style={inp} />
            </div>
            <div>
              <label style={lbl}>IFSC Code</label>
              <input value={form.ifsc || ""} onChange={e => setForm(f => ({ ...f, ifsc: e.target.value.toUpperCase() }))} style={inp} />
            </div>
          </div>
        </div>

        <button onClick={() => onSave(form)} disabled={saving}
          style={{ background: NAVY, color: "#fff", border: "none", padding: "11px 26px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", marginTop: 6 }}>
          {saving ? "Saving..." : "Save Store Settings"}
        </button>
      </div>

      <div style={{ background: "#fff", border: "1px solid " + BORDER, padding: 22, textAlign: "center" }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: "#888", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 12 }}>Live UPI QR Preview</div>
        {qrPreview ? (
          <>
            <img src={qrPreview} alt="Store UPI QR" style={{ width: 170, height: 170, border: "1px solid " + BORDER, padding: 6, background: "#fff" }} />
            <div style={{ fontSize: 12, fontWeight: 700, color: NAVY, marginTop: 10 }}>{form.upiName || "Advantage Silchar"}</div>
            <div style={{ fontSize: 12, color: "#666" }}>{form.upiId}</div>
          </>
        ) : (
          <div style={{ padding: "36px 16px", background: "#f8fafc", border: "1px dashed " + BORDER, fontSize: 12, color: "#888" }}>
            Enter your UPI ID on the left to generate a live payment QR code for Tax Invoices and Checkout.
          </div>
        )}
      </div>
    </div>
  );
}
