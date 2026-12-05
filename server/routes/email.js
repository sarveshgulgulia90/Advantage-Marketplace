const express    = require("express");
const router     = express.Router();
const nodemailer = require("nodemailer");
const adminAuth  = require("../middleware/auth");

// POST /api/email/invoice — admin sends invoice email to customer
router.post("/invoice", adminAuth, async (req, res) => {
  const {
    to, customerName, invNo, date, items, subtotal,
    cgstAmt, sgstAmt, gstAmt, total, gst, notes, phone,
    buyerGstin, storeGstin, paymentStatus
  } = req.body;

  const cgstVal = parseFloat(cgstAmt ?? (gst ? (parseFloat(gstAmt || 0) / 2) : 0)).toFixed(2);
  const sgstVal = parseFloat(sgstAmt ?? (gst ? (parseFloat(gstAmt || 0) / 2) : 0)).toFixed(2);

  if (!to || !customerName) {
    return res.status(400).json({ error: "Recipient email and name required" });
  }

  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return res.status(500).json({ error: "Email not configured. Add EMAIL_USER and EMAIL_PASS to server/.env" });
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });

  const rows = (items || []).map(it => `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;">
        <div>${it.desc}</div>
        ${it.serialNo ? `<div style="font-size:10px;color:#666;margin-top:2px;">S/N: ${it.serialNo}${it.warranty ? " · Warranty: " + it.warranty : ""}</div>` : (it.warranty ? `<div style="font-size:10px;color:#666;margin-top:2px;">Warranty: ${it.warranty}</div>` : "")}
      </td>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;text-align:center;font-size:12px;color:#666;">${it.hsn || "8471"}</td>
      <td style="padding:10px 8px;border-bottom:1px solid #f0f0f0;text-align:center;">${it.qty}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;text-align:right;">Rs.${parseFloat(it.rate||0).toLocaleString("en-IN")}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f0f0f0;text-align:right;font-weight:600;">Rs.${parseFloat(it.amount||0).toLocaleString("en-IN")}</td>
    </tr>`
  ).join("");

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background:#f5f7fa;font-family:Arial,sans-serif;">
<div style="max-width:640px;margin:24px auto;background:#fff;border:1px solid #e2e4ea;">

  <div style="background:#0B1F5E;padding:24px 28px;display:flex;justify-content:space-between;align-items:flex-start;">
    <div>
      <div style="font-size:22px;font-weight:900;color:#fff;letter-spacing:-.01em;">AD<span style="color:#CC1A1A;">V</span>ANTAGE <span style="font-size:14px;font-weight:700;color:rgba(255,255,255,.5);">SILCHAR</span></div>
      <div style="font-size:11px;color:rgba(255,255,255,.6);margin-top:6px;line-height:1.7;">
        Anand Arcade, Hospital Rd, opposite Civil Hospital, Bilpar, Kanakpur<br/>
        Silchar, Kanakpur Part-II, Assam 788001 &nbsp;|&nbsp; 9435070738
        ${storeGstin ? `<br/>GSTIN: <strong>${storeGstin}</strong>` : ""}
      </div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:22px;font-weight:900;color:#fff;letter-spacing:.04em;">${gst ? "TAX INVOICE" : "INVOICE"}</div>
      <div style="font-size:12px;color:rgba(255,255,255,.65);margin-top:4px;">${invNo}</div>
      <div style="font-size:12px;color:rgba(255,255,255,.65);">${date}</div>
      ${paymentStatus ? `<div style="font-size:11px;color:#4ade80;margin-top:4px;font-weight:700;">Status: ${paymentStatus}</div>` : ""}
    </div>
  </div>

  <div style="background:#f5f7fa;padding:16px 28px;border-bottom:1px solid #e2e4ea;">
    <div style="font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#888;margin-bottom:6px;">Bill To</div>
    <div style="font-size:16px;font-weight:700;color:#0B1F5E;">${customerName}</div>
    <div style="font-size:12px;color:#666;margin-top:3px;">
      Phone: ${phone || "—"} &nbsp;|&nbsp; Email: ${to}
      ${buyerGstin ? `<br/>Customer GSTIN: <strong>${buyerGstin}</strong>` : ""}
    </div>
  </div>

  <div style="padding:0 28px 0;">
    <table style="width:100%;border-collapse:collapse;margin-top:0;">
      <thead>
        <tr style="background:#0B1F5E;">
          <td style="padding:10px 12px;font-size:10px;font-weight:700;color:#fff;letter-spacing:.06em;text-transform:uppercase;">Description</td>
          <td style="padding:10px 8px;font-size:10px;font-weight:700;color:#fff;letter-spacing:.06em;text-transform:uppercase;text-align:center;">HSN</td>
          <td style="padding:10px 8px;font-size:10px;font-weight:700;color:#fff;letter-spacing:.06em;text-transform:uppercase;text-align:center;">Qty</td>
          <td style="padding:10px 12px;font-size:10px;font-weight:700;color:#fff;letter-spacing:.06em;text-transform:uppercase;text-align:right;">Rate</td>
          <td style="padding:10px 12px;font-size:10px;font-weight:700;color:#fff;letter-spacing:.06em;text-transform:uppercase;text-align:right;">Amount</td>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>

  <div style="padding:0 28px 20px;display:flex;justify-content:flex-end;">
    <table style="width:260px;border-collapse:collapse;margin-top:0;">
      <tr>
        <td style="padding:8px 14px;font-size:13px;color:#555;border-bottom:1px solid #f0f0f0;">Subtotal</td>
        <td style="padding:8px 14px;font-size:13px;font-weight:600;color:#0B1F5E;text-align:right;border-bottom:1px solid #f0f0f0;">Rs.${parseFloat(subtotal||0).toLocaleString("en-IN")}</td>
      </tr>
      ${gst ? `<tr><td style="padding:8px 14px;font-size:13px;color:#555;border-bottom:1px solid #f0f0f0;">CGST (9%)</td><td style="padding:8px 14px;font-size:13px;font-weight:600;color:#0B1F5E;text-align:right;border-bottom:1px solid #f0f0f0;">Rs.${cgstVal}</td></tr><tr><td style="padding:8px 14px;font-size:13px;color:#555;border-bottom:1px solid #f0f0f0;">SGST (9%)</td><td style="padding:8px 14px;font-size:13px;font-weight:600;color:#0B1F5E;text-align:right;border-bottom:1px solid #f0f0f0;">Rs.${sgstVal}</td></tr>` : ""}
      <tr style="background:#0B1F5E;">
        <td style="padding:12px 14px;font-size:15px;font-weight:700;color:#fff;">Total</td>
        <td style="padding:12px 14px;font-size:15px;font-weight:700;color:#fff;text-align:right;">Rs.${parseFloat(total||0).toLocaleString("en-IN")}</td>
      </tr>
    </table>
  </div>

  ${notes ? `<div style="margin:0 28px 20px;padding:14px 16px;background:#f5f7fa;border:1px solid #e2e4ea;font-size:12px;color:#555;line-height:1.7;"><strong>Notes:</strong> ${notes}</div>` : ""}

  <div style="background:#0B1F5E;padding:16px 28px;text-align:center;">
    <div style="font-size:11px;color:rgba(255,255,255,.5);">
      Advantage Silchar — Est. 1995 &nbsp;|&nbsp; Silchar's trusted computer store &nbsp;|&nbsp; Mon–Sat, 10AM–8PM<br/>
      Anand Arcade, Hospital Rd, opposite Civil Hospital, Bilpar, Kanakpur, Silchar, Kanakpur Part-II, Assam 788001
    </div>
  </div>

</div>
</body>
</html>`;

  try {
    await transporter.sendMail({
      from: `"Advantage Silchar" <${process.env.EMAIL_USER}>`,
      to,
      subject: `Invoice ${invNo} from Advantage Silchar`,
      html,
    });
    res.json({ message: "Invoice sent to " + to });
  } catch (err) {
    res.status(500).json({ error: "Failed to send email: " + err.message });
  }
});

module.exports = router;
