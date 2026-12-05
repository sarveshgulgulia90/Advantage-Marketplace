import QRCode from "qrcode";

/**
 * Generates a base64 PNG data URL for a UPI payment intent QR code.
 */
export async function generateUpiQrDataUrl({ upiId, upiName = "Advantage Silchar", amount = 0, note = "" }) {
  if (!upiId || !upiId.trim()) return "";
  const params = new URLSearchParams({
    pa: upiId.trim(),
    pn: upiName || "Advantage Silchar",
    cu: "INR",
  });
  const amt = Number(amount);
  if (Number.isFinite(amt) && amt > 0) {
    params.set("am", amt.toFixed(2));
  }
  if (note) {
    params.set("tn", note.slice(0, 60));
  }
  const uri = `upi://pay?${params.toString()}`;
  return QRCode.toDataURL(uri, {
    width: 180,
    margin: 1,
    color: { dark: "#0B1F5E", light: "#FFFFFF" },
  });
}

export function parseRupeePrice(priceStr) {
  if (typeof priceStr === "number") return Number.isFinite(priceStr) ? priceStr : 0;
  const num = parseFloat(String(priceStr || "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(num) ? num : 0;
}

export function formatRupees(val) {
  const num = Number(val) || 0;
  return num.toLocaleString("en-IN", num % 1 === 0 ? { maximumFractionDigits: 0 } : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
