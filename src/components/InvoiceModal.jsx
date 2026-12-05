import { useState } from "react";
import { generateUpiQrDataUrl, formatRupees } from "../utils/qr";

const NAVY = "#0B1F5E";
const RED = "#CC1A1A";
const BORDER = "#e2e4ea";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const STORE_ADDRESS = "Anand Arcade, Hospital Rd, opposite Civil Hospital, Bilpar, Kanakpur, Silchar, Kanakpur Part-II, Assam 788001";

export function parsePriceNumber(val) {
  if (val === null || val === undefined || val === "") return "";
  const num = parseFloat(String(val).replace(/[^0-9.]/g, ""));
  return Number.isFinite(num) ? num : "";
}

export function buildCatalogLookup(products = [], pcPrices = {}) {
  const list = [];
  const seen = new Set();
  for (const p of products) {
    const rate = parsePriceNumber(p.price);
    if (p.name && rate !== "" && !seen.has(p.name.toLowerCase())) {
      seen.add(p.name.toLowerCase());
      list.push({ name: p.name, rate, productId: p._id || String(p.id || ""), hsn: "8471" });
    }
  }
  for (const [cat, items] of Object.entries(pcPrices || {})) {
    if (!Array.isArray(items)) continue;
    for (const c of items) {
      const rate = parsePriceNumber(c.price);
      if (c.name && rate !== "") {
        const label = `${cat}: ${c.name}`;
        if (!seen.has(c.name.toLowerCase())) { seen.add(c.name.toLowerCase()); list.push({ name: c.name, rate, productId: "", hsn: "8471" }); }
        if (!seen.has(label.toLowerCase())) { seen.add(label.toLowerCase()); list.push({ name: label, rate, productId: "", hsn: "8471" }); }
      }
    }
  }
  return list;
}

export function buildInitialInvoiceItems(inq, products = [], pcPrices = {}, settings = {}) {
  const defaultHsn = settings.defaultHsn || "8471";
  const serviceSac = settings.serviceSac || "9987";

  // 0. Saved invoice or Order pre-loaded items
  if (Array.isArray(inq?.items) && inq.items.length > 0) {
    return inq.items.map(it => ({
      productId: it.productId || "",
      desc: it.desc || it.name || "",
      hsn: it.hsn || defaultHsn,
      serialNo: it.serialNo || "",
      warranty: it.warranty || "",
      qty: it.qty || it.quantity || 1,
      rate: it.rate !== undefined ? String(it.rate) : (it.price !== undefined ? String(it.price) : ""),
      amount: it.amount !== undefined ? Number(it.amount).toFixed(2) : ((Number(it.qty || it.quantity || 1) * Number(it.rate ?? it.price ?? 0)).toFixed(2)),
    }));
  }

  const msg = inq?.message || "";
  const prodName = (inq?.product || "").trim();

  // 1. Parse multi-line itemized requests such as Custom PC Builds
  const parsedLines = [];
  for (const rawLine of msg.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || /^(estimated\s+total|total)\s*:/i.test(line)) continue;
    const m = line.match(/^(.+?)\s*\(\s*(?:(?:Rs\.?|INR|₹)\s*([\d,]+(?:\.\d+)?)|(Free|Included))\s*\)\s*$/i);
    if (m) {
      const desc = m[1].trim();
      const rate = m[3] ? 0 : parsePriceNumber(m[2]);
      if (desc && rate !== "") {
        parsedLines.push({
          productId: "",
          desc,
          hsn: defaultHsn,
          serialNo: "",
          warranty: "",
          qty: 1,
          rate: String(rate),
          amount: Number(rate).toFixed(2),
        });
      }
    }
  }
  if (parsedLines.length > 0) return parsedLines;

  // 2. Explicit estimatedCost (Service / Repair job)
  if (inq?.estimatedCost !== undefined && inq?.estimatedCost !== null && inq?.estimatedCost !== "") {
    const rate = parsePriceNumber(inq.estimatedCost);
    if (rate !== "") {
      return [{
        productId: "",
        desc: prodName || "Service / Repair",
        hsn: serviceSac,
        serialNo: "",
        warranty: "",
        qty: 1,
        rate: String(rate),
        amount: Number(rate).toFixed(2),
      }];
    }
  }

  // 3. Match product or component price from catalog
  const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const targetNorm = norm(prodName);
  if (targetNorm) {
    const catalog = buildCatalogLookup(products, pcPrices);
    const matched =
      catalog.find(c => norm(c.name) === targetNorm) ||
      catalog.find(c => targetNorm.includes(norm(c.name)) || (targetNorm.length >= 8 && norm(c.name).includes(targetNorm)));
    if (matched) {
      return [{
        productId: matched.productId || "",
        desc: prodName || matched.name,
        hsn: matched.hsn || defaultHsn,
        serialNo: "",
        warranty: "1 Year",
        qty: 1,
        rate: String(matched.rate),
        amount: Number(matched.rate).toFixed(2),
      }];
    }
  }

  return [{
    productId: "",
    desc: prodName,
    hsn: prodName.toLowerCase().startsWith("repair") ? serviceSac : defaultHsn,
    serialNo: "",
    warranty: "",
    qty: 1,
    rate: "",
    amount: "",
  }];
}

export default function InvoiceModal({
  inq,
  products = [],
  pcPrices = {},
  settings = {},
  adminHeaders,
  onClose,
  onSaved,
}) {
  const isExisting = Boolean(inq?._id || inq?.isSaved);
  const catalog = buildCatalogLookup(products, pcPrices);

  const [invNo, setInvNo] = useState(inq?.invoiceNo || "DRAFT (Auto Sequential on Save)");
  const [date] = useState(inq?.date || new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }));
  const [customerName, setCustomerName] = useState(inq?.customerName || inq?.name || "");
  const [phone, setPhone] = useState(inq?.phone || "");
  const [emailTo, setEmailTo] = useState(inq?.email || "");
  const [buyerGstin, setBuyerGstin] = useState(inq?.buyerGstin || "");
  const [items, setItems] = useState(() => buildInitialInvoiceItems(inq, products, pcPrices, settings));
  const [gst, setGst] = useState(inq?.gst !== undefined ? inq.gst : true);
  const [paymentStatus, setPaymentStatus] = useState(inq?.paymentStatus || "Paid");
  const [paidAmount, setPaidAmount] = useState(inq?.paidAmount !== undefined ? String(inq.paidAmount) : "");
  const [paymentMethod, setPaymentMethod] = useState(inq?.paymentMethod || "Cash / UPI");
  const [notes, setNotes] = useState(inq?.notes || "Thank you for your business. Payment due on receipt.");
  const [deductStock, setDeductStock] = useState(!isExisting && inq?.sourceType !== "Order" && inq?.sourceType !== "Service");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");
  const [emailStatus, setEmailStatus] = useState("");
  const [emailSending, setEmailSending] = useState(false);

  const subtotal = items.reduce((s, it) => s + (parseFloat(it.amount) || 0), 0);
  const cgstAmt = gst ? Math.round(subtotal * 0.09 * 100) / 100 : 0;
  const sgstAmt = gst ? Math.round(subtotal * 0.09 * 100) / 100 : 0;
  const gstAmt = cgstAmt + sgstAmt;
  const total = Math.round((subtotal + gstAmt) * 100) / 100;

  const subtotalDisplay = formatRupees(subtotal);
  const totalDisplay = formatRupees(total);
  const cgstDisplay = cgstAmt.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const sgstDisplay = sgstAmt.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function updateItem(i, field, val) {
    setItems(prev => {
      const updated = [...prev];
      updated[i] = { ...updated[i], [field]: val };
      if (field === "desc") {
        const match = catalog.find(c => c.name.toLowerCase() === val.trim().toLowerCase());
        if (match) {
          updated[i].productId = match.productId || "";
          updated[i].hsn = match.hsn || updated[i].hsn || settings.defaultHsn || "8471";
          updated[i].rate = String(match.rate);
          const qty = parseFloat(updated[i].qty) || 1;
          updated[i].qty = qty;
          updated[i].amount = (qty * match.rate).toFixed(2);
        }
      } else if (field === "qty" || field === "rate") {
        const qty = parseFloat(updated[i].qty) || 0;
        const rate = parseFloat(updated[i].rate) || 0;
        updated[i].amount = (qty * rate).toFixed(2);
      }
      return updated;
    });
  }

  function addItem() {
    setItems(prev => [
      ...prev,
      { productId: "", desc: "", hsn: settings.defaultHsn || "8471", serialNo: "", warranty: "", qty: 1, rate: "", amount: "" },
    ]);
  }
  function removeItem(i) {
    setItems(prev => prev.filter((_, idx) => idx !== i));
  }

  async function saveInvoice() {
    if (!customerName.trim()) {
      setSaveMsg("Customer name is required");
      return null;
    }
    setSaving(true);
    setSaveMsg("");
    const payload = {
      date,
      customerName: customerName.trim(),
      phone: phone.trim(),
      email: emailTo.trim(),
      buyerGstin: buyerGstin.trim().toUpperCase(),
      sourceType: inq?.sourceType || (inq?.product?.startsWith("Repair:") ? "Service" : inq?._id ? "Enquiry" : "Direct"),
      sourceId: inq?.sourceId || inq?._id || "",
      items,
      gst,
      paymentStatus,
      paidAmount: paymentStatus === "Partial" ? (parseFloat(paidAmount) || 0) : (paymentStatus === "Paid" ? total : 0),
      paymentMethod,
      notes,
      deductStock: isExisting ? false : deductStock,
    };

    try {
      const headers = { "Content-Type": "application/json", ...adminHeaders() };
      const url = isExisting && inq._id && /^[0-9a-fA-F]{24}$/.test(String(inq._id))
        ? `${API}/invoices/${inq._id}`
        : `${API}/invoices`;
      const method = isExisting && inq._id && /^[0-9a-fA-F]{24}$/.test(String(inq._id)) ? "PUT" : "POST";
      const res = await fetch(url, { method, headers, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save invoice");
      const savedDoc = data.invoice || data;
      setInvNo(savedDoc.invoiceNo);
      setSaveMsg(`Saved as ${savedDoc.invoiceNo}`);
      if (onSaved) onSaved(savedDoc, data.updatedProducts || [], deductStock ? items : []);
      setSaving(false);
      return savedDoc;
    } catch {
      // Offline / localStorage fallback
      let nextNo = invNo;
      if (!isExisting || nextNo.startsWith("DRAFT")) {
        const counter = (Number(localStorage.getItem("advantage_local_inv_counter")) || 0) + 1;
        localStorage.setItem("advantage_local_inv_counter", String(counter));
        const prefix = (settings.invoicePrefix || "ADV").toUpperCase();
        nextNo = `${prefix}-${new Date().getFullYear()}-${String(counter).padStart(4, "0")}`;
      }
      const localDoc = {
        ...payload,
        _id: inq?._id || `local_inv_${Date.now()}`,
        invoiceNo: nextNo,
        subtotal,
        cgstAmt,
        sgstAmt,
        gstAmt,
        total,
        storeGstin: settings.gstin || "",
        isSaved: true,
        createdAt: inq?.createdAt || new Date().toISOString(),
      };
      try {
        const list = JSON.parse(localStorage.getItem("advantage_local_invoices") || "[]");
        const idx = list.findIndex(x => x._id === localDoc._id);
        if (idx >= 0) list[idx] = localDoc;
        else list.unshift(localDoc);
        localStorage.setItem("advantage_local_invoices", JSON.stringify(list));
      } catch {}
      setInvNo(nextNo);
      setSaveMsg(`Saved locally as ${nextNo}`);
      if (onSaved) onSaved(localDoc, [], deductStock ? items : []);
      setSaving(false);
      return localDoc;
    }
  }

  async function printInvoice(shouldSaveFirst = true) {
    let activeInvNo = invNo;
    if (shouldSaveFirst && invNo.startsWith("DRAFT")) {
      const saved = await saveInvoice();
      if (saved?.invoiceNo) activeInvNo = saved.invoiceNo;
    }

    const dueAmount = paymentStatus === "Paid" ? 0 : paymentStatus === "Partial" ? Math.max(0, total - (parseFloat(paidAmount) || 0)) : total;
    const qrAmount = dueAmount > 0 ? dueAmount : total;
    let qrDataUrl = "";
    try {
      if (settings.upiId) {
        qrDataUrl = await generateUpiQrDataUrl({
          upiId: settings.upiId,
          upiName: settings.upiName || "Advantage Silchar",
          amount: qrAmount,
          note: `Invoice ${activeInvNo}`,
        });
      }
    } catch {}

    const rows = items.map((it, i) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #ddd;text-align:center;">${i + 1}</td>
        <td style="padding:8px 10px;border:1px solid #ddd;">
          <div><strong>${it.desc}</strong></div>
          ${it.serialNo ? `<div style="font-size:10px;color:#555;margin-top:2px;">Serial/IMEI: ${it.serialNo}</div>` : ""}
          ${it.warranty ? `<div style="font-size:10px;color:#16a34a;margin-top:1px;">Warranty: ${it.warranty}</div>` : ""}
        </td>
        <td style="padding:8px 8px;border:1px solid #ddd;text-align:center;font-size:11px;color:#555;">${it.hsn || "8471"}</td>
        <td style="padding:8px 8px;border:1px solid #ddd;text-align:center;">${it.qty}</td>
        <td style="padding:8px 10px;border:1px solid #ddd;text-align:right;">Rs.${parseFloat(it.rate || 0).toLocaleString("en-IN")}</td>
        <td style="padding:8px 10px;border:1px solid #ddd;text-align:right;font-weight:600;">Rs.${parseFloat(it.amount || 0).toLocaleString("en-IN")}</td>
      </tr>`).join("");

    function toWords(n) {
      const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
      const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
      if (n === 0) return "Zero";
      if (n < 20) return ones[n];
      if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
      if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + toWords(n % 100) : "");
      if (n < 100000) return toWords(Math.floor(n / 1000)) + " Thousand" + (n % 1000 ? " " + toWords(n % 1000) : "");
      if (n < 10000000) return toWords(Math.floor(n / 100000)) + " Lakh" + (n % 100000 ? " " + toWords(n % 100000) : "");
      return toWords(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 ? " " + toWords(n % 10000000) : "");
    }
    const totalWords = toWords(Math.floor(total)) + " Rupees Only";
    const storeGstin = inq?.storeGstin || settings.gstin || "";

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8"/>
<title>Invoice ${activeInvNo}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:Arial,sans-serif;font-size:12px;color:#111;background:#fff;padding:18px;}
  .page{max-width:820px;margin:0 auto;padding:20px;border:2px solid #0B1F5E;}
  .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #0B1F5E;padding-bottom:14px;margin-bottom:14px;}
  .company-name{font-size:24px;font-weight:900;color:#0B1F5E;letter-spacing:-.01em;}
  .company-name span{color:#CC1A1A;}
  .company-info{font-size:11px;color:#444;margin-top:5px;line-height:1.7;}
  .inv-label{font-size:18px;font-weight:900;color:#CC1A1A;letter-spacing:.08em;text-align:right;}
  .inv-meta{text-align:right;font-size:11px;color:#555;margin-top:4px;line-height:1.8;}
  .inv-meta strong{color:#111;}
  .two-col{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid #ddd;margin-bottom:14px;}
  .box{padding:10px 14px;}
  .box-label{font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#888;margin-bottom:4px;}
  .box-val{font-size:13px;font-weight:700;color:#0B1F5E;}
  .box-sub{font-size:11px;color:#555;margin-top:2px;line-height:1.6;}
  .box-right{border-left:1px solid #ddd;}
  table.items{width:100%;border-collapse:collapse;}
  table.items th{background:#0B1F5E;color:#fff;padding:8px 10px;font-size:10px;letter-spacing:.06em;text-transform:uppercase;font-weight:700;border:1px solid #0B1F5E;}
  table.items td{padding:8px 10px;border:1px solid #ddd;font-size:12px;}
  .totals-section{display:flex;justify-content:space-between;border:1px solid #ddd;border-top:none;}
  .amount-words{padding:10px 14px;flex:1;border-right:1px solid #ddd;display:flex;flex-direction:column;justify-content:space-between;}
  .amount-words .aw-label{font-size:9px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#888;margin-bottom:4px;}
  .amount-words .aw-val{font-size:12px;font-weight:700;color:#0B1F5E;}
  .totals-table{width:270px;flex-shrink:0;}
  .totals-table table{width:100%;border-collapse:collapse;}
  .totals-table td{padding:7px 14px;border-bottom:1px solid #ddd;font-size:12px;}
  .totals-table td:last-child{text-align:right;font-weight:600;}
  .grand-total td{background:#0B1F5E!important;color:#fff!important;font-weight:900!important;font-size:14px!important;border:none!important;}
  .bank-upi{margin-top:14px;border:1px solid #ddd;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:16px;background:#fafbfd;}
  .footer-box{margin-top:14px;display:grid;grid-template-columns:1fr 1fr;border:1px solid #ddd;}
  .terms{padding:10px 14px;border-right:1px solid #ddd;}
  .terms .t-label{font-size:9px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#888;margin-bottom:6px;}
  .terms ul{padding-left:14px;font-size:11px;color:#555;line-height:1.8;}
  .sign-box{padding:10px 14px;display:flex;flex-direction:column;justify-content:space-between;}
  .sign-box .s-label{font-size:9px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#888;}
  .sign-line{border-top:1px solid #333;margin-top:32px;padding-top:4px;font-size:10px;color:#888;}
  @media print{body{padding:0;}.page{border:2px solid #0B1F5E;max-width:100%;}button{display:none!important;}}
</style>
</head>
<body>
<div class="page">
  <div class="header">
    <div>
      <div class="company-name">AD<span>V</span>ANTAGE <span style="font-size:15px;font-weight:700;color:#666;">SILCHAR</span></div>
      <div class="company-info">
        ${STORE_ADDRESS}<br/>
        Phone: 03842-230952 / 9435070738 &nbsp;|&nbsp; Email: advantage.it@gmail.com<br/>
        ${storeGstin ? `<strong>GSTIN:</strong> ${storeGstin}` : (gst ? "GSTIN: Set in Admin Settings" : "")}
      </div>
    </div>
    <div>
      <div class="inv-label">${gst ? "TAX INVOICE" : "INVOICE"}</div>
      <div class="inv-meta">
        Invoice No: <strong>${activeInvNo}</strong><br/>
        Date: <strong>${date}</strong><br/>
        Status: <strong style="color:${paymentStatus === "Paid" ? "#16a34a" : paymentStatus === "Partial" ? "#d97706" : "#CC1A1A"};">${paymentStatus}</strong>
        ${gst ? "<br/>Supply Type: <strong>Intra-State (Assam)</strong>" : ""}
      </div>
    </div>
  </div>

  <div class="two-col">
    <div class="box">
      <div class="box-label">Bill To</div>
      <div class="box-val">${customerName}</div>
      <div class="box-sub">
        ${phone ? "Phone: " + phone + "<br/>" : ""}
        ${emailTo ? "Email: " + emailTo + "<br/>" : ""}
        ${buyerGstin ? "<strong>Customer GSTIN:</strong> " + buyerGstin.toUpperCase() + "<br/>" : ""}
        Silchar, Assam
      </div>
    </div>
    <div class="box box-right">
      <div class="box-label">Payment Details</div>
      <div class="box-sub">
        Payment Mode: <strong>${paymentMethod}</strong><br/>
        Payment Status: <strong style="color:${paymentStatus === "Paid" ? "#16a34a" : "#CC1A1A"};">${paymentStatus}</strong>
        ${paymentStatus === "Partial" ? `<br/>Paid: Rs.${formatRupees(paidAmount || 0)} &nbsp;|&nbsp; Balance: Rs.${formatRupees(dueAmount)}` : ""}
      </div>
    </div>
  </div>

  <table class="items">
    <thead>
      <tr>
        <th style="width:5%;">#</th>
        <th style="width:45%;text-align:left;">Description / Serial No. / Warranty</th>
        <th style="width:10%;">HSN/SAC</th>
        <th style="width:8%;">Qty</th>
        <th style="width:16%;text-align:right;">Rate (Rs.)</th>
        <th style="width:16%;text-align:right;">Amount (Rs.)</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
      ${items.length < 4 ? Array(4 - items.length).fill('<tr><td style="padding:8px 10px;border:1px solid #ddd;">&nbsp;</td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td></tr>').join("") : ""}
    </tbody>
  </table>

  <div class="totals-section">
    <div class="amount-words">
      <div>
        <div class="aw-label">Amount in Words</div>
        <div class="aw-val">${totalWords}</div>
      </div>
      ${notes ? `<div style="margin-top:10px;font-size:11px;color:#555;"><strong>Notes:</strong> ${notes}</div>` : ""}
    </div>
    <div class="totals-table">
      <table>
        <tr><td>Taxable Subtotal</td><td>Rs.${subtotalDisplay}</td></tr>
        ${gst ? `<tr><td>CGST @ 9%</td><td>Rs.${cgstDisplay}</td></tr><tr><td>SGST @ 9%</td><td>Rs.${sgstDisplay}</td></tr>` : ""}
        <tr class="grand-total"><td>GRAND TOTAL</td><td>Rs.${totalDisplay}</td></tr>
      </table>
    </div>
  </div>

  ${(settings.upiId || settings.bankName) ? `
  <div class="bank-upi">
    <div style="font-size:11px;line-height:1.7;color:#444;">
      <div style="font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#888;margin-bottom:4px;">Bank & UPI Payment Details</div>
      ${settings.bankName ? `<div><strong>Bank:</strong> ${settings.bankName} &nbsp;|&nbsp; <strong>A/C:</strong> ${settings.accountNo || "—"} &nbsp;|&nbsp; <strong>IFSC:</strong> ${settings.ifsc || "—"}</div>` : ""}
      ${settings.upiId ? `<div><strong>UPI ID:</strong> ${settings.upiId} (${settings.upiName || "Advantage Silchar"})</div>` : ""}
    </div>
    ${qrDataUrl ? `<div style="text-align:center;"><img src="${qrDataUrl}" style="width:82px;height:82px;border:1px solid #ddd;" alt="UPI QR"/><div style="font-size:9px;color:#666;margin-top:2px;">Scan to Pay</div></div>` : ""}
  </div>` : ""}

  <div class="footer-box">
    <div class="terms">
      <div class="t-label">Terms & Conditions</div>
      <ul>
        <li>All disputes subject to Silchar jurisdiction only.</li>
        <li>Goods once sold will not be taken back.</li>
        <li>Warranty as per manufacturer's terms against Serial No.</li>
        <li>Payment due on receipt of invoice.</li>
      </ul>
    </div>
    <div class="sign-box">
      <div>
        <div class="s-label">For Advantage Silchar</div>
        <div class="sign-line">Authorised Signatory</div>
      </div>
      <div>
        <div class="s-label">Customer Acknowledgement</div>
        <div class="sign-line">Received in good condition</div>
      </div>
    </div>
  </div>
</div>
<br/>
<button onclick="window.print()" style="display:block;margin:16px auto;background:#0B1F5E;color:#fff;border:none;padding:11px 32px;font-size:13px;cursor:pointer;font-family:Arial;font-weight:700;">Print / Save as PDF</button>
</body>
</html>`;

    const w = window.open("", "_blank");
    w.document.write(html);
    w.document.close();
    setTimeout(() => w.print(), 600);
  }

  async function sendEmail() {
    if (!emailTo) { setEmailStatus("Enter customer email first"); return; }
    setEmailSending(true);
    setEmailStatus("");
    try {
      const res = await fetch(`${API}/email/invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...adminHeaders() },
        body: JSON.stringify({
          to: emailTo,
          customerName,
          phone,
          invNo,
          date,
          items,
          subtotal,
          cgstAmt,
          sgstAmt,
          gstAmt,
          total,
          gst,
          notes,
          buyerGstin,
          storeGstin: settings.gstin || "",
          paymentStatus,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed");
      setEmailStatus("Sent to " + emailTo);
    } catch (e) {
      setEmailStatus("Error: " + e.message);
    }
    setEmailSending(false);
  }

  const inp = { border: "1px solid " + BORDER, padding: "7px 9px", fontSize: 12, fontFamily: "inherit", outline: "none", width: "100%", color: "#111", background: "#fff" };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 3000, display: "flex", alignItems: "flex-start", justifyContent: "center", overflowY: "auto", padding: "20px 12px" }}>
      <div style={{ background: "#fff", width: "100%", maxWidth: 920, margin: "0 auto", boxShadow: "0 16px 48px rgba(0,0,0,.25)" }}>
        {/* Header */}
        <div style={{ background: NAVY, padding: "18px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: "#fff" }}>Tax Invoice Generator</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,.65)", marginTop: 2 }}>{invNo} &nbsp;·&nbsp; {date}</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "1px solid rgba(255,255,255,.25)", color: "#fff", padding: "6px 14px", fontSize: 11, cursor: "pointer", fontFamily: "inherit" }}>Close</button>
        </div>

        <div style={{ padding: "22px" }}>
          {/* Bill To + B2B GSTIN */}
          <div style={{ background: "#f5f7fa", border: "1px solid " + BORDER, padding: "14px 16px", marginBottom: 18 }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase", color: "#888", marginBottom: 10 }}>Bill To Customer</div>
            <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr 1.2fr 1.2fr", gap: 10 }}>
              <input value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Customer / Org Name *" style={inp} />
              <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone" style={inp} />
              <input value={emailTo} onChange={e => setEmailTo(e.target.value)} placeholder="Email" style={inp} />
              <input value={buyerGstin} onChange={e => setBuyerGstin(e.target.value)} placeholder="Buyer GSTIN (optional)" style={{ ...inp, textTransform: "uppercase" }} />
            </div>
          </div>

          {/* Line Items */}
          <div style={{ marginBottom: 16, overflowX: "auto" }}>
            <datalist id="invoice-catalog">
              {catalog.map(c => <option key={c.name} value={c.name}>{`Rs.${c.rate.toLocaleString("en-IN")}`}</option>)}
            </datalist>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 740 }}>
              <thead>
                <tr style={{ background: NAVY }}>
                  {["Description", "HSN/SAC", "Serial No. / IMEI", "Warranty", "Qty", "Rate (Rs.)", "Amount (Rs.)", ""].map(h => (
                    <td key={h} style={{ padding: "8px 8px", fontSize: 10, fontWeight: 700, color: "#fff", letterSpacing: ".05em", textTransform: "uppercase", textAlign: h === "Qty" || h === "Rate (Rs.)" || h === "Amount (Rs.)" ? "right" : "left" }}>{h}</td>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((it, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid " + BORDER }}>
                    <td style={{ padding: "7px 4px", width: "26%" }}>
                      <input list="invoice-catalog" value={it.desc} onChange={e => updateItem(i, "desc", e.target.value)} placeholder="Product / Service" style={inp} />
                    </td>
                    <td style={{ padding: "7px 4px", width: "9%" }}>
                      <input value={it.hsn || ""} onChange={e => updateItem(i, "hsn", e.target.value)} placeholder="8471" style={inp} />
                    </td>
                    <td style={{ padding: "7px 4px", width: "17%" }}>
                      <input value={it.serialNo || ""} onChange={e => updateItem(i, "serialNo", e.target.value)} placeholder="S/N or IMEI" style={inp} />
                    </td>
                    <td style={{ padding: "7px 4px", width: "12%" }}>
                      <input value={it.warranty || ""} onChange={e => updateItem(i, "warranty", e.target.value)} placeholder="1 Year" style={inp} />
                    </td>
                    <td style={{ padding: "7px 4px", width: "7%" }}>
                      <input type="number" value={it.qty} onChange={e => updateItem(i, "qty", e.target.value)} style={{ ...inp, textAlign: "right" }} />
                    </td>
                    <td style={{ padding: "7px 4px", width: "13%" }}>
                      <input type="number" value={it.rate} onChange={e => updateItem(i, "rate", e.target.value)} placeholder="0" style={{ ...inp, textAlign: "right" }} />
                    </td>
                    <td style={{ padding: "7px 4px", width: "13%" }}>
                      <input value={it.amount !== "" ? "Rs." + formatRupees(parseFloat(it.amount) || 0) : ""} readOnly style={{ ...inp, background: "#f5f7fa", textAlign: "right", color: NAVY, fontWeight: 600 }} />
                    </td>
                    <td style={{ padding: "7px 4px", width: "3%", textAlign: "center" }}>
                      {items.length > 1 && <button onClick={() => removeItem(i)} style={{ background: "none", border: "none", color: RED, fontSize: 16, cursor: "pointer", fontWeight: 700 }}>×</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <button onClick={addItem} style={{ marginTop: 10, background: "#fff", border: "1px solid " + BORDER, color: NAVY, padding: "7px 14px", fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>+ Add Line Item</button>
          </div>

          {/* Payment Status, GST, Totals */}
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 20, marginBottom: 16 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "grid", gridTemplateColumns: paymentStatus === "Partial" ? "1fr 1fr 1fr" : "1fr 1fr", gap: 10 }}>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", color: "#888", marginBottom: 4 }}>Payment Status</div>
                  <select value={paymentStatus} onChange={e => setPaymentStatus(e.target.value)} style={inp}>
                    {["Paid", "Partial", "Unpaid"].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", color: "#888", marginBottom: 4 }}>Payment Mode</div>
                  <select value={paymentMethod} onChange={e => setPaymentMethod(e.target.value)} style={inp}>
                    {["Cash / UPI", "UPI", "Cash", "Card", "Bank Transfer", "Credit"].map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                {paymentStatus === "Partial" && (
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", color: "#888", marginBottom: 4 }}>Paid Amount (Rs.)</div>
                    <input type="number" value={paidAmount} onChange={e => setPaidAmount(e.target.value)} placeholder="0" style={inp} />
                  </div>
                )}
              </div>

              <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} placeholder="Invoice notes / terms" style={{ ...inp, resize: "vertical" }} />

              <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12, fontWeight: 600, color: NAVY }}>
                  <input type="checkbox" checked={gst} onChange={e => setGst(e.target.checked)} style={{ accentColor: NAVY, width: 14, height: 14 }} />
                  Apply GST (CGST 9% + SGST 9% = 18%)
                </label>
                {!isExisting && (
                  <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#444" }}>
                    <input type="checkbox" checked={deductStock} onChange={e => setDeductStock(e.target.checked)} style={{ accentColor: NAVY, width: 14, height: 14 }} />
                    Deduct stock from inventory
                  </label>
                )}
              </div>
            </div>

            <div style={{ background: "#f5f7fa", border: "1px solid " + BORDER, padding: "14px 18px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "6px 0", borderBottom: "1px solid " + BORDER }}>
                <span style={{ color: "#555" }}>Subtotal</span>
                <span style={{ fontWeight: 600, color: NAVY }}>Rs.{subtotalDisplay}</span>
              </div>
              {gst && (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "6px 0", borderBottom: "1px solid " + BORDER }}>
                    <span style={{ color: "#555" }}>CGST (9%)</span>
                    <span style={{ fontWeight: 600, color: NAVY }}>Rs.{cgstDisplay}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, padding: "6px 0", borderBottom: "1px solid " + BORDER }}>
                    <span style={{ color: "#555" }}>SGST (9%)</span>
                    <span style={{ fontWeight: 600, color: NAVY }}>Rs.{sgstDisplay}</span>
                  </div>
                </>
              )}
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16, fontWeight: 800, padding: "10px 0", color: NAVY }}>
                <span>Total</span>
                <span>Rs.{totalDisplay}</span>
              </div>
              {settings.gstin && <div style={{ fontSize: 11, color: "#666" }}>Store GSTIN: <strong>{settings.gstin}</strong></div>}
              {settings.upiId && <div style={{ fontSize: 11, color: "#16a34a" }}>UPI QR ready: {settings.upiId}</div>}
            </div>
          </div>

          {/* Send Options */}
          <div style={{ background: "#f5f7fa", border: "1px solid " + BORDER, padding: "12px 16px", marginBottom: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 10, alignItems: "center" }}>
              <input value={emailTo} onChange={e => setEmailTo(e.target.value)} placeholder="Customer email address" style={inp} />
              <button onClick={sendEmail} disabled={emailSending || !emailTo}
                style={{ background: emailTo && !emailSending ? NAVY : "#ccc", color: "#fff", border: "none", padding: "8px 16px", fontSize: 11, fontWeight: 700, cursor: emailTo ? "pointer" : "not-allowed", fontFamily: "inherit" }}>
                {emailSending ? "Sending..." : "Send Email"}
              </button>
              <a
                href={"https://wa.me/91" + (phone || "").replace(/[^0-9]/g, "") + "?text=" + encodeURIComponent(
                  `Hi ${customerName}, please find your invoice from Advantage Silchar.\n\nInvoice No: ${invNo}\nDate: ${date}\nStatus: ${paymentStatus}\n\n` +
                  items.filter(it => it.desc).map(it => `- ${it.desc}${it.serialNo ? ` (S/N: ${it.serialNo})` : ""} x${it.qty} = Rs.${formatRupees(parseFloat(it.amount) || 0)}`).join("\n") +
                  `\n\nSubtotal: Rs.${subtotalDisplay}` +
                  (gst ? `\nCGST (9%): Rs.${cgstDisplay}\nSGST (9%): Rs.${sgstDisplay}` : "") +
                  `\nTotal: Rs.${totalDisplay}\n\nThank you for choosing Advantage Silchar!\n${STORE_ADDRESS}. Call: 9435070738`
                )}
                target="_blank"
                rel="noreferrer"
                style={{ background: "#25D366", color: "#fff", padding: "8px 16px", fontSize: 11, fontWeight: 700, textDecoration: "none", textAlign: "center" }}>
                WhatsApp
              </a>
            </div>
            {emailStatus && <div style={{ fontSize: 11, marginTop: 6, color: emailStatus.startsWith("Error") ? RED : "#16a34a", fontWeight: 600 }}>{emailStatus}</div>}
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: 10, justifyContent: "space-between", alignItems: "center", paddingTop: 14, borderTop: "1px solid " + BORDER, flexWrap: "wrap" }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: saveMsg.includes("required") ? RED : "#16a34a" }}>{saveMsg}</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={onClose} style={{ background: "#fff", border: "1px solid " + BORDER, color: "#666", padding: "10px 18px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>Close</button>
              <button onClick={saveInvoice} disabled={saving}
                style={{ background: "#fff", color: NAVY, border: "1.5px solid " + NAVY, padding: "10px 20px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                {saving ? "Saving..." : (isExisting ? "Update Invoice" : "Save Invoice")}
              </button>
              <button onClick={() => printInvoice(true)} disabled={saving}
                style={{ background: NAVY, color: "#fff", border: "none", padding: "10px 24px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                Save &amp; Print Tax Invoice PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
