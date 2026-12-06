import { useState, useEffect } from "react";
import { generateUpiQrDataUrl, formatRupees } from "../utils/qr";
import { getStoreStatus } from "../utils/storeStatus";
import { uploadOrCompressImage } from "../utils/imageUpload";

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
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoCaption, setPhotoCaption] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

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
  const liveStatus = getStoreStatus(form);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.4fr 0.8fr", gap: 20, alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {/* Holiday Shutter Toggle Card */}
        <div style={{ background: form.holidayClosed ? "#fef2f2" : "#fff", border: "1.5px solid " + (form.holidayClosed ? RED : BORDER), padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 10 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15, color: form.holidayClosed ? RED : NAVY }}>
                Store Shutter Status: {liveStatus.dot} {liveStatus.shortLabel}
              </div>
              <div style={{ fontSize: 12, color: "#666", marginTop: 2 }}>
                Normally open Mon–Sat, 10:00 AM – 8:00 PM IST. Flip this switch during Durga Puja, local bandhs, or unplanned closures.
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const next = { ...form, holidayClosed: !form.holidayClosed };
                setForm(next);
                onSave(next);
              }}
              style={{
                background: form.holidayClosed ? "#16a34a" : RED,
                color: "#fff",
                border: "none",
                padding: "9px 18px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                fontFamily: "inherit",
              }}>
              {form.holidayClosed ? "🟢 Re-open Store Now" : "🔴 Close Shutter Today"}
            </button>
          </div>
          <label style={lbl}>Closure / Holiday Message (shown on storefront banner & hours)</label>
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <input
              value={form.holidayReason || ""}
              onChange={e => setForm(f => ({ ...f, holidayReason: e.target.value }))}
              placeholder="e.g. Closed today for Durga Puja · Re-opens tomorrow 10 AM"
              style={inp}
            />
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {["Durga Puja Holiday", "Local Bandh / Strike", "Bohag Bihu Holiday", "Stock Audit Today"].map(preset => (
              <button key={preset} type="button" onClick={() => setForm(f => ({ ...f, holidayReason: preset }))}
                style={{ background: "#fff", border: "1px solid " + BORDER, color: "#555", padding: "4px 10px", fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}>
                {preset}
              </button>
            ))}
          </div>
        </div>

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

        {/* Anand Arcade Showroom Photos + Optional Cloudinary CDN */}
        <div style={{ background: "#fff", border: "1px solid " + BORDER, padding: 22 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: NAVY, marginBottom: 4 }}>Anand Arcade Showroom Photos</div>
          <div style={{ fontSize: 12, color: "#888", marginBottom: 14 }}>
            Upload real photos of your showroom counter, laptop display, repair lab, or storefront. Displayed in the "Visit Anand Arcade" gallery on the homepage.
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 8, marginBottom: 10 }}>
            <input value={photoUrl} onChange={e => setPhotoUrl(e.target.value)} placeholder="Paste image URL (https://...)" style={inp} />
            <input value={photoCaption} onChange={e => setPhotoCaption(e.target.value)} placeholder="Caption (e.g. Laptop Counter · Anand Arcade)" style={inp} />
            <button type="button" onClick={() => {
              if (!photoUrl.trim()) return;
              const next = { ...form, storePhotos: [...(form.storePhotos || []), { url: photoUrl.trim(), caption: photoCaption.trim() }] };
              setForm(next);
              setPhotoUrl("");
              setPhotoCaption("");
            }} style={{ background: NAVY, color: "#fff", border: "none", padding: "0 14px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              Add URL
            </button>
          </div>

          <div style={{ border: "1px dashed " + BORDER, padding: 14, textAlign: "center", background: "#f8fafc", cursor: "pointer", marginBottom: 12 }}
            onClick={() => document.getElementById("showroom-photo-up").click()}>
            <input id="showroom-photo-up" type="file" accept="image/*" multiple style={{ display: "none" }}
              onChange={async e => {
                const files = Array.from(e.target.files || []);
                if (!files.length) return;
                setUploadingPhoto(true);
                const added = [];
                for (const f of files) {
                  try {
                    const url = await uploadOrCompressImage(f, form);
                    added.push({ url, caption: f.name.replace(/\.[^.]+$/, "") });
                  } catch {}
                }
                if (added.length) {
                  setForm(fm => ({ ...fm, storePhotos: [...(fm.storePhotos || []), ...added] }));
                }
                setUploadingPhoto(false);
                e.target.value = "";
              }} />
            <div style={{ fontSize: 12, color: NAVY, fontWeight: 600 }}>
              {uploadingPhoto ? "Compressing / uploading photo..." : "📷 Click to upload showroom photos from phone or PC (auto-compressed)"}
            </div>
          </div>

          {Array.isArray(form.storePhotos) && form.storePhotos.length > 0 && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 10, marginBottom: 14 }}>
              {form.storePhotos.map((sp, i) => (
                <div key={i} style={{ border: "1px solid " + BORDER, background: "#fff", position: "relative" }}>
                  <img src={sp.url} alt={sp.caption || "Showroom"} style={{ width: "100%", height: 95, objectFit: "cover", display: "block" }} />
                  <input value={sp.caption || ""} onChange={e => {
                    const next = [...form.storePhotos];
                    next[i] = { ...next[i], caption: e.target.value };
                    setForm(f => ({ ...f, storePhotos: next }));
                  }} placeholder="Add caption..." style={{ width: "100%", border: "none", borderTop: "1px solid " + BORDER, padding: "5px 8px", fontSize: 11, fontFamily: "inherit", outline: "none" }} />
                  <button type="button" onClick={() => setForm(f => ({ ...f, storePhotos: (f.storePhotos || []).filter((_, idx) => idx !== i) }))}
                    style={{ position: "absolute", top: 4, right: 4, background: RED, color: "#fff", border: "none", width: 20, height: 20, borderRadius: "50%", fontSize: 11, fontWeight: 700, cursor: "pointer", lineHeight: 1 }}>
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ borderTop: "1px solid " + BORDER, paddingTop: 12, marginTop: 8 }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: "#777", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 8 }}>
              Optional: Cloudinary Fast CDN Upload (recommended for many HD photos)
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 12 }}>
              <input value={form.cloudinaryCloudName || ""} onChange={e => setForm(f => ({ ...f, cloudinaryCloudName: e.target.value }))} placeholder="Cloudinary Cloud Name" style={inp} />
              <input value={form.cloudinaryUploadPreset || ""} onChange={e => setForm(f => ({ ...f, cloudinaryUploadPreset: e.target.value }))} placeholder="Unsigned Upload Preset" style={inp} />
            </div>
            <button onClick={() => onSave(form)} disabled={saving}
              style={{ background: NAVY, color: "#fff", border: "none", padding: "10px 22px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              {saving ? "Saving..." : "Save Showroom Photos & Settings"}
            </button>
          </div>
        </div>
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

export function PurchasesTab({
  purchases = [],
  loading,
  products = [],
  lowStockProducts = [],
  prefillProduct,
  onClearPrefill,
  onCreatePurchase,
  onUpdateStatus,
  onDelete,
}) {
  const [supplierName, setSupplierName] = useState("");
  const [supplierPhone, setSupplierPhone] = useState("");
  const [supplierGstin, setSupplierGstin] = useState("");
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [notes, setNotes] = useState("");
  const [addToStock, setAddToStock] = useState(true);
  const [items, setItems] = useState([{ desc: "", productId: "", qty: 1, unitCost: "", amount: "", updateSellPrice: "" }]);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    if (prefillProduct) {
      setItems([{
        productId: prefillProduct._id || String(prefillProduct.id || ""),
        desc: prefillProduct.name,
        qty: Math.max(1, (Number(prefillProduct.lowStockAt) || 3) * 2),
        unitCost: "",
        amount: "",
        updateSellPrice: "",
      }]);
      if (onClearPrefill) onClearPrefill();
    }
  }, [prefillProduct]);

  function addRowFromProduct(p) {
    setItems(prev => {
      const clean = prev.filter(r => r.desc.trim() || r.unitCost);
      return [
        ...clean,
        {
          productId: p._id || String(p.id || ""),
          desc: p.name,
          qty: Math.max(1, (Number(p.lowStockAt) || 3) * 2),
          unitCost: "",
          amount: "",
          updateSellPrice: "",
        },
      ];
    });
  }

  function updateItem(i, field, val) {
    setItems(prev => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: val };
      if (field === "desc") {
        const match = products.find(p => p.name.toLowerCase() === val.trim().toLowerCase());
        if (match) next[i].productId = match._id || String(match.id || "");
      }
      if (field === "qty" || field === "unitCost") {
        const qty = parseFloat(next[i].qty) || 0;
        const cost = parseFloat(next[i].unitCost) || 0;
        next[i].amount = cost ? (qty * cost).toFixed(2) : "";
      }
      return next;
    });
  }

  const totalCost = items.reduce((s, it) => s + (parseFloat(it.amount) || 0), 0);

  async function submitPurchase() {
    if (!supplierName.trim()) return;
    const validItems = items.filter(it => it.desc.trim());
    if (!validItems.length) return;
    setSaving(true);
    const ok = await onCreatePurchase({
      supplierName: supplierName.trim(),
      supplierPhone: supplierPhone.trim(),
      supplierGstin: supplierGstin.trim().toUpperCase(),
      supplierInvoiceNo: supplierInvoiceNo.trim(),
      paymentStatus,
      notes: notes.trim(),
      addToStock,
      items: validItems,
    });
    if (ok) {
      setSupplierName("");
      setSupplierPhone("");
      setSupplierGstin("");
      setSupplierInvoiceNo("");
      setNotes("");
      setItems([{ desc: "", productId: "", qty: 1, unitCost: "", amount: "", updateSellPrice: "" }]);
    }
    setSaving(false);
  }

  const filtered = purchases.filter(pur => {
    if (statusFilter !== "All" && pur.paymentStatus !== statusFilter) return false;
    if (!q.trim()) return true;
    const term = q.trim().toLowerCase();
    return (
      (pur.purchaseNo || "").toLowerCase().includes(term) ||
      (pur.supplierName || "").toLowerCase().includes(term) ||
      (pur.supplierInvoiceNo || "").toLowerCase().includes(term) ||
      (pur.items || []).some(it => (it.desc || "").toLowerCase().includes(term))
    );
  });

  const inp = { width: "100%", border: "1px solid " + BORDER, padding: "8px 10px", fontSize: 12, fontFamily: "inherit", outline: "none", color: "#111", background: "#fff" };

  return (
    <div>
      {/* Low Stock Reorder Alert Strip */}
      {lowStockProducts.length > 0 && (
        <div style={{ background: "#fffbeb", border: "1px solid #fcd34d", padding: "14px 18px", marginBottom: 18 }}>
          <div style={{ fontWeight: 700, fontSize: 13, color: "#92400e", marginBottom: 8 }}>
            Low Stock & Out-of-Stock Alerts ({lowStockProducts.length}) — Click to quick-add to restock bill:
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {lowStockProducts.map(p => (
              <button key={p.id || p._id} onClick={() => addRowFromProduct(p)}
                style={{ background: "#fff", border: "1px solid #f59e0b", color: "#92400e", padding: "5px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                + Restock {p.name} ({p.inStock === false ? "Out" : `Qty: ${p.quantity}`})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* New Supplier Purchase Form */}
      <div style={{ background: "#fff", border: "1px solid " + BORDER, padding: 20, marginBottom: 22 }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: NAVY, marginBottom: 4 }}>Record Supplier Purchase / Stock In</div>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 16 }}>Log distributor invoices and automatically restock matching store products.</div>

        <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1fr 1fr 1fr", gap: 10, marginBottom: 12 }}>
          <input value={supplierName} onChange={e => setSupplierName(e.target.value)} placeholder="Supplier / Distributor Name *" style={inp} />
          <input value={supplierPhone} onChange={e => setSupplierPhone(e.target.value)} placeholder="Supplier Phone" style={inp} />
          <input value={supplierGstin} onChange={e => setSupplierGstin(e.target.value.toUpperCase())} placeholder="Supplier GSTIN" style={inp} />
          <input value={supplierInvoiceNo} onChange={e => setSupplierInvoiceNo(e.target.value)} placeholder="Supplier Bill No." style={inp} />
          <select value={paymentStatus} onChange={e => setPaymentStatus(e.target.value)} style={inp}>
            {["Paid", "Partial", "Credit / Due"].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>

        <datalist id="purchase-catalog">
          {products.map(p => <option key={p.id || p._id} value={p.name}>{p.price}</option>)}
        </datalist>

        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10 }}>
          <thead>
            <tr style={{ background: NAVY }}>
              {["Product / Item", "Qty (+Stock)", "Unit Cost (Rs.)", "New Sell Price (opt)", "Amount (Rs.)", ""].map(h => (
                <td key={h} style={{ padding: "7px 8px", fontSize: 10, fontWeight: 700, color: "#fff", textTransform: "uppercase", letterSpacing: ".05em", textAlign: h.includes("Qty") || h.includes("Cost") || h.includes("Amount") ? "right" : "left" }}>{h}</td>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={i} style={{ borderBottom: "1px solid " + BORDER }}>
                <td style={{ padding: "6px 4px", width: "32%" }}>
                  <input list="purchase-catalog" value={it.desc} onChange={e => updateItem(i, "desc", e.target.value)} placeholder="Product name or part" style={inp} />
                </td>
                <td style={{ padding: "6px 4px", width: "12%" }}>
                  <input type="number" min="1" value={it.qty} onChange={e => updateItem(i, "qty", e.target.value)} style={{ ...inp, textAlign: "right" }} />
                </td>
                <td style={{ padding: "6px 4px", width: "18%" }}>
                  <input type="number" value={it.unitCost} onChange={e => updateItem(i, "unitCost", e.target.value)} placeholder="0" style={{ ...inp, textAlign: "right" }} />
                </td>
                <td style={{ padding: "6px 4px", width: "18%" }}>
                  <input value={it.updateSellPrice} onChange={e => updateItem(i, "updateSellPrice", e.target.value)} placeholder="Leave blank to keep" style={inp} />
                </td>
                <td style={{ padding: "6px 4px", width: "15%" }}>
                  <input value={it.amount ? "Rs." + formatRupees(parseFloat(it.amount)) : ""} readOnly style={{ ...inp, background: "#f5f7fa", textAlign: "right", fontWeight: 600, color: NAVY }} />
                </td>
                <td style={{ padding: "6px 4px", width: "5%", textAlign: "center" }}>
                  {items.length > 1 && <button onClick={() => setItems(p => p.filter((_, idx) => idx !== i))} style={{ background: "none", border: "none", color: RED, fontSize: 16, cursor: "pointer", fontWeight: 700 }}>×</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <button onClick={() => setItems(p => [...p, { desc: "", productId: "", qty: 1, unitCost: "", amount: "", updateSellPrice: "" }])}
              style={{ background: "#fff", border: "1px solid " + BORDER, color: NAVY, padding: "7px 14px", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              + Add Item
            </button>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: NAVY, cursor: "pointer" }}>
              <input type="checkbox" checked={addToStock} onChange={e => setAddToStock(e.target.checked)} style={{ accentColor: NAVY }} />
              Add received quantities to store inventory immediately
            </label>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ fontSize: 15, fontWeight: 800, color: NAVY }}>Total Spend: ₹{formatRupees(totalCost)}</div>
            <button onClick={submitPurchase} disabled={!supplierName.trim() || saving}
              style={{ background: supplierName.trim() ? NAVY : "#ccc", color: "#fff", border: "none", padding: "10px 22px", fontSize: 12, fontWeight: 700, cursor: supplierName.trim() ? "pointer" : "not-allowed", fontFamily: "inherit" }}>
              {saving ? "Saving..." : "Save Purchase & Restock"}
            </button>
          </div>
        </div>
        <input value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes (e.g. Paid via NEFT / Guwahati distributor)" style={{ ...inp, marginTop: 10 }} />
      </div>

      {/* Purchase History */}
      <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search supplier, purchase no., supplier bill no., or product..."
          style={{ ...inp, flex: 1, minWidth: 220 }} />
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ ...inp, width: 160 }}>
          {["All", "Paid", "Partial", "Credit / Due"].map(s => <option key={s}>{s}</option>)}
        </select>
      </div>

      {loading && <div style={{ textAlign: "center", padding: 36, color: "#aaa", fontSize: 13 }}>Loading purchases...</div>}
      {!loading && filtered.length === 0 && (
        <div style={{ textAlign: "center", padding: 40, background: "#fff", border: "1px solid " + BORDER, color: "#aaa", fontSize: 13 }}>No supplier purchases recorded yet.</div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {filtered.map(pur => (
          <div key={pur._id || pur.purchaseNo} style={{ background: "#fff", border: "1px solid " + BORDER, padding: "14px 16px", display: "flex", justifyContent: "space-between", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 800, fontSize: 13, color: NAVY, fontFamily: "monospace" }}>{pur.purchaseNo}</span>
                <span style={{ fontWeight: 700, fontSize: 13, color: "#222" }}>{pur.supplierName}</span>
                {pur.supplierInvoiceNo && <span style={{ fontSize: 11, color: "#666", background: "#f0f2f8", padding: "1px 7px" }}>Bill: {pur.supplierInvoiceNo}</span>}
                <span style={{ fontSize: 11, color: "#888" }}>{pur.date}</span>
                {pur.stockAdded && <span style={{ fontSize: 10, color: "#16a34a", fontWeight: 700, background: "#f0fdf4", border: "1px solid #86efac", padding: "1px 6px" }}>Stock Added</span>}
              </div>
              <div style={{ fontSize: 12, color: "#555" }}>
                {(pur.items || []).map(it => `${it.desc} ×${it.qty}${it.unitCost ? ` (@ Rs.${formatRupees(it.unitCost)})` : ""}`).join(" · ")}
              </div>
              {pur.notes && <div style={{ fontSize: 11, color: "#888", marginTop: 3, fontStyle: "italic" }}>{pur.notes}</div>}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <strong style={{ fontSize: 15, color: NAVY }}>₹{formatRupees(pur.totalAmount || 0)}</strong>
              <select value={pur.paymentStatus} onChange={e => onUpdateStatus(pur, e.target.value)} style={{ border: "1px solid " + BORDER, padding: "5px 8px", fontSize: 11, fontWeight: 600, background: "#fff" }}>
                {["Paid", "Partial", "Credit / Due"].map(s => <option key={s}>{s}</option>)}
              </select>
              <button onClick={() => window.confirm(`Delete purchase ${pur.purchaseNo}?`) && onDelete(pur)}
                style={{ background: "#fff", color: RED, border: "1px solid " + BORDER, padding: "6px 10px", fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

