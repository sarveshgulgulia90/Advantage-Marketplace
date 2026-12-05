import { useState } from "react";
import { buildCatalogLookup } from "./InvoiceModal";
import { formatRupees } from "../utils/qr";

const NAVY = "#0B1F5E";
const RED = "#CC1A1A";
const BORDER = "#e2e4ea";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const STORE_ADDRESS = "Anand Arcade, Hospital Rd, opposite Civil Hospital, Bilpar, Kanakpur, Silchar, Kanakpur Part-II, Assam 788001";

function toWords(n) {
  const num = Math.floor(Number(n) || 0);
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  if (num === 0) return "Zero";
  if (num < 20) return ones[num];
  if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 ? " " + ones[num % 10] : "");
  if (num < 1000) return ones[Math.floor(num / 100)] + " Hundred" + (num % 100 ? " " + toWords(num % 100) : "");
  if (num < 100000) return toWords(Math.floor(num / 1000)) + " Thousand" + (num % 1000 ? " " + toWords(num % 1000) : "");
  if (num < 10000000) return toWords(Math.floor(num / 100000)) + " Lakh" + (num % 100000 ? " " + toWords(num % 100000) : "");
  return toWords(Math.floor(num / 10000000)) + " Crore" + (num % 10000000 ? " " + toWords(num % 10000000) : "");
}

function escapeHtml(s = "") {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function calcValidUntilDate(validDays) {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, Number(validDays) || 15));
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export function printQuotationPdf(qtn, storeSettings = {}) {
  const validItems = (qtn.items || []).filter(it => (it.desc || "").trim());
  const rows = validItems.map((it, i) => `
    <tr>
      <td style="padding:8px 10px;border:1px solid #ddd;text-align:center;">${i + 1}</td>
      <td style="padding:8px 10px;border:1px solid #ddd;">
        <strong>${escapeHtml(it.desc)}</strong>
        ${it.warranty ? `<div style="font-size:10px;color:#555;margin-top:2px;">Warranty: ${escapeHtml(it.warranty)}</div>` : ""}
      </td>
      <td style="padding:8px 10px;border:1px solid #ddd;text-align:center;font-family:monospace;font-size:11px;">${escapeHtml(it.hsn || "8471")}</td>
      <td style="padding:8px 10px;border:1px solid #ddd;text-align:center;">${it.qty || 1} ${escapeHtml(it.unit || "Nos")}</td>
      <td style="padding:8px 10px;border:1px solid #ddd;text-align:right;">₹${formatRupees(it.rate || 0)}</td>
      <td style="padding:8px 10px;border:1px solid #ddd;text-align:right;font-weight:700;">₹${formatRupees(it.amount || 0)}</td>
    </tr>
  `).join("");

  const subtotal = Number(qtn.subtotal) || 0;
  const cgstAmt = qtn.gst ? (Number(qtn.cgstAmt) || Math.round(subtotal * 0.09 * 100) / 100) : 0;
  const sgstAmt = qtn.gst ? (Number(qtn.sgstAmt) || Math.round(subtotal * 0.09 * 100) / 100) : 0;
  const total = Number(qtn.total) || (subtotal + cgstAmt + sgstAmt);
  const storeName = storeSettings.storeName || "Advantage Silchar";
  const storeGstin = qtn.storeGstin || storeSettings.gstin || "";
  const validUntil = qtn.validUntil || calcValidUntilDate(qtn.validDays || 15);

  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><title>Quotation ${escapeHtml(qtn.quotationNo)}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:Arial,sans-serif;font-size:12px;color:#111;padding:22px;}
  .outer{border:2px solid #0B1F5E;max-width:840px;margin:0 auto;}
  .header{display:flex;justify-content:space-between;align-items:stretch;border-bottom:2px solid #0B1F5E;}
  .header-left{padding:16px 20px;flex:1;border-right:1px solid #ddd;}
  .header-right{padding:16px 20px;width:240px;background:#f8fafc;}
  .store-name{font-size:20px;font-weight:900;color:#0B1F5E;letter-spacing:-.01em;}
  .store-name span{color:#CC1A1A;}
  .store-sub{font-size:10px;color:#555;margin-top:4px;line-height:1.65;}
  .qtn-title{font-size:20px;font-weight:900;color:#CC1A1A;letter-spacing:.05em;text-align:right;}
  .qtn-meta{font-size:11px;color:#444;text-align:right;margin-top:6px;line-height:1.7;}
  .to-from{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #ddd;}
  .box{padding:12px 20px;}
  .box-right{border-left:1px solid #ddd;}
  .box-title{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#888;margin-bottom:5px;}
  .box-name{font-size:14px;font-weight:700;color:#0B1F5E;}
  .box-detail{font-size:11px;color:#555;line-height:1.65;margin-top:3px;}
  table{width:100%;border-collapse:collapse;}
  thead td{background:#0B1F5E;color:#fff;padding:8px 10px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;}
  .totals-row{display:flex;border-top:1px solid #ddd;}
  .words{flex:1;padding:12px 20px;border-right:1px solid #ddd;}
  .totals{width:270px;}
  .totals td{padding:7px 14px;border-bottom:1px solid #eee;font-size:12px;}
  .totals td:last-child{text-align:right;font-weight:600;}
  .grand td{background:#0B1F5E;color:#fff;font-weight:800;font-size:14px;border:none;padding:10px 14px;}
  .footer-section{display:grid;grid-template-columns:1.2fr 0.8fr;border-top:1px solid #ddd;}
  .terms-box{padding:12px 20px;border-right:1px solid #ddd;}
  .terms-box h4{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#888;margin-bottom:6px;}
  .terms-box ol{padding-left:15px;font-size:10px;color:#555;line-height:1.75;}
  .stamp-box{padding:12px 20px;display:flex;flex-direction:column;justify-content:space-between;}
  .stamp-line{border-top:1px solid #333;margin-top:42px;padding-top:4px;font-size:10px;color:#666;}
  .sub-footer{background:#0B1F5E;padding:9px 20px;display:flex;justify-content:space-between;color:rgba(255,255,255,.7);font-size:10px;}
  @media print{body{padding:0;} button{display:none!important;}}
</style></head><body>
<div class="outer">
  <div class="header">
    <div class="header-left">
      <div class="store-name">AD<span>V</span>ANTAGE <span style="font-size:13px;font-weight:700;color:#666;">SILCHAR</span></div>
      <div class="store-sub">
        ${escapeHtml(storeName)} · Computer Hardware, Sales &amp; Service<br/>
        ${STORE_ADDRESS}<br/>
        Phone: 03842-230952 / 9435070738 &nbsp;|&nbsp; Email: advantage.it@gmail.com<br/>
        ${storeGstin ? `<strong>GSTIN: ${escapeHtml(storeGstin)}</strong>` : ""}
      </div>
    </div>
    <div class="header-right">
      <div class="qtn-title">QUOTATION</div>
      <div class="qtn-meta">
        <strong>Quote No:</strong> ${escapeHtml(qtn.quotationNo)}<br/>
        <strong>Date:</strong> ${escapeHtml(qtn.date)}<br/>
        <strong>Valid Until:</strong> <span style="color:#CC1A1A;font-weight:700;">${escapeHtml(validUntil)}</span>
      </div>
    </div>
  </div>

  <div class="to-from">
    <div class="box">
      <div class="box-title">Quotation Prepared For</div>
      <div class="box-name">${escapeHtml(qtn.customerName)}</div>
      <div class="box-detail">
        ${qtn.orgType ? `${escapeHtml(qtn.orgType)}<br/>` : ""}
        ${qtn.address ? `${escapeHtml(qtn.address)}<br/>` : ""}
        ${qtn.contactPerson ? `Attn: ${escapeHtml(qtn.contactPerson)}<br/>` : ""}
        ${qtn.phone ? `Phone: ${escapeHtml(qtn.phone)}<br/>` : ""}
        ${qtn.email ? `Email: ${escapeHtml(qtn.email)}<br/>` : ""}
        ${qtn.buyerGstin ? `<strong>Buyer GSTIN: ${escapeHtml(qtn.buyerGstin)}</strong>` : ""}
      </div>
    </div>
    <div class="box box-right">
      <div class="box-title">Bank &amp; Payment Details</div>
      <div class="box-detail">
        ${storeSettings.bankName ? `<strong>Bank:</strong> ${escapeHtml(storeSettings.bankName)}<br/>` : ""}
        ${storeSettings.accountNo ? `<strong>A/C No:</strong> ${escapeHtml(storeSettings.accountNo)}<br/>` : ""}
        ${storeSettings.ifsc ? `<strong>IFSC:</strong> ${escapeHtml(storeSettings.ifsc)}<br/>` : ""}
        ${storeSettings.upiId ? `<strong>UPI ID:</strong> ${escapeHtml(storeSettings.upiId)}<br/>` : ""}
        ${!storeSettings.bankName && !storeSettings.upiId ? "Payable via Cash, UPI, Bank Transfer / Cheque in favour of Advantage Silchar." : ""}
      </div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <td style="width:5%;text-align:center;">#</td>
        <td style="width:42%;text-align:left;">Item / Configuration Description</td>
        <td style="width:10%;text-align:center;">HSN/SAC</td>
        <td style="width:12%;text-align:center;">Qty / Unit</td>
        <td style="width:15%;text-align:right;">Rate (₹)</td>
        <td style="width:16%;text-align:right;">Amount (₹)</td>
      </tr>
    </thead>
    <tbody>
      ${rows}
      ${validItems.length < 5 ? Array(5 - validItems.length).fill('<tr><td style="padding:8px;border:1px solid #ddd;height:28px;">&nbsp;</td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td></tr>').join("") : ""}
    </tbody>
  </table>

  <div class="totals-row">
    <div class="words">
      <div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#888;margin-bottom:4px;">Amount in Words</div>
      <div style="font-size:12px;font-weight:700;color:#0B1F5E;">Rupees ${toWords(Math.round(total))} Only</div>
      ${qtn.notes ? `<div style="margin-top:8px;font-size:11px;color:#555;"><strong>Note:</strong> ${escapeHtml(qtn.notes)}</div>` : ""}
    </div>
    <div class="totals">
      <table>
        <tr><td>Taxable Value</td><td>₹${formatRupees(subtotal)}</td></tr>
        ${qtn.gst ? `<tr><td>CGST @ 9%</td><td>₹${cgstAmt.toFixed(2)}</td></tr><tr><td>SGST @ 9%</td><td>₹${sgstAmt.toFixed(2)}</td></tr>` : `<tr><td>GST</td><td>Excluded / N.A.</td></tr>`}
        <tr class="grand"><td>ESTIMATED TOTAL</td><td>₹${formatRupees(total)}</td></tr>
      </table>
    </div>
  </div>

  <div class="footer-section">
    <div class="terms-box">
      <h4>Terms &amp; Validity</h4>
      <ol>
        <li>This quotation is valid for <strong>${Number(qtn.validDays) || 15} days</strong> (until ${escapeHtml(validUntil)}).</li>
        <li>This is an estimate/quotation and not a Tax Invoice; stock is reserved only upon order confirmation.</li>
        <li>Delivery / Setup: 1–5 working days after PO / advance confirmation.</li>
        <li>Manufacturer warranty applies as specified per item. Subject to Silchar jurisdiction.</li>
      </ol>
    </div>
    <div class="stamp-box">
      <div>
        <div style="font-size:9px;font-weight:700;text-transform:uppercase;color:#888;">For ${escapeHtml(storeName)}</div>
        <div class="stamp-line">Authorised Signatory &amp; Stamp</div>
      </div>
    </div>
  </div>

  <div class="sub-footer">
    <span>Advantage Silchar — Est. 1995 | Anand Arcade, Opp. Civil Hospital</span>
    <span>9435070738 | advantage.it@gmail.com</span>
  </div>
</div>
<button onclick="window.print()" style="display:block;margin:16px auto;background:#0B1F5E;color:#fff;border:none;padding:12px 32px;font-size:13px;font-weight:700;cursor:pointer;">🖨️ Print / Save Quotation PDF</button>
</body></html>`;

  const w = window.open("", "_blank");
  if (w) {
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 500);
  }
}

const STATUS_BADGE = {
  Draft:     { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" },
  Sent:      { bg: "#e0f2fe", color: "#0369a1", border: "#7dd3fc" },
  Approved:  { bg: "#dcfce7", color: "#15803d", border: "#86efac" },
  Converted: { bg: "#eef2ff", color: "#0B1F5E", border: "#a5b4fc" },
  Expired:   { bg: "#fee2e2", color: "#dc2626", border: "#fecaca" },
};

export default function QuotationTab({
  quotations = [],
  loading,
  products = [],
  pcPrices = {},
  storeSettings = {},
  adminHeaders,
  onRefresh,
  onOpenInvoice,
  onConvertedInvoice,
  onConvertedOrder,
  showToast,
}) {
  const catalog = buildCatalogLookup(products, pcPrices);
  const defaultHsn = storeSettings.defaultHsn || "8471";

  const EMPTY_FORM = () => ({
    _id: "",
    quotationNo: "QTN-" + new Date().getFullYear() + "-XXXX (Auto)",
    date: new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
    validDays: 15,
    customerName: "",
    orgType: "College / School",
    contactPerson: "",
    address: "",
    phone: "",
    email: "",
    buyerGstin: "",
    gst: true,
    status: "Sent",
    notes: "Prices are inclusive of configuration support at Advantage Silchar. Delivery within Silchar / Barak Valley available.",
    items: [{ productId: "", desc: "", hsn: defaultHsn, warranty: "1 Year", qty: 1, unit: "Nos", rate: "", amount: "" }],
  });

  const [mode, setMode] = useState(quotations.length > 0 ? "list" : "form");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [convertingId, setConvertingId] = useState("");
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const subtotal = (form.items || []).reduce((s, it) => s + (parseFloat(it.amount) || 0), 0);
  const cgstAmt = form.gst ? Math.round(subtotal * 0.09 * 100) / 100 : 0;
  const sgstAmt = form.gst ? Math.round(subtotal * 0.09 * 100) / 100 : 0;
  const total = Math.round((subtotal + cgstAmt + sgstAmt) * 100) / 100;

  function updateItem(idx, field, val) {
    setForm(prev => {
      const nextItems = [...prev.items];
      nextItems[idx] = { ...nextItems[idx], [field]: val };
      if (field === "desc") {
        const match = catalog.find(c => c.name.toLowerCase() === val.trim().toLowerCase());
        if (match) {
          const qty = parseFloat(nextItems[idx].qty) || 1;
          nextItems[idx].productId = match.productId || "";
          nextItems[idx].hsn = match.hsn || defaultHsn;
          nextItems[idx].rate = String(match.rate);
          nextItems[idx].qty = qty;
          nextItems[idx].amount = (qty * match.rate).toFixed(2);
        }
      } else if (field === "qty" || field === "rate") {
        const qty = parseFloat(nextItems[idx].qty) || 0;
        const rate = parseFloat(nextItems[idx].rate) || 0;
        nextItems[idx].amount = (qty * rate).toFixed(2);
      }
      return { ...prev, items: nextItems };
    });
  }

  function addItem() {
    setForm(prev => ({
      ...prev,
      items: [...prev.items, { productId: "", desc: "", hsn: defaultHsn, warranty: "1 Year", qty: 1, unit: "Nos", rate: "", amount: "" }],
    }));
  }

  function removeItem(idx) {
    setForm(prev => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }));
  }

  function startNew() {
    setForm(EMPTY_FORM());
    setMode("form");
  }

  function editQuotation(qtn) {
    setForm({
      ...qtn,
      items: (qtn.items || []).map(it => ({
        productId: it.productId || "",
        desc: it.desc || "",
        hsn: it.hsn || defaultHsn,
        warranty: it.warranty || "",
        qty: it.qty || 1,
        unit: it.unit || "Nos",
        rate: it.rate !== undefined ? String(it.rate) : "",
        amount: it.amount !== undefined ? Number(it.amount).toFixed(2) : "",
      })),
    });
    setMode("form");
  }

  async function saveQuotation({ andPrint = false } = {}) {
    if (!form.customerName.trim()) {
      showToast("Enter Customer or Organisation Name", "error");
      return;
    }
    const validItems = (form.items || []).filter(it => (it.desc || "").trim());
    if (validItems.length === 0) {
      showToast("Add at least one item", "error");
      return;
    }

    setSaving(true);
    const payload = {
      date: form.date,
      validDays: Number(form.validDays) || 15,
      customerName: form.customerName.trim(),
      orgType: form.orgType,
      contactPerson: form.contactPerson.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      buyerGstin: form.buyerGstin.trim().toUpperCase(),
      items: validItems,
      gst: form.gst,
      notes: form.notes,
      status: form.status,
    };

    try {
      const isEdit = Boolean(form._id && /^[0-9a-fA-F]{24}$/.test(String(form._id)));
      const res = await fetch(isEdit ? `${API}/quotations/${form._id}` : `${API}/quotations`, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json", ...adminHeaders() },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed");
      showToast(`Quotation ${d.quotationNo} saved (stock unchanged)`);
      if (onRefresh) await onRefresh();
      if (andPrint) printQuotationPdf(d, storeSettings);
      setMode("list");
    } catch {
      const localNo = form._id ? form.quotationNo : `QTN-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      const localDoc = {
        ...payload,
        _id: form._id || `local_qtn_${Date.now()}`,
        quotationNo: localNo,
        validUntil: calcValidUntilDate(payload.validDays),
        storeGstin: storeSettings.gstin || "",
        subtotal,
        cgstAmt,
        sgstAmt,
        gstAmt: cgstAmt + sgstAmt,
        total,
        createdAt: new Date().toISOString(),
      };
      try {
        const list = JSON.parse(localStorage.getItem("advantage_local_quotations") || "[]");
        const next = [localDoc, ...list.filter(x => x.quotationNo !== localNo)];
        localStorage.setItem("advantage_local_quotations", JSON.stringify(next));
      } catch {}
      showToast(`Quotation ${localNo} saved locally (stock unchanged)`);
      if (onRefresh) await onRefresh();
      if (andPrint) printQuotationPdf(localDoc, storeSettings);
      setMode("list");
    }
    setSaving(false);
  }

  async function updateStatus(qtn, nextStatus) {
    if (String(qtn._id || "").startsWith("local_qtn_")) {
      try {
        const list = JSON.parse(localStorage.getItem("advantage_local_quotations") || "[]");
        localStorage.setItem("advantage_local_quotations", JSON.stringify(list.map(x => x.quotationNo === qtn.quotationNo ? { ...x, status: nextStatus } : x)));
      } catch {}
      if (onRefresh) onRefresh();
      showToast(`${qtn.quotationNo} -> ${nextStatus}`);
      return;
    }
    try {
      const res = await fetch(`${API}/quotations/${qtn._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...adminHeaders() },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed");
      if (onRefresh) onRefresh();
      showToast(`${qtn.quotationNo} -> ${nextStatus}`);
    } catch (e) {
      showToast(e.message, "error");
    }
  }

  async function convertToInvoice(qtn) {
    if (!window.confirm(`Convert ${qtn.quotationNo} to a Tax Invoice and deduct stock now?`)) return;
    setConvertingId(qtn._id || qtn.quotationNo);
    try {
      if (String(qtn._id || "").startsWith("local_qtn_")) {
        onOpenInvoice({
          sourceType: "Direct",
          sourceId: qtn.quotationNo,
          customerName: qtn.customerName,
          phone: qtn.phone,
          email: qtn.email,
          buyerGstin: qtn.buyerGstin,
          gst: qtn.gst,
          notes: `Converted from ${qtn.quotationNo}`,
          items: qtn.items,
        });
        setConvertingId("");
        return;
      }
      const res = await fetch(`${API}/quotations/${qtn._id}/convert-invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminHeaders() },
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Convert failed");
      showToast(`Converted to Tax Invoice ${d.invoice.invoiceNo} & deducted stock!`);
      if (onConvertedInvoice) onConvertedInvoice(d.invoice, d.updatedProducts || []);
      if (onRefresh) onRefresh();
      if (onOpenInvoice) onOpenInvoice({ ...d.invoice, isSaved: true });
    } catch (e) {
      showToast(e.message, "error");
    }
    setConvertingId("");
  }

  async function convertToOrder(qtn) {
    if (!window.confirm(`Convert ${qtn.quotationNo} to a Confirmed Order and deduct stock now?`)) return;
    setConvertingId(qtn._id || qtn.quotationNo);
    try {
      const res = await fetch(`${API}/quotations/${qtn._id}/convert-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminHeaders() },
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Convert failed");
      showToast(`Converted to Order ${d.order.orderNumber} & deducted stock!`);
      if (onConvertedOrder) onConvertedOrder(d.order, d.updatedProducts || []);
      if (onRefresh) onRefresh();
    } catch (e) {
      showToast(e.message, "error");
    }
    setConvertingId("");
  }

  async function deleteQuotation(qtn) {
    if (!window.confirm(`Delete quotation ${qtn.quotationNo}?`)) return;
    if (String(qtn._id || "").startsWith("local_qtn_")) {
      try {
        const list = JSON.parse(localStorage.getItem("advantage_local_quotations") || "[]");
        localStorage.setItem("advantage_local_quotations", JSON.stringify(list.filter(x => x.quotationNo !== qtn.quotationNo)));
      } catch {}
      if (onRefresh) onRefresh();
      return;
    }
    try {
      await fetch(`${API}/quotations/${qtn._id}`, { method: "DELETE", headers: adminHeaders() });
      if (onRefresh) onRefresh();
    } catch {}
  }

  const filtered = quotations.filter(qtn => {
    if (statusFilter !== "All" && qtn.status !== statusFilter) return false;
    if (!q.trim()) return true;
    const term = q.trim().toLowerCase();
    return (
      (qtn.quotationNo || "").toLowerCase().includes(term) ||
      (qtn.customerName || "").toLowerCase().includes(term) ||
      (qtn.phone || "").toLowerCase().includes(term) ||
      (qtn.buyerGstin || "").toLowerCase().includes(term) ||
      (qtn.items || []).some(it => (it.desc || "").toLowerCase().includes(term))
    );
  });

  const INP = { border: "1px solid " + BORDER, padding: "8px 11px", fontSize: 13, fontFamily: "inherit", outline: "none", width: "100%", color: "#111", background: "#fff" };

  return (
    <div>
      {/* Header bar */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: NAVY }}>Quotations &amp; Estimates ({quotations.length})</div>
          <div style={{ fontSize: 12, color: "#777", marginTop: 2 }}>
            Written estimates (`QTN-2026-XXXX`) for colleges, clinics, schools &amp; offices — stock is <strong>never deducted</strong> until converted to an Order or Tax Invoice.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {mode === "form" ? (
            <button onClick={() => setMode("list")}
              style={{ background: "#fff", color: NAVY, border: "1px solid " + NAVY, padding: "8px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              ← Saved Quotations ({quotations.length})
            </button>
          ) : (
            <button onClick={startNew}
              style={{ background: RED, color: "#fff", border: "none", padding: "9px 18px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              + New Quotation
            </button>
          )}
        </div>
      </div>

      {/* SAVED QUOTATIONS LIST */}
      {mode === "list" && (
        <div>
          <div style={{ display: "flex", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
            <input value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search QTN-2026-XXXX, college/clinic/customer, phone, GSTIN, or item..."
              style={{ flex: 1, minWidth: 240, border: "1px solid " + BORDER, padding: "9px 12px", fontSize: 13, fontFamily: "inherit", outline: "none", background: "#fff" }} />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              style={{ border: "1px solid " + BORDER, padding: "9px 12px", fontSize: 12, background: "#fff" }}>
              {["All", "Draft", "Sent", "Approved", "Converted", "Expired"].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>

          {loading && <div style={{ textAlign: "center", padding: 36, color: "#aaa", fontSize: 13 }}>Loading quotations...</div>}
          {!loading && filtered.length === 0 && (
            <div style={{ textAlign: "center", padding: "48px", background: "#fff", border: "1px solid " + BORDER, color: "#888", fontSize: 13 }}>
              No quotations yet. Click <strong>+ New Quotation</strong> to create your first estimate.
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {filtered.map(qtn => {
              const st = STATUS_BADGE[qtn.status] || STATUS_BADGE.Sent;
              const isBusy = convertingId === (qtn._id || qtn.quotationNo);
              return (
                <div key={qtn._id || qtn.quotationNo} style={{ background: "#fff", border: "1px solid " + BORDER, padding: "14px 16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: 250 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 800, fontSize: 14, color: NAVY, fontFamily: "monospace" }}>{qtn.quotationNo}</span>
                        <span style={{ background: st.bg, color: st.color, border: "1px solid " + st.border, fontSize: 10, fontWeight: 700, padding: "2px 8px", textTransform: "uppercase" }}>
                          {qtn.status}
                        </span>
                        <span style={{ fontSize: 11, color: "#888" }}>{qtn.date}</span>
                        {qtn.validUntil && <span style={{ fontSize: 11, color: "#b45309", fontWeight: 600 }}>Valid till {qtn.validUntil}</span>}
                        {qtn.buyerGstin && <span style={{ fontSize: 10, background: "#f0f4fc", color: NAVY, padding: "2px 7px", fontWeight: 700 }}>GSTIN: {qtn.buyerGstin}</span>}
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: "#111" }}>
                        {qtn.customerName}
                        {qtn.orgType ? <span style={{ fontSize: 11, fontWeight: 500, color: "#777" }}> · {qtn.orgType}</span> : ""}
                        {qtn.phone ? <span style={{ fontSize: 12, fontWeight: 500, color: "#555" }}> · {qtn.phone}</span> : ""}
                      </div>
                      <div style={{ fontSize: 12, color: "#555", marginTop: 4 }}>
                        {(qtn.items || []).map(it => `${it.desc} ×${it.qty}`).join(" · ")}
                      </div>
                      {(qtn.convertedInvoiceNo || qtn.convertedOrderNumber) && (
                        <div style={{ marginTop: 6, fontSize: 11, fontWeight: 700, color: "#15803d" }}>
                          ✓ Converted to {qtn.convertedInvoiceNo ? `Tax Invoice ${qtn.convertedInvoiceNo}` : ""}
                          {qtn.convertedInvoiceNo && qtn.convertedOrderNumber ? " & " : ""}
                          {qtn.convertedOrderNumber ? `Order ${qtn.convertedOrderNumber}` : ""}
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontWeight: 800, fontSize: 18, color: NAVY }}>₹{formatRupees(qtn.total || 0)}</div>
                        <div style={{ fontSize: 10, color: "#888" }}>{qtn.gst ? "Incl. 18% GST" : "Excl. GST"}</div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        {qtn.status !== "Converted" && (
                          <select value={qtn.status} onChange={e => updateStatus(qtn, e.target.value)}
                            style={{ border: "1px solid " + BORDER, padding: "5px 8px", fontSize: 11, fontWeight: 600, background: "#fff" }}>
                            {["Draft", "Sent", "Approved", "Expired"].map(s => <option key={s}>{s}</option>)}
                          </select>
                        )}
                        <button onClick={() => printQuotationPdf(qtn, storeSettings)}
                          style={{ background: NAVY, color: "#fff", border: "none", padding: "6px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                          Print PDF
                        </button>
                        {!qtn.convertedInvoiceNo && (
                          <button disabled={isBusy} onClick={() => convertToInvoice(qtn)}
                            style={{ background: "#16a34a", color: "#fff", border: "none", padding: "6px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                            {isBusy ? "..." : "→ Tax Invoice"}
                          </button>
                        )}
                        {!qtn.convertedOrderNumber && !String(qtn._id || "").startsWith("local_qtn_") && (
                          <button disabled={isBusy} onClick={() => convertToOrder(qtn)}
                            style={{ background: "#0284c7", color: "#fff", border: "none", padding: "6px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                            → Order
                          </button>
                        )}
                        <button onClick={() => editQuotation(qtn)}
                          style={{ background: "#fff", color: NAVY, border: "1px solid " + BORDER, padding: "6px 10px", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
                          Edit
                        </button>
                        <button onClick={() => deleteQuotation(qtn)}
                          style={{ background: "#fff", color: RED, border: "1px solid " + BORDER, padding: "6px 10px", fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}>
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* QUOTATION EDITOR / CREATOR */}
      {mode === "form" && (
        <div>
          <datalist id="qtn-catalog-list">
            {catalog.map((c, idx) => (
              <option key={idx} value={c.name}>{`₹${formatRupees(c.rate)}`}</option>
            ))}
          </datalist>

          <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: "9px 14px", fontSize: 12, color: "#1e40af", marginBottom: 14, fontWeight: 600 }}>
            ℹ Creating or printing a Quotation keeps all inventory untouched. Stock is only deducted if you click <strong>→ Tax Invoice</strong> or <strong>→ Order</strong> later.
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
            <div style={{ background: "#fff", border: "1px solid " + BORDER, padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: NAVY, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 12 }}>Customer / Institution Details</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div>
                  <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Customer / Organisation Name *</label>
                  <input style={INP} value={form.customerName} onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))}
                    placeholder="e.g. NIT Silchar / Dr. Das Clinic, Hospital Rd" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Category</label>
                    <select style={INP} value={form.orgType} onChange={e => setForm(f => ({ ...f, orgType: e.target.value }))}>
                      {["College / School", "Hospital / Clinic", "Government Office", "Private Office", "Individual", "Other"].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Buyer GSTIN (Optional)</label>
                    <input style={INP} value={form.buyerGstin} onChange={e => setForm(f => ({ ...f, buyerGstin: e.target.value.toUpperCase() }))} placeholder="18XXXXXXXXXXXXX" />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Address</label>
                  <input style={INP} value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} placeholder="Full address in Silchar / Barak Valley" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Contact Person</label>
                    <input style={INP} value={form.contactPerson} onChange={e => setForm(f => ({ ...f, contactPerson: e.target.value }))} placeholder="Name" />
                  </div>
                  <div>
                    <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Phone</label>
                    <input style={INP} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="94350..." />
                  </div>
                  <div>
                    <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Email</label>
                    <input style={INP} type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="office@..." />
                  </div>
                </div>
              </div>
            </div>

            <div style={{ background: "#fff", border: "1px solid " + BORDER, padding: 18 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: NAVY, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 12 }}>Quotation Settings</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Quote No</label>
                    <input style={{ ...INP, background: "#f5f7fa", color: "#666", fontFamily: "monospace" }} value={form.quotationNo} readOnly />
                  </div>
                  <div>
                    <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Valid (Days)</label>
                    <input style={INP} type="number" min={1} value={form.validDays} onChange={e => setForm(f => ({ ...f, validDays: e.target.value }))} />
                  </div>
                  <div>
                    <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Status</label>
                    <select style={INP} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                      {["Draft", "Sent", "Approved", "Expired"].map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ fontSize: 11, color: "#b45309", fontWeight: 600 }}>
                  Valid Until: {calcValidUntilDate(form.validDays)}
                </div>
                <div>
                  <label style={{ fontSize: 10, color: "#888", fontWeight: 700, display: "block", marginBottom: 4, textTransform: "uppercase" }}>Notes / Terms</label>
                  <textarea style={{ ...INP, resize: "vertical" }} rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 13, fontWeight: 600, color: NAVY }}>
                  <input type="checkbox" checked={form.gst} onChange={e => setForm(f => ({ ...f, gst: e.target.checked }))} style={{ accentColor: NAVY, width: 14, height: 14 }} />
                  Include GST (CGST 9% + SGST 9% = 18%)
                </label>
                <div style={{ background: "#f5f7fa", border: "1px solid " + BORDER, padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontSize: 11, color: "#777" }}>Estimated Quote Total</div>
                    {form.gst && <div style={{ fontSize: 11, color: "#777" }}>Taxable: ₹{formatRupees(subtotal)} · GST: ₹{formatRupees(cgstAmt + sgstAmt)}</div>}
                  </div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: NAVY }}>₹{formatRupees(total)}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div style={{ background: "#fff", border: "1px solid " + BORDER, padding: 18, marginBottom: 16, overflowX: "auto" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: NAVY, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 12 }}>
              Quoted Items (type to auto-fill from store inventory)
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 10, minWidth: 720 }}>
              <thead>
                <tr style={{ background: NAVY }}>
                  {["#", "Description", "HSN/SAC", "Warranty", "Qty", "Unit", "Rate (₹)", "Amount (₹)", ""].map(h => (
                    <td key={h} style={{ padding: "8px 8px", fontSize: 10, fontWeight: 700, color: "#fff", textTransform: "uppercase", textAlign: h === "Amount (₹)" || h === "Rate (₹)" ? "right" : ["Qty", "Unit", "HSN/SAC"].includes(h) ? "center" : "left" }}>{h}</td>
                  ))}
                </tr>
              </thead>
              <tbody>
                {form.items.map((it, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid " + BORDER }}>
                    <td style={{ padding: "7px 8px", fontSize: 12, color: "#888", textAlign: "center", width: 28 }}>{i + 1}</td>
                    <td style={{ padding: "6px", width: "33%" }}>
                      <input list="qtn-catalog-list" value={it.desc} onChange={e => updateItem(i, "desc", e.target.value)} placeholder="Pick product or type spec" style={{ ...INP, fontSize: 12, padding: "6px 8px" }} />
                    </td>
                    <td style={{ padding: "6px", width: "9%" }}>
                      <input value={it.hsn} onChange={e => updateItem(i, "hsn", e.target.value)} style={{ ...INP, fontSize: 12, padding: "6px 6px", textAlign: "center" }} />
                    </td>
                    <td style={{ padding: "6px", width: "11%" }}>
                      <input value={it.warranty} onChange={e => updateItem(i, "warranty", e.target.value)} placeholder="1 Year" style={{ ...INP, fontSize: 12, padding: "6px 6px" }} />
                    </td>
                    <td style={{ padding: "6px", width: "7%" }}>
                      <input type="number" min={1} value={it.qty} onChange={e => updateItem(i, "qty", e.target.value)} style={{ ...INP, fontSize: 12, padding: "6px 6px", textAlign: "center" }} />
                    </td>
                    <td style={{ padding: "6px", width: "8%" }}>
                      <select value={it.unit} onChange={e => updateItem(i, "unit", e.target.value)} style={{ ...INP, fontSize: 12, padding: "6px 4px" }}>
                        {["Nos", "Set", "Box", "Unit"].map(u => <option key={u}>{u}</option>)}
                      </select>
                    </td>
                    <td style={{ padding: "6px", width: "13%" }}>
                      <input type="number" value={it.rate} onChange={e => updateItem(i, "rate", e.target.value)} placeholder="0" style={{ ...INP, fontSize: 12, padding: "6px 8px", textAlign: "right" }} />
                    </td>
                    <td style={{ padding: "6px", width: "14%" }}>
                      <input value={it.amount ? "₹" + formatRupees(it.amount) : ""} readOnly style={{ ...INP, fontSize: 12, padding: "6px 8px", textAlign: "right", background: "#f5f7fa", color: NAVY, fontWeight: 700 }} />
                    </td>
                    <td style={{ padding: "6px", textAlign: "center", width: 28 }}>
                      {form.items.length > 1 && <button onClick={() => removeItem(i)} style={{ background: "none", border: "none", color: RED, fontSize: 16, cursor: "pointer", fontWeight: 700 }}>×</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button onClick={addItem} style={{ background: "#fff", border: "1px dashed " + BORDER, color: "#666", padding: "7px 16px", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              + Add Line Item
            </button>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button onClick={() => saveQuotation({ andPrint: true })} disabled={saving}
              style={{ background: NAVY, color: "#fff", border: "none", padding: "12px 26px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              {saving ? "Saving..." : "Save & Print PDF Quotation"}
            </button>
            <button onClick={() => saveQuotation({ andPrint: false })} disabled={saving}
              style={{ background: RED, color: "#fff", border: "none", padding: "12px 22px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              {saving ? "Saving..." : "Save Quotation Only"}
            </button>
            <button onClick={() => {
              const itemLines = (form.items || []).filter(it => it.desc).map(it => `• ${it.desc} ×${it.qty} — ₹${formatRupees(it.amount || 0)}`).join("\n");
              const msg = `Quotation Estimate — Advantage Silchar\nFor: ${form.customerName || "Customer"}\n\n${itemLines}\n\nEstimated Total: ₹${formatRupees(total)} ${form.gst ? "(Incl. GST)" : "(Excl. GST)"}\nValid for ${form.validDays} days.\nAnand Arcade, Opp. Civil Hospital, Silchar | 9435070738`;
              window.open("https://wa.me/" + (form.phone ? "91" + form.phone.replace(/[^0-9]/g, "") : "") + "?text=" + encodeURIComponent(msg), "_blank");
            }}
              style={{ background: "#25D366", color: "#fff", border: "none", padding: "12px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              💬 Send Summary on WhatsApp
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
