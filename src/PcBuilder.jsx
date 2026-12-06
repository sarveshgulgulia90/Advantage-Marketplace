import { useState, useEffect } from "react";
import { parseRupeePrice, formatRupees } from "./utils/qr";

const NAVY = "#0B1F5E";
const RED = "#CC1A1A";
const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

/* ─── Category display order & rules ──────────────────────────────── */
const CAT_META = {
  CPU:         { label: "Processor (CPU)",    required: true  },
  Motherboard: { label: "Motherboard",        required: true  },
  RAM:         { label: "RAM",                required: true  },
  Storage:     { label: "SSD / Storage",      required: true  },
  GPU:         { label: "Graphics Card",      required: false },
  Monitor:     { label: "Monitor",            required: false },
  Cabinet:     { label: "Cabinet / Case",     required: true  },
  PSU:         { label: "Power Supply (PSU)", required: true  },
  UPS:         { label: "UPS Backup",         required: false },
  Cooler:      { label: "CPU Cooler",         required: false },
};

const CAT_ORDER = Object.keys(CAT_META);

/* ─── Built-in fallback store catalog when DB categories are empty ─── */
const FALLBACK_CATALOG = {
  CPU: [
    { componentId: "cpu-i3-12100", name: "Intel Core i3-12100 (12th Gen)", price: 9800, inStock: true, specs: { socket: "LGA1700", tdp: 60, brand: "Intel", hasIGPU: true } },
    { componentId: "cpu-i5-12400", name: "Intel Core i5-12400 (12th Gen)", price: 13900, inStock: true, specs: { socket: "LGA1700", tdp: 65, brand: "Intel", hasIGPU: true } },
    { componentId: "cpu-r5-5600g", name: "AMD Ryzen 5 5600G (Radeon Graphics)", price: 11800, inStock: true, specs: { socket: "AM4", tdp: 65, brand: "AMD", hasIGPU: true } },
    { componentId: "cpu-i5-13400f", name: "Intel Core i5-13400F (13th Gen)", price: 18500, inStock: true, specs: { socket: "LGA1700", tdp: 65, brand: "Intel", hasIGPU: false } },
  ],
  Motherboard: [
    { componentId: "mb-h610m", name: "ASUS / MSI H610M DDR4", price: 6800, inStock: true, specs: { socket: "LGA1700", ramType: "DDR4", maxRam: 64 } },
    { componentId: "mb-b760m", name: "Gigabyte B760M DS3H DDR4", price: 11200, inStock: true, specs: { socket: "LGA1700", ramType: "DDR4", maxRam: 128 } },
    { componentId: "mb-b450m", name: "MSI / Gigabyte B450M AM4 DDR4", price: 5900, inStock: true, specs: { socket: "AM4", ramType: "DDR4", maxRam: 64 } },
  ],
  RAM: [
    { componentId: "ram-8-ddr4", name: "Crucial / Corsair 8GB DDR4 3200MHz", price: 1950, inStock: true, specs: { type: "DDR4", size: 8 } },
    { componentId: "ram-16-ddr4", name: "Corsair Vengeance 16GB (2×8GB) DDR4 3200MHz", price: 3750, inStock: true, specs: { type: "DDR4", size: 16 } },
    { componentId: "ram-32-ddr4", name: "Corsair Vengeance 32GB (2×16GB) DDR4 3200MHz", price: 7200, inStock: true, specs: { type: "DDR4", size: 32 } },
  ],
  Storage: [
    { componentId: "ssd-256-nvme", name: "Crucial / WD 256GB NVMe M.2 SSD", price: 1950, inStock: true, specs: { type: "NVMe", size: 256 } },
    { componentId: "ssd-512-nvme", name: "WD Blue SN580 / Crucial P3 500GB NVMe SSD", price: 3400, inStock: true, specs: { type: "NVMe", size: 500 } },
    { componentId: "ssd-1tb-nvme", name: "WD Blue SN580 1TB NVMe Gen4 SSD", price: 5900, inStock: true, specs: { type: "NVMe", size: 1024 } },
  ],
  GPU: [
    { componentId: "gpu-none", name: "No Dedicated GPU (Use CPU Graphics)", price: 0, inStock: true, specs: { vram: 0, brand: "Integrated" } },
    { componentId: "gpu-rtx3050", name: "NVIDIA GeForce RTX 3050 6GB", price: 17500, inStock: true, specs: { vram: 6, brand: "NVIDIA" } },
    { componentId: "gpu-rtx4060", name: "NVIDIA GeForce RTX 4060 8GB OC", price: 28900, inStock: true, specs: { vram: 8, brand: "NVIDIA" } },
  ],
  Monitor: [
    { componentId: "mon-none", name: "No Monitor (CPU Unit Only)", price: 0, inStock: true, specs: { size: "—" } },
    { componentId: "mon-22-fhd", name: "Dell / LG 21.5\" Full HD IPS Monitor", price: 8500, inStock: true, specs: { size: "21.5\" FHD IPS" } },
    { componentId: "mon-24-fhd", name: "LG / BenQ 24\" Full HD 100Hz IPS Monitor", price: 10800, inStock: true, specs: { size: "24\" FHD 100Hz" } },
  ],
  Cabinet: [
    { componentId: "cab-office", name: "Standard mATX Office Cabinet", price: 1850, inStock: true, specs: { formFactor: "mATX" } },
    { componentId: "cab-rgb", name: "Ant Esports / Zebronics Mesh RGB ATX Cabinet", price: 3600, inStock: true, specs: { formFactor: "ATX" } },
  ],
  PSU: [
    { componentId: "psu-450", name: "Corsair / Antec 450W 80+ PSU", price: 2650, inStock: true, specs: { wattage: 450, rating: "80+" } },
    { componentId: "psu-550", name: "Cooler Master MWE 550W 80+ Bronze", price: 3900, inStock: true, specs: { wattage: 550, rating: "Bronze" } },
    { componentId: "psu-650", name: "Corsair CV650 / Cooler Master 650W 80+ Bronze", price: 5100, inStock: true, specs: { wattage: 650, rating: "Bronze" } },
  ],
  UPS: [
    { componentId: "ups-none", name: "No UPS Required", price: 0, inStock: true, specs: { capacity: "—" } },
    { componentId: "ups-600va", name: "APC / Microtek 600VA Line Interactive UPS", price: 2450, inStock: true, specs: { capacity: "600VA / 360W" } },
    { componentId: "ups-1100va", name: "APC BX1100C-IN 1100VA / 660W UPS", price: 6200, inStock: true, specs: { capacity: "1100VA / 660W" } },
  ],
  Cooler: [
    { componentId: "clr-stock", name: "Stock CPU Cooler (Included in Box)", price: 0, inStock: true, specs: { type: "Air (Stock)" } },
    { componentId: "clr-tower", name: "DeepCool AG400 120mm Air Tower Cooler", price: 1950, inStock: true, specs: { type: "Tower Air" } },
  ],
};

function mergeStoreProducts(dbData = {}, storeProducts = []) {
  const merged = {};
  for (const [k, v] of Object.entries(dbData || {})) {
    if (Array.isArray(v) && v.length > 0) merged[k] = [...v];
  }

  // Pull live store Monitors & external storage from catalog products
  const liveMonitors = storeProducts
    .filter(p => /monitor/i.test(p.name) || /monitor/i.test(p.spec || ""))
    .map(p => ({
      componentId: `prod-${p.id}`,
      catalogProduct: p,
      name: p.name,
      price: parseRupeePrice(p.price),
      inStock: p.inStock !== false,
      note: `Live Store Product · ${p.spec || "In Stock"}`,
      specs: {
        size: p.specs?.["Screen Size"] || p.specs?.["Resolution"] || "",
        refreshRate: p.specs?.["Refresh Rate"] || "",
      },
    }));

  if (liveMonitors.length > 0) {
    const existing = merged.Monitor || [{ componentId: "mon-none", name: "No Monitor (CPU Unit Only)", price: 0, inStock: true, specs: {} }];
    const existingNames = new Set(existing.map(x => x.name.toLowerCase()));
    merged.Monitor = [
      ...existing,
      ...liveMonitors.filter(m => !existingNames.has(m.name.toLowerCase())),
    ];
  }

  // Fill any missing essential categories from FALLBACK_CATALOG so Monitor/UPS/etc. are always selectable
  for (const cat of CAT_ORDER) {
    if (!merged[cat] || merged[cat].length === 0) {
      merged[cat] = FALLBACK_CATALOG[cat] || [];
    }
  }
  return merged;
}

/* ─── Compatibility checker ─────────────────────────────────────────── */
function checkCompatibility(selected) {
  const issues = [];
  const cpu = selected.CPU;
  const mb = selected.Motherboard;
  const ram = selected.RAM;
  const psu = selected.PSU;
  const gpu = selected.GPU;

  if (cpu && mb) {
    const cpuSocket = cpu.specs?.socket;
    const mbSocket = mb.specs?.socket;
    if (cpuSocket && mbSocket && cpuSocket !== mbSocket) {
      issues.push(`CPU socket (${cpuSocket}) does not match motherboard socket (${mbSocket})`);
    }
  }
  if (mb && ram) {
    const mbRam = mb.specs?.ramType;
    const ramType = ram.specs?.type;
    if (mbRam && ramType && mbRam !== ramType) {
      issues.push(`Motherboard supports ${mbRam} but selected RAM is ${ramType}`);
    }
  }
  if (cpu && psu) {
    const tdp = Number(cpu.specs?.tdp) || 0;
    const gpuPow = gpu && gpu.price > 0 ? 150 : 0;
    const needed = tdp + gpuPow + 100;
    const wattage = Number(psu.specs?.wattage) || 0;
    if (wattage > 0 && wattage < needed) {
      issues.push(`PSU may be underpowered — need ~${needed}W, selected ${wattage}W`);
    }
  }
  if (cpu && (!gpu || gpu.price === 0) && cpu.specs?.hasIGPU === false) {
    issues.push("Selected CPU has no integrated graphics — please add a Graphics Card");
  }
  return issues;
}

function SpecBadges({ specs, category }) {
  if (!specs) return null;
  const show = [];
  if (category === "CPU") {
    if (specs.socket) show.push("Socket: " + specs.socket);
    if (specs.tdp) show.push("TDP: " + specs.tdp + "W");
    if (specs.brand) show.push(specs.brand);
  } else if (category === "Motherboard") {
    if (specs.socket) show.push("Socket: " + specs.socket);
    if (specs.ramType) show.push(specs.ramType);
    if (specs.maxRam) show.push("Max " + specs.maxRam + "GB");
  } else if (category === "RAM") {
    if (specs.type) show.push(specs.type);
    if (specs.size) show.push(specs.size + "GB");
  } else if (category === "Storage") {
    if (specs.type) show.push(specs.type);
    if (specs.size) show.push(specs.size >= 1024 ? (specs.size / 1024) + "TB" : specs.size + "GB");
  } else if (category === "GPU") {
    if (specs.vram) show.push(specs.vram + "GB VRAM");
    if (specs.brand) show.push(specs.brand);
  } else if (category === "Monitor") {
    if (specs.size) show.push(specs.size);
    if (specs.refreshRate) show.push(specs.refreshRate);
  } else if (category === "PSU") {
    if (specs.wattage) show.push(specs.wattage + "W");
    if (specs.rating) show.push(specs.rating);
  } else if (category === "UPS") {
    if (specs.capacity) show.push(specs.capacity);
  } else if (category === "Cabinet") {
    if (specs.formFactor) show.push(specs.formFactor);
  } else if (category === "Cooler") {
    if (specs.type) show.push(specs.type);
  }
  if (!show.length) return null;
  return (
    <div style={{ fontSize: 11, color: "#888", marginBottom: 8, lineHeight: 1.7 }}>
      {show.map((s, i) => <span key={i}>{s}{i < show.length - 1 ? " · " : ""}</span>)}
    </div>
  );
}

export default function PCBuilder({ onClose, products = [], onAddToCart, initialPreset = "" }) {
  const [categories, setCategories] = useState({});
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [selected, setSelected] = useState({});
  const [activeTab, setActiveTab] = useState("CPU");
  const [form, setForm] = useState({ name: "", phone: "" });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [cartAddedMsg, setCartAddedMsg] = useState("");

  useEffect(() => {
    document.body.style.overflow = "hidden";
    fetchComponents();
    return () => { document.body.style.overflow = ""; };
  }, []);

  async function fetchComponents() {
    setLoading(true);
    let dbData = {};
    try {
      const res = await fetch(API + "/components");
      if (res.ok) {
        dbData = await res.json();
      } else {
        setUsingFallback(true);
      }
    } catch {
      setUsingFallback(true);
    }

    const merged = mergeStoreProducts(dbData, products);
    setCategories(merged);

    if (initialPreset) {
      applyBudgetPreset(initialPreset, merged);
      setLoading(false);
      return;
    }

    const defaults = {};
    for (const cat of ["GPU", "Monitor", "UPS", "Cooler"]) {
      const freeOpt = (merged[cat] || []).find(o => o.price === 0);
      if (freeOpt) defaults[cat] = freeOpt;
    }

    try {
      const saved = localStorage.getItem("advantage_saved_build");
      if (saved) {
        const { selected: savedSel } = JSON.parse(saved);
        if (savedSel && typeof savedSel === "object") {
          const restored = {};
          for (const [cat, savedItem] of Object.entries(savedSel)) {
            if (merged[cat] && savedItem) {
              const match = merged[cat].find(i => i.componentId === savedItem.componentId || i.name === savedItem.name);
              if (match) restored[cat] = match;
            }
          }
          if (Object.keys(restored).length > 0) {
            setSelected({ ...defaults, ...restored });
            setLoading(false);
            return;
          }
        }
      }
    } catch {}

    setSelected(defaults);
    setLoading(false);
  }

  function applyBudgetPreset(tier, sourceCategories = categories) {
    const pick = (cat, matcher, fallbackIdx = 0) => {
      const list = (sourceCategories[cat] || []).filter(i => i.inStock !== false);
      return list.find(matcher) || list[Math.min(fallbackIdx, Math.max(0, list.length - 1))];
    };

    let next = {};
    if (tier === "office") {
      next = {
        CPU: pick("CPU", c => /i3|ryzen 3/i.test(c.name) || c.price <= 11500, 0),
        Motherboard: pick("Motherboard", m => /h610|a320|a520|b450/i.test(m.name), 0),
        RAM: pick("RAM", r => /8gb/i.test(r.name), 0),
        Storage: pick("Storage", s => /256|500|512/i.test(s.name), 0),
        GPU: pick("GPU", g => g.price === 0, 0),
        Monitor: pick("Monitor", m => m.price > 0 && /21\.5|22|dell/i.test(m.name), 1),
        Cabinet: pick("Cabinet", c => c.price > 0, 0),
        PSU: pick("PSU", p => (p.specs?.wattage || 450) <= 500, 0),
        UPS: pick("UPS", u => u.price > 0 && /600/i.test(u.name), 1),
        Cooler: pick("Cooler", c => c.price === 0, 0),
      };
    } else if (tier === "student") {
      next = {
        CPU: pick("CPU", c => /i5|ryzen 5/i.test(c.name), 1),
        Motherboard: pick("Motherboard", m => /h610|b450|b760/i.test(m.name), 0),
        RAM: pick("RAM", r => /16gb/i.test(r.name), 1),
        Storage: pick("Storage", s => /500|512/i.test(s.name), 1),
        GPU: pick("GPU", g => g.price === 0, 0),
        Monitor: pick("Monitor", m => m.price > 0, 1),
        Cabinet: pick("Cabinet", c => c.price > 0, 0),
        PSU: pick("PSU", p => (p.specs?.wattage || 450) >= 450, 0),
        UPS: pick("UPS", u => u.price > 0 && /600/i.test(u.name), 1),
        Cooler: pick("Cooler", c => c.price === 0, 0),
      };
    } else {
      next = {
        CPU: pick("CPU", c => /i5-13400|i5-12400|i7|ryzen 5|ryzen 7/i.test(c.name), 1),
        Motherboard: pick("Motherboard", m => /b760|b660|b550/i.test(m.name), 1),
        RAM: pick("RAM", r => /16gb|32gb/i.test(r.name), 1),
        Storage: pick("Storage", s => /1tb|500|512/i.test(s.name), 2),
        GPU: pick("GPU", g => g.price > 0, 1),
        Monitor: pick("Monitor", m => m.price > 0 && /24|27/i.test(m.name), 1),
        Cabinet: pick("Cabinet", c => /rgb|atx/i.test(c.name), 1),
        PSU: pick("PSU", p => (p.specs?.wattage || 550) >= 550, 1),
        UPS: pick("UPS", u => u.price > 0, 1),
        Cooler: pick("Cooler", c => c.price >= 0, 1),
      };
    }

    // Ensure CPU/Motherboard/RAM compatibility in preset
    if (next.CPU?.specs?.socket && next.Motherboard?.specs?.socket && next.CPU.specs.socket !== next.Motherboard.specs.socket) {
      const compatibleMb = (sourceCategories.Motherboard || []).find(m => m.specs?.socket === next.CPU.specs.socket && m.inStock !== false);
      if (compatibleMb) next.Motherboard = compatibleMb;
    }

    const cleaned = {};
    for (const [k, v] of Object.entries(next)) {
      if (v) cleaned[k] = v;
    }
    setSelected(cleaned);
    try { localStorage.setItem("advantage_saved_build", JSON.stringify({ selected: cleaned, savedAt: new Date().toISOString() })); } catch {}
  }

  const orderedCats = CAT_ORDER.filter(c => categories[c]?.length > 0);
  const extraCats = Object.keys(categories).filter(c => !CAT_ORDER.includes(c) && categories[c]?.length > 0);
  const allCats = [...orderedCats, ...extraCats];

  const selectedEntries = Object.entries(selected).filter(([, v]) => v);
  const paidEntries = selectedEntries.filter(([, v]) => Number(v.price) > 0);
  const total = selectedEntries.reduce((s, [, c]) => s + (Number(c?.price) || 0), 0);
  const totalWithGst = Math.round(total * 1.18);
  const issues = checkCompatibility(selected);
  const requiredCats = allCats.filter(c => CAT_META[c]?.required !== false);
  const allRequired = requiredCats.every(c => selected[c]);

  function selectComponent(cat, item) {
    setSelected(s => {
      const next = { ...s, [cat]: item };
      try { localStorage.setItem("advantage_saved_build", JSON.stringify({ selected: next, savedAt: new Date().toISOString() })); } catch {}
      return next;
    });
    const idx = allCats.indexOf(cat);
    if (idx < allCats.length - 1) setActiveTab(allCats[idx + 1]);
  }

  function getWarning(cat, item) {
    const cpu = selected.CPU;
    const mb = selected.Motherboard;
    if (cat === "Motherboard" && cpu) {
      if (item.specs?.socket && cpu.specs?.socket && item.specs.socket !== cpu.specs.socket) {
        return "Socket mismatch with " + cpu.name;
      }
    }
    if (cat === "RAM" && mb) {
      if (item.specs?.type && mb.specs?.ramType && item.specs.type !== mb.specs.ramType) {
        return "Needs " + mb.specs.ramType + " — not compatible";
      }
    }
    return "";
  }

  function addFullBuildToCart() {
    if (!onAddToCart || paidEntries.length === 0) return;
    const items = paidEntries.map(([cat, v]) => {
      if (v.catalogProduct) return v.catalogProduct;
      return {
        id: `pc-${cat}-${v.componentId}`,
        name: `${v.name} (${CAT_META[cat]?.label || cat})`,
        cat: `Custom PC · ${CAT_META[cat]?.label || cat}`,
        price: "₹" + formatRupees(v.price),
        icon: "🖥️",
        image: "",
        specs: v.specs || {},
      };
    });
    onAddToCart(items);
    setCartAddedMsg(`${items.length} build components added to Cart!`);
    setTimeout(() => setCartAddedMsg(""), 3000);
  }

  function sendBuildWhatsApp() {
    const lines = selectedEntries.map(
      ([cat, v]) => `${CAT_META[cat]?.label || cat}: ${v.name}${v.price > 0 ? " — ₹" + formatRupees(v.price) : " (Included)"}`
    );
    const msg =
      "Hi Advantage Silchar, I configured this Custom PC Build on your website:\n\n" +
      lines.join("\n") +
      `\n\nComponents Total: ₹${formatRupees(total)} (Est. incl. 18% GST: ₹${formatRupees(totalWithGst)})` +
      "\n\nPlease confirm parts availability and assembly time at Anand Arcade.";
    window.open("https://wa.me/919435070738?text=" + encodeURIComponent(msg), "_blank");
  }

  async function submitEnquiry() {
    if (!form.name || !form.phone) return;
    setSending(true);
    setSendError("");
    const summary = selectedEntries
      .map(([cat, v]) => (CAT_META[cat]?.label || cat) + ": " + v.name + " (Rs." + Number(v.price || 0).toLocaleString("en-IN") + ")")
      .join("\n");
    try {
      const res = await fetch(API + "/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          product: "Custom PC Build",
          message: "PC Build Request:\n" + summary + "\n\nEstimated Total: Rs." + total.toLocaleString("en-IN"),
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed");
      setSent(true);
    } catch (e) {
      setSendError(e.message || "Could not reach server. Please use Send to WhatsApp or Add to Cart.");
    }
    setSending(false);
  }

  const inp = { border: "1.5px solid #ddd", padding: "10px 13px", fontSize: 14, fontFamily: "inherit", outline: "none", width: "100%", color: "#111" };

  if (loading) {
    return (
      <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.6)", zIndex: 3000, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ background: "#fff", padding: "32px 48px", textAlign: "center" }}>
          <div style={{ fontWeight: 700, fontSize: 16, color: NAVY, marginBottom: 8 }}>Loading PC Builder...</div>
          <div style={{ fontSize: 13, color: "#888" }}>Fetching live inventory &amp; component prices</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.65)", zIndex: 3000, display: "flex", alignItems: "flex-start", justifyContent: "center", overflowY: "auto", padding: "16px 8px" }}>
      <div style={{ background: "#f5f7fa", width: "100%", maxWidth: 1200, fontFamily: "'DM Sans',sans-serif" }}>
        {/* Header */}
        <div style={{ background: NAVY, padding: "16px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 10, flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 20, color: "#fff", letterSpacing: "-.01em" }}>Custom PC Builder</div>
            <div style={{ fontSize: 12, color: "rgba(255,255,255,.6)", marginTop: 2 }}>
              Pick parts from live inventory — assembled &amp; tested at Anand Arcade, Silchar
              {usingFallback && " · Showing standard store rates"}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div style={{ textAlign: "right", marginRight: 4 }}>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,.55)", textTransform: "uppercase", letterSpacing: ".06em" }}>Live Build Total</div>
              <div style={{ fontWeight: 800, fontSize: 22, color: "#fff" }}>₹{formatRupees(total)}</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,.5)" }}>With 18% GST: ₹{formatRupees(totalWithGst)}</div>
            </div>
            {paidEntries.length > 0 && onAddToCart && (
              <button onClick={addFullBuildToCart}
                style={{ background: "#25D366", color: "#fff", border: "none", padding: "10px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                🛒 Add Build to Cart ({paidEntries.length})
              </button>
            )}
            <button onClick={sendBuildWhatsApp}
              style={{ background: RED, color: "#fff", border: "none", padding: "10px 16px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              Send to WhatsApp
            </button>
            <button onClick={onClose}
              style={{ background: "none", border: "1px solid rgba(255,255,255,.25)", color: "rgba(255,255,255,.8)", padding: "8px 14px", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              Close
            </button>
          </div>
        </div>

        {/* Budget Quick Presets */}
        <div style={{ background: "#eef2ff", borderBottom: "1px solid #dde2f0", padding: "10px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: NAVY, textTransform: "uppercase", letterSpacing: ".06em" }}>Quick Budget Presets:</span>
            <button onClick={() => applyBudgetPreset("office")} style={{ background: "#fff", border: "1px solid " + NAVY, color: NAVY, padding: "5px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              ~₹34k Office / Tally PC
            </button>
            <button onClick={() => applyBudgetPreset("student")} style={{ background: "#fff", border: "1px solid " + NAVY, color: NAVY, padding: "5px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              ~₹40k–₹45k Coding &amp; Study PC
            </button>
            <button onClick={() => applyBudgetPreset("gaming")} style={{ background: "#fff", border: "1px solid " + RED, color: RED, padding: "5px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              ~₹65k–₹75k Gaming / Editing PC
            </button>
          </div>
          {cartAddedMsg && <span style={{ fontSize: 12, fontWeight: 700, color: "#15803d" }}>✓ {cartAddedMsg}</span>}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", minHeight: "76vh" }}>
          {/* LEFT SIDEBAR */}
          <div style={{ background: NAVY, padding: "18px 14px", overflowY: "auto" }}>
            <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "rgba(255,255,255,.45)", marginBottom: 10 }}>Your Build</div>
            {allCats.map(cat => {
              const meta = CAT_META[cat];
              const sel = selected[cat];
              return (
                <div key={cat} onClick={() => setActiveTab(cat)}
                  style={{ padding: "8px 10px", marginBottom: 4, background: activeTab === cat ? "rgba(204,26,26,.25)" : "rgba(255,255,255,.04)", border: "1px solid " + (activeTab === cat ? RED : "rgba(255,255,255,.08)"), cursor: "pointer", transition: "all .15s" }}>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,.45)", fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", marginBottom: 2 }}>
                    {meta?.label || cat}{meta?.required === false && " (Optional)"}
                  </div>
                  <div style={{ fontSize: 12, fontWeight: sel ? 600 : 400, color: sel ? "#fff" : "rgba(255,255,255,.35)" }}>
                    {sel ? sel.name : "Not selected"}
                  </div>
                  {sel && sel.price > 0 && <div style={{ fontSize: 11, color: "#fca5a5", fontWeight: 700, marginTop: 2 }}>₹{formatRupees(sel.price)}</div>}
                </div>
              );
            })}

            <div style={{ marginTop: 14, padding: "12px 10px", background: "rgba(204,26,26,.18)", border: "1px solid " + RED }}>
              <div style={{ fontSize: 9, color: "rgba(255,255,255,.55)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 4 }}>Build Total</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: "#fff" }}>₹{formatRupees(total)}</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,.6)", marginTop: 2 }}>Incl. 18% GST: ₹{formatRupees(totalWithGst)}</div>
            </div>

            {issues.length > 0 && (
              <div style={{ marginTop: 10 }}>
                {issues.map((issue, i) => (
                  <div key={i} style={{ background: "rgba(255,200,0,.14)", border: "1px solid rgba(255,200,0,.35)", padding: "8px 10px", fontSize: 11, color: "#fde047", marginBottom: 6, lineHeight: 1.5 }}>
                    ⚠ {issue}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT PANEL */}
          <div style={{ padding: "20px 24px", overflowY: "auto" }}>
            <div style={{ display: "flex", gap: 0, marginBottom: 20, overflowX: "auto", borderBottom: "2px solid #dde2f0" }}>
              {allCats.map(cat => {
                const meta = CAT_META[cat];
                const done = !!selected[cat];
                return (
                  <button key={cat} onClick={() => setActiveTab(cat)}
                    style={{ padding: "9px 12px", fontSize: 12, fontWeight: 600, border: "none", background: "none", cursor: "pointer", borderBottom: "2px solid " + (activeTab === cat ? RED : "transparent"), marginBottom: -2, color: activeTab === cat ? RED : done ? "#16a34a" : "#777", whiteSpace: "nowrap", fontFamily: "inherit" }}>
                    {meta?.label || cat}{done ? " ✓" : ""}
                  </button>
                );
              })}
            </div>

            {allCats.map(cat => {
              if (activeTab !== cat) return null;
              const meta = CAT_META[cat];
              const items = categories[cat] || [];
              return (
                <div key={cat}>
                  <div style={{ marginBottom: 14 }}>
                    <h2 style={{ fontWeight: 800, fontSize: 19, color: NAVY, marginBottom: 3 }}>{meta?.label || cat}</h2>
                    {meta?.required === false && <div style={{ fontSize: 12, color: "#888" }}>Optional — skip if not needed</div>}
                    <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>{items.length} option{items.length !== 1 ? "s" : ""} available</div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 10 }}>
                    {items.map(item => {
                      const isSel = selected[cat]?.componentId === item.componentId || (selected[cat]?._id && selected[cat]._id === item._id);
                      const warning = getWarning(cat, item);
                      const outOfStock = item.inStock === false;
                      return (
                        <div key={item.componentId || item.name}
                          onClick={() => !warning && !outOfStock && selectComponent(cat, item)}
                          style={{ background: "#fff", border: "2px solid " + (isSel ? RED : warning || outOfStock ? "#f59e0b" : "#e8e8e8"), padding: "14px 16px", cursor: warning || outOfStock ? "not-allowed" : "pointer", opacity: warning || outOfStock ? 0.55 : 1, position: "relative" }}>
                          {isSel && <div style={{ position: "absolute", top: 8, right: 8, background: RED, color: "#fff", fontSize: 9, fontWeight: 700, padding: "2px 7px", textTransform: "uppercase" }}>Selected</div>}
                          {outOfStock && <div style={{ position: "absolute", top: 8, right: 8, background: "#555", color: "#fff", fontSize: 9, fontWeight: 700, padding: "2px 7px" }}>Out of Stock</div>}
                          <div style={{ fontWeight: 700, fontSize: 14, color: NAVY, marginBottom: 6, paddingRight: isSel || outOfStock ? 72 : 0, lineHeight: 1.3 }}>{item.name}</div>
                          <SpecBadges specs={item.specs} category={cat} />
                          {item.note && <div style={{ fontSize: 11, color: "#64748b", marginBottom: 6 }}>{item.note}</div>}
                          {warning && <div style={{ fontSize: 11, color: "#d97706", fontWeight: 600, marginBottom: 6 }}>Warning: {warning}</div>}
                          <div style={{ fontWeight: 800, fontSize: 18, color: item.price === 0 ? "#16a34a" : NAVY }}>
                            {item.price === 0 ? "Included / Free" : "₹" + formatRupees(item.price)}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {allCats.indexOf(cat) < allCats.length - 1 && (
                    <button onClick={() => setActiveTab(allCats[allCats.indexOf(cat) + 1])}
                      style={{ marginTop: 18, background: NAVY, color: "#fff", border: "none", padding: "11px 28px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                      Next: {CAT_META[allCats[allCats.indexOf(cat) + 1]]?.label || allCats[allCats.indexOf(cat) + 1]} →
                    </button>
                  )}
                </div>
              );
            })}

            {/* Build summary */}
            {(allRequired || paidEntries.length >= 2) && (
              <div style={{ marginTop: 26, background: "#fff", border: "2px solid " + NAVY, padding: "22px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 8 }}>
                  <h3 style={{ fontWeight: 800, fontSize: 17, color: NAVY, margin: 0 }}>Build Summary</h3>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    {onAddToCart && paidEntries.length > 0 && (
                      <button onClick={addFullBuildToCart}
                        style={{ background: "#16a34a", color: "#fff", border: "none", padding: "10px 18px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                        🛒 Add Full Build to Cart
                      </button>
                    )}
                    <button onClick={sendBuildWhatsApp}
                      style={{ background: "#25D366", color: "#fff", border: "none", padding: "10px 18px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                      💬 Send Build to WhatsApp
                    </button>
                  </div>
                </div>

                <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 16 }}>
                  <tbody>
                    {selectedEntries.map(([cat, v], i) => (
                      <tr key={cat} style={{ borderBottom: "1px solid #f0f0f0", background: i % 2 === 0 ? "#f9f9fb" : "#fff" }}>
                        <td style={{ padding: "9px 12px", fontSize: 11, fontWeight: 700, color: "#777", textTransform: "uppercase", width: "26%" }}>{CAT_META[cat]?.label || cat}</td>
                        <td style={{ padding: "9px 12px", fontSize: 13, color: NAVY, fontWeight: 500 }}>{v.name}</td>
                        <td style={{ padding: "9px 12px", fontSize: 13, fontWeight: 700, color: v.price === 0 ? "#16a34a" : NAVY, textAlign: "right", whiteSpace: "nowrap" }}>
                          {v.price === 0 ? "Free" : "₹" + formatRupees(v.price)}
                        </td>
                      </tr>
                    ))}
                    <tr style={{ background: NAVY }}>
                      <td style={{ padding: "12px", fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,.7)", textTransform: "uppercase" }}>Total</td>
                      <td style={{ padding: "12px", fontSize: 12, color: "rgba(255,255,255,.65)" }}>With 18% GST: ₹{formatRupees(totalWithGst)} · Free local demo at Anand Arcade</td>
                      <td style={{ padding: "12px", fontSize: 20, fontWeight: 800, color: "#fff", textAlign: "right" }}>₹{formatRupees(total)}</td>
                    </tr>
                  </tbody>
                </table>

                {issues.length === 0 && (
                  <div style={{ background: "#f0fdf4", border: "1px solid #86efac", padding: "10px 14px", marginBottom: 16, fontSize: 13, color: "#15803d", fontWeight: 600 }}>
                    ✓ All selected components are compatible.
                  </div>
                )}

                {!sent ? (
                  <div>
                    <div style={{ fontSize: 13, color: "#666", marginBottom: 10 }}>Or submit your build for a callback with final bundled cash discount:</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
                      <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Your Name *" style={inp} />
                      <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="Phone Number *" style={inp} />
                    </div>
                    {sendError && <div style={{ background: "#fff0f0", border: "1px solid #fecaca", padding: "9px 13px", fontSize: 12, color: "#dc2626", marginBottom: 10 }}>{sendError}</div>}
                    <button onClick={submitEnquiry} disabled={!form.name || !form.phone || sending}
                      style={{ width: "100%", background: form.name && form.phone ? NAVY : "#ccc", color: "#fff", border: "none", padding: "12px", fontSize: 13, fontWeight: 700, cursor: form.name && form.phone ? "pointer" : "not-allowed", fontFamily: "inherit" }}>
                      {sending ? "Sending..." : "Request Store Assembly Callback"}
                    </button>
                  </div>
                ) : (
                  <div style={{ textAlign: "center", padding: "18px", background: "#f0fdf4", border: "1px solid #86efac" }}>
                    <div style={{ fontWeight: 800, fontSize: 16, color: NAVY, marginBottom: 4 }}>Build Request Sent!</div>
                    <p style={{ fontSize: 13, color: "#555", margin: 0 }}>We'll call <strong>{form.phone}</strong> shortly from Anand Arcade (9435070738).</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
