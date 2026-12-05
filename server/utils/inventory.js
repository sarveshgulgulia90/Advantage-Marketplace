const Product = require("../models/Product");

async function findProduct(item) {
  const productId = item.productId;
  const desc = (item.name || item.desc || "").trim();
  let prod = null;
  if (productId && /^[0-9a-fA-F]{24}$/.test(String(productId))) {
    prod = await Product.findById(productId);
  }
  if (!prod && desc) {
    const escaped = desc.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    prod = await Product.findOne({ name: new RegExp("^" + escaped + "$", "i") });
  }
  return prod;
}

/**
 * Adjusts inventory stock quantities in MongoDB for matching products.
 * Positive delta adds stock; negative delta deducts stock.
 */
async function adjustInventory(lineItems = [], direction = -1, { initializeIfNull = false } = {}) {
  const updated = [];
  for (const item of lineItems) {
    const qty = Math.max(1, parseInt(item.quantity || item.qty, 10) || 1);
    const prod = await findProduct(item);
    if (!prod) continue;

    if (prod.quantity === null || prod.quantity === undefined) {
      if (!initializeIfNull) continue;
      prod.quantity = 0;
    }

    const nextQty = Math.max(0, Number(prod.quantity) + direction * qty);
    prod.quantity = nextQty;
    prod.inStock = nextQty > 0;
    if (direction > 0 && item.updateSellPrice) {
      const sp = String(item.updateSellPrice).trim();
      prod.price = sp.startsWith("₹") || /^Rs/i.test(sp) ? sp : "₹" + Number(sp.replace(/[^0-9.]/g, "")).toLocaleString("en-IN");
    }
    await prod.save();
    updated.push({ _id: prod._id, name: prod.name, quantity: prod.quantity, inStock: prod.inStock, price: prod.price });
  }
  return updated;
}

module.exports = {
  deductInventory: (items) => adjustInventory(items, -1),
  restoreInventory: (items) => adjustInventory(items, 1),
  restockInventory: (items) => adjustInventory(items, 1, { initializeIfNull: true }),
};
