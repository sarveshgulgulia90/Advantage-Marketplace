const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "advantage_jwt_2025";

module.exports = function adminAuth(req, res, next) {
  const bearer = req.headers.authorization || "";
  if (bearer.startsWith("Bearer ")) {
    try {
      const decoded = jwt.verify(bearer.slice(7).trim(), JWT_SECRET);
      if (decoded && (decoded.role === "admin" || decoded.isAdmin === true)) {
        req.admin = decoded;
        return next();
      }
    } catch {
      return res.status(401).json({ error: "Admin session expired or invalid. Please sign in again." });
    }
  }

  const token = (req.headers["x-admin-token"] || req.query.token || "").trim();
  const envToken = (process.env.ADMIN_TOKEN || "").trim();
  const fallback = "advantage_admin_secret_2025";

  if (!token) {
    return res.status(401).json({ error: "No admin token provided" });
  }

  if (token === fallback || (envToken && token === envToken)) {
    return next();
  }

  console.error("[AUTH] Token mismatch. Received:", token.slice(0, 12) + "...");
  return res.status(401).json({ error: "Invalid admin token" });
};
