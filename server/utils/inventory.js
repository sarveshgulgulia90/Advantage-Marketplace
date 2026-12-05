const Product = require("../models/Product");

/**
 * Adjusts inventory stock quantities in MongoDB for matching products.
 * Positive delta deducts stock; negative delta restores stock.
 */
async function adjustInventory(lineItems = [], direction = -1) {
  const updated = [];
  for (const item of lineItems) {
    const qty = Math.max(1, parseInt(item.quantity || item.qty, 10) || 1);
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
    if (!prod || prod.quantity === null || prod.quantity === undefined) continue;

    const nextQty = Math.max(0, Number(prod.quantity) + direction * qty);
    prod.quantity = nextQty;
    prod.inStock = nextQty > 0;
    await prod.save();
    updated.push({ _id: prod._id, name: prod.name, quantity: prod.quantity, inStock: prod.inStock });
  }
  return updated;
}

module.exports = {
  deductInventory: (items) => adjustInventory(items, -1),
  restoreInventory: (items) => adjustInventory(items, 1),
};
