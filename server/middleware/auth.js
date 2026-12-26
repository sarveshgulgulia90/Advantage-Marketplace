const crypto = require("crypto");
const jwt = require("jsonwebtoken");

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

module.exports = function adminAuth(req, res, next) {
  const jwtSecret = process.env.JWT_SECRET;
  const bearer = req.headers.authorization || "";
  if (bearer.startsWith("Bearer ")) {
    if (!jwtSecret) {
      return res.status(500).json({ error: "JWT_SECRET is not configured on the server" });
    }
    try {
      const decoded = jwt.verify(bearer.slice(7).trim(), jwtSecret);
      if (decoded && (decoded.role === "admin" || decoded.isAdmin === true)) {
        req.admin = decoded;
        return next();
      }
      return res.status(403).json({ error: "Admin access required" });
    } catch {
      return res.status(401).json({ error: "Admin session expired or invalid. Please sign in again." });
    }
  }

  const token = (req.headers["x-admin-token"] || req.query.token || "").trim();
  const envToken = (process.env.ADMIN_TOKEN || "").trim();

  if (!envToken) {
    return res.status(500).json({ error: "ADMIN_TOKEN is not configured on the server" });
  }

  if (!token) {
    return res.status(401).json({ error: "No admin token provided" });
  }

  if (safeEqual(token, envToken)) {
    return next();
  }

  console.error("[AUTH] Token mismatch.");
  return res.status(401).json({ error: "Invalid admin token" });
};
