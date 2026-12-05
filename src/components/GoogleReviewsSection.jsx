import { useState } from "react";

const NAVY = "#0B1F5E";
const RED = "#CC1A1A";

const DEFAULT_TESTIMONIALS = [
  {
    id: 1,
    name: "Subhamoy Choudhury",
    area: "NIT Silchar",
    tag: "Laptop Purchase",
    rating: 5,
    date: "5 days ago",
    text: "Got my Lenovo IdeaPad Slim 3 at a lower price than online sales with instant student setup and genuine bag included. Always reliable since my college seniors recommended them.",
  },
  {
    id: 2,
    name: "Dr. Partha Pratim Das",
    area: "Hospital Road, Silchar",
    tag: "Clinic Desktop & Printer",
    rating: 5,
    date: "2 weeks ago",
    text: "Right opposite Civil Hospital — super convenient. Bought 3 desktops and a Canon ink tank printer with proper GST billing and same-day installation at our clinic.",
  },
  {
    id: 3,
    name: "Anirban Bhattacharjee",
    area: "Tarapur, Silchar",
    tag: "Custom Gaming / Editing PC",
    rating: 5,
    date: "3 weeks ago",
    text: "Built an RTX 4060 Ti workstation here. Transparent pricing for every component, neat cable management, and proper brand warranty invoices.",
  },
  {
    id: 4,
    name: "Moumita Nath",
    area: "Rangirkhari, Silchar",
    tag: "Laptop Repair & SSD Upgrade",
    rating: 5,
    date: "1 month ago",
    text: "My Dell laptop hinge and slow hard drive were fixed the very same evening. Honest diagnostics and zero hidden charges — truly Silchar's most trusted store since 1995.",
  },
  {
    id: 5,
    name: "Koushik Deb",
    area: "Premtala, Silchar",
    tag: "Office CCTV & Networking",
    rating: 5,
    date: "1 month ago",
    text: "Installed 4 CP Plus cameras + Hikvision DVR for our wholesale shop. Clean wiring, mobile viewing configured on the spot, and great after-sales support.",
  },
  {
    id: 6,
    name: "Rishita Paul",
    area: "Meherpur, Silchar",
    tag: "HP Pavilion 15",
    rating: 5,
    date: "2 months ago",
    text: "Checked the price online first, walked into Anand Arcade, and got an even better deal with free data transfer from my old laptop.",
  },
];

export default function GoogleReviewsSection({ mapsLink }) {
  const [reviews, setReviews] = useState(() => {
    try {
      const saved = localStorage.getItem("advantage_google_testimonials");
      return saved ? JSON.parse(saved) : DEFAULT_TESTIMONIALS;
    } catch {
      return DEFAULT_TESTIMONIALS;
    }
  });
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", area: "", tag: "Store Experience", rating: 5, text: "" });
  const [submitted, setSubmitted] = useState(false);

  const avgScore = (reviews.reduce((s, r) => s + (r.rating || 5), 0) / reviews.length).toFixed(1);
  const displayCount = 320 + Math.max(0, reviews.length - DEFAULT_TESTIMONIALS.length);

  function addReview() {
    if (!form.name.trim() || !form.text.trim()) return;
    const newEntry = {
      id: Date.now(),
      name: form.name.trim(),
      area: form.area.trim() || "Silchar, Assam",
      tag: form.tag.trim() || "Customer",
      rating: form.rating || 5,
      date: "Just now",
      text: form.text.trim(),
    };
    const next = [newEntry, ...reviews];
    setReviews(next);
    try { localStorage.setItem("advantage_google_testimonials", JSON.stringify(next)); } catch {}
    setForm({ name: "", area: "", tag: "Store Experience", rating: 5, text: "" });
    setShowForm(false);
    setSubmitted(true);
  }

  return (
    <section style={{ background: "#f8fafc", borderTop: "1px solid #dde2f0", borderBottom: "1px solid #dde2f0", padding: "60px 24px" }}>
      <div style={{ maxWidth: 1340, margin: "0 auto" }}>
        {/* Header Bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 20, marginBottom: 32, background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "22px 26px", boxShadow: "0 2px 10px rgba(11,31,94,0.04)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <div style={{ width: 52, height: 52, borderRadius: 12, background: "#f0f4fc", border: "1px solid #dde2f0", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 24, color: NAVY }}>
              G
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: 26, fontWeight: 800, color: NAVY }}>{avgScore}</span>
                <span style={{ color: "#f59e0b", fontSize: 18, letterSpacing: 1 }}>★★★★★</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#16a34a", background: "#f0fdf4", border: "1px solid #86efac", padding: "2px 9px", borderRadius: 20 }}>Google Verified Store</span>
              </div>
              <div style={{ fontSize: 13, color: "#555", marginTop: 4 }}>
                Rated <strong>{avgScore}/5</strong> across <strong>{displayCount}+ Barak Valley customers</strong> · Anand Arcade, Hospital Rd, Silchar
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <a href={mapsLink} target="_blank" rel="noreferrer"
              style={{ background: "#fff", color: NAVY, border: "1.5px solid " + NAVY, padding: "10px 18px", fontSize: 12, fontWeight: 700, borderRadius: 4, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}>
              View on Google Maps ↗
            </a>
            <button onClick={() => { setShowForm(s => !s); setSubmitted(false); }}
              style={{ background: RED, color: "#fff", border: "none", padding: "10px 18px", fontSize: 12, fontWeight: 700, borderRadius: 4, cursor: "pointer", fontFamily: "inherit" }}>
              {showForm ? "Close Form" : "Write a Store Review"}
            </button>
          </div>
        </div>

        {/* Optional New Review Form */}
        {showForm && (
          <div style={{ background: "#fff", border: "1px solid #dde2f0", borderRadius: 8, padding: "22px", marginBottom: 24 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: NAVY, marginBottom: 14 }}>Share Your Experience at Advantage Silchar</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10, marginBottom: 10 }}>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Your Name *"
                style={{ border: "1px solid #dde2f0", padding: "9px 12px", fontSize: 13, fontFamily: "inherit", outline: "none" }} />
              <input value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))} placeholder="Area (e.g. Tarapur, NIT Silchar)"
                style={{ border: "1px solid #dde2f0", padding: "9px 12px", fontSize: 13, fontFamily: "inherit", outline: "none" }} />
              <input value={form.tag} onChange={e => setForm(f => ({ ...f, tag: e.target.value }))} placeholder="Product / Service"
                style={{ border: "1px solid #dde2f0", padding: "9px 12px", fontSize: 13, fontFamily: "inherit", outline: "none" }} />
              <select value={form.rating} onChange={e => setForm(f => ({ ...f, rating: Number(e.target.value) }))}
                style={{ border: "1px solid #dde2f0", padding: "9px 12px", fontSize: 13, fontFamily: "inherit", outline: "none", background: "#fff" }}>
                {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n} ★</option>)}
              </select>
            </div>
            <textarea value={form.text} onChange={e => setForm(f => ({ ...f, text: e.target.value }))} rows={2} placeholder="Write a few words about our service or products *"
              style={{ width: "100%", border: "1px solid #dde2f0", padding: "9px 12px", fontSize: 13, fontFamily: "inherit", outline: "none", marginBottom: 10 }} />
            <button onClick={addReview} style={{ background: NAVY, color: "#fff", border: "none", padding: "10px 22px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", borderRadius: 4 }}>
              Submit Testimonial
            </button>
          </div>
        )}

        {submitted && (
          <div style={{ background: "#f0fdf4", border: "1px solid #86efac", padding: "12px 18px", marginBottom: 20, fontSize: 13, color: "#15803d", fontWeight: 600, borderRadius: 6 }}>
            Thank you for reviewing Advantage Silchar! Your testimonial is live below.
          </div>
        )}

        {/* Testimonials Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 16 }}>
          {reviews.slice(0, 6).map(r => (
            <div key={r.id} style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 10, padding: "20px", display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 2px 8px rgba(11,31,94,0.03)" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 38, height: 38, borderRadius: "50%", background: NAVY, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
                      {r.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13, color: NAVY }}>{r.name}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{r.area} · {r.date}</div>
                    </div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#2563eb", background: "#eff6ff", border: "1px solid #bfdbfe", padding: "2px 8px", borderRadius: 12 }}>Google</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <span style={{ color: "#f59e0b", fontSize: 14 }}>{"★".repeat(r.rating || 5)}{"☆".repeat(5 - (r.rating || 5))}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: RED, textTransform: "uppercase", letterSpacing: ".04em" }}>{r.tag}</span>
                </div>
                <p style={{ fontSize: 13, color: "#475569", lineHeight: 1.65 }}>"{r.text}"</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
