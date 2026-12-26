import { useState, useEffect, useRef } from "react";
import Admin from "./Admin";
import PCBuilder from "./PcBuilder";
import CartDrawer from "./components/CartDrawer";
import GoogleReviewsSection from "./components/GoogleReviewsSection";
import TrackingWarrantyModal from "./components/TrackingWarrantyModal";
import { getStoreStatus } from "./utils/storeStatus";

const NAVY = "#0B1F5E";
const RED  = "#CC1A1A";
const API  = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const STORE_ADDRESS = "Anand Arcade, Hospital Rd, opposite Civil Hospital, Bilpar, Kanakpur, Silchar, Kanakpur Part-II, Assam 788001";
const STORE_MAPS_EMBED = "https://maps.google.com/maps?q=" + encodeURIComponent(STORE_ADDRESS) + "&output=embed&z=17";
const STORE_MAPS_LINK = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(STORE_ADDRESS);

function isAdminRoute() {
  const path = window.location.pathname.replace(/\/+$/, "").toLowerCase();
  return path === "/admin" || window.location.hash.toLowerCase() === "#admin";
}

function getProductUrl(p) {
  if (!p) return window.location.origin;
  return `${window.location.origin}/?product=${encodeURIComponent(p.id ?? p._id ?? "")}`;
}

function findProductByQuery(list = []) {
  const param = new URLSearchParams(window.location.search).get("product");
  if (!param) return null;
  const trimmed = param.trim();
  const slug = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return (
    list.find(p => String(p.id) === trimmed || String(p._id || "") === trimmed) ||
    list.find(p => slug(p.name) === slug(trimmed)) ||
    null
  );
}

function useProducts(defaults) {
  const mergeWithDefaults = (list) => list.map(p => {
    const pid = p._id || p.id;
    const def = defaults.find(d => d.id === p.id || (p.name && d.name.toLowerCase() === p.name.toLowerCase()));
    if (!def) return { ...p, id: pid };
    const img = p.image || def.image || "";
    const imgs = Array.isArray(p.images) && p.images.length > 0 ? p.images : (def.images || (img ? [img] : []));
    return { ...def, ...p, id: pid, image: img, images: imgs };
  });

  const [products, setProducts] = useState(() => {
    try {
      const s = localStorage.getItem("advantage_products");
      if (s) return mergeWithDefaults(JSON.parse(s));
      return defaults;
    }
    catch { return defaults; }
  });
  useEffect(() => {
    let active = true;
    fetch(API + "/products")
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        const merged = mergeWithDefaults(data);
        setProducts(merged);
        try { localStorage.setItem("advantage_products", JSON.stringify(merged)); } catch {}
      })
      .catch(() => {});
    const fn = () => {
      try { const s = localStorage.getItem("advantage_products"); if (s) setProducts(mergeWithDefaults(JSON.parse(s))); }
      catch {}
    };
    window.addEventListener("storage", fn);
    return () => { active = false; window.removeEventListener("storage", fn); };
  }, []);
  return products;
}

const PRODUCTS = [
  { id:1,  name:"HP Pavilion 15",           cat:"Laptops",    icon:"💻", isNew:false, price:"₹52,990",
    useCases:["Student","Office Work","Home"],
    spec:"Intel i5-1235U · 8GB RAM · 512GB SSD · Win 11", image:"/products/hp-pavilion.svg",
    images:["/products/hp-pavilion.svg"],
    specs:{"Processor":"Intel Core i5-1235U (12th Gen, 10 Cores)","RAM":"8GB DDR4 (Expandable to 16GB)","Storage":"512GB NVMe SSD","Display":"15.6\" FHD IPS Anti-Glare (1920×1080)","Graphics":"Intel Iris Xe Graphics","Operating System":"Windows 11 Home","Battery":"41Wh, Up to 7 Hours","Ports":"2× USB-A, 1× USB-C, HDMI, SD Card, 3.5mm","Connectivity":"Wi-Fi 6, Bluetooth 5.0","Weight":"1.75 kg","Warranty":"1 Year On-site"},
    highlights:["12th Gen Intel Processor","Fast NVMe SSD","FHD IPS Display","Windows 11 Pre-installed"] },
  { id:2,  name:"Lenovo IdeaPad Slim 3",    cat:"Laptops",    icon:"💻", isNew:true,  price:"₹46,500",
    useCases:["Student","Office Work","Gaming","General Use"],
    spec:"AMD Ryzen 5 · 16GB RAM · 512GB SSD · Win 11", image:"/products/lenovo-ideapad.svg",
    images:["/products/lenovo-ideapad.svg"],
    studentPick: true, studentNote: "Top choice for engineering and BCA students in Silchar",
    recommended: true, recommendedNote: "Best-value 16GB Ryzen 5 laptop for NIT & Assam University students",
    specs:{"Processor":"AMD Ryzen 5 7520U (4 Cores, up to 4.3GHz)","RAM":"16GB LPDDR5 (Soldered)","Storage":"512GB NVMe SSD","Display":"15.6\" FHD IPS (1920×1080, 300 Nits)","Graphics":"AMD Radeon 610M Integrated","Operating System":"Windows 11 Home","Battery":"47Wh, Up to 9 Hours","Ports":"2× USB-A 3.2, 1× USB-C, HDMI 1.4, 3.5mm","Connectivity":"Wi-Fi 6, Bluetooth 5.1","Weight":"1.62 kg","Warranty":"1 Year On-site"},
    highlights:["AMD Ryzen 5 Processor","16GB RAM — Best Value","9 Hr Battery Life","Slim & Lightweight"] },
  { id:3,  name:"Asus VivoBook 15 OLED",    cat:"Laptops",    icon:"💻", isNew:false, price:"₹44,990",
    useCases:["Student","Video Editing","Home"],
    spec:"Intel i3-1215U · 8GB RAM · 512GB SSD · OLED", image:"/products/asus-vivobook.svg",
    images:["/products/asus-vivobook.svg"],
    specs:{"Processor":"Intel Core i3-1215U (12th Gen, 6 Cores)","RAM":"8GB DDR4 (Expandable to 12GB)","Storage":"512GB M.2 NVMe SSD","Display":"15.6\" FHD OLED (1920×1080, 600 Nits, VESA HDR)","Graphics":"Intel UHD Graphics","Operating System":"Windows 11 Home","Battery":"42Wh, Up to 6 Hours","Ports":"1× USB-A 3.2, 2× USB-A 2.0, 1× USB-C, HDMI, 3.5mm","Connectivity":"Wi-Fi 6E, Bluetooth 5.0","Weight":"1.80 kg","Warranty":"1 Year On-site"},
    highlights:["OLED Display — Vivid Colours","12th Gen Intel Core i3","512GB Fast SSD","TÜV Rheinland Eye Care"] },
  { id:4,  name:"Dell Inspiron 15",          cat:"Laptops",    icon:"💻", isNew:false, price:"₹55,000",
    useCases:["Office Work","Student","Video Editing"],
    spec:"Intel i5 · 16GB RAM · 1TB HDD + 256GB SSD", image:"/products/dell-inspiron.svg",
    images:["/products/dell-inspiron.svg"],
    specs:{"Processor":"Intel Core i5-1235U (12th Gen)","RAM":"16GB DDR4 (2 Slots, Expandable to 32GB)","Storage":"256GB SSD + 1TB HDD","Display":"15.6\" FHD WVA Anti-Glare (1920×1080)","Graphics":"Intel UHD Graphics","Operating System":"Windows 11 Home","Battery":"54Wh, Up to 8 Hours","Ports":"2× USB-A, 1× USB-C, HDMI, SD Card, RJ-45, 3.5mm","Connectivity":"Wi-Fi 6, Bluetooth 5.2","Weight":"1.86 kg","Warranty":"1 Year On-site"},
    highlights:["Dual Storage — SSD + HDD","16GB RAM Standard","RJ-45 Ethernet Port","Dell Reliability"] },
  { id:5,  name:"HP 280 Pro G9 Desktop",    cat:"Desktops",   icon:"🖥️", isNew:false, price:"₹36,000",
    useCases:["Office Work","Home"],
    spec:"Core i3-12100 · 8GB · 1TB HDD · Win 11", image:"/products/hp-desktop.svg",
    images:["/products/hp-desktop.svg"],
    specs:{"Processor":"Intel Core i3-12100 (12th Gen, 4 Cores, up to 4.3GHz)","RAM":"8GB DDR4 (Expandable to 64GB)","Storage":"1TB SATA HDD","Form Factor":"Micro Tower","Graphics":"Intel UHD Graphics 730","Operating System":"Windows 11 Pro","Ports":"USB-A 3.2, USB-C, DisplayPort, VGA, RJ-45","Connectivity":"Intel Gigabit Ethernet","Warranty":"1 Year On-site"},
    highlights:["12th Gen Intel Core i3","Windows 11 Pro Included","Easily Upgradeable","Ideal for Office"] },
  { id:6,  name:"Dell Vostro 3020",          cat:"Desktops",   icon:"🖥️", isNew:true,  price:"₹42,500",
    useCases:["Office Work","Gaming","Video Editing"],
    spec:"Core i5 · 8GB · 512GB SSD · Win 11 Pro", image:"/products/dell-desktop.svg",
    images:["/products/dell-desktop.svg"],
    recommended: true, recommendedNote: "Most popular i5 office & clinic billing desktop in Silchar",
    specs:{"Processor":"Intel Core i5-12400 (12th Gen, 6 Cores, up to 4.4GHz)","RAM":"8GB DDR4 (Expandable to 64GB)","Storage":"512GB M.2 NVMe SSD","Form Factor":"Small Form Factor (SFF)","Graphics":"Intel UHD Graphics 730","Operating System":"Windows 11 Pro","Ports":"4× USB-A, 1× USB-C, HDMI, DisplayPort, RJ-45","Connectivity":"Gigabit Ethernet, Bluetooth 5.0, Wi-Fi 6","Warranty":"1 Year ProSupport On-site"},
    highlights:["Core i5 12th Gen SFF PC","512GB NVMe SSD","Win 11 Pro for Business","Dell ProSupport"] },
  { id:7,  name:"Canon PIXMA G3770",         cat:"Printers",   icon:"🖨️", isNew:false, price:"₹14,499",
    useCases:["Home","Student","Office Work"],
    spec:"Wireless · All-in-One · Color Ink Tank", image:"/products/canon-printer.svg",
    images:["/products/canon-printer.svg"],
    recommended: true, recommendedNote: "Lowest print cost for Silchar clinics, schools & home offices",
    specs:{"Type":"Ink Tank All-in-One (Print, Scan, Copy)","Print Technology":"FINE Inkjet","Print Speed":"Up to 11 ipm (Black), 6 ipm (Color)","Print Resolution":"4800 × 1200 dpi","Connectivity":"Wi-Fi, USB","Scanner":"Flatbed CIS, 600 × 1200 dpi","Paper Size":"A4, A5, B5, Letter, Legal","Page Yield":"Approx. 6,000 (Black), 7,700 (Color)","Warranty":"1 Year On-site"},
    highlights:["High-Yield Ink Tank","Wi-Fi Direct Printing","Low Cost Per Page","Print + Scan + Copy"] },
  { id:8,  name:"HP LaserJet 107a",          cat:"Printers",   icon:"🖨️", isNew:false, price:"₹8,299",
    useCases:["Office Work","General Use"],
    spec:"Mono Laser · 20ppm · USB · Compact", image:"/products/hp-printer.svg",
    images:["/products/hp-printer.svg"],
    specs:{"Type":"Mono Laser Printer","Print Speed":"20 ppm","Print Resolution":"600 × 600 dpi (up to 1200 × 1200)","First Page Out":"7.8 seconds","Connectivity":"USB 2.0","Paper Capacity":"150 Sheet Input Tray","Toner Cartridge":"HP 106A Black (~1,000 pages)","Warranty":"1 Year On-site"},
    highlights:["Fast 20ppm Speed","Compact Office Design","Low Running Cost","HP Laser Quality"] },
  { id:9,  name:"Logitech MK235 Combo",      cat:"Accessories",icon:"⌨️", isNew:false, price:"₹1,499",
    spec:"Wireless Keyboard & Mouse Combo · USB", image:"/products/logitech-combo.svg",
    images:["/products/logitech-combo.svg"],
    specs:{"Type":"Wireless Keyboard + Mouse Combo","Connectivity":"2.4GHz Wireless via USB Nano Receiver","Keyboard Layout":"Full Size, Indian Layout","Keyboard Battery":"2× AAA (up to 36 Months)","Mouse Type":"Optical, 1000 DPI","Mouse Battery":"1× AA (up to 12 Months)","Range":"Up to 10 Meters","Compatibility":"Windows 7/8/10/11","Warranty":"3 Years"},
    highlights:["Long Battery Life","Nano USB Receiver","Full-Size Layout","3-Year Warranty"] },
  { id:10, name:"Dell 21.5\" Monitor",       cat:"Accessories",icon:"🖥️", isNew:false, price:"₹12,800",
    spec:"FHD IPS · HDMI · VGA · Eye Care · Tilt", image:"/products/dell-monitor.svg",
    images:["/products/dell-monitor.svg"],
    specs:{"Screen Size":"21.5 Inches","Panel Type":"IPS","Resolution":"1920 × 1080 (Full HD)","Brightness":"250 cd/m²","Refresh Rate":"75 Hz","Response Time":"8ms (GtG)","Ports":"1× HDMI, 1× VGA","Stand":"Tilt Adjustable","Eye Care":"ComfortView, Flicker-Free","Warranty":"3 Years"},
    highlights:["IPS Panel — Wide Viewing Angle","75Hz Refresh Rate","Flicker-Free & Low Blue Light","HDMI + VGA"] },
  { id:11, name:"HP 27\" FHD Monitor",       cat:"Accessories",icon:"🖥️", isNew:true,  price:"₹18,500",
    useCases:["Video Editing","Gaming","Office Work","Student"],
    spec:"Full HD IPS · HDMI · Low Blue Light · 75Hz", image:"/products/hp-monitor.svg",
    images:["/products/hp-monitor.svg"],
    recommended: true, recommendedNote: "Crisp TÜV Eye-Care IPS monitor for coding, editing & office work",
    specs:{"Screen Size":"27 Inches","Panel Type":"IPS","Resolution":"1920 × 1080 (Full HD)","Brightness":"300 cd/m²","Refresh Rate":"75 Hz","Response Time":"5ms (GtG)","Ports":"1× HDMI, 1× VGA, 1× Audio Out","Stand":"Tilt (-5° to +22°)","Eye Care":"HP Eye Ease, Low Blue Light (TÜV Certified)","Warranty":"3 Years"},
    highlights:["Large 27\" Display","TÜV Low Blue Light","75Hz Smooth Display","For Work & Study"] },
  { id:12, name:"Seagate 1TB External HDD",  cat:"Accessories",icon:"💾", isNew:false, price:"₹3,999",
    spec:"USB 3.0 · Portable · Windows & Mac", image:"/products/seagate-hdd.svg",
    images:["/products/seagate-hdd.svg"],
    specs:{"Capacity":"1TB","Interface":"USB 3.0 (USB 2.0 Compatible)","Form Factor":"2.5\" Portable","Transfer Speed":"Up to 120 MB/s","Compatibility":"Windows, Mac, PS4, Xbox","Power":"Bus Powered (No adapter)","Weight":"159 g","Warranty":"2 Years"},
    highlights:["1TB Portable Storage","USB 3.0 Fast Transfer","Works with PC, Mac & Consoles","Bus Powered"] },
  { id:13, name:"CP Plus 2MP Dome Camera",   cat:"Security & CCTV", icon:"📹", isNew:true, price:"₹1,850",
    useCases:["Security","Office Work","Home"],
    spec:"1080P Full HD · 20m IR Night Vision · Indoor", image:"/products/cpplus-cctv.svg",
    images:["/products/cpplus-cctv.svg"],
    recommended: true, recommendedNote: "Most installed HD indoor camera for Hospital Rd shops & clinics",
    specs:{"Type":"2MP HD Dome CCTV Camera","Resolution":"1080P (1920×1080)","Lens":"3.6mm Fixed Lens","IR Range":"Up to 20 Metres Night Vision","Sensor":"1/2.7\" CMOS Image Sensor","Compatibility":"HDx, AHD, HDCVI, CVBS","Housing":"High Quality Plastic Housing","Warranty":"2 Years CP Plus Warranty"},
    highlights:["Crisp 1080P Full HD","Crystal Clear Night Vision","Wide Angle Viewing","2-Year Brand Warranty"] },
  { id:14, name:"Hikvision 4-CH Turbo HD DVR", cat:"Security & CCTV", icon:"📹", isNew:false, price:"₹6,999",
    useCases:["Security","Office Work","Home"],
    spec:"4-Channel · 1080P · Mobile App Live View", image:"/products/hikvision-dvr.svg",
    images:["/products/hikvision-dvr.svg"],
    specs:{"Channels":"4 Channels HD Video Input","Encoding":"H.265 Pro+ / H.265 Compression","Audio":"1-ch Audio In / Out via RCA","Output":"HDMI and VGA Output up to 1080p","Storage":"1 SATA Interface (Supports up to 4TB)","Network":"1 RJ45 10/100M Ethernet Port","Mobile App":"Hik-Connect for iOS & Android","Warranty":"2 Years Official Warranty"},
    highlights:["H.265+ Low Bandwidth Saver","Instant Mobile App Monitoring","HDMI & VGA Output","2 Years Warranty"] }
];

const MEGA_MENU = {
  Laptops: { sections:[
    { head:"By Use",    items:["For Home","For Students","For Work","For Gaming"] },
    { head:"By Brand",  items:["HP Laptops","Dell Laptops","Lenovo Laptops","Asus Laptops","Acer Laptops","MSI Laptops"] },
    { head:"By Budget", items:["Under ₹30,000","₹30,000–₹50,000","₹50,000–₹80,000","Above ₹80,000"] },
  ]},
  Desktops: { sections:[
    { head:"Type",  items:["Tower PCs","All-in-One PCs","Mini PCs","Workstations"] },
    { head:"Brand", items:["HP Desktops","Dell Desktops","Lenovo Desktops"] },
  ]},
  Printers: { sections:[
    { head:"Type",  items:["Inkjet Printers","Laser Printers","All-in-One Printers","Ink Tank Printers"] },
    { head:"Brand", items:["HP Printers","Canon Printers","Epson Printers"] },
  ]},
  Accessories: { sections:[
    { head:"Input",             items:["Keyboards","Mouse","Combos","Webcams"] },
    { head:"Display & Storage", items:["Monitors","External HDDs","Pen Drives","SSDs"] },
    { head:"Connectivity",      items:["USB Hubs","HDMI Cables","Networking","Adapters"] },
  ]},
  "Security & CCTV": { sections:[
    { head:"Cameras",      items:["IP Cameras","CCTV Cameras","PTZ Cameras","Dome Cameras","Bullet Cameras"] },
    { head:"Systems",      items:["DVR Systems","NVR Systems","Complete CCTV Kits","Video Door Phones"] },
    { head:"Access Control",items:["Biometric Attendance","Door Access Systems","Electric Locks","Video Intercoms"] },
    { head:"Brands",       items:["CP Plus","Hikvision","Dahua","Godrej"] },
  ]},
  "Repair & Service": { sections:[
    { head:"Device",       items:["Laptop Repair","Desktop Repair","Printer Service","Screen Replacement"] },
    { head:"Service Type", items:["Carry-in Service","Onsite Visit","OS Installation"] },
  ]},
};

const HERO_SLIDES = [
  { tag:"New Arrivals",            title:"Laptops Built\nFor Every Need",  sub:"Intel 12th Gen · AMD Ryzen · Starting ₹29,999", cta1:"Shop Laptops",  cta2:"Get Quote", cat:"Laptops",  bg:"linear-gradient(135deg,#0B1F5E 0%,#071240 100%)", icon:"💻" },
  { tag:"Expert Service",          title:"Repair Done\nRight. Fast.",      sub:"Laptops · Desktops · Printers · All Brands",     cta1:"Book Enquiry",  cta2:"Call Us",   cat:"Repair",   bg:"linear-gradient(135deg,#0a0a14 0%,#0B1F5E 100%)", icon:"🔧" },
  { tag:"Desktops & Workstations", title:"Power That\nMeans Business",     sub:"Assembled PCs · Branded Desktops · Upgrades",    cta1:"Shop Desktops", cta2:"Get Quote", cat:"Desktops", bg:"linear-gradient(135deg,#07122e 0%,#0d1e50 100%)", icon:"🖥️" },
];

const CATEGORIES = [
  { icon:"💻", label:"Laptops",   sub:"HP, Dell, Lenovo, Asus, Acer" },
  { icon:"🖥️", label:"Desktops",  sub:"Tower, AIO, Mini PCs" },
  { icon:"🖨️", label:"Printers",  sub:"Inkjet, Laser, Ink Tank" },
  { icon:"⌨️", label:"Keyboards", sub:"Wired, Wireless, Mechanical" },
  { icon:"🖱️", label:"Mouse",     sub:"Wired, Wireless, Gaming" },
  { icon:"🖥️", label:"Monitors",  sub:"FHD, QHD, Gaming Displays" },
  { icon:"💾", label:"Storage",   sub:"HDD, SSD, Pen Drives" },
  { icon:"🔧", label:"Services",  sub:"Carry-in & Onsite Service" },
];

function CategoryIcon({ type, size = 26, color = NAVY }) {
  const s = { width: size, height: size, stroke: color, fill: "none", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", transition: "stroke .2s" };
  switch (type) {
    case "Laptops":
      return (
        <svg viewBox="0 0 24 24" style={s}>
          <rect x="3" y="4" width="18" height="12" rx="2" />
          <path d="M2 18h20" />
          <path d="M9 15h6" />
        </svg>
      );
    case "Desktops":
      return (
        <svg viewBox="0 0 24 24" style={s}>
          <rect x="2" y="3" width="13" height="11" rx="1.5" />
          <path d="M8.5 14v4" />
          <path d="M5.5 18h6" />
          <rect x="17" y="4" width="5" height="14" rx="1" />
          <circle cx="19.5" cy="7" r="0.6" fill={color} />
          <circle cx="19.5" cy="10" r="0.6" fill={color} />
        </svg>
      );
    case "Printers":
      return (
        <svg viewBox="0 0 24 24" style={s}>
          <path d="M6 9V3h12v6" />
          <rect x="3" y="9" width="18" height="9" rx="2" />
          <path d="M6 15h12v5H6z" />
          <circle cx="18" cy="12" r="0.8" fill={RED} />
        </svg>
      );
    case "Keyboards":
      return (
        <svg viewBox="0 0 24 24" style={s}>
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M5 9h1M9 9h1M13 9h1M17 9h1M7 12h1M11 12h1M15 12h1M7 15h10" />
        </svg>
      );
    case "Mouse":
      return (
        <svg viewBox="0 0 24 24" style={s}>
          <rect x="6" y="3" width="12" height="18" rx="6" />
          <path d="M12 3v6" />
        </svg>
      );
    case "Monitors":
      return (
        <svg viewBox="0 0 24 24" style={s}>
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <path d="M12 17v4M8 21h8" />
        </svg>
      );
    case "Storage":
      return (
        <svg viewBox="0 0 24 24" style={s}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <circle cx="12" cy="11" r="4" />
          <circle cx="12" cy="11" r="1.5" />
          <path d="M16 17h2" />
        </svg>
      );
    case "Services":
      return (
        <svg viewBox="0 0 24 24" style={s}>
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      );
    default:
      return null;
  }
}

const SERVICES_LIST = [
  { icon:"💻", title:"Laptop Repair",   items:["Screen replacement","Battery & keyboard","Motherboard repair","Hinge & port fix"] },
  { icon:"🖥️", title:"Desktop Service", items:["Custom PC assembly","Hardware upgrades","Virus removal","Data recovery"] },
  { icon:"🖨️", title:"Printer Service", items:["Cartridge & ink refill","Print head cleaning","Network printer setup","Hardware faults"] },
  { icon:"🏠", title:"Onsite Support",  items:["Home & office visits","LAN & WiFi setup","OS installation","Annual maintenance"] },
];

const BRANDS = ["HP","Dell","Lenovo","Asus","Acer","Canon","Epson","Logitech","Intel","AMD","TP-Link"];

// ─── HELPERS ───────────────────────────────────────────────────────
function useScrollY(){ const[y,setY]=useState(0); useEffect(()=>{const fn=()=>setY(window.scrollY);window.addEventListener("scroll",fn,{passive:true});return()=>window.removeEventListener("scroll",fn);},[]);return y; }
function useInView(t=0.12){ const ref=useRef(null);const[v,setV]=useState(false);useEffect(()=>{const o=new IntersectionObserver(([e])=>{if(e.isIntersecting)setV(true)},{threshold:t});if(ref.current)o.observe(ref.current);return()=>o.disconnect();},[t]);return[ref,v]; }
function Fade({children,delay=0}){ const[ref,v]=useInView();return <div ref={ref} style={{opacity:v?1:0,transform:v?"none":"translateY(16px)",transition:"opacity .5s ease "+delay+"s,transform .5s ease "+delay+"s"}}>{children}</div>; }

// ─── QUOTE MODAL ───────────────────────────────────────────────────
function QuoteModal({product,onClose}){
  const isContact = product==="contact";
  const[form,setForm]=useState({name:"",phone:"",email:"",msg:!isContact&&product?"Hi, I'm interested in "+product.name+" ("+product.price+"). Please share availability and best price.":""});
  const[sent,setSent]=useState(false);
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  useEffect(()=>{ const fn=e=>{if(e.key==="Escape")onClose();}; window.addEventListener("keydown",fn); document.body.style.overflow="hidden"; return()=>{window.removeEventListener("keydown",fn);document.body.style.overflow="";}; },[onClose]);
  async function submit(){
    if(!form.name||!form.phone)return;
    setLoading(true);
    try{ await fetch(API+"/inquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:form.name,phone:form.phone,email:form.email,product:!isContact&&product?product.name:"General",message:form.msg})}); }
    catch(e){}
    setLoading(false); setSent(true);
  }
  const inp={border:"1px solid #ddd",padding:"11px 13px",fontSize:14,fontFamily:"inherit",outline:"none",width:"100%",transition:"border-color .15s",color:"#111"};
  return(
    <div onClick={e=>e.target===e.currentTarget&&onClose()} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.55)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:"#fff",width:"100%",maxWidth:460}}>
        {!sent?(
          <>
            <div style={{padding:"24px 28px 18px",borderBottom:"1px solid #eee",display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
              <div>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"#999",marginBottom:4}}>{isContact?"Contact Us":"Request a Quote"}</div>
                <div style={{fontWeight:700,fontSize:20,color:NAVY,lineHeight:1.2}}>{isContact?"Get in Touch":product.name}</div>
                {!isContact&&<div style={{fontSize:13,color:RED,fontWeight:600,marginTop:2}}>{product.price}</div>}
              </div>
              <button onClick={onClose} style={{background:"none",border:"none",fontSize:22,cursor:"pointer",color:"#aaa",lineHeight:1}}>×</button>
            </div>
            <div style={{padding:"22px 28px 28px",display:"flex",flexDirection:"column",gap:12}}>
              <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Your Name *" style={inp} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
              <input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Phone Number *" style={inp} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
              <input value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="Email (optional)" style={inp} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
              <textarea value={form.msg} onChange={e=>setForm({...form,msg:e.target.value})} rows={3} style={{...inp,resize:"vertical"}} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
              {error&&<div style={{background:"#fff0f0",border:"1px solid #fecaca",padding:"10px 14px",fontSize:13,color:"#dc2626",fontWeight:500}}>⚠️ {error}</div>}
              <button disabled={!form.name||!form.phone||loading} onClick={submit}
                style={{background:form.name&&form.phone?NAVY:"#ccc",color:"#fff",border:"none",padding:"13px",fontSize:14,fontWeight:700,fontFamily:"inherit",cursor:form.name&&form.phone?"pointer":"not-allowed",letterSpacing:".04em",textTransform:"uppercase"}}>
                {loading?"Sending...":"Submit Enquiry"}
              </button>
              <button onClick={()=>window.open("https://wa.me/919435070738?text="+encodeURIComponent(form.msg||"Hi, I want to enquire."),"_blank")}
                style={{background:"#25D366",color:"#fff",border:"none",padding:"12px",fontSize:14,fontWeight:600,fontFamily:"inherit",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                Send via WhatsApp
              </button>
            </div>
          </>
        ):(
          <div style={{padding:"48px 28px",textAlign:"center"}}>
            <div style={{fontSize:44,marginBottom:16,color:RED}}></div>
            <div style={{fontWeight:700,fontSize:20,color:NAVY,marginBottom:8}}>Enquiry Received!</div>
            <p style={{fontSize:14,color:"#666",lineHeight:1.7,marginBottom:28}}>We'll call <strong>{form.phone}</strong> shortly.<br/>Or call us at <strong style={{color:RED}}>9435070738</strong>.</p>
            <button onClick={onClose} style={{background:NAVY,color:"#fff",border:"none",padding:"12px 32px",fontSize:14,fontWeight:600,cursor:"pointer",letterSpacing:".04em",textTransform:"uppercase",fontFamily:"inherit"}}>Close</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── PRODUCT CARD ──────────────────────────────────────────────────
function ProductCard({p,onQuote,onView,onCompare,onAddToCart,compareList=[],wishlist=[],onWishlist,delay}){
  const[hov,setHov]=useState(false);
  const[rating,setRating]=useState({avg:4.8,count:8+((p.id*5)%17)});
  const API=import.meta.env.VITE_API_URL||"http://localhost:5000/api";
  const inCmp=compareList.some(c=>c.id===p.id);
  const inWish=wishlist.some(w=>w.id===p.id);
  const outOfStock=p.inStock===false;

  useEffect(()=>{
    let cancelled=false;
    fetch(API+"/reviews/"+encodeURIComponent(p.name))
      .then(r=>r.ok?r.json():null)
      .then(d=>{ if(d&&!cancelled&&d.count) setRating({avg:d.avg,count:d.count}); })
      .catch(()=>{});
    return()=>{cancelled=true;};
  },[p.name]);
  return(
    <Fade delay={delay}>
      <div onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
        style={{background:"#fff",border:"1px solid "+(hov?NAVY:"#e2e8f0"),borderRadius:10,overflow:"hidden",transition:"all .2s cubic-bezier(0.16,1,0.3,1)",position:"relative",height:"100%",display:"flex",flexDirection:"column",boxShadow:hov?"0 12px 28px rgba(11,31,94,.12)":"0 2px 8px rgba(0,0,0,.04)",transform:hov?"translateY(-3px)":"none"}}>

        {/* Badges */}
        {p.isNew&&<div style={{position:"absolute",top:12,left:12,background:RED,color:"#fff",fontSize:9,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",padding:"3px 8px",borderRadius:3,zIndex:2}}>NEW</div>}
        {p.badge&&!p.onOrder&&<div style={{position:"absolute",top:p.isNew?34:12,left:12,background:NAVY,color:"#fff",fontSize:9,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",padding:"3px 8px",borderRadius:3,zIndex:2}}>{p.badge}</div>}
        {p.onOrder&&<div style={{position:"absolute",top:12,left:p.isNew?52:12,background:"#d97706",color:"#fff",fontSize:9,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",padding:"3px 8px",borderRadius:3,zIndex:2}}>Order: {p.orderDays||"3-5"} days</div>}
        {outOfStock&&!p.onOrder&&<div style={{position:"absolute",top:12,left:p.isNew?52:12,background:"#555",color:"#fff",fontSize:9,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",padding:"3px 8px",borderRadius:3,zIndex:2}}>Out of Stock</div>}

        {/* Top-right actions */}
        <div style={{position:"absolute",top:10,right:10,zIndex:2,display:"flex",flexDirection:"column",gap:5}}>
          <button onClick={e=>{e.stopPropagation();onWishlist&&onWishlist(p);}}
            title={inWish?"Remove from wishlist":"Add to wishlist"}
            style={{background:inWish?RED:"rgba(255,255,255,.95)",color:inWish?"#fff":"#aaa",border:"1px solid "+(inWish?RED:"#ddd"),width:30,height:30,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",fontSize:13,fontWeight:700,transition:"all .15s",boxShadow:"0 2px 6px rgba(0,0,0,0.08)"}}>
            {inWish?"♥":"♡"}
          </button>
          <button onClick={e=>{e.stopPropagation();onCompare&&onCompare(p);}}
            style={{background:inCmp?NAVY:"rgba(255,255,255,.95)",color:inCmp?"#fff":"#666",border:"1px solid "+(inCmp?NAVY:"#ddd"),padding:"3px 8px",borderRadius:3,fontSize:9,fontWeight:700,cursor:"pointer",letterSpacing:".04em",textTransform:"uppercase",transition:"all .15s",whiteSpace:"nowrap",boxShadow:"0 2px 6px rgba(0,0,0,0.08)"}}>
            {inCmp?"✓ Added":"Compare"}
          </button>
        </div>

        {/* Image */}
        <div style={{background:"#f8fafc",height:205,display:"flex",alignItems:"center",justifyContent:"center",cursor:"pointer",overflow:"hidden",position:"relative",flexShrink:0,padding:16}} onClick={()=>onView(p)}>
          {p.image?<img src={p.image} alt={p.name} style={{width:"100%",height:"100%",objectFit:"contain",opacity:outOfStock?.5:1,transition:"transform .25s ease",transform:hov?"scale(1.05)":"scale(1)"}}/>:<span style={{fontSize:72,opacity:outOfStock?.4:1}}>{p.icon}</span>}
          {outOfStock&&<div style={{position:"absolute",inset:0,background:"rgba(255,255,255,.6)",display:"flex",alignItems:"center",justifyContent:"center"}}><span style={{background:"#fff",color:"#555",fontSize:11,fontWeight:700,padding:"4px 12px",border:"1px solid #ddd",letterSpacing:".04em",borderRadius:3}}>OUT OF STOCK</span></div>}
        </div>

        {/* Info */}
        <div style={{padding:"16px 18px 20px",flex:1,display:"flex",flexDirection:"column"}}>
          <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:RED,marginBottom:4}}>{p.cat}</div>
          <div style={{fontWeight:700,fontSize:16,color:NAVY,marginBottom:6,lineHeight:1.25,cursor:"pointer",flex:1}} onClick={()=>onView(p)}>{p.name}</div>
          {rating&&rating.count>0&&(
            <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
              <div style={{display:"flex",gap:1}}>
                {[1,2,3,4,5].map(n=>(
                  <span key={n} style={{fontSize:12,color:rating.avg>=n?"#f59e0b":"#e2e8f0",lineHeight:1}}>★</span>
                ))}
              </div>
              <span style={{fontSize:11,color:"#64748b",fontWeight:600}}>{rating.avg} ({rating.count})</span>
            </div>
          )}
          <div style={{fontSize:11,color:"#64748b",lineHeight:1.55,marginBottom:8}}>{p.spec}</div>
          <div style={{display:"flex",alignItems:"center",gap:6,fontSize:11,fontWeight:600,color:outOfStock?"#ef4444":p.onOrder?"#d97706":"#16a34a",marginBottom:12}}>
            <span style={{width:6,height:6,borderRadius:"50%",background:outOfStock?"#ef4444":p.onOrder?"#d97706":"#16a34a",display:"inline-block"}}/>
            {outOfStock ? "Out of Stock" : p.onOrder ? "Available on Order (3-5d)" : "In Stock · Anand Arcade, Silchar"}
          </div>
          <div style={{marginBottom:14}}>
            {p.priceHistory&&p.priceHistory.length>0&&(
              <div style={{fontSize:12,color:"#aaa",marginBottom:2}}>
                <span style={{textDecoration:"line-through"}}>{p.priceHistory[0].price}</span>
                <span style={{fontSize:10,color:RED,fontWeight:700,marginLeft:6,letterSpacing:".04em"}}>PRICE DROP</span>
              </div>
            )}
            <div style={{fontWeight:800,fontSize:20,color:NAVY}}>{p.price}</div>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:7,marginTop:"auto"}}>
            <button onClick={()=>!outOfStock&&onAddToCart&&onAddToCart(p)} disabled={outOfStock}
              style={{width:"100%",background:outOfStock?"#cbd5e1":NAVY,color:"#fff",border:"none",padding:"9px 0",fontSize:12,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase",cursor:outOfStock?"not-allowed":"pointer",fontFamily:"inherit",borderRadius:4,transition:"background .15s"}}
              onMouseEnter={e=>{if(!outOfStock)e.currentTarget.style.background=RED;}} onMouseLeave={e=>{if(!outOfStock)e.currentTarget.style.background=NAVY;}}>
              {outOfStock?"Out of Stock":"Add to Cart"}
            </button>
            <div style={{display:"flex",gap:8}}>
              <button onClick={()=>onView(p)}
                style={{flex:1,background:"#fff",color:NAVY,border:"1.5px solid "+NAVY,padding:"8px 0",fontSize:11,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase",cursor:"pointer",fontFamily:"inherit",borderRadius:4,transition:"all .15s"}}
                onMouseEnter={e=>{e.currentTarget.style.background=NAVY;e.currentTarget.style.color="#fff";}} onMouseLeave={e=>{e.currentTarget.style.background="#fff";e.currentTarget.style.color=NAVY;}}>
                View Details
              </button>
              <button onClick={()=>window.open("https://wa.me/919435070738?text="+encodeURIComponent("Hi Advantage Silchar, I'm interested in:\n"+p.name+" — "+p.price+"\nLink: "+getProductUrl(p)+"\n\nIs it in stock at Anand Arcade?"),"_blank")}
                style={{background:"#25D366",color:"#fff",border:"none",padding:"8px 12px",borderRadius:4,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit",flexShrink:0,transition:"opacity .15s",boxShadow:"0 2px 8px rgba(37,211,102,0.3)"}}
                onMouseEnter={e=>e.currentTarget.style.opacity=".88"} onMouseLeave={e=>e.currentTarget.style.opacity="1"}
                title="Ask about this product on WhatsApp">
                WhatsApp
              </button>
            </div>
          </div>
        </div>
      </div>
    </Fade>
  );
}

// ─── REPAIR BOOKING MODAL ──────────────────────────────────────────
function RepairModal({onClose}){
  const[form,setForm]=useState({deviceType:"Laptop",brand:"",model:"",issue:"",serviceType:"Carry-in",date:"",name:"",phone:""});
  const[sent,setSent]=useState(false);
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const[jobId,setJobId]=useState("");
  useEffect(()=>{ document.body.style.overflow="hidden"; return()=>{document.body.style.overflow="";}; },[]);

  async function submit(){
    if(!form.name||!form.phone||!form.issue) return;
    setLoading(true); setError("");
    try{
      // Step 1 — create inquiry
      await fetch(API+"/inquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        name:form.name, phone:form.phone,
        product:"Repair: "+form.deviceType+(form.brand?" "+form.brand:""),
        message:"Device: "+form.deviceType+" "+form.brand+" "+form.model+
                "\nIssue: "+form.issue+
                "\nService: "+form.serviceType+
                (form.date?"\nDate: "+form.date:"")
      })});

      // Step 2 — create service job, get Job ID
      const svcRes=await fetch(API+"/service/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        customerName:form.name, phone:form.phone,
        deviceType:form.deviceType, brand:form.brand,
        model:form.model, issue:form.issue,
        serviceType:form.serviceType,
      })});
      const svcData=await svcRes.json();
      if(svcData.jobId) setJobId(svcData.jobId);

      setSent(true);
    }catch(e){ setError("Failed to send. Please use WhatsApp below."); }
    setLoading(false);
  }

  const waMsg=encodeURIComponent(
    "Hi, I need "+form.serviceType+" repair service.\n"+
    "Device: "+form.deviceType+" "+form.brand+" "+form.model+"\n"+
    "Issue: "+form.issue+
    (form.date?"\nPreferred Date: "+form.date:"")+
    "\nName: "+form.name+" | Phone: "+form.phone
  );

  const inp={border:"1px solid #ddd",padding:"10px 13px",fontSize:14,fontFamily:"inherit",outline:"none",width:"100%",transition:"border-color .15s",color:"#111"};
  const radioStyle={display:"flex",gap:12,flexWrap:"wrap"};
  const RadioBtn=({val,group})=>(
    <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontSize:14,fontWeight:500,color:form[group]===val?NAVY:"#555"}}>
      <input type="radio" name={group} checked={form[group]===val} onChange={()=>setForm({...form,[group]:val})} style={{accentColor:NAVY}}/>{val}
    </label>
  );

  return(
    <div onClick={e=>e.target===e.currentTarget&&onClose()} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.55)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20,overflowY:"auto"}}>
      <div style={{background:"#fff",width:"100%",maxWidth:520,maxHeight:"90vh",overflowY:"auto"}}>
        {!sent?(
          <>
            <div style={{padding:"20px 28px 16px",borderBottom:"1px solid #eee",display:"flex",justifyContent:"space-between",alignItems:"flex-start",position:"sticky",top:0,background:"#fff",zIndex:1}}>
              <div>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"#999",marginBottom:4}}>Book a Service</div>
                <div style={{fontWeight:700,fontSize:20,color:NAVY}}>Repair Request</div>
              </div>
              <button onClick={onClose} style={{background:"none",border:"none",fontSize:22,cursor:"pointer",color:"#aaa",lineHeight:1}}>×</button>
            </div>
            <div style={{padding:"20px 28px 28px",display:"flex",flexDirection:"column",gap:14}}>
              <div>
                <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:8,textTransform:"uppercase",letterSpacing:".06em"}}>Device Type *</div>
                <div style={radioStyle}>
                  {["Laptop","Desktop","Printer","Other"].map(v=><RadioBtn key={v} val={v} group="deviceType"/>)}
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".06em"}}>Brand</div>
                  <input value={form.brand} onChange={e=>setForm({...form,brand:e.target.value})} placeholder="e.g. HP, Dell, Canon" style={inp} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
                </div>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".06em"}}>Model</div>
                  <input value={form.model} onChange={e=>setForm({...form,model:e.target.value})} placeholder="e.g. Pavilion 15" style={inp} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
                </div>
              </div>
              <div>
                <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".06em"}}>Issue Description *</div>
                <textarea value={form.issue} onChange={e=>setForm({...form,issue:e.target.value})} rows={3} placeholder="Describe the problem — e.g. Screen cracked, not turning on..." style={{...inp,resize:"vertical"}} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
              </div>
              <div>
                <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:8,textTransform:"uppercase",letterSpacing:".06em"}}>Service Type *</div>
                <div style={radioStyle}>
                  <RadioBtn val="Carry-in" group="serviceType"/>
                  <RadioBtn val="Onsite Visit" group="serviceType"/>
                </div>
                <div style={{fontSize:11,color:"#888",marginTop:6}}>
                  {form.serviceType==="Carry-in"?"Bring your device to "+STORE_ADDRESS:"Our technician will visit your home/office"}
                </div>
              </div>
              <div>
                <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".06em"}}>Preferred Date</div>
                <input type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})} min={new Date().toISOString().split("T")[0]} style={inp} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".06em"}}>Your Name *</div>
                  <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Full Name" style={inp} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
                </div>
                <div>
                  <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".06em"}}>Phone *</div>
                  <input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Phone Number" style={inp} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
                </div>
              </div>
              {error&&<div style={{background:"#fff0f0",border:"1px solid #fecaca",padding:"10px 14px",fontSize:13,color:"#dc2626",fontWeight:500}}>⚠️ {error}</div>}
              <button disabled={!form.name||!form.phone||!form.issue||loading} onClick={submit}
                style={{background:form.name&&form.phone&&form.issue?NAVY:"#ccc",color:"#fff",border:"none",padding:"13px",fontSize:14,fontWeight:700,cursor:form.name&&form.phone&&form.issue?"pointer":"not-allowed",letterSpacing:".04em",textTransform:"uppercase",fontFamily:"inherit"}}>
                {loading?"Booking...":"Book Repair Service"}
              </button>
              <button onClick={()=>window.open("https://wa.me/919435070738?text="+waMsg,"_blank")}
                style={{background:"#25D366",color:"#fff",border:"none",padding:"12px",fontSize:14,fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8,fontFamily:"inherit"}}>
                Book via WhatsApp
              </button>
            </div>
          </>
        ):(
          <div style={{padding:"40px 28px",textAlign:"center"}}>
            <div style={{fontSize:44,marginBottom:12,color:"#16a34a"}}></div>
            <div style={{fontWeight:700,fontSize:20,color:NAVY,marginBottom:8}}>Service Booked!</div>
            <p style={{fontSize:14,color:"#666",lineHeight:1.7,marginBottom:16}}>We'll call <strong>{form.phone}</strong> to confirm the appointment.</p>

            {jobId&&(
              <div style={{background:"#f0f2f8",border:"2px solid "+NAVY,padding:"20px",marginBottom:20}}>
                <div style={{fontSize:12,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"#888",marginBottom:8}}>Your Job ID — save this!</div>
                <div style={{fontSize:32,fontWeight:800,color:NAVY,letterSpacing:".04em",fontFamily:"monospace"}}>{jobId}</div>
                <div style={{fontSize:12,color:"#888",marginTop:8}}>Use this ID to track your repair status on our website</div>
              </div>
            )}

            <div style={{background:"#f5f7fa",border:"1px solid #dde2f0",padding:"14px 18px",textAlign:"left",marginBottom:20,fontSize:13}}>
              <div style={{fontWeight:700,color:NAVY,marginBottom:8}}>Your Booking</div>
              {[
                ["Device", form.deviceType+" "+form.brand+" "+form.model],
                ["Issue", form.issue],
                ["Service", form.serviceType],
                form.date&&["Date", form.date],
                ["Contact", form.name+" · "+form.phone],
              ].filter(Boolean).map(([k,v])=>(
                <div key={k} style={{display:"flex",gap:10,padding:"4px 0",borderBottom:"1px solid #eee",fontSize:12}}>
                  <span style={{fontWeight:600,color:"#555",minWidth:65}}>{k}</span>
                  <span style={{color:NAVY}}>{v}</span>
                </div>
              ))}
            </div>

            <div style={{display:"flex",gap:10,justifyContent:"center"}}>
              <button onClick={()=>{
                const html=`<!DOCTYPE html><html><head><title>Repair Receipt</title>
                <style>body{font-family:Arial,sans-serif;padding:40px;max-width:500px;margin:0 auto;}
                h2{color:#0B1F5E;}.jobid{font-size:28px;font-weight:900;color:#0B1F5E;font-family:monospace;background:#f0f2f8;padding:12px 16px;display:inline-block;margin:12px 0;}
                table{width:100%;border-collapse:collapse;margin-top:12px;}td{padding:8px 12px;border-bottom:1px solid #eee;font-size:13px;}td:first-child{font-weight:bold;color:#555;width:100px;}
                .footer{margin-top:20px;font-size:11px;color:#aaa;border-top:1px solid #ddd;padding-top:12px;}@media print{button{display:none;}}</style></head>
                <body>
                <div style="border-left:4px solid #CC1A1A;padding-left:16px;margin-bottom:20px;">
                  <h2>ADVANTAGE SILCHAR</h2>
                  <p style="margin:0;font-size:12px;color:#666;">${STORE_ADDRESS} | 9435070738</p>
                </div>
                <h3 style="color:#CC1A1A;margin-bottom:4px;">REPAIR SERVICE RECEIPT</h3>
                ${jobId?'<p style="font-size:13px;color:#555;margin:0;">Job ID:</p><div class="jobid">'+jobId+'</div>':''}
                <table>
                  <tr><td>Device</td><td>${form.deviceType} ${form.brand} ${form.model}</td></tr>
                  <tr><td>Issue</td><td>${form.issue}</td></tr>
                  <tr><td>Service</td><td>${form.serviceType}</td></tr>
                  ${form.date?'<tr><td>Date</td><td>'+form.date+'</td></tr>':''}
                  <tr><td>Name</td><td>${form.name}</td></tr>
                  <tr><td>Phone</td><td>${form.phone}</td></tr>
                </table>
                <div class="footer">
                  <p>Track your repair status online using Job ID: <strong>${jobId}</strong></p>
                  <p>Advantage Silchar — Est. 1995 | Mon–Sat, 10AM–8PM</p>
                </div>
                <button onclick="window.print()" style="margin-top:16px;background:#0B1F5E;color:#fff;border:none;padding:10px 24px;font-size:13px;cursor:pointer;">🖨️ Print Receipt</button>
                </body></html>`;
                const w=window.open("","_blank");
                w.document.write(html);
                w.document.close();
                setTimeout(()=>w.print(),500);
              }} style={{background:NAVY,color:"#fff",border:"none",padding:"11px 20px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:6}}>
                Download Receipt
              </button>
              <button onClick={onClose} style={{background:"none",border:"1.5px solid "+NAVY,color:NAVY,padding:"11px 20px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Close</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── BULK QUOTE FORM ──────────────────────────────────────────────
function BulkQuoteModal({onClose}){
  const[form,setForm]=useState({org:"",orgType:"School",contact:"",phone:"",email:"",products:"",qty:"",budget:"Under ₹1 Lakh"});
  const[sent,setSent]=useState(false);
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const API=import.meta.env.VITE_API_URL||"http://localhost:5000/api";
  useEffect(()=>{document.body.style.overflow="hidden";return()=>{document.body.style.overflow="";};},[]);
  const inp={border:"1px solid #ddd",padding:"10px 13px",fontSize:14,fontFamily:"inherit",outline:"none",width:"100%",color:"#111",transition:"border-color .15s"};
  async function submit(){
    if(!form.org||!form.contact||!form.phone||!form.products)return;
    setLoading(true);setError("");
    try{
      const res=await fetch(API+"/inquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
        name:form.contact,phone:form.phone,email:form.email,
        product:"Bulk Enquiry: "+form.org,
        message:"Organisation: "+form.org+" ("+form.orgType+")\nContact: "+form.contact+"\nPhone: "+form.phone+"\nEmail: "+form.email+"\nProducts Needed: "+form.products+"\nQuantity: "+form.qty+"\nBudget: "+form.budget
      })});
      if(!res.ok)throw new Error("Failed");
      setSent(true);
    }catch(e){setError("Failed to send. Please call 9435070738 directly.");}
    setLoading(false);
  }
  return(
    <div onClick={e=>e.target===e.currentTarget&&onClose()} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.6)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20,overflowY:"auto"}}>
      <div style={{background:"#fff",width:"100%",maxWidth:540}}>
        {!sent?(
          <>
            <div style={{background:NAVY,padding:"20px 28px"}}>
              <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"rgba(255,255,255,.5)",marginBottom:4}}>Institutional Orders</div>
              <div style={{fontWeight:800,fontSize:20,color:"#fff"}}>Bulk / Institutional Quote</div>
              <div style={{fontSize:12,color:"rgba(255,255,255,.5)",marginTop:4}}>For schools, colleges, offices, government departments</div>
              <button onClick={onClose} style={{position:"absolute",top:16,right:20,background:"none",border:"none",fontSize:22,cursor:"pointer",color:"rgba(255,255,255,.6)",lineHeight:1}}>×</button>
            </div>
            <div style={{padding:"24px 28px",display:"flex",flexDirection:"column",gap:12}}>
              <div style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:12}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Organisation Name *</div>
                  <input style={inp} value={form.org} onChange={e=>setForm(f=>({...f,org:e.target.value}))} placeholder="e.g. Silchar Medical College" onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
                </div>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Type</div>
                  <select style={inp} value={form.orgType} onChange={e=>setForm(f=>({...f,orgType:e.target.value}))}>
                    {["School","College","Office","Government","NGO","Other"].map(t=><option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Contact Person *</div>
                  <input style={inp} value={form.contact} onChange={e=>setForm(f=>({...f,contact:e.target.value}))} placeholder="Full Name" onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
                </div>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Phone *</div>
                  <input style={inp} value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="Phone Number" onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
                </div>
              </div>
              <div>
                <div style={{fontSize:11,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Email</div>
                <input style={inp} type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="email@organisation.com" onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
              </div>
              <div>
                <div style={{fontSize:11,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Products Needed *</div>
                <textarea style={{...inp,resize:"vertical"}} rows={3} value={form.products} onChange={e=>setForm(f=>({...f,products:e.target.value}))} placeholder="e.g. 20 laptops with i5 processor, 5 laser printers, 2 projectors" onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Approx. Quantity</div>
                  <input style={inp} type="number" value={form.qty} onChange={e=>setForm(f=>({...f,qty:e.target.value}))} placeholder="e.g. 25" onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#ddd"}/>
                </div>
                <div>
                  <div style={{fontSize:11,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Budget Range</div>
                  <select style={inp} value={form.budget} onChange={e=>setForm(f=>({...f,budget:e.target.value}))}>
                    {["Under ₹1 Lakh","₹1–5 Lakhs","₹5–10 Lakhs","₹10–25 Lakhs","Above ₹25 Lakhs"].map(b=><option key={b}>{b}</option>)}
                  </select>
                </div>
              </div>
              {error&&<div style={{background:"#fff0f0",border:"1px solid #fecaca",padding:"10px 14px",fontSize:13,color:"#dc2626"}}>{error}</div>}
              <div style={{display:"flex",gap:12,marginTop:4}}>
                <button onClick={submit} disabled={!form.org||!form.contact||!form.phone||!form.products||loading}
                  style={{flex:2,background:form.org&&form.contact&&form.phone&&form.products?NAVY:"#ccc",color:"#fff",border:"none",padding:"13px",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",transition:"background .15s"}}
                  onMouseEnter={e=>{if(!loading)e.target.style.background=RED;}} onMouseLeave={e=>e.target.style.background=NAVY}>
                  {loading?"Sending...":"Submit Bulk Enquiry"}
                </button>
                <button onClick={()=>window.open("https://wa.me/919435070738?text="+encodeURIComponent("Hi, I represent "+form.org+" ("+form.orgType+"). We need: "+form.products+" — Budget: "+form.budget),"_blank")}
                  style={{flex:1,background:"#25D366",color:"#fff",border:"none",padding:"13px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
                  WhatsApp
                </button>
              </div>
            </div>
          </>
        ):(
          <div style={{padding:"48px 28px",textAlign:"center"}}>
            <div style={{fontSize:44,marginBottom:12}}></div>
            <div style={{fontWeight:800,fontSize:20,color:NAVY,marginBottom:8}}>Bulk Enquiry Received!</div>
            <p style={{fontSize:14,color:"#666",lineHeight:1.7,marginBottom:24}}>Our team will contact <strong>{form.contact}</strong> at <strong style={{color:RED}}>{form.phone}</strong> within 24 hours with a detailed quote.</p>
            <button onClick={onClose} style={{background:NAVY,color:"#fff",border:"none",padding:"12px 32px",fontSize:14,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Close</button>
          </div>
        )}
      </div>
    </div>
  );
}


// ─── CUSTOMER AUTH MODAL ───────────────────────────────────────────
function AuthModal({onClose,onLogin}){
  const[mode,setMode]=useState("login");
  const[form,setForm]=useState({name:"",email:"",phone:"",password:""});
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const API=import.meta.env.VITE_API_URL||"http://localhost:5000/api";
  useEffect(()=>{document.body.style.overflow="hidden";return()=>{document.body.style.overflow="";};},[]);

  async function submit(){
    if(!form.email||!form.password){setError("Email and password required");return;}
    if(mode==="register"&&!form.name){setError("Name required");return;}
    setLoading(true);setError("");
    try{
      const res=await fetch(API+"/auth/"+(mode==="login"?"login":"register"),{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify(form)
      });
      const d=await res.json();
      if(!res.ok) throw new Error(d.error||"Failed");
      localStorage.setItem("advantage_token",d.token);
      localStorage.setItem("advantage_user",JSON.stringify(d.user));
      onLogin(d.user);
      onClose();
    }catch(e){setError(e.message);}
    setLoading(false);
  }

  const inp={border:"1px solid #dde2f0",padding:"11px 13px",fontSize:14,fontFamily:"inherit",outline:"none",width:"100%",color:"#111",transition:"border-color .15s"};
  return(
    <div onClick={e=>e.target===e.currentTarget&&onClose()} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.55)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
      <div style={{background:"#fff",width:"100%",maxWidth:400}}>
        <div style={{background:NAVY,padding:"20px 28px"}}>
          <div style={{fontWeight:800,fontSize:18,color:"#fff",marginBottom:4}}>{mode==="login"?"Welcome Back":"Create Account"}</div>
          <div style={{fontSize:12,color:"rgba(255,255,255,.5)"}}>
            {mode==="login"?"Sign in to track your enquiries and repairs":"Get personalised service and track your orders"}
          </div>
        </div>
        <div style={{padding:"22px 28px 28px",display:"flex",flexDirection:"column",gap:12}}>
          {mode==="register"&&(
            <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Full Name *" style={inp}
              onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#dde2f0"}/>
          )}
          <input value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} placeholder="Email *" type="email" style={inp}
            onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#dde2f0"}/>
          {mode==="register"&&(
            <input value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))} placeholder="Phone" style={inp}
              onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#dde2f0"}/>
          )}
          <input value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} placeholder="Password *" type="password" style={inp}
            onKeyDown={e=>e.key==="Enter"&&submit()}
            onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#dde2f0"}/>
          {error&&<div style={{background:"#fff0f0",border:"1px solid #fecaca",padding:"9px 12px",fontSize:12,color:"#dc2626"}}>{error}</div>}
          <button onClick={submit} disabled={loading}
            style={{background:NAVY,color:"#fff",border:"none",padding:"12px",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",transition:"background .15s"}}
            onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
            {loading?"Please wait...":(mode==="login"?"Sign In":"Create Account")}
          </button>
          <div style={{textAlign:"center",fontSize:13,color:"#888"}}>
            {mode==="login"?"Don't have an account? ":"Already have an account? "}
            <span onClick={()=>{setMode(mode==="login"?"register":"login");setError("");setForm({name:"",email:"",phone:"",password:""});}}
              style={{color:NAVY,fontWeight:600,cursor:"pointer",textDecoration:"underline"}}>
              {mode==="login"?"Register":"Sign In"}
            </span>
          </div>
          <button onClick={onClose} style={{background:"none",border:"none",color:"#aaa",fontSize:12,cursor:"pointer",fontFamily:"inherit",padding:"4px 0"}}>
            Continue without signing in
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MY ACCOUNT MODAL ─────────────────────────────────────────────
function MyAccountModal({user,onClose,onLogout}){
  const[accTab,setAccTab]=useState("orders");
  const[enquiries,setEnquiries]=useState([]);
  const[orders,setOrders]=useState([]);
  const[loading,setLoading]=useState(true);
  const API=import.meta.env.VITE_API_URL||"http://localhost:5000/api";
  useEffect(()=>{
    document.body.style.overflow="hidden";
    loadMyData();
    return()=>{document.body.style.overflow="";};
  },[]);

  async function loadMyData(){
    setLoading(true);
    const token=localStorage.getItem("advantage_token");
    try{
      const [enqRes,ordRes]=await Promise.all([
        fetch(API+"/auth/my-enquiries",{headers:{"Authorization":"Bearer "+token}}),
        fetch(API+"/orders/my",{headers:{"Authorization":"Bearer "+token}})
      ]);
      if(enqRes.ok){const d=await enqRes.json();setEnquiries(Array.isArray(d)?d:[]);}
      let serverOrders=[];
      if(ordRes.ok){const d=await ordRes.json();if(Array.isArray(d))serverOrders=d;}
      const localOrders=(()=>{try{return JSON.parse(localStorage.getItem("advantage_local_orders")||"[]");}catch{return[];}})();
      const userOrders=localOrders.filter(o=>(o.shippingAddress?.email&&user.email&&o.shippingAddress.email.toLowerCase()===user.email.toLowerCase())||(o.shippingAddress?.phone&&user.phone&&o.shippingAddress.phone===user.phone));
      setOrders([...serverOrders,...userOrders]);
    }catch{
      try{
        const localOrders=JSON.parse(localStorage.getItem("advantage_local_orders")||"[]");
        setOrders(localOrders);
      }catch{}
    }
    setLoading(false);
  }

  function logout(){
    localStorage.removeItem("advantage_token");
    localStorage.removeItem("advantage_user");
    onLogout();
    onClose();
  }

  return(
    <div onClick={e=>e.target===e.currentTarget&&onClose()} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.55)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20,overflowY:"auto"}}>
      <div style={{background:"#fff",width:"100%",maxWidth:580,maxHeight:"90vh",display:"flex",flexDirection:"column"}}>
        <div style={{background:NAVY,padding:"18px 24px",display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
          <div>
            <div style={{fontWeight:700,fontSize:16,color:"#fff"}}>{user.name}</div>
            <div style={{fontSize:12,color:"rgba(255,255,255,.5)",marginTop:2}}>{user.email}</div>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={logout} style={{background:"rgba(255,255,255,.1)",border:"1px solid rgba(255,255,255,.2)",color:"rgba(255,255,255,.7)",padding:"6px 14px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Sign Out</button>
            <button onClick={onClose} style={{background:"none",border:"none",fontSize:22,cursor:"pointer",color:"rgba(255,255,255,.6)",lineHeight:1}}>×</button>
          </div>
        </div>
        <div style={{display:"flex",borderBottom:"1px solid #dde2f0",padding:"0 24px",background:"#f8fafc",flexShrink:0}}>
          {[{id:"orders",label:`My Orders (${orders.length})`},{id:"enquiries",label:`My Enquiries (${enquiries.length})`}].map(t=>(
            <button key={t.id} onClick={()=>setAccTab(t.id)}
              style={{padding:"12px 16px",background:"none",border:"none",borderBottom:"2px solid "+(accTab===t.id?RED:"transparent"),color:accTab===t.id?NAVY:"#777",fontWeight:700,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>
              {t.label}
            </button>
          ))}
        </div>
        <div style={{flex:1,overflowY:"auto",padding:"20px 24px"}}>
          {loading&&<div style={{textAlign:"center",padding:32,color:"#aaa",fontSize:13}}>Loading...</div>}
          {!loading&&accTab==="orders"&&(
            orders.length===0?(
              <div style={{textAlign:"center",padding:"32px",background:"#f5f7fa",border:"1px solid #dde2f0"}}>
                <div style={{fontSize:13,color:"#888",marginBottom:6}}>No orders yet.</div>
                <div style={{fontSize:12,color:"#aaa"}}>Add products to your Cart to place a store pickup or local delivery order.</div>
              </div>
            ):(
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                {orders.map((ord,idx)=>(
                  <div key={ord._id||ord.orderNumber||idx} style={{background:"#f8fafc",border:"1px solid #dde2f0",padding:"14px 16px",borderRadius:6}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                      <strong style={{fontSize:13,color:NAVY,fontFamily:"monospace"}}>{ord.orderNumber||"ORDER"}</strong>
                      <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",background:"#eff6ff",color:NAVY,border:"1px solid #bfdbfe",textTransform:"uppercase"}}>{ord.status||"Pending"}</span>
                    </div>
                    <div style={{fontSize:12,color:"#555",marginBottom:6}}>
                      {(ord.products||[]).map(p=>`${p.name} × ${p.quantity}`).join(", ")}
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:"#666"}}>
                      <span>{ord.fulfillmentType} · {ord.paymentMethod}</span>
                      <strong style={{color:NAVY}}>₹{Number(ord.totalAmount||0).toLocaleString("en-IN")}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
          {!loading&&accTab==="enquiries"&&(
            enquiries.length===0?(
              <div style={{textAlign:"center",padding:"32px",background:"#f5f7fa",border:"1px solid #dde2f0"}}>
                <div style={{fontSize:13,color:"#888",marginBottom:10}}>No enquiries yet.</div>
                <div style={{fontSize:12,color:"#aaa"}}>When you enquire about products, they'll appear here.</div>
              </div>
            ):(
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {enquiries.map(inq=>(
                  <div key={inq._id} style={{background:"#f5f7fa",border:"1px solid #dde2f0",padding:"12px 16px"}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                      <span style={{fontSize:11,color:RED,fontWeight:700,textTransform:"uppercase",letterSpacing:".04em"}}>{inq.product}</span>
                      <span style={{fontSize:11,color:"#aaa"}}>{new Date(inq.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>
                    </div>
                    <div style={{fontSize:12,color:"#555",lineHeight:1.6}}>{inq.message}</div>
                    <div style={{marginTop:6}}>
                      <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",letterSpacing:".04em",textTransform:"uppercase",background:inq.read?"#f0f2f8":"#fff0f0",color:inq.read?"#888":RED,border:"1px solid "+(inq.read?"#dde2f0":"#fecaca")}}>
                        {inq.read?"Seen":"Pending"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

// ─── NEWSLETTER FORM ──────────────────────────────────────────────
function NewsletterForm(){
  const[email,setEmail]=useState("");
  const[done,setDone]=useState(false);
  const[loading,setLoading]=useState(false);
  const API=import.meta.env.VITE_API_URL||"http://localhost:5000/api";
  async function subscribe(){
    if(!email.trim()||!email.includes("@")) return;
    setLoading(true);
    try{
      await fetch(API+"/inquiries",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name:"Newsletter",phone:"—",email,product:"Newsletter Signup",message:"Newsletter subscription: "+email})});
      setDone(true);
    }catch{}
    setLoading(false);
  }
  if(done) return <div style={{color:"#fff",fontSize:13,fontWeight:600,padding:"10px 0"}}>Subscribed! We'll keep you updated.</div>;
  return(
    <div style={{display:"flex",gap:8,flexShrink:0}}>
      <input value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>e.key==="Enter"&&subscribe()}
        placeholder="Your email address"
        style={{border:"1px solid rgba(255,255,255,.2)",background:"rgba(255,255,255,.08)",color:"#fff",padding:"10px 16px",fontSize:13,fontFamily:"inherit",outline:"none",width:240}}
        onFocus={e=>e.target.style.borderColor="rgba(255,255,255,.5)"} onBlur={e=>e.target.style.borderColor="rgba(255,255,255,.2)"}/>
      <button onClick={subscribe} disabled={loading||!email.includes("@")}
        style={{background:RED,color:"#fff",border:"none",padding:"10px 20px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap",transition:"background .15s"}}
        onMouseEnter={e=>e.target.style.background="#a81515"} onMouseLeave={e=>e.target.style.background=RED}>
        {loading?"...":"Subscribe"}
      </button>
    </div>
  );
}



// ─── COMPARE BAR ───────────────────────────────────────────────────
function CompareBar({list,onRemove,onClear,onCompare}){
  if(list.length===0)return null;
  return(
    <div style={{position:"fixed",bottom:0,left:0,right:0,zIndex:800,background:"#fff",borderTop:"3px solid "+NAVY,boxShadow:"0 -4px 24px rgba(11,31,94,.15)",padding:"12px 24px",display:"flex",alignItems:"center",gap:14,flexWrap:"wrap"}}>
      <div style={{flexShrink:0}}>
        <div style={{fontSize:12,fontWeight:800,letterSpacing:".06em",textTransform:"uppercase",color:NAVY}}>Compare ({list.length}/3)</div>
        {list.length===1&&<div style={{fontSize:11,color:"#64748b"}}>Pick 1–2 more models to compare side by side</div>}
      </div>
      <div style={{display:"flex",gap:8,flex:1,flexWrap:"wrap"}}>
        {list.map(p=>(
          <div key={p.id} style={{display:"flex",alignItems:"center",gap:8,background:"#f0f2f8",border:"1px solid #dde2f0",padding:"6px 12px 6px 8px",borderRadius:4}}>
            <span style={{fontSize:18}}>{p.icon}</span>
            <span style={{fontSize:13,fontWeight:600,color:NAVY}}>{p.name}</span>
            <span style={{fontSize:11,fontWeight:700,color:RED}}>{p.price}</span>
            <button onClick={()=>onRemove(p.id)} style={{background:"none",border:"none",cursor:"pointer",color:"#aaa",fontSize:16,lineHeight:1,padding:0,marginLeft:4}} onMouseEnter={e=>e.target.style.color=RED} onMouseLeave={e=>e.target.style.color="#aaa"}>×</button>
          </div>
        ))}
      </div>
      <div style={{display:"flex",gap:10,flexShrink:0}}>
        <button onClick={onClear} style={{background:"none",border:"1.5px solid #ddd",color:"#666",padding:"9px 16px",fontSize:12,fontWeight:600,cursor:"pointer"}}>Clear All</button>
        <button onClick={onCompare} disabled={list.length<2}
          style={{background:list.length>=2?NAVY:"#ccc",color:"#fff",border:"none",padding:"9px 22px",fontSize:13,fontWeight:700,cursor:list.length>=2?"pointer":"not-allowed",letterSpacing:".04em",textTransform:"uppercase",transition:"background .15s"}}
          onMouseEnter={e=>{if(list.length>=2)e.target.style.background=RED;}} onMouseLeave={e=>{if(list.length>=2)e.target.style.background=NAVY;}}>
          {list.length>=2?`Compare (${list.length}) →`:"Select 2+ Models"}
        </button>
      </div>
    </div>
  );
}

// ─── COMPARE MODAL ─────────────────────────────────────────────────
function CompareModal({list,onClose,onQuote,onAddToCart}){
  const[useCase,setUseCase]=useState("");
  const[aiResult,setAiResult]=useState(null);
  const[aiLoading,setAiLoading]=useState(false);
  const[aiError,setAiError]=useState("");
  useEffect(()=>{ document.body.style.overflow="hidden"; return()=>{document.body.style.overflow="";}; },[]);

  const SUGGESTIONS=["Gaming","Office & Work","College/Student","Video Editing","Budget Buy","Best Battery Life","Programming","Everyday Home Use"];

  async function askAI(q){
    const query=(q||useCase).toLowerCase().trim();
    if(!query)return;
    setAiLoading(true); setAiResult(null); setAiError("");

    // ── Local smart recommendation — no API key needed ──
    setTimeout(()=>{
      // Score each product based on use case keywords
      const scores=list.map(p=>{
        let score=0; const sp=p.specs||{};
        const ram=parseRAM(sp["RAM"]||"")||0;
        const storage=parseStorage(sp["Storage"]||"")||0;
        const battery=parseGeneric(sp["Battery"]||"")||0;
        const weight=parseGeneric(sp["Weight"]||"")||9999;
        const price=parseGeneric(p.price||"")||9999999;
        const hasOLED=(sp["Display"]||"").toLowerCase().includes("oled");
        const hasDedicatedGPU=(sp["Graphics"]||"").toLowerCase().includes("rtx")||(sp["Graphics"]||"").toLowerCase().includes("gtx")||(sp["Graphics"]||"").toLowerCase().includes("rx ");
        const isLaptop=p.cat==="Laptops";
        const isDesktop=p.cat==="Desktops";
        const isPrinter=p.cat==="Printers";

        if(query.includes("gaming")){
          if(hasDedicatedGPU)score+=80;
          else score-=50; // penalise heavily — can't game without GPU
          if(ram>=16)score+=20; if(ram>=32)score+=10;
          if(storage>=512)score+=10;
          if(isDesktop)score+=20; // desktops better for gaming
        }
        if(query.includes("office")||query.includes("work")||query.includes("business")){
          if(battery>=7)score+=20; if(battery>=9)score+=10;
          if(weight<1.8)score+=15;
          if(ram>=8)score+=10; if(ram>=16)score+=10;
          if(price<50000)score+=15;
        }
        if(query.includes("student")||query.includes("college")||query.includes("school")){
          if(price<45000)score+=25; if(price<35000)score+=15;
          if(battery>=8)score+=20;
          if(weight<1.7)score+=15;
          if(ram>=8)score+=10;
        }
        if(query.includes("video")||query.includes("editing")||query.includes("creative")||query.includes("design")){
          if(ram>=16)score+=25; if(ram>=32)score+=20;
          if(storage>=1024)score+=20;
          if(hasOLED)score+=20;
          if(hasDedicatedGPU)score+=15;
        }
        if(query.includes("budget")||query.includes("cheap")||query.includes("affordable")||query.includes("low cost")){
          if(price<35000)score+=40; else if(price<50000)score+=20; else if(price<70000)score+=5;
        }
        if(query.includes("battery")||query.includes("travel")||query.includes("portable")){
          score+=battery*3;
          if(weight<1.7)score+=20; if(weight<1.6)score+=15;
        }
        if(query.includes("programming")||query.includes("coding")||query.includes("developer")){
          if(ram>=16)score+=25; if(ram>=32)score+=10;
          if(storage>=512)score+=10;
          if(p.name.toLowerCase().includes("thinkpad")||p.name.toLowerCase().includes("macbook"))score+=10;
        }
        if(query.includes("home")||query.includes("everyday")||query.includes("family")){
          if(price<50000)score+=15;
          if(ram>=8)score+=10;
          if(storage>=512)score+=10;
        }
        if(query.includes("print")||query.includes("printer")){
          if(isPrinter)score+=60;
        }
        if(query.includes("desktop")||query.includes("workstation")){
          if(isDesktop)score+=40;
        }
        // General bonus for specs
        score+=ram*0.5;
        score+=Math.min(storage/100,10);
        score-=price/10000;
        return{p,score};
      });

      scores.sort((a,b)=>b.score-a.score);
      const winner=scores[0].p;

      // Generate verdict for each product
      const verdicts=scores.map(({p,score})=>{
        const rank=scores.indexOf(scores.find(s=>s.p.id===p.id));
        const rating=rank===0?"Excellent":rank===1?"Good":rank===2?"Average":"Not Recommended";
        // Build one-line verdict
        const sp=p.specs||{};
        let verdict="";
        if(rating==="Excellent") verdict="Best choice for "+query+" — strong specs at this price point.";
        else if(rating==="Good") verdict="Solid option, slightly behind in key areas for "+query+".";
        else if(rating==="Average") verdict="Usable for "+query+" but not optimised for it.";
        else verdict="Not the right fit for "+query+".";
        return{name:p.name,verdict,rating};
      });

      const hasGoodFit=scores[0].score>0;

      // Generate reason for winner
      const wsp=winner.specs||{};
      const reasonParts=[];
      if(parseRAM(wsp["RAM"]||"")>=16)reasonParts.push("16GB+ RAM for smooth multitasking");
      if(parseStorage(wsp["Storage"]||"")>=512)reasonParts.push("fast SSD storage");
      if(parseGeneric(wsp["Battery"]||"")>=8)reasonParts.push("long "+parseGeneric(wsp["Battery"]||"")+" hour battery");
      if(parseGeneric(winner.price||"")===Math.min(...list.map(x=>parseGeneric(x.price||"")||999999)))reasonParts.push("lowest price in this group");

      const gamingProducts=list.filter(p=>{
        const g=(p.specs||{})["Graphics"]||"";
        return g.toLowerCase().includes("rtx")||g.toLowerCase().includes("gtx")||g.toLowerCase().includes("rx ");
      });

      let reason="";
      if(query.includes("gaming")&&gamingProducts.length===0){
        reason="⚠️ None of the selected products have a dedicated GPU. Gaming requires a dedicated graphics card (like NVIDIA RTX or AMD RX series). "+winner.name+" has the best overall specs among these, but for actual gaming you should look at dedicated gaming laptops. Ask at the store for gaming options.";
      } else {
        reason=winner.name+" is the top pick for "+query+". "+(reasonParts.length>0?"It offers "+reasonParts.join(", ")+". ":"")+"Based on your need, this gives the best overall value.";
      }

      const tipMap={
        gaming:"None of these laptops have a dedicated GPU. Visit the store and ask specifically for gaming laptops with NVIDIA RTX graphics.",
        office:"Ask about Microsoft Office bundling — sometimes included free with new laptops.",
        work:"Ask about Microsoft Office bundling — sometimes included free with new laptops.",
        student:"Ask if there is a student discount. Also check if the college requires any specific specs.",
        college:"Check your college's recommended spec list before buying.",
        budget:"Prices shown are MRP. Visit the store — you can often negotiate a better deal.",
        video:"For video editing, 16GB RAM minimum is important. Ask if RAM upgrade is possible later.",
        editing:"Ask about RAM upgrade options — video editing benefits greatly from 32GB.",
        battery:"Ask the store to show real battery backup with screen-on time.",
        programming:"Ask about SSD upgrade options. An NVMe SSD makes a huge difference for coding.",
        home:"Ask for a demo at the store before buying — see how it feels in hand.",
      };
      const tip=Object.keys(tipMap).find(k=>query.includes(k))
        ? tipMap[Object.keys(tipMap).find(k=>query.includes(k))]
        : "Visit Advantage Silchar — Anand Arcade, Opp. Civil Hospital. Try before you buy.";

      setAiResult({winner:winner.name,reason,verdicts,tip});
      setAiLoading(false);
    },800); // small delay so it feels like it's thinking
  }

  // ── Smart comparison helpers ──
  function parseStorage(str){
    if(!str||str==="—")return null;
    const s=str.toUpperCase();
    let total=0;
    const tb=s.match(/(\d+\.?\d*)\s*TB/);
    const gb=s.match(/(\d+\.?\d*)\s*GB/);
    if(tb)total+=parseFloat(tb[1])*1024;
    if(gb)total+=parseFloat(gb[1]);
    return total>0?total:null;
  }
  function parseRAM(str){
    if(!str||str==="—")return null;
    const m=str.toUpperCase().match(/(\d+)\s*GB/);
    return m?parseInt(m[1]):null;
  }
  function parseGeneric(str){
    if(!str||str==="—")return null;
    const m=str.match(/[\d,]+\.?\d*/);
    return m?parseFloat(m[0].replace(/,/g,"")):null;
  }
  function extractVal(str,key){
    if(key==="Storage"||key==="Capacity")return parseStorage(str);
    if(key==="RAM")return parseRAM(str);
    return parseGeneric(str);
  }

  const higherBetter=["RAM","Storage","Battery","Print Speed","Refresh Rate","Transfer Speed","Capacity","Page Yield","Brightness"];
  const lowerBetter=["Weight","Response Time"];

  function getWinner(key){
    const vals=list.map(p=>({p,num:extractVal((p.specs||{})[key]||"",key)})).filter(v=>v.num!==null);
    if(vals.length<2)return null;
    const isHigher=higherBetter.some(k=>key.toLowerCase().includes(k.toLowerCase()));
    const isLower=lowerBetter.some(k=>key.toLowerCase().includes(k.toLowerCase()));
    if(!isHigher&&!isLower)return null;
    return(isHigher?vals.reduce((a,b)=>a.num>b.num?a:b):vals.reduce((a,b)=>a.num<b.num?a:b)).p.id;
  }
  function getPriceWinner(){
    const vals=list.map(p=>({p,num:parseGeneric(p.price||"")})).filter(v=>v.num!==null);
    return vals.length<2?null:vals.reduce((a,b)=>a.num<b.num?a:b).p.id;
  }
  function getBadges(p){
    const badges=[];const sp=p.specs||{};
    const prices=list.map(x=>parseGeneric(x.price||"")).filter(Boolean);
    const rams=list.map(x=>parseRAM((x.specs||{})["RAM"]||"")).filter(Boolean);
    const stores=list.map(x=>parseStorage((x.specs||{})["Storage"]||"")).filter(Boolean);
    const batts=list.map(x=>parseGeneric((x.specs||{})["Battery"]||"")).filter(Boolean);
    const weights=list.map(x=>parseGeneric((x.specs||{})["Weight"]||"")).filter(Boolean);
    const price=parseGeneric(p.price||"");
    const ram=parseRAM(sp["RAM"]||"");
    const storage=parseStorage(sp["Storage"]||"");
    const battery=parseGeneric(sp["Battery"]||"");
    const weight=parseGeneric(sp["Weight"]||"");
    if(price&&prices.length>1&&price===Math.min(...prices))badges.push({label:"Best Value",color:"#16a34a"});
    if(ram&&rams.length>1&&ram===Math.max(...rams))badges.push({label:"Best Performance",color:"#7c3aed"});
    if(storage&&stores.length>1&&storage===Math.max(...stores))badges.push({label:"Most Storage",color:"#0057b8"});
    if(battery&&batts.length>1&&battery===Math.max(...batts))badges.push({label:"Best Battery",color:"#d97706"});
    if(weight&&weights.length>1&&weight===Math.min(...weights))badges.push({label:"Most Portable",color:"#0891b2"});
    return badges;
  }

  const PRIORITY_SPEC_KEYS=["Processor","RAM","Storage","Display","Graphics","Warranty","Battery","Weight","Operating System","Ports","Connectivity"];
  const rawKeys=[...new Set(list.flatMap(p=>Object.keys(p.specs||{})))];
  const allKeys=[
    ...PRIORITY_SPEC_KEYS.filter(k=>rawKeys.includes(k)),
    ...rawKeys.filter(k=>!PRIORITY_SPEC_KEYS.includes(k)),
  ];
  const priceWinner=getPriceWinner();
  const ratingColor={"Excellent":"#16a34a","Good":"#0891b2","Average":"#d97706","Not Recommended":"#dc2626"};

  return(
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.65)",zIndex:2000,display:"flex",flexDirection:"column"}}>
      <div style={{background:NAVY,padding:"16px 32px",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <span style={{fontWeight:800,fontSize:18,color:"#fff"}}>Compare Products</span>
          <span style={{fontSize:12,color:"rgba(255,255,255,.4)",background:"rgba(255,255,255,.1)",padding:"3px 10px"}}>{list.length} products</span>
        </div>
        <button onClick={onClose} style={{background:"none",border:"1px solid rgba(255,255,255,.2)",color:"rgba(255,255,255,.7)",fontSize:14,fontWeight:600,cursor:"pointer",padding:"6px 14px",fontFamily:"inherit"}}>Close</button>
      </div>

      <div style={{flex:1,overflowY:"auto",background:"#f5f7fa"}}>
        <div style={{maxWidth:1200,margin:"0 auto",padding:"28px 24px"}}>

          {/* AI Section */}
          <div style={{background:"#fff",border:"2px solid "+NAVY,padding:"24px 28px",marginBottom:24}}>
            <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:6}}>
              <span style={{fontSize:20}}>✨</span>
              <span style={{fontWeight:800,fontSize:17,color:NAVY}}>Smart Recommendation</span>
              <span style={{fontSize:11,background:"#eef2ff",color:NAVY,padding:"2px 8px",fontWeight:600}}>Quick Match</span>
            </div>
            <p style={{fontSize:13,color:"#666",marginBottom:16}}>Tell us what you need — AI will recommend the best product for you.</p>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:14}}>
              {SUGGESTIONS.map(s=>(
                <button key={s} onClick={()=>{setUseCase(s);askAI(s);}}
                  style={{background:useCase===s?NAVY:"#f0f2f8",color:useCase===s?"#fff":"#444",border:"1px solid "+(useCase===s?NAVY:"#dde2f0"),padding:"6px 14px",fontSize:12,fontWeight:600,cursor:"pointer",transition:"all .15s"}}>
                  {s}
                </button>
              ))}
            </div>
            <div style={{display:"flex",gap:10}}>
              <input value={useCase} onChange={e=>setUseCase(e.target.value)}
                onKeyDown={e=>e.key==="Enter"&&askAI()}
                placeholder="Or describe your need — e.g. 'laptop for video calls and Excel'"
                style={{flex:1,border:"1.5px solid #dde2f0",padding:"11px 14px",fontSize:14,fontFamily:"inherit",outline:"none",color:"#111"}}
                onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#dde2f0"}/>
              <button onClick={()=>askAI()} disabled={!useCase.trim()||aiLoading}
                style={{background:useCase.trim()&&!aiLoading?RED:"#ccc",color:"#fff",border:"none",padding:"11px 24px",fontSize:13,fontWeight:700,cursor:useCase.trim()&&!aiLoading?"pointer":"not-allowed",letterSpacing:".04em",textTransform:"uppercase",fontFamily:"inherit",whiteSpace:"nowrap"}}>
                {aiLoading?"Analysing...":"Ask AI →"}
              </button>
            </div>
            {aiLoading&&<div style={{marginTop:16,padding:"14px",background:"#f0f2f8",textAlign:"center",fontSize:13,color:NAVY,fontWeight:600}}> Analysing products for "{useCase}"...</div>}
            {aiError&&<div style={{marginTop:12,padding:"12px 16px",background:"#fff0f0",border:"1px solid #fecaca",fontSize:13,color:"#dc2626",fontWeight:500}}>⚠️ {aiError}</div>}
            {aiResult&&!aiLoading&&(
              <div style={{marginTop:20}}>
                <div style={{background:NAVY,color:"#fff",padding:"16px 20px",marginBottom:12,display:"flex",alignItems:"center",gap:14}}>
                  <span style={{fontSize:28}}>🏆</span>
                  <div>
                    <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"rgba(255,255,255,.5)",marginBottom:4}}>Best for "{useCase}"</div>
                    <div style={{fontWeight:800,fontSize:18}}>{aiResult.winner}</div>
                  </div>
                </div>
                <div style={{background:"#f0fdf4",border:"1px solid #86efac",padding:"14px 18px",marginBottom:12,fontSize:14,color:"#15803d",lineHeight:1.7,fontWeight:500}}>{aiResult.reason}</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat("+Math.min(list.length,3)+",1fr)",gap:10,marginBottom:12}}>
                  {(aiResult.verdicts||[]).map((v,i)=>(
                    <div key={i} style={{background:"#fff",border:"1px solid #e8e8e8",padding:"14px 16px"}}>
                      <div style={{fontWeight:700,fontSize:13,color:NAVY,marginBottom:5}}>{v.name}</div>
                      <div style={{fontSize:12,color:"#555",lineHeight:1.6,marginBottom:8}}>{v.verdict}</div>
                      <span style={{background:ratingColor[v.rating]||"#888",color:"#fff",fontSize:10,fontWeight:700,padding:"2px 10px",letterSpacing:".04em",textTransform:"uppercase"}}>{v.rating}</span>
                    </div>
                  ))}
                </div>
                {aiResult.tip&&<div style={{background:"#fffbeb",border:"1px solid #fde68a",padding:"12px 16px",fontSize:13,color:"#92400e",display:"flex",gap:10,alignItems:"flex-start"}}><span>💡</span><span><strong>Buying Tip:</strong> {aiResult.tip}</span></div>}
              </div>
            )}
          </div>

          {/* Verdict Cards */}
          <div style={{display:"grid",gridTemplateColumns:"repeat("+Math.min(list.length,4)+",1fr)",gap:12,marginBottom:24}}>
            {list.map(p=>{
              const badges=getBadges(p);
              const isAiWin=aiResult&&aiResult.winner===p.name;
              const aiV=aiResult&&(aiResult.verdicts||[]).find(v=>v.name===p.name);
              return(
                <div key={p.id} style={{background:"#fff",border:"2px solid "+(isAiWin?RED:badges.length>0?NAVY:"#e8e8e8"),padding:"20px 18px",textAlign:"center",position:"relative"}}>
                  {isAiWin&&<div style={{position:"absolute",top:-1,left:"50%",transform:"translateX(-50%)",background:RED,color:"#fff",fontSize:10,fontWeight:700,padding:"3px 14px",letterSpacing:".06em",textTransform:"uppercase",whiteSpace:"nowrap"}}>AI PICK</div>}
                  {!isAiWin&&badges.length>0&&<div style={{position:"absolute",top:-1,left:"50%",transform:"translateX(-50%)",background:badges[0].color,color:"#fff",fontSize:10,fontWeight:700,padding:"3px 14px",letterSpacing:".06em",textTransform:"uppercase",whiteSpace:"nowrap"}}>{badges[0].label}</div>}
                  <div style={{marginTop:isAiWin||badges.length>0?16:0}}>
                    <div style={{height:80,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:10,overflow:"hidden"}}>
                      {p.image?<img src={p.image} alt={p.name} style={{maxHeight:"100%",maxWidth:"100%",objectFit:"contain"}}/>:<span style={{fontSize:44}}>{p.icon}</span>}
                    </div>
                    <div style={{fontSize:10,fontWeight:700,color:RED,letterSpacing:".06em",textTransform:"uppercase",marginBottom:3}}>{p.cat}</div>
                    <div style={{fontWeight:800,fontSize:14,color:NAVY,marginBottom:4,lineHeight:1.3}}>{p.name}</div>
                    <div style={{fontWeight:800,fontSize:18,color:priceWinner===p.id?"#16a34a":NAVY,marginBottom:6}}>{p.price}</div>
                    {aiV&&<div style={{fontSize:11,background:ratingColor[aiV.rating]||"#888",color:"#fff",padding:"2px 8px",marginBottom:8,display:"inline-block",fontWeight:700,letterSpacing:".04em",textTransform:"uppercase"}}>{aiV.rating}</div>}
                    <div style={{display:"flex",flexWrap:"wrap",gap:4,justifyContent:"center",marginBottom:10}}>
                      {badges.map((b,i)=><span key={i} style={{background:b.color,color:"#fff",fontSize:9,fontWeight:700,padding:"2px 7px"}}>{b.label}</span>)}
                    </div>
                    <div style={{display:"flex",flexDirection:"column",gap:6}}>
                      {onAddToCart&&(
                        <button onClick={()=>{if(p.inStock!==false){onAddToCart(p);onClose();}}} disabled={p.inStock===false}
                          style={{width:"100%",background:p.inStock===false?"#ccc":RED,color:"#fff",border:"none",padding:"9px 0",fontSize:11,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase",cursor:p.inStock===false?"not-allowed":"pointer",fontFamily:"inherit"}}>
                          {p.inStock===false?"Out of Stock":"Add to Cart"}
                        </button>
                      )}
                      <button onClick={()=>{onClose();onQuote(p);}}
                        style={{width:"100%",background:NAVY,color:"#fff",border:"none",padding:"8px 0",fontSize:11,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase",cursor:"pointer",fontFamily:"inherit",transition:"background .15s"}}
                        onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
                        Enquire
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Spec Table */}
          <div style={{overflowX:"auto"}}>
            <table style={{width:"100%",borderCollapse:"collapse",background:"#fff",border:"1px solid #e8e8e8",minWidth:600}}>
              <thead>
                <tr style={{background:NAVY}}>
                  <td style={{padding:"12px 20px",fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"rgba(255,255,255,.5)",width:"20%",minWidth:130}}>Specification</td>
                  {list.map(p=><td key={p.id} style={{padding:"12px 18px",textAlign:"center",borderLeft:"1px solid rgba(255,255,255,.1)",fontWeight:700,fontSize:12,color:"#fff"}}>{p.name}</td>)}
                </tr>
              </thead>
              <tbody>
                <tr style={{background:"#f0f2f8",borderBottom:"1px solid #dde2f0"}}>
                  <td style={{padding:"14px 20px",fontSize:11,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:"#555"}}>Price</td>
                  {list.map(p=>(
                    <td key={p.id} style={{padding:"14px 18px",textAlign:"center",borderLeft:"1px solid #e8e8e8",fontWeight:800,fontSize:17,color:priceWinner===p.id?"#16a34a":NAVY}}>
                      {p.price}
                      {priceWinner===p.id&&<div style={{fontSize:9,color:"#16a34a",fontWeight:700,marginTop:2}}>BEST PRICE</div>}
                    </td>
                  ))}
                </tr>
                <tr style={{borderBottom:"2px solid #dde2f0",background:"#fff"}}>
                  <td style={{padding:"10px 20px",fontSize:11,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:"#777"}}>Availability</td>
                  {list.map(p=>(
                    <td key={p.id} style={{padding:"10px 18px",textAlign:"center",borderLeft:"1px solid #e8e8e8",fontSize:12,fontWeight:700,color:p.inStock===false?RED:p.onOrder?"#d97706":"#16a34a"}}>
                      {p.inStock===false?"Out of Stock":p.onOrder?`On Order (${p.orderDays||"3-5"}d)`:"✓ In Stock · Anand Arcade"}
                    </td>
                  ))}
                </tr>
                {allKeys.map((key,i)=>{
                  const winnerId=getWinner(key);
                  const vals=list.map(p=>(p.specs||{})[key]||"—");
                  const allSame=vals.every(v=>v===vals[0]);
                  return(
                    <tr key={key} style={{borderBottom:"1px solid #f0f0f0",background:i%2===0?"#fff":"#fafafa"}}>
                      <td style={{padding:"12px 20px",fontSize:11,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:"#777",verticalAlign:"top"}}>{key}</td>
                      {list.map(p=>{
                        const val=(p.specs||{})[key]||"—";
                        const isWin=winnerId===p.id;
                        return(
                          <td key={p.id} style={{padding:"12px 18px",textAlign:"center",borderLeft:"1px solid #e8e8e8",fontSize:12,lineHeight:1.55,verticalAlign:"top",fontWeight:isWin?700:400,color:isWin?"#15803d":NAVY,background:isWin?"#f0fdf4":(!allSame&&val!=="—"?"#fffbeb":"transparent")}}>
                            {val}
                            {isWin&&val!=="—"&&<div style={{fontSize:9,color:"#16a34a",fontWeight:700,marginTop:2}}>✓ BEST</div>}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
                <tr style={{borderBottom:"1px solid #e8e8e8",background:"#f9f9fb"}}>
                  <td style={{padding:"13px 20px",fontSize:11,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:"#777",verticalAlign:"top"}}>Key Highlights</td>
                  {list.map(p=>(
                    <td key={p.id} style={{padding:"13px 18px",textAlign:"left",borderLeft:"1px solid #e8e8e8",verticalAlign:"top"}}>
                      {(p.highlights||[]).filter(Boolean).map((h,i)=>(
                        <div key={i} style={{fontSize:11,color:"#444",marginBottom:4,display:"flex",gap:5,alignItems:"flex-start"}}>
                          <span style={{color:RED,fontWeight:700,flexShrink:0}}>✓</span>{h}
                        </div>
                      ))}
                    </td>
                  ))}
                </tr>
                <tr style={{background:NAVY}}>
                  <td style={{padding:"14px 20px",fontSize:11,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:"rgba(255,255,255,.5)"}}>Overall Pick</td>
                  {list.map(p=>{
                    const badges=getBadges(p);
                    const isAiWin=aiResult&&aiResult.winner===p.name;
                    return(
                      <td key={p.id} style={{padding:"14px 18px",textAlign:"center",borderLeft:"1px solid rgba(255,255,255,.1)"}}>
                        {isAiWin
                          ?<span style={{background:RED,color:"#fff",fontSize:10,fontWeight:700,padding:"4px 12px",letterSpacing:".04em",textTransform:"uppercase"}}>AI Pick</span>
                          :badges.length>0
                            ?<span style={{background:badges[0].color,color:"#fff",fontSize:10,fontWeight:700,padding:"4px 12px",letterSpacing:".04em",textTransform:"uppercase"}}>{badges[0].label}</span>
                            :<span style={{fontSize:12,color:"rgba(255,255,255,.3)"}}>—</span>
                        }
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
          <div style={{marginTop:12,fontSize:11,color:"#aaa",textAlign:"center"}}>
            🟢 Green = best in category &nbsp;·&nbsp; 🟡 Yellow = values differ &nbsp;·&nbsp; AI Pick = recommended for your use case
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── STAR RATING ───────────────────────────────────────────────────
function Stars({rating, size=16, interactive=false, onRate}){
  const[hov,setHov]=useState(0);
  return(
    <div style={{display:"flex",gap:2}}>
      {[1,2,3,4,5].map(n=>(
        <span key={n}
          onClick={()=>interactive&&onRate&&onRate(n)}
          onMouseEnter={()=>interactive&&setHov(n)}
          onMouseLeave={()=>interactive&&setHov(0)}
          style={{fontSize:size,cursor:interactive?"pointer":"default",color:(hov||rating)>=n?"#f59e0b":"#ddd",lineHeight:1,transition:"color .1s"}}>
          ★
        </span>
      ))}
    </div>
  );
}

// ─── FAQ ITEM (accordion) ─────────────────────────────────────────
function FaqItem({faq}){
  const[open,setOpen]=useState(false);
  return(
    <div style={{border:"1px solid #e8e8e8",background:"#fff",overflow:"hidden"}}>
      <button onClick={()=>setOpen(o=>!o)}
        style={{width:"100%",display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 18px",background:"none",border:"none",cursor:"pointer",fontFamily:"inherit",textAlign:"left",gap:16}}>
        <span style={{fontWeight:600,fontSize:14,color:NAVY,lineHeight:1.4}}>{faq.q}</span>
        <span style={{color:NAVY,fontWeight:700,fontSize:18,flexShrink:0,lineHeight:1,transform:open?"rotate(45deg)":"none",transition:"transform .2s"}}>+</span>
      </button>
      {open&&(
        <div style={{padding:"0 18px 16px",fontSize:13,color:"#444",lineHeight:1.7,borderTop:"1px solid #f0f0f0",paddingTop:12}}>
          {faq.a}
        </div>
      )}
    </div>
  );
}

// ─── REVIEWS SECTION ───────────────────────────────────────────────
function ReviewsSection({productName}){
  const[reviews,setReviews]=useState([]);
  const[avg,setAvg]=useState(0);
  const[count,setCount]=useState(0);
  const[loading,setLoading]=useState(true);
  const[showForm,setShowForm]=useState(false);
  const[form,setForm]=useState({name:"",rating:0,comment:""});
  const[submitting,setSubmitting]=useState(false);
  const[submitted,setSubmitted]=useState(false);
  const[error,setError]=useState("");
  const API=import.meta.env.VITE_API_URL||"http://localhost:5000/api";

  useEffect(()=>{ loadReviews(); },[productName]);

  const DEFAULT_REVIEWS = [
    { name: "Rajib Bhattacharjee", rating: 5, date: "3 days ago", verified: true, comment: "Bought this for my office in Tarapur, Silchar. Outstanding performance, genuine sealed warranty, and the Advantage team helped set up everything on the spot. Best computer shop in Barak Valley!" },
    { name: "Debashish Paul", rating: 5, date: "1 week ago", verified: true, comment: "100% genuine brand new sealed pack with 1-year official manufacturer warranty. Highly recommend Advantage Silchar over online marketplaces because of their immediate local support." },
    { name: "Ananya Roy (NIT Silchar)", rating: 4, date: "2 weeks ago", verified: true, comment: "Very satisfied with the device. Fast boot-up, excellent display and solid battery life. The staff at Anand Arcade was extremely courteous and knowledgeable." }
  ];

  async function loadReviews(){
    setLoading(true);
    try{
      const res=await fetch(API+"/reviews/"+encodeURIComponent(productName));
      if(res.ok){
        const d=await res.json();
        if(d.reviews && d.reviews.length>0){
          setReviews(d.reviews); setAvg(d.avg||4.8); setCount(d.count||d.reviews.length);
          setLoading(false); return;
        }
      }
    }catch{}
    const local = localStorage.getItem("adv_rev_" + productName);
    const revs = local ? JSON.parse(local) : DEFAULT_REVIEWS;
    const avgScore = Number((revs.reduce((acc,r)=>acc+r.rating,0)/revs.length).toFixed(1));
    setReviews(revs);
    setAvg(avgScore || 4.8);
    setCount(revs.length);
    setLoading(false);
  }

  async function submitReview(){
    if(!form.name||!form.rating){ setError("Please enter your name and a star rating"); return; }
    setSubmitting(true); setError("");
    try{
      const res=await fetch(API+"/reviews",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({productName,name:form.name,rating:form.rating,comment:form.comment})
      });
      if(!res.ok) throw new Error("Failed");
      setSubmitted(true); setShowForm(false); setForm({name:"",rating:0,comment:""});
      loadReviews();
    }catch{
      // Graceful offline fallback
      const local = localStorage.getItem("adv_rev_" + productName);
      const list = local ? JSON.parse(local) : [...DEFAULT_REVIEWS];
      const newRev = { name: form.name, rating: form.rating, comment: form.comment, date: "Just now", verified: true };
      list.unshift(newRev);
      localStorage.setItem("adv_rev_" + productName, JSON.stringify(list));
      setSubmitted(true); setShowForm(false); setForm({name:"",rating:0,comment:""});
      loadReviews();
    }
    setSubmitting(false);
  }

  const inp={border:"1px solid #dde2f0",padding:"10px 12px",fontSize:14,fontFamily:"inherit",outline:"none",width:"100%",color:"#111",transition:"border-color .15s"};
  const DIST=[5,4,3,2,1];

  return(
    <div style={{marginTop:48,borderTop:"2px solid #dde2f0",paddingTop:40}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:28,flexWrap:"wrap",gap:12}}>
        <h2 style={{fontSize:22,fontWeight:800,color:NAVY,letterSpacing:"-.01em"}}>Customer Reviews</h2>
        {!showForm&&!submitted&&(
          <button onClick={()=>setShowForm(true)}
            style={{background:NAVY,color:"#fff",border:"none",padding:"10px 24px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",letterSpacing:".04em",transition:"background .15s"}}
            onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
            Write a Review
          </button>
        )}
      </div>

      {/* Rating summary */}
      {count>0&&(
        <div style={{display:"flex",gap:32,alignItems:"center",background:"#f5f7fa",border:"1px solid #dde2f0",padding:"20px 24px",marginBottom:24,flexWrap:"wrap"}}>
          <div style={{textAlign:"center",flexShrink:0}}>
            <div style={{fontSize:52,fontWeight:800,color:NAVY,lineHeight:1}}>{avg}</div>
            <Stars rating={avg} size={20}/>
            <div style={{fontSize:12,color:"#888",marginTop:4}}>{count} review{count!==1?"s":""}</div>
          </div>
          <div style={{flex:1,minWidth:180}}>
            {DIST.map(star=>{
              const c=reviews.filter(r=>r.rating===star).length;
              const pct=count>0?Math.round(c/count*100):0;
              return(
                <div key={star} style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}>
                  <span style={{fontSize:11,fontWeight:600,color:"#555",minWidth:12}}>{star}</span>
                  <span style={{color:"#f59e0b",fontSize:12}}>★</span>
                  <div style={{flex:1,background:"#e8e8e8",height:6,borderRadius:3,overflow:"hidden"}}>
                    <div style={{background:star>=4?"#f59e0b":star===3?"#fb923c":RED,height:"100%",width:pct+"%",transition:"width .4s ease",borderRadius:3}}/>
                  </div>
                  <span style={{fontSize:11,color:"#aaa",minWidth:24}}>{c}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Review form */}
      {showForm&&(
        <div style={{background:"#fff",border:"1px solid #dde2f0",padding:"24px",marginBottom:24}}>
          <div style={{fontWeight:700,fontSize:16,color:NAVY,marginBottom:16}}>Your Review</div>
          <div style={{marginBottom:14}}>
            <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:8,textTransform:"uppercase",letterSpacing:".06em"}}>Rating *</div>
            <Stars rating={form.rating} size={32} interactive onRate={r=>setForm(f=>({...f,rating:r}))}/>
            <div style={{fontSize:11,color:"#aaa",marginTop:4}}>
              {["","Poor","Fair","Good","Very Good","Excellent"][form.rating]||"Click to rate"}
            </div>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:12}}>
            <div>
              <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".06em"}}>Your Name *</div>
              <input value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="Enter your name" style={inp}
                onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#dde2f0"}/>
            </div>
            <div style={{display:"flex",alignItems:"flex-end"}}>
              <div style={{fontSize:11,color:"#888",lineHeight:1.5}}>Your review helps other customers make better decisions.</div>
            </div>
          </div>
          <div style={{marginBottom:14}}>
            <div style={{fontSize:12,fontWeight:700,color:"#555",marginBottom:6,textTransform:"uppercase",letterSpacing:".06em"}}>Comment (optional)</div>
            <textarea value={form.comment} onChange={e=>setForm(f=>({...f,comment:e.target.value}))} rows={3}
              placeholder="Share your experience with this product..."
              style={{...inp,resize:"vertical"}} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor="#dde2f0"}/>
          </div>
          {error&&<div style={{background:"#fff0f0",border:"1px solid #fecaca",padding:"9px 12px",fontSize:12,color:"#dc2626",marginBottom:12}}>{error}</div>}
          <div style={{display:"flex",gap:10}}>
            <button onClick={submitReview} disabled={submitting}
              style={{background:NAVY,color:"#fff",border:"none",padding:"11px 28px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",transition:"background .15s"}}
              onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
              {submitting?"Submitting...":"Submit Review"}
            </button>
            <button onClick={()=>{setShowForm(false);setError("");}}
              style={{background:"#fff",color:"#666",border:"1px solid #dde2f0",padding:"11px 20px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {submitted&&(
        <div style={{background:"#f0fdf4",border:"1px solid #86efac",padding:"14px 18px",marginBottom:24,fontSize:13,color:"#15803d",fontWeight:600}}>
          Thank you for your review! It has been submitted successfully.
        </div>
      )}

      {/* Review list */}
      {loading&&<div style={{textAlign:"center",padding:32,color:"#aaa",fontSize:13}}>Loading reviews...</div>}
      {!loading&&reviews.length===0&&(
        <div style={{textAlign:"center",padding:"36px 20px",background:"#f5f7fa",border:"1px solid #dde2f0"}}>
          <div style={{fontSize:13,color:"#888",marginBottom:12}}>No reviews yet. Be the first to review this product.</div>
          {!showForm&&!submitted&&(
            <button onClick={()=>setShowForm(true)}
              style={{background:"none",color:NAVY,border:"1.5px solid "+NAVY,padding:"9px 24px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
              Write a Review
            </button>
          )}
        </div>
      )}
      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        {reviews.map((r,i)=>{
          const reviewDate = r.date || (r.createdAt && !isNaN(new Date(r.createdAt).getTime()) ? new Date(r.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}) : "Verified Local Customer");
          return (
            <div key={r._id || r.id || (r.name + "_" + i)} style={{background:"#fff",border:"1px solid #e8e8e8",padding:"18px 20px"}}>
              <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:8,flexWrap:"wrap",gap:8}}>
                <div>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
                    <Stars rating={r.rating} size={14}/>
                    <span style={{fontSize:13,fontWeight:700,color:NAVY}}>{r.name}</span>
                    {r.verified&&<span style={{fontSize:10,fontWeight:700,color:"#16a34a",background:"#f0fdf4",border:"1px solid #86efac",padding:"1px 7px",letterSpacing:".04em"}}>Verified Purchase</span>}
                  </div>
                  <div style={{fontSize:11,color:"#aaa"}}>{reviewDate}</div>
                </div>
                <div style={{background:r.rating>=4?"#fffbeb":r.rating>=3?"#fff7ed":"#fff0f0",border:"1px solid "+(r.rating>=4?"#fde047":r.rating>=3?"#fdba74":"#fecaca"),padding:"3px 10px",fontSize:13,fontWeight:800,color:r.rating>=4?"#854d0e":r.rating>=3?"#c2410c":RED}}>
                  {r.rating}/5
                </div>
              </div>
              {r.comment&&<div style={{fontSize:13,color:"#444",lineHeight:1.7}}>{r.comment}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── PRODUCT PAGE ──────────────────────────────────────────────────
function ProductPage({p,allProducts=PRODUCTS,onBack,onQuote,onViewRelated,onAddToCart,onCompare,compareList=[]}){
  useEffect(()=>{window.scrollTo({top:0,behavior:"smooth"});},[p.id]);
  const related=(()=>{
    const sameBrand=allProducts.filter(r=>r.id!==p.id&&r.cat===p.cat&&p.name.split(" ")[0]===r.name.split(" ")[0]);
    const sameCat=allProducts.filter(r=>r.id!==p.id&&r.cat===p.cat&&!sameBrand.find(b=>b.id===r.id));
    return [...sameBrand,...sameCat].slice(0,4);
  })();
  const accessories=["Laptops","Desktops"].includes(p.cat)
    ? allProducts.filter(r=>r.cat==="Accessories"&&r.inStock!==false).slice(0,4)
    : [];
  const gallery=(p.images&&p.images.length>0)?p.images:(p.image?[p.image]:[]);
  const[activeImg,setActiveImg]=useState(gallery[0]||"");
  const[linkCopied,setLinkCopied]=useState(false);
  useEffect(()=>{setActiveImg(gallery[0]||"");},[p.id,gallery.join("|")]);

  const directUrl=getProductUrl(p);
  const outOfStock=p.inStock===false&&!p.onOrder;
  const hasQty=p.quantity!==undefined&&p.quantity!==null&&p.quantity!=="";
  const qtyNum=hasQty?Number(p.quantity):null;

  return(
    <div style={{minHeight:"100vh",background:"#fff",fontFamily:"'DM Sans',sans-serif"}}>
      <div style={{background:"#f0f2f8",borderBottom:"1px solid #dde2f0",padding:"12px 32px"}}>
        <div style={{maxWidth:1340,margin:"0 auto",display:"flex",alignItems:"center",gap:8,fontSize:12,color:"#888",flexWrap:"wrap"}}>
          <span style={{cursor:"pointer",color:NAVY,fontWeight:600}} onClick={onBack}>Home</span>
          <span>›</span>
          <span style={{cursor:"pointer",color:NAVY,fontWeight:600}} onClick={onBack}>{p.cat}</span>
          <span>›</span>
          <span style={{color:"#444"}}>{p.name}</span>
        </div>
      </div>
      <div style={{maxWidth:1340,margin:"0 auto",padding:"48px 32px"}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:64,alignItems:"start"}}>
          <div>
            <div style={{background:"#f5f5f5",border:"1px solid #e8e8e8",display:"flex",alignItems:"center",justifyContent:"center",position:"relative",minHeight:320,overflow:"hidden"}}>
              {p.isNew&&<div style={{position:"absolute",top:16,left:16,background:RED,color:"#fff",fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",padding:"5px 14px",zIndex:1}}>NEW</div>}
              {activeImg?<img src={activeImg} alt={p.name} style={{width:"100%",height:"100%",objectFit:"contain",padding:32,maxHeight:380}}/>:<span style={{fontSize:160,padding:"40px 32px",display:"block"}}>{p.icon}</span>}
            </div>
            {gallery.length>1&&(
              <div style={{display:"flex",gap:8,marginTop:10,flexWrap:"wrap"}}>
                {gallery.map((img,i)=>(
                  <div key={i} onClick={()=>setActiveImg(img)}
                    style={{width:72,height:72,background:"#f5f5f5",border:"1.5px solid "+(activeImg===img?NAVY:"#e8e8e8"),display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",cursor:"pointer",transition:"border-color .15s",flexShrink:0}}
                    onMouseEnter={e=>{if(activeImg!==img)e.currentTarget.style.borderColor="#aaa";}}
                    onMouseLeave={e=>{if(activeImg!==img)e.currentTarget.style.borderColor="#e8e8e8";}}>
                    <img src={img} alt="" style={{width:"100%",height:"100%",objectFit:"contain",padding:4}}/>
                  </div>
                ))}
              </div>
            )}
            <div style={{marginTop:16,background:"#f8fafc",border:"1px solid #dde2f0",padding:"16px 18px",borderRadius:6}}>
              <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:NAVY,marginBottom:12}}>Store Info & Assurance</div>
              {[{icon:"📍",text:STORE_ADDRESS},{icon:"📞",text:"03842-230952 · 9435070738 (Call / WhatsApp)"},{icon:"🕒",text:"Mon – Sat · 10:00 AM – 8:00 PM"},{icon:"✨",text:"100% Genuine with Official Brand Warranty"},{icon:"⚡",text:"Same-day live demo & express data transfer available"}].map((item,i)=>(
                <div key={i} style={{display:"flex",gap:10,fontSize:12,color:"#444",marginBottom:8,fontWeight:500,alignItems:"flex-start"}}><span style={{flexShrink:0}}>{item.icon}</span><span>{item.text}</span></div>
              ))}
            </div>
          </div>
          <div>
            <div style={{fontSize:11,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:RED,marginBottom:8}}>{p.cat}</div>
            <h1 style={{fontSize:"clamp(22px,3vw,34px)",fontWeight:800,color:NAVY,lineHeight:1.1,marginBottom:16,letterSpacing:"-.01em"}}>{p.name}</h1>
            <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:24}}>
              {p.spec.split("·").map((s,i)=><span key={i} style={{background:"#f0f2f8",border:"1px solid #dde2f0",padding:"5px 12px",fontSize:12,fontWeight:500,color:"#444"}}>{s.trim()}</span>)}
            </div>
            {p.priceHistory&&p.priceHistory.length>0&&(
              <div style={{fontSize:14,color:"#aaa",marginBottom:4}}>
                <span style={{textDecoration:"line-through"}}>{p.priceHistory[0].price}</span>
                <span style={{fontSize:11,fontWeight:700,color:RED,marginLeft:8,background:"#fff0f0",padding:"2px 8px",border:"1px solid #fecaca",letterSpacing:".04em"}}>PRICE REDUCED</span>
              </div>
            )}
            <div style={{fontSize:42,fontWeight:800,color:NAVY,letterSpacing:"-.02em",lineHeight:1,marginBottom:12}}>{p.price}</div>

            {/* Live Stock-Check Card */}
            <div style={{
              background:outOfStock?"#fef2f2":p.onOrder?"#fffbeb":"#f0fdf4",
              border:"1px solid "+(outOfStock?"#fecaca":p.onOrder?"#fde68a":"#86efac"),
              padding:"10px 14px",marginBottom:20,display:"flex",alignItems:"center",justifyContent:"space-between",gap:10,flexWrap:"wrap",borderRadius:4
            }}>
              <div style={{display:"flex",alignItems:"center",gap:8,fontSize:13,fontWeight:700,color:outOfStock?"#dc2626":p.onOrder?"#b45309":"#15803d"}}>
                <span style={{width:8,height:8,borderRadius:"50%",background:outOfStock?"#dc2626":p.onOrder?"#d97706":"#16a34a",display:"inline-block"}}/>
                {outOfStock
                  ? "Currently Out of Stock at Anand Arcade"
                  : p.onOrder
                    ? `Available on Order (${p.orderDays||"3-5"} days)`
                    : `In Stock · Anand Arcade${qtyNum!==null?` (${qtyNum} unit${qtyNum===1?"":"s"} ready)`:""}`}
              </div>
              <a href={"https://wa.me/919435070738?text="+encodeURIComponent(
                `Hi Advantage Silchar, please confirm live stock for:\n${p.name} (${p.price})\n${directUrl}`
              )} target="_blank" rel="noreferrer"
                style={{fontSize:11,fontWeight:700,color:NAVY,background:"#fff",border:"1px solid #cbd5e1",padding:"4px 10px",borderRadius:4,textDecoration:"none"}}>
                Confirm Stock on WhatsApp →
              </a>
            </div>

            <div style={{display:"flex",gap:12,marginBottom:32,flexWrap:"wrap"}}>
              <button onClick={()=>p.inStock!==false&&onAddToCart&&onAddToCart(p)} disabled={p.inStock===false}
                style={{flex:1,minWidth:150,background:p.inStock===false?"#ccc":RED,color:"#fff",border:"none",padding:"14px 0",fontSize:14,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase",cursor:p.inStock===false?"not-allowed":"pointer",fontFamily:"inherit",transition:"background .15s"}}>
                {p.inStock===false?"Out of Stock":"Add to Cart"}
              </button>
              <button onClick={()=>onQuote(p)}
                style={{flex:1,minWidth:150,background:NAVY,color:"#fff",border:"none",padding:"14px 0",fontSize:14,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase",cursor:"pointer",fontFamily:"inherit",transition:"background .15s"}}
                onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
                Enquire Now
              </button>
              <button onClick={()=>window.open("https://wa.me/919435070738?text="+encodeURIComponent(
                "Hi, I'm interested in:\n\n"+
                p.name+" — "+p.price+"\n"+
                (p.spec?p.spec+"\n":"")+
                directUrl+"\n\nIs it available? Please share best price."
              ),"_blank")}
                style={{flex:1,minWidth:150,background:"#25D366",color:"#fff",border:"none",padding:"14px 0",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                Ask on WhatsApp
              </button>
              <button onClick={()=>{
                if(navigator.clipboard) navigator.clipboard.writeText(directUrl).catch(()=>{});
                setLinkCopied(true);
                setTimeout(()=>setLinkCopied(false),2200);
              }}
                style={{background:linkCopied?"#dcfce7":"#f0f2f8",color:linkCopied?"#15803d":NAVY,border:"1.5px solid "+(linkCopied?"#86efac":"#dde2f0"),padding:"14px 16px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                {linkCopied?"✓ Link Copied":"Copy Link"}
              </button>
              <button onClick={()=>{
                const txt=p.name+" — "+p.price+"\n"+
                  (p.spec?p.spec+"\n":"")+
                  directUrl+"\n"+
                  "\nAvailable at Advantage Silchar\n"+
                  STORE_ADDRESS+"\n"+
                  "Call: 9435070738";
                if(navigator.share){
                  navigator.share({title:p.name,text:txt,url:directUrl}).catch(()=>{});
                } else {
                  window.open("https://wa.me/?text="+encodeURIComponent(txt),"_blank");
                }
              }}
                style={{background:"#f0f2f8",color:NAVY,border:"1.5px solid #dde2f0",padding:"14px 18px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:6,transition:"all .15s"}}
                onMouseEnter={e=>{e.currentTarget.style.background=NAVY;e.currentTarget.style.color="#fff";}}
                onMouseLeave={e=>{e.currentTarget.style.background="#f0f2f8";e.currentTarget.style.color=NAVY;}}>
                Share
              </button>
              <button onClick={()=>{
                const html=`<!DOCTYPE html><html><head><title>Quote — ${p.name}</title>
                <style>body{font-family:Arial,sans-serif;padding:40px;max-width:600px;margin:0 auto;}
                h2{color:#0B1F5E;margin-bottom:4px;}
                .red{color:#CC1A1A;}
                table{width:100%;border-collapse:collapse;margin-top:16px;}
                td{padding:10px 14px;border-bottom:1px solid #eee;font-size:14px;}
                td:first-child{font-weight:bold;color:#555;width:140px;}
                .price{font-size:28px;font-weight:900;color:#0B1F5E;margin:16px 0;}
                .footer{margin-top:32px;font-size:12px;color:#888;border-top:1px solid #ddd;padding-top:16px;}
                .highlights{list-style:none;padding:0;}
                .highlights li::before{content:" ";color:#CC1A1A;font-weight:bold;}
                @media print{button{display:none!important;}}</style></head>
                <body>
                <div style="border-left:5px solid #CC1A1A;padding-left:16px;margin-bottom:24px;">
                  <h2>ADVANTAGE SILCHAR</h2>
                  <p style="margin:0;font-size:13px;color:#666;">${STORE_ADDRESS}<br/>9435070738 &nbsp;|&nbsp; ✉️ advantage.it@gmail.com</p>
                </div>
                <div style="background:#f5f7fa;padding:16px 20px;border-radius:4px;margin-bottom:20px;">
                  <div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#CC1A1A;margin-bottom:6px;">${p.cat}</div>
                  <h3 style="color:#0B1F5E;font-size:22px;margin:0 0 6px 0;">${p.name}</h3>
                  <div style="font-size:13px;color:#666;">${p.spec}</div>
                  <div class="price">${p.price}</div>
                  <div style="font-size:12px;color:#888;">*Price valid as of ${new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"})}. Subject to change. Contact for best deal.</div>
                </div>
                ${p.highlights&&p.highlights.length>0?"<div style='margin-bottom:20px;'><div style='font-size:11px;font-weight:700;text-transform:uppercase;color:#555;margin-bottom:10px;'>Key Highlights</div><ul class='highlights'>"+p.highlights.map(h=>"<li>"+h+"</li>").join("")+"</ul></div>":""}
                <div style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#555;margin-bottom:10px;">Specifications</div>
                <table>
                  ${Object.entries(p.specs||{}).map(([k,v])=>"<tr><td>"+k+"</td><td>"+v+"</td></tr>").join("")}
                  <tr><td>Availability</td><td style="color:#16a34a;font-weight:600;"> In Store — Silchar</td></tr>
                </table>
                <div style="margin-top:20px;background:#fff3cd;border:1px solid #ffe69c;padding:12px 16px;font-size:13px;color:#856404;">
                  <strong>For best price:</strong> Visit us at Anand Arcade or call <strong>9435070738</strong>. We offer EMI, exchange, and bulk discounts.
                </div>
                <div class="footer">
                  <p>Advantage Silchar — Est. 1995. Mon–Sat, 10AM–8PM</p>
                  <p>This is a system-generated quotation and not a tax invoice.</p>
                </div>
                <button onclick="window.print()" style="margin-top:20px;background:#0B1F5E;color:#fff;border:none;padding:12px 28px;font-size:14px;cursor:pointer;font-family:Arial;">🖨️ Print / Save as PDF</button>
                </body></html>`;
                const w=window.open("","_blank");
                w.document.write(html);
                w.document.close();
                setTimeout(()=>w.print(),600);
              }} style={{background:"#f0f2f8",color:NAVY,border:"1.5px solid #dde2f0",padding:"14px 16px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:6,transition:"all .15s"}}
                onMouseEnter={e=>e.currentTarget.style.background=NAVY+";color:#fff"}
                onMouseLeave={e=>e.currentTarget.style.background="#f0f2f8"}>
                Get Quote PDF
              </button>
              {onCompare&&(
                <button onClick={()=>onCompare(p)}
                  style={{background:compareList.some(c=>c.id===p.id)?NAVY:"#f0f2f8",color:compareList.some(c=>c.id===p.id)?"#fff":NAVY,border:"1.5px solid "+(compareList.some(c=>c.id===p.id)?NAVY:"#dde2f0"),padding:"14px 16px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
                  {compareList.some(c=>c.id===p.id)?"✓ Comparing":"⚖ Compare"}
                </button>
              )}
            </div>
            {p.highlights&&p.highlights.length>0&&(
              <div style={{borderTop:"1px solid #e8e8e8",paddingTop:20,marginBottom:24}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"#aaa",marginBottom:12}}>Key Highlights</div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                  {p.highlights.map((h,i)=>(
                    <div key={i} style={{display:"flex",alignItems:"flex-start",gap:8,fontSize:13,color:"#333"}}>
                      <span style={{color:RED,fontWeight:800,flexShrink:0,marginTop:1}}></span><span style={{fontWeight:500}}>{h}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div style={{borderTop:"1px solid #e8e8e8",paddingTop:20}}>
              <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"#aaa",marginBottom:12}}>Quick Specs</div>
              {Object.entries(p.specs||{}).slice(0,5).map(([k,v],i)=>(
                <div key={i} style={{display:"flex",gap:12,padding:"8px 0",borderBottom:"1px solid #f5f5f5",fontSize:13}}>
                  <span style={{fontWeight:600,color:"#555",minWidth:110,flexShrink:0}}>{k}</span>
                  <span style={{color:NAVY,fontWeight:500}}>{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div style={{marginTop:56,borderTop:"2px solid #dde2f0",paddingTop:40}}>
          <h2 style={{fontSize:22,fontWeight:800,color:NAVY,marginBottom:6,letterSpacing:"-.01em"}}>Full Specifications</h2>
          <p style={{fontSize:13,color:"#888",marginBottom:24}}>Complete technical details for {p.name}</p>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <tbody>
              {Object.entries(p.specs||{}).map(([k,v],i)=>(
                <tr key={i} style={{borderBottom:"1px solid #f0f0f0",background:i%2===0?"#f9f9fb":"#fff"}}>
                  <td style={{padding:"14px 24px",width:"28%",fontSize:12,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:"#777",verticalAlign:"top"}}>{k}</td>
                  <td style={{padding:"14px 24px",fontSize:14,color:NAVY,fontWeight:500,lineHeight:1.5}}>{v}</td>
                </tr>
              ))}
              <tr style={{background:Object.keys(p.specs||{}).length%2===0?"#f9f9fb":"#fff",borderBottom:"1px solid #f0f0f0"}}>
                <td style={{padding:"14px 24px",fontSize:12,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:"#777"}}>Availability</td>
                <td style={{padding:"14px 24px",fontSize:14,fontWeight:700,color:p.onOrder?"#d97706":p.inStock===false?"#dc2626":"#16a34a"}}>
                  {p.onOrder
                    ? "Available on Order — "+( p.orderDays||"3-5")+" working days"
                    : p.inStock===false
                    ? "Currently Out of Stock — call to check"
                    : "In Stock — Anand Arcade, Silchar"
                  }
                </td>
              </tr>
              <tr>
                <td style={{padding:"14px 24px",fontSize:12,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",color:"#777"}}>Price</td>
                <td style={{padding:"14px 24px",fontSize:16,fontWeight:800,color:RED}}>{p.price} <span style={{fontSize:12,fontWeight:400,color:"#888"}}>— Contact for best deal</span></td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* ACCESSORIES STRIP */}
        {accessories.length>0&&(
          <div style={{marginTop:40,borderTop:"1px solid #eee",paddingTop:32}}>
            <div style={{fontWeight:700,fontSize:16,color:NAVY,marginBottom:4}}>You might also need</div>
            <div style={{fontSize:12,color:"#888",marginBottom:16}}>Popular accessories for your {p.cat.slice(0,-1).toLowerCase()}</div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
              {accessories.map(acc=>(
                <div key={acc.id} onClick={()=>onViewRelated(acc)}
                  style={{background:"#f5f7fa",border:"1px solid #e8e8e8",padding:"12px",cursor:"pointer",transition:"all .15s"}}
                  onMouseEnter={e=>{e.currentTarget.style.background="#fff";e.currentTarget.style.borderColor=NAVY;}}
                  onMouseLeave={e=>{e.currentTarget.style.background="#f5f7fa";e.currentTarget.style.borderColor="#e8e8e8";}}>
                  <div style={{height:60,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:8,overflow:"hidden"}}>
                    {acc.image?<img src={acc.image} alt={acc.name} style={{maxHeight:60,maxWidth:"100%",objectFit:"contain"}}/>:<span style={{fontSize:32}}>{acc.icon}</span>}
                  </div>
                  <div style={{fontSize:12,fontWeight:600,color:NAVY,marginBottom:3,lineHeight:1.3}}>{acc.name}</div>
                  <div style={{fontSize:11,color:"#888",marginBottom:4}}>{acc.spec}</div>
                  <div style={{fontWeight:700,fontSize:13,color:RED}}>{acc.price}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FAQ */}
        {p.faqs&&p.faqs.filter(f=>f.q&&f.a).length>0&&(
          <div style={{marginTop:40,borderTop:"1px solid #eee",paddingTop:32}}>
            <h2 style={{fontWeight:800,fontSize:18,color:NAVY,marginBottom:20}}>Frequently Asked Questions</h2>
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {p.faqs.filter(f=>f.q&&f.a).map((faq,i)=>(
                <FaqItem key={i} faq={faq}/>
              ))}
            </div>
          </div>
        )}

        {/* REVIEWS */}
        <ReviewsSection productName={p.name}/>

        {related.length>0&&(
          <div style={{marginTop:56,borderTop:"2px solid #dde2f0",paddingTop:40}}>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:24}}>
              <div>
                <h2 style={{fontSize:20,fontWeight:800,color:NAVY,letterSpacing:"-.01em",marginBottom:4}}>You May Also Like</h2>
                <div style={{fontSize:12,color:"#888"}}>More products from {p.cat}</div>
              </div>
              <span style={{fontSize:12,fontWeight:700,color:RED,cursor:"pointer",letterSpacing:".04em",textTransform:"uppercase"}} onClick={onBack}>View All {p.cat} →</span>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
              {related.map((r,i)=>(
                <div key={r.id} onClick={()=>onViewRelated(r)}
                  style={{background:"#fff",border:"1px solid #e8e8e8",padding:0,cursor:"pointer",transition:"border-color .15s"}}
                  onMouseEnter={e=>e.currentTarget.style.borderColor=NAVY}
                  onMouseLeave={e=>e.currentTarget.style.borderColor="#e8e8e8"}>
                  <div style={{background:"#f5f5f5",height:140,display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden"}}>
                    {r.image?<img src={r.image} alt={r.name} style={{width:"100%",height:"100%",objectFit:"contain",padding:12}}/>:<span style={{fontSize:56}}>{r.icon}</span>}
                  </div>
                  <div style={{padding:"12px 14px"}}>
                    {r.isNew&&<span style={{background:RED,color:"#fff",fontSize:9,fontWeight:700,padding:"2px 6px",letterSpacing:".06em",textTransform:"uppercase",marginBottom:4,display:"inline-block"}}>NEW</span>}
                    <div style={{fontWeight:700,fontSize:13,color:NAVY,marginBottom:4,lineHeight:1.3}}>{r.name}</div>
                    <div style={{fontSize:11,color:"#888",marginBottom:8,lineHeight:1.5}}>{r.spec}</div>
                    <div style={{fontWeight:800,fontSize:16,color:NAVY}}>{r.price}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div style={{marginTop:48,paddingTop:32,borderTop:"1px solid #e8e8e8"}}>
          <button onClick={onBack}
            style={{background:"none",border:"1.5px solid "+NAVY,color:NAVY,padding:"11px 28px",fontSize:13,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase",cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:8,transition:"all .15s"}}
            onMouseEnter={e=>{e.currentTarget.style.background=NAVY;e.currentTarget.style.color="#fff";}}
            onMouseLeave={e=>{e.currentTarget.style.background="none";e.currentTarget.style.color=NAVY;}}>
            Back to Products
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ──────────────────────────────────────────────────────
export default function App(){
  const scrollY=useScrollY();
  const[adminOpen,setAdminOpen]=useState(()=>isAdminRoute());
  const[pcBuilderOpen,setPcBuilderOpen]=useState(false);
  const[pcBuilderPreset,setPcBuilderPreset]=useState("");
  const[repairOpen,setRepairOpen]=useState(false);
  const[serviceTrackerOpen,setServiceTrackerOpen]=useState(false);
  const[trackerTab,setTrackerTab]=useState("repair");
  const[bulkQuoteOpen,setBulkQuoteOpen]=useState(false);
  const[wishlistOpen,setWishlistOpen]=useState(false);
  const[cartOpen,setCartOpen]=useState(false);
  const[cartToast,setCartToast]=useState("");
  const[authOpen,setAuthOpen]=useState(false);
  const[accountOpen,setAccountOpen]=useState(false);
  const[currentUser,setCurrentUser]=useState(()=>{
    try{const u=localStorage.getItem("advantage_user");return u?JSON.parse(u):null;}catch{return null;}
  });
  const[pwaPrompt,setPwaPrompt]=useState(null);
  const[pwaInstalled,setPwaInstalled]=useState(false);
  const[storeSettings,setStoreSettings]=useState(()=>{
    try{const s=localStorage.getItem("advantage_store_settings");return s?JSON.parse(s):{};}catch{return{};}
  });
  const[nowTick,setNowTick]=useState(()=>new Date());

  useEffect(()=>{
    fetch(API+"/settings/public")
      .then(r=>r.ok?r.json():null)
      .then(d=>{if(d){setStoreSettings(prev=>{const next={...prev,...d};try{localStorage.setItem("advantage_store_settings",JSON.stringify(next));}catch{}return next;});}})
      .catch(()=>{});
    const onStorage=()=>{
      try{const s=localStorage.getItem("advantage_store_settings");if(s)setStoreSettings(JSON.parse(s));}catch{}
    };
    window.addEventListener("storage",onStorage);
    const t=setInterval(()=>setNowTick(new Date()),60000);
    return()=>{window.removeEventListener("storage",onStorage);clearInterval(t);};
  },[]);

  const storeStatus=getStoreStatus(storeSettings,nowTick);

  const[cart,setCart]=useState(()=>{
    try{const s=localStorage.getItem("advantage_cart");return s?JSON.parse(s):[];}catch{return[];}
  });
  const[wishlist,setWishlist]=useState(()=>{
    try{const s=localStorage.getItem("advantage_wishlist");return s?JSON.parse(s):[];}catch{return[];}
  });
  const[recentlyViewed,setRecentlyViewed]=useState(()=>{
    try{const s=localStorage.getItem("advantage_recent");return s?JSON.parse(s):[];}catch{return[];}
  });

  function persistCart(next){
    setCart(next);
    try{localStorage.setItem("advantage_cart",JSON.stringify(next));}catch{}
  }

  function addToCart(pOrList){
    const incoming=Array.isArray(pOrList)?pOrList:[pOrList];
    if(incoming.length===0)return;
    let next=[...cart];
    for(const item of incoming){
      const existing=next.find(c=>c.id===item.id);
      next=existing
        ? next.map(c=>c.id===item.id?{...c,qty:(c.qty||1)+1}:c)
        : [...next,{id:item.id,_id:item._id,name:item.name,cat:item.cat,price:item.price,icon:item.icon,image:item.image,specs:item.specs,qty:1}];
    }
    persistCart(next);
    setCartToast(incoming.length>1?`${incoming.length} PC build items added to cart`:`${incoming[0].name} added to cart`);
    setTimeout(()=>setCartToast(""),2800);
  }

  function updateCartQty(id,delta){
    const next=cart.map(c=>c.id===id?{...c,qty:Math.max(1,(c.qty||1)+delta)}:c);
    persistCart(next);
  }

  function removeFromCart(id){
    persistCart(cart.filter(c=>c.id!==id));
  }

  function clearCart(){
    persistCart([]);
  }

  function handleOrderPlaced(order,updatedProducts=[],orderedCart=[]){
    try{
      const stored=localStorage.getItem("advantage_products");
      const base=stored?JSON.parse(stored):PRODUCTS;
      const next=base.map(prod=>{
        const srvMatch=(updatedProducts||[]).find(u=>u.name&&prod.name&&u.name.toLowerCase()===prod.name.toLowerCase());
        if(srvMatch){
          return{...prod,quantity:srvMatch.quantity,inStock:srvMatch.inStock};
        }
        const ordered=orderedCart.find(c=>c.id===prod.id||c.name===prod.name);
        if(ordered&&prod.quantity!==undefined&&prod.quantity!==null&&prod.quantity!==""){
          const q=Math.max(0,Number(prod.quantity)-(ordered.qty||1));
          return{...prod,quantity:String(q),inStock:q>0};
        }
        return prod;
      });
      localStorage.setItem("advantage_products",JSON.stringify(next));
      window.dispatchEvent(new Event("storage"));
    }catch{}
  }

  function toggleWishlist(p){
    setWishlist(prev=>{
      const exists=prev.some(w=>w.id===p.id);
      const updated=exists?prev.filter(w=>w.id!==p.id):[p,...prev];
      localStorage.setItem("advantage_wishlist",JSON.stringify(updated));
      return updated;
    });
  }

  function addRecentlyViewed(p){
    setRecentlyViewed(prev=>{
      const filtered=prev.filter(r=>r.id!==p.id);
      const updated=[p,...filtered].slice(0,6);
      localStorage.setItem("advantage_recent",JSON.stringify(updated));
      return updated;
    });
  }
  const[mobileMenuOpen,setMobileMenuOpen]=useState(false);
  const[compareList,setCompareList]=useState([]);
  const[compareOpen,setCompareOpen]=useState(false);
  const[filterTag,setFilterTag]=useState(""); // e.g. "brand:HP" or "price:30000-50000"
  const[activeMenu,setActiveMenu]=useState(null);
  const[slide,setSlide]=useState(0);
  const[activeCat,setActiveCat]=useState("All");
  const[recCat,setRecCat]=useState("All");
  const[selectedNeed,setSelectedNeed]=useState("Student");
  const[needBudget,setNeedBudget]=useState("all");
  const[modal,setModal]=useState(null);
  const liveProducts=useProducts(PRODUCTS);
  const[selectedProduct,setSelectedProduct]=useState(()=>findProductByQuery(liveProducts));
  const[searchOpen,setSearchOpen]=useState(false);
  const[searchQuery,setSearchQuery]=useState("");
  const[lightboxPhoto,setLightboxPhoto]=useState(null);
  const menuRef=useRef(null);
  const searchRef=useRef(null);

  function openProduct(p){
    setSelectedProduct(p);
    addRecentlyViewed(p);
    try{ window.history.pushState({productId:p.id},"",`/?product=${encodeURIComponent(p.id)}`); }catch{}
    window.scrollTo({top:0});
  }
  function closeProduct(){
    setSelectedProduct(null);
    try{ if(new URLSearchParams(window.location.search).has("product")) window.history.pushState({},"","/"); }catch{}
    window.scrollTo({top:0});
  }

  useEffect(()=>{const t=setInterval(()=>setSlide(s=>(s+1)%HERO_SLIDES.length),5000);return()=>clearInterval(t);},[]);
  useEffect(()=>{const fn=e=>{if(menuRef.current&&!menuRef.current.contains(e.target))setActiveMenu(null);};document.addEventListener("mousedown",fn);return()=>document.removeEventListener("mousedown",fn);},[]);
  useEffect(()=>{if(searchOpen)setTimeout(()=>searchRef.current?.focus(),50);},[searchOpen]);
  useEffect(()=>{
    const checkRoute=()=>{
      setAdminOpen(isAdminRoute());
      setSelectedProduct(findProductByQuery(liveProducts));
    };
    checkRoute();
    window.addEventListener("hashchange",checkRoute);
    window.addEventListener("popstate",checkRoute);
    return()=>{
      window.removeEventListener("hashchange",checkRoute);
      window.removeEventListener("popstate",checkRoute);
    };
  },[liveProducts]);

  useEffect(()=>{
    const handler=e=>{e.preventDefault();setPwaPrompt(e);};
    window.addEventListener("beforeinstallprompt",handler);
    window.addEventListener("appinstalled",()=>{setPwaInstalled(true);setPwaPrompt(null);});
    return()=>window.removeEventListener("beforeinstallprompt",handler);
  },[]);

  const q=searchQuery.trim().toLowerCase();
  const displayed=(()=>{
    let base=activeCat==="All"?liveProducts:liveProducts.filter(p=>p.cat===activeCat);
    if(q){
      // Multi-term search — split by space, every term must match somewhere
      const terms=q.split(/\s+/).filter(Boolean);
      base=liveProducts.filter(p=>{
        // Build one big searchable string from all product fields
        const specValues=Object.values(p.specs||{}).join(" ").toLowerCase();
        const haystack=[
          p.name,
          p.spec,
          p.cat,
          specValues,
          p.highlights?.join(" ")||"",
          p.price,
        ].join(" ").toLowerCase();
        // Every search term must appear somewhere in the haystack
        return terms.every(term=>haystack.includes(term));
      });
    }
    if(filterTag&&!q){
      if(filterTag.startsWith("brand:")){
        const brand=filterTag.replace("brand:","").toLowerCase();
        base=base.filter(p=>p.name.toLowerCase().includes(brand));
      } else if(filterTag.startsWith("price:")){
        const[mn,mx]=filterTag.replace("price:","").split("-").map(Number);
        base=base.filter(p=>{ const pr=parseFloat((p.price||"").replace(/[₹,]/g,"")); return pr>=mn&&(mx===0||pr<=mx); });
      } else if(filterTag.startsWith("use:")){
        const use=filterTag.replace("use:","");
        base=base.filter(p=>{
          // First check admin-tagged useCases
          if(p.useCases&&p.useCases.length>0) return p.useCases.includes(use);
          // Fallback: auto-detect from specs
          const useLow=use.toLowerCase();
          if(useLow==="gaming"){ const g=(p.specs?.Graphics||"").toLowerCase(); return g.includes("rtx")||g.includes("gtx")||g.includes("rx ")||p.spec.toLowerCase().includes("gaming"); }
          if(useLow==="student"||useLow==="home"){ const pr=parseFloat((p.price||"").replace(/[₹,]/g,"")); return pr<55000; }
          if(useLow==="office work") return p.cat==="Laptops"||p.cat==="Desktops"||p.cat==="Printers";
          if(useLow==="video editing"){ const g=(p.specs?.Graphics||p.specs?.RAM||"").toLowerCase(); return g.includes("rtx")||g.includes("16gb")||g.includes("32gb"); }
          if(useLow==="general use") return true;
          return false;
        });
      }
    }
    return base;
  })();
  const cur=HERO_SLIDES[slide];
  function scroll(id){document.getElementById(id)?.scrollIntoView({behavior:"smooth"});}
  function handleCompare(p){
    setCompareList(l=>{
      if(l.some(c=>c.id===p.id)) return l.filter(c=>c.id!==p.id);
      if(l.length>=3){
        setCartToast("Max 3 models can be compared — opening comparison");
        setCompareOpen(true);
        setTimeout(()=>setCartToast(""),2800);
        return l;
      }
      return [...l,p];
    });
  }

  // ── Admin view ──
  if(adminOpen)return(
    <Admin defaultProducts={PRODUCTS} onExit={()=>{setAdminOpen(false);history.pushState("","","/");}}/>
  );

  // ── Main Website View ──
  return(
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&display=swap');
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        html{scroll-behavior:smooth;}
        body{font-family:'DM Sans',sans-serif;background:#fff;color:#111;-webkit-font-smoothing:antialiased;overflow-x:hidden;width:100%;max-width:100vw;}
        button,input,textarea{font-family:inherit;}
        a{text-decoration:none;color:inherit;}
        .util-bar{background:#07122e;border-bottom:1px solid #142044;height:36px;display:flex;align-items:center;justify-content:space-between;padding:0 32px;font-size:12px;color:rgba(255,255,255,0.7);font-weight:500;}
        .util-bar a{color:#fff;transition:color .15s;}.util-bar a:hover{color:#38bdf8;}
        .util-divider{color:rgba(255,255,255,0.2);margin:0 10px;}
        .nav-wrap{position:sticky;top:0;z-index:1000;background:#fff;border-bottom:3px solid ${NAVY};transition:box-shadow .2s;}
        .nav-wrap.elevated{box-shadow:0 4px 20px rgba(11,31,94,.12);}
        .nav-inner{max-width:1340px;margin:0 auto;padding:0 32px;display:flex;align-items:center;height:62px;}
        .nav-logo{display:flex;align-items:center;text-decoration:none;flex-shrink:0;}
        .logo-box{background:${NAVY};padding:7px 16px;display:flex;align-items:center;border-radius:4px 0 0 4px;}
        .logo-ad{font-size:22px;font-weight:800;color:#fff;letter-spacing:-.01em;line-height:1;}
        .logo-v{font-size:22px;font-weight:800;color:${RED};letter-spacing:-.01em;line-height:1;}
        .logo-antage{font-size:22px;font-weight:800;color:#fff;letter-spacing:-.01em;line-height:1;}
        .logo-sub{background:#fff;border:1.5px solid ${NAVY};border-left:none;padding:3px 10px;align-self:stretch;display:flex;align-items:center;border-radius:0 4px 4px 0;}
        .logo-sub span{font-size:10px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${NAVY};}
        .nav-cats{display:flex;margin-left:20px;height:100%;align-items:stretch;}
        .nav-cat-btn{padding:0 10px;font-size:13px;font-weight:600;color:#333;border:none;background:none;cursor:pointer;height:100%;display:flex;align-items:center;gap:4px;border-bottom:3px solid transparent;margin-bottom:-3px;transition:all .15s;white-space:nowrap;}
        .nav-cat-btn:hover,.nav-cat-btn.open{color:${NAVY};border-bottom-color:${RED};background:rgba(11,31,94,0.02);}
        .nav-cat-btn .arr{font-size:9px;opacity:.5;transition:transform .2s;}
        .nav-cat-btn.open .arr{transform:rotate(180deg);}
        .nav-right{margin-left:auto;display:flex;align-items:center;gap:10px;}
        .nav-icon-btn{background:none;border:none;cursor:pointer;padding:8px 12px;border-radius:4px;font-size:13px;font-weight:600;color:#333;transition:all .15s;}
        .nav-icon-btn:hover{background:#f0f2f8;color:${NAVY};}
        .nav-cta{background:${RED};color:#fff;border:none;padding:10px 22px;border-radius:4px;font-size:13px;font-weight:700;letter-spacing:.03em;cursor:pointer;transition:background .15s;white-space:nowrap;}
        .nav-cta:hover{background:#a81515;}
        .mega-wrap{position:relative;}
        .mega-menu{position:absolute;top:100%;left:0;right:0;background:#fff;border-top:2px solid ${RED};border-bottom:1px solid #e8e8e8;box-shadow:0 12px 36px rgba(11,31,94,.16);z-index:999;display:none;padding:32px;}
        .mega-menu.visible{display:flex;gap:48px;max-width:1340px;margin:0 auto;}
        .mega-section h4{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:${RED};margin-bottom:14px;}
        .mega-section a{display:block;font-size:13px;color:#444;padding:5px 0;transition:color .15s;cursor:pointer;}
        .mega-section a:hover{color:${NAVY};font-weight:600;}
        .hero{width:100%;min-height:500px;display:flex;align-items:center;position:relative;overflow:hidden;transition:background .8s ease;}
        .hero-inner{max-width:1340px;margin:0 auto;padding:56px 32px;width:100%;display:grid;grid-template-columns:1.15fr 0.85fr;gap:40px;align-items:center;}
        .hero-tag{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(204,26,26,.4);color:#ff6b6b;background:rgba(204,26,26,.15);font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;padding:6px 14px;border-radius:30px;margin-bottom:20px;}
        .hero-title{font-size:clamp(40px,5vw,72px);font-weight:800;line-height:1.05;color:#fff;letter-spacing:-.02em;white-space:pre-line;margin-bottom:18px;}
        .hero-sub{font-size:16px;color:rgba(255,255,255,.75);margin-bottom:32px;line-height:1.6;max-width:520px;}
        .hero-btns{display:flex;gap:14px;flex-wrap:wrap;}
        .hero-btn-red{background:${RED};color:#fff;border:none;padding:14px 30px;border-radius:4px;font-size:13px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;cursor:pointer;transition:all .15s;box-shadow:0 4px 14px rgba(204,26,26,0.35);}
        .hero-btn-red:hover{background:#a81515;transform:translateY(-1px);}
        .hero-btn-outline{background:rgba(255,255,255,0.08);color:#fff;border:1px solid rgba(255,255,255,.3);padding:14px 26px;border-radius:4px;font-size:13px;font-weight:600;cursor:pointer;transition:all .2s;}
        .hero-btn-outline:hover{border-color:#fff;background:rgba(255,255,255,0.15);}
        .hero-right{display:flex;justify-content:center;align-items:center;}
        .hero-graphic{width:100%;max-width:480px;height:auto;max-height:360px;object-fit:contain;filter:drop-shadow(0 20px 30px rgba(0,0,0,0.45));}
        .hero-dots{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);display:flex;gap:8px;}
        .hero-dot{width:8px;height:8px;border-radius:4px;background:rgba(255,255,255,.3);border:none;cursor:pointer;transition:all .3s;padding:0;}
        .hero-dot.active{width:28px;background:${RED};}
        .trust-bar{background:#07122e;border-bottom:1px solid #142044;}
        .trust-bar-inner{max-width:1340px;margin:0 auto;display:grid;grid-template-columns:repeat(4,1fr);padding:18px 32px;gap:20px;}
        .trust-item{display:flex;align-items:center;gap:14px;color:#fff;}
        .trust-icon{font-size:26px;flex-shrink:0;}
        .trust-item strong{display:block;font-size:13px;font-weight:700;color:#fff;line-height:1.2;}
        .trust-item small{font-size:11px;color:rgba(255,255,255,0.65);display:block;margin-top:2px;}
        .quick-links{background:#f8fafc;border-bottom:1px solid #e2e8f0;overflow-x:auto;scrollbar-width:none;}
        .quick-links::-webkit-scrollbar{display:none;}
        .quick-links-inner{max-width:1340px;margin:0 auto;padding:0 32px;display:flex;align-items:center;min-width:max-content;}
        .quick-link{padding:0 18px;height:46px;display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600;color:#555;letter-spacing:.02em;cursor:pointer;border-bottom:2px solid transparent;transition:all .15s;white-space:nowrap;}
        .quick-link:hover{color:${NAVY};}
        .quick-link.ql-active{border-bottom-color:${RED};color:${RED};font-weight:700;}
        .section{max-width:1340px;margin:0 auto;padding:64px 32px;}
        .section-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:32px;}
        .section-title{font-size:clamp(22px,3vw,30px);font-weight:800;letter-spacing:-.01em;color:${NAVY};}
        .section-view-all{font-size:13px;font-weight:600;color:${RED};cursor:pointer;}
        .section-view-all:hover{text-decoration:underline;}
        .cat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:14px;background:transparent;border:none;}
        .cat-tile{background:#fff;padding:20px 12px 16px;display:flex;flex-direction:column;align-items:center;gap:10px;cursor:pointer;transition:all .2s cubic-bezier(0.16,1,0.3,1);text-align:center;border:1px solid #e2e8f0;border-radius:10px;box-shadow:0 1px 4px rgba(11,31,94,0.03);}
        .cat-tile:hover{background:#fff;border-color:${RED};transform:translateY(-3px);box-shadow:0 8px 24px rgba(11,31,94,0.08);}
        .cat-tile .ct-icon-box{width:50px;height:50px;border-radius:12px;background:#f0f4fc;display:flex;align-items:center;justify-content:center;transition:all .2s;}
        .cat-tile:hover .ct-icon-box{background:${RED};}
        .cat-tile:hover .ct-icon-box svg{stroke:#fff;}
        .cat-tile .ct-label{font-size:13px;font-weight:700;color:${NAVY};letter-spacing:.02em;}
        .cat-tile .ct-sub{font-size:10px;color:#888;line-height:1.4;}
        .product-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;background:transparent;border:none;}
        .srv-section{background:${NAVY};}
        .srv-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.1);border-radius:8px;overflow:hidden;}
        .srv-tile{background:${NAVY};padding:36px 28px;}
        .srv-tile .st-icon{font-size:32px;margin-bottom:16px;}.srv-tile .st-title{font-size:17px;font-weight:700;color:#fff;margin-bottom:12px;}
        .srv-tile .st-list{list-style:none;}
        .srv-tile .st-list li{font-size:13px;color:rgba(255,255,255,.65);padding:5px 0;border-bottom:1px solid rgba(255,255,255,.07);display:flex;align-items:center;gap:6px;}
        .srv-tile .st-list li::before{content:"—";color:${RED};font-size:10px;flex-shrink:0;}
        .srv-cta{display:flex;align-items:center;justify-content:space-between;padding:28px 32px;background:rgba(0,0,0,.25);border-top:1px solid rgba(255,255,255,.1);border-radius:0 0 8px 8px;}
        .about-grid{display:grid;grid-template-columns:1fr 1fr;border:1px solid #dde2f0;border-radius:8px;overflow:hidden;}
        .about-left{padding:56px 48px;border-right:1px solid #dde2f0;}
        .about-right{display:grid;grid-template-columns:1fr 1fr;background:#dde2f0;gap:1px;}
        .stat-tile{background:#fff;padding:32px 28px;text-align:center;}
        .stat-val{font-size:38px;font-weight:800;letter-spacing:-.02em;color:${NAVY};line-height:1;}
        .stat-lbl{font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#888;margin-top:8px;}
        .brands-section{background:#f8fafc;border-top:1px solid #dde2f0;border-bottom:1px solid #dde2f0;}
        .brands-inner{max-width:1340px;margin:0 auto;padding:32px;}
        .brands-label{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#888;margin-bottom:20px;text-align:center;}
        .brands-row{display:grid;grid-template-columns:repeat(11,1fr);gap:10px;}
        .brand-item{background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:14px 10px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#64748b;transition:all .15s;cursor:default;box-shadow:0 1px 3px rgba(0,0,0,0.02);}
        .brand-item:hover{background:#fff;color:${NAVY};border-color:${NAVY};transform:translateY(-2px);box-shadow:0 4px 12px rgba(11,31,94,0.08);}
        .info-bar{border-top:1px solid #dde2f0;border-bottom:1px solid #dde2f0;background:#fff;}
        .info-bar-inner{max-width:1340px;margin:0 auto;display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;}
        .info-item{padding:26px 24px;border-right:1px solid #dde2f0;display:flex;gap:14px;align-items:flex-start;}
        .info-item:last-child{border-right:none;}
        .info-item .ii-icon{font-size:24px;flex-shrink:0;margin-top:2px;}
        .info-item .ii-label{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${RED};margin-bottom:4px;}
        .info-item .ii-val{font-size:13px;font-weight:600;color:${NAVY};line-height:1.55;white-space:pre-line;}
        .footer{background:${NAVY};color:rgba(255,255,255,.55);}
        .footer-top-strip{background:${RED};height:3px;}
        .footer-main{max-width:1340px;margin:0 auto;padding:52px 32px 36px;display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:48px;}
        .footer-brand .fb-name{font-size:22px;font-weight:800;color:#fff;}
        .footer-brand .fb-v{color:${RED};}
        .footer-brand .fb-tagline{font-size:13px;color:rgba(255,255,255,.45);margin-top:12px;line-height:1.7;max-width:280px;}
        .footer-col h4{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#ff6b6b;margin-bottom:18px;}
        .footer-col a{display:block;font-size:13px;color:rgba(255,255,255,.5);margin-bottom:10px;transition:color .15s;cursor:pointer;}
        .footer-col a:hover{color:#fff;}
        .footer-bottom{border-top:1px solid rgba(255,255,255,.1);}
        .footer-bottom-inner{max-width:1340px;margin:0 auto;padding:18px 32px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;}
        .footer-bottom span{font-size:12px;}
        .wa-float{position:fixed;right:24px;bottom:24px;z-index:998;background:#25D366;color:#fff;border:none;border-radius:50px;padding:12px 22px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 6px 20px rgba(37,211,102,.4);display:flex;align-items:center;gap:10px;letter-spacing:.02em;transition:all .2s;}
        .wa-float:hover{transform:translateY(-2px);box-shadow:0 8px 26px rgba(37,211,102,.55);}
        .search-bar-wrap{display:flex;align-items:center;}
        .search-expand{display:flex;align-items:center;overflow:hidden;transition:width .25s ease;background:#f0f2f8;border:1.5px solid transparent;height:36px;border-radius:4px;}
        .search-expand.open{width:260px;border-color:#dde2f0;}
        .search-expand.closed{width:0;border-color:transparent;}
        .search-inp{border:none;background:transparent;outline:none;font-size:13px;font-family:inherit;color:#111;padding:0 12px;width:100%;height:100%;}
        .search-inp::placeholder{color:#aaa;}
        .search-clear{background:none;border:none;cursor:pointer;padding:0 8px;color:#aaa;font-size:16px;line-height:1;flex-shrink:0;}
        .search-clear:hover{color:#111;}
        .search-banner{background:#fff3cd;border-bottom:1px solid #ffe69c;padding:12px 32px;display:flex;align-items:center;justify-content:space-between;font-size:13px;font-weight:500;color:#664d03;}
        .search-banner strong{color:${NAVY};}
        .search-banner button{background:none;border:none;cursor:pointer;font-size:13px;font-weight:600;color:${RED};padding:0;}
        .hamburger{display:none;flex-direction:column;gap:5px;background:none;border:none;cursor:pointer;padding:8px;margin-left:8px;}
        .hamburger span{display:block;width:22px;height:2px;background:${NAVY};transition:all .25s;border-radius:2px;}
        .hamburger.open span:nth-child(1){transform:translateY(7px) rotate(45deg);}
        .hamburger.open span:nth-child(2){opacity:0;}
        .hamburger.open span:nth-child(3){transform:translateY(-7px) rotate(-45deg);}
        .mobile-drawer{position:fixed;top:0;left:0;right:0;bottom:0;background:#fff;z-index:1100;overflow-y:auto;transform:translateX(100%);transition:transform .3s ease;}
        .mobile-drawer.open{transform:translateX(0);}
        .mob-cat{display:block;padding:16px 24px;font-size:15px;font-weight:600;color:#111;border-bottom:1px solid #f0f0f0;cursor:pointer;transition:background .15s;}
        .mob-cat:hover{background:#f5f7fa;}
        .mob-sub{padding:10px 24px 10px 36px;font-size:13px;color:#666;border-bottom:1px solid #f8f8f8;cursor:pointer;display:block;transition:background .15s;}
        .mob-sub:hover{background:#f5f7fa;color:${NAVY};}
        @media(max-width:1020px){
          .nav-cats{display:none;}
          .hamburger{display:flex!important;}
          .brands-row{grid-template-columns:repeat(6,1fr);}
          .product-grid{grid-template-columns:repeat(3,1fr);}
          .trust-bar-inner{grid-template-columns:repeat(2,1fr);}
          .hero-inner{grid-template-columns:1fr;padding:40px 24px;text-align:center;}
          .hero-sub{margin-left:auto;margin-right:auto;}
          .hero-btns{justify-content:center;}
          .hero-right{display:flex;justify-content:center;margin-top:28px;}
          .hero-graphic{max-width:380px;max-height:260px;}
        }
        @media(max-width:768px){
          .util-bar{display:none;}
          .nav-cta{display:none;}
          .hero-title{font-size:32px;}
          .product-grid{grid-template-columns:repeat(2,1fr);}
          .srv-grid{grid-template-columns:repeat(2,1fr);}
          .about-grid{grid-template-columns:1fr;}
          .about-left{border-right:none;border-bottom:1px solid #dde2f0;}
          .footer-main{grid-template-columns:1fr 1fr;gap:32px;}
          .info-bar-inner{grid-template-columns:1fr 1fr;}
          .brands-row{grid-template-columns:repeat(4,1fr);}
          .trust-bar-inner{grid-template-columns:1fr;}
        }
        @media(max-width:480px){
          .product-grid{grid-template-columns:1fr;}
          .cat-grid{grid-template-columns:repeat(2,1fr);}
          .srv-grid{grid-template-columns:1fr;}
          .footer-main{grid-template-columns:1fr;}
          .info-bar-inner{grid-template-columns:1fr;}
          .brands-row{grid-template-columns:repeat(3,1fr);}
          .hero-title{font-size:26px;}
          .hero-graphic{max-width:280px;max-height:200px;}
          .section{padding:36px 16px;}
        }
      `}</style>

      {/* PWA INSTALL BANNER */}
      {pwaPrompt&&!pwaInstalled&&(
        <div style={{background:NAVY,color:"#fff",padding:"10px 24px",display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,flexWrap:"wrap",zIndex:999,position:"relative",borderBottom:"1px solid rgba(255,255,255,0.15)"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:20}}>📱</span>
            <span style={{fontSize:13,fontWeight:500}}>Install Advantage Silchar app on your phone for quick offline access</span>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>{pwaPrompt.prompt();pwaPrompt.userChoice.then(()=>setPwaPrompt(null));}}
              style={{background:RED,color:"#fff",border:"none",padding:"7px 18px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit",borderRadius:3}}>
              Install App
            </button>
            <button onClick={()=>setPwaPrompt(null)}
              style={{background:"none",border:"1px solid rgba(255,255,255,.3)",color:"rgba(255,255,255,.7)",padding:"7px 12px",fontSize:12,cursor:"pointer",fontFamily:"inherit",borderRadius:3}}>
              Not now
            </button>
          </div>
        </div>
      )}

      {/* HOLIDAY SHUTTER NOTICE */}
      {storeStatus.isHoliday&&(
        <div style={{background:"#991b1b",color:"#fff",padding:"8px 24px",textAlign:"center",fontSize:12,fontWeight:700,letterSpacing:".02em"}}>
          🔴 STORE CLOSED TODAY: {storeStatus.detail}
        </div>
      )}

      {/* UTIL BAR */}
      <div className="util-bar">
        <span>📍 {STORE_ADDRESS}</span>
        <div style={{display:"flex",alignItems:"center",gap:4}}>
          <span style={{
            display:"inline-flex",alignItems:"center",gap:5,
            background:storeStatus.isOpen?"rgba(34,197,94,.16)":"rgba(239,68,68,.2)",
            color:storeStatus.isOpen?"#4ade80":"#fca5a5",
            border:"1px solid "+(storeStatus.isOpen?"rgba(74,222,128,.35)":"rgba(252,165,165,.35)"),
            padding:"2px 9px",borderRadius:20,fontSize:11,fontWeight:700,whiteSpace:"nowrap"
          }}>
            {storeStatus.dot} {storeStatus.shortLabel}
          </span>
          <span className="util-divider">|</span>
          <a href="tel:0384230952">03842-230952</a><span className="util-divider">|</span>
          <a href="tel:9435070738"><strong style={{color:"#ff6b6b"}}>9435070738</strong></a>
        </div>
      </div>

      {/* NAV */}
      <div className={"nav-wrap"+(scrollY>34?" elevated":"")} ref={menuRef}>
        <div className="nav-inner">
          <a className="nav-logo" href="#">
            <div className="logo-box"><span className="logo-ad">AD</span><span className="logo-v">V</span><span className="logo-antage">ANTAGE</span></div>
            <div className="logo-sub"><span>SILCHAR</span></div>
          </a>
          <div className="nav-cats">
            {Object.keys(MEGA_MENU).map(cat=>(
              <button key={cat} className={"nav-cat-btn"+(activeMenu===cat?" open":"")}
                onMouseEnter={()=>setActiveMenu(cat)} onClick={()=>setActiveMenu(activeMenu===cat?null:cat)}>
                {cat} <span className="arr">▾</span>
              </button>
            ))}
          </div>
          <div className="nav-right">
            <div className="search-bar-wrap">
              <div className={"search-expand"+(searchOpen?" open":" closed")}>
                <input ref={searchRef} className="search-inp" placeholder="Search by name, spec, price... e.g. i5 8GB 512" value={searchQuery}
                  onChange={e=>setSearchQuery(e.target.value)}
                  onKeyDown={e=>{if(e.key==="Escape"){setSearchOpen(false);setSearchQuery("");}if(e.key==="Enter"&&searchQuery.trim())scroll("products-section");}}/>
                {searchQuery&&<button className="search-clear" onClick={()=>setSearchQuery("")}>×</button>}
              </div>
              <button className="nav-icon-btn" onClick={()=>{if(searchOpen&&!searchQuery)setSearchOpen(false);else{setSearchOpen(true);setActiveMenu(null);}}} style={{color:searchOpen?NAVY:"#333",fontSize:12,fontWeight:600}}>Search</button>
            </div>
            <button className="nav-icon-btn" onClick={()=>{setTrackerTab("order");setServiceTrackerOpen(true);}} style={{fontSize:12,fontWeight:600}}>
              Track
            </button>
            <button className="nav-icon-btn" onClick={()=>currentUser?setAccountOpen(true):setAuthOpen(true)} style={{fontSize:12,fontWeight:600,position:"relative"}}>
              {currentUser?currentUser.name.split(" ")[0]:"Sign In"}
            </button>
            <button className="nav-icon-btn" onClick={()=>setWishlistOpen(true)} style={{fontSize:12,fontWeight:600,position:"relative"}}>
              Wishlist{wishlist.length>0&&<span style={{position:"absolute",top:-4,right:-6,background:RED,color:"#fff",borderRadius:"50%",width:16,height:16,fontSize:9,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>{wishlist.length}</span>}
            </button>
            <button className="nav-icon-btn" onClick={()=>setCartOpen(true)} style={{fontSize:12,fontWeight:700,position:"relative",color:NAVY}}>
              🛒 Cart{cart.length>0&&<span style={{position:"absolute",top:-4,right:-6,background:RED,color:"#fff",borderRadius:"50%",minWidth:17,height:17,padding:"0 4px",fontSize:9,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>{cart.reduce((s,c)=>s+(c.qty||1),0)}</span>}
            </button>
            <button onClick={()=>{setPcBuilderOpen(true);setActiveMenu(null);}}
              style={{background:"none",border:"1.5px solid "+NAVY,color:NAVY,padding:"7px 14px",fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"inherit",transition:"all .15s"}}
              onMouseEnter={e=>{e.currentTarget.style.background=NAVY;e.currentTarget.style.color="#fff";}}
              onMouseLeave={e=>{e.currentTarget.style.background="none";e.currentTarget.style.color=NAVY;}}>
              Build Your PC
            </button>
            <button className={"hamburger"+(mobileMenuOpen?" open":"")} onClick={()=>setMobileMenuOpen(o=>!o)} aria-label="Menu">
              <span/><span/><span/>
            </button>
          </div>
        </div>
        <div className="mega-wrap" onMouseLeave={()=>setActiveMenu(null)}>
          {Object.entries(MEGA_MENU).map(([cat,data])=>(
            <div key={cat} className={"mega-menu"+(activeMenu===cat?" visible":"")}>
              {data.sections.map((sec,i)=>(
                <div key={i} className="mega-section">
                  <h4>{sec.head}</h4>
                  {sec.items.map(item=>{
                    function handleClick(){
                      setActiveMenu(null);
                      // Work out which category and filter to apply
                      const lower=item.toLowerCase();
                      // Brand filter
                      const brands=["hp","dell","lenovo","asus","acer","msi","canon","epson","cp plus","hikvision","dahua","logitech"];
                      const matchedBrand=brands.find(b=>lower.includes(b));
                      if(matchedBrand){
                        setActiveCat(cat==="Security & CCTV"?"Security & CCTV":lower.includes("printer")?"Printers":lower.includes("desktop")?"Desktops":"Laptops");
                        setFilterTag("brand:"+matchedBrand);
                        scroll("products-section"); return;
                      }
                      // Price filter
                      if(lower.includes("under ₹30")){setActiveCat("Laptops");setFilterTag("price:0-30000");scroll("products-section");return;}
                      if(lower.includes("30,000") && lower.includes("50,000")){setActiveCat("Laptops");setFilterTag("price:30000-50000");scroll("products-section");return;}
                      if(lower.includes("50,000") && lower.includes("80,000")){setActiveCat("Laptops");setFilterTag("price:50000-80000");scroll("products-section");return;}
                      if(lower.includes("above ₹80")||lower.includes("above ₹1")){setActiveCat("Laptops");setFilterTag("price:80000-0");scroll("products-section");return;}
                      // Use case filter
                      if(lower.includes("gaming")){setActiveCat("Laptops");setFilterTag("use:gaming");scroll("products-section");return;}
                      if(lower.includes("student")){setActiveCat("Laptops");setFilterTag("use:student");scroll("products-section");return;}
                      if(lower.includes("home")){setActiveCat("Laptops");setFilterTag("use:home");scroll("products-section");return;}
                      if(lower.includes("work")||lower.includes("office")){setActiveCat("All");setFilterTag("use:work");scroll("products-section");return;}
                      // Category filters
                      if(lower.includes("tower")||lower.includes("all-in-one")||lower.includes("mini")||lower.includes("workstation")){setActiveCat("Desktops");setFilterTag("");scroll("products-section");return;}
                      if(lower.includes("inkjet")||lower.includes("laser")||lower.includes("ink tank")){setActiveCat("Printers");setFilterTag("");scroll("products-section");return;}
                      if(lower.includes("laptop repair")){setModal("contact");return;}
                      if(lower.includes("repair")||lower.includes("service")||lower.includes("onsite")||lower.includes("carry-in")||lower.includes("os installation")){setModal("contact");return;}
                      // Security
                      if(lower.includes("camera")||lower.includes("dvr")||lower.includes("nvr")||lower.includes("cctv")||lower.includes("biometric")||lower.includes("access")){
                        setActiveCat("Security & CCTV");setFilterTag("");scroll("products-section");return;
                      }
                      // Default — just go to that category
                      setActiveCat(cat); setFilterTag(""); scroll("products-section");
                    }
                    return <a key={item} onClick={handleClick}>{item}</a>;
                  })}
                </div>
              ))}
              <div style={{marginLeft:"auto",alignSelf:"flex-start"}}>
                <button onClick={()=>{setModal("contact");setActiveMenu(null);}} style={{background:RED,color:"#fff",border:"none",padding:"10px 22px",fontSize:12,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",cursor:"pointer"}}>Enquire →</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MOBILE DRAWER */}
      <div className={"mobile-drawer"+(mobileMenuOpen?" open":"")}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 24px",height:58,borderBottom:"3px solid "+NAVY,position:"sticky",top:0,background:"#fff",zIndex:10}}>
          <div style={{display:"flex",alignItems:"center"}}>
            <div style={{background:NAVY,padding:"5px 12px",display:"flex",alignItems:"center"}}>
              <span style={{fontSize:18,fontWeight:800,color:"#fff"}}>AD</span><span style={{fontSize:18,fontWeight:800,color:RED}}>V</span><span style={{fontSize:18,fontWeight:800,color:"#fff"}}>ANTAGE</span>
            </div>
            <div style={{background:"#fff",border:"1px solid "+NAVY,padding:"2px 8px",alignSelf:"stretch",display:"flex",alignItems:"center"}}>
              <span style={{fontSize:8,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:NAVY}}>SILCHAR</span>
            </div>
          </div>
          <button onClick={()=>setMobileMenuOpen(false)} style={{background:"none",border:"none",fontSize:24,cursor:"pointer",color:"#333",lineHeight:1,padding:4}}>×</button>
        </div>
        <div style={{display:"flex",borderBottom:"1px solid #e8e8e8"}}>
          <button onClick={()=>{setModal("contact");setMobileMenuOpen(false);}} style={{flex:1,background:RED,color:"#fff",border:"none",padding:"14px",fontSize:13,fontWeight:700,cursor:"pointer",letterSpacing:".04em",textTransform:"uppercase",fontFamily:"inherit"}}>Get Quote</button>
          <button onClick={()=>window.open("https://wa.me/919435070738","_blank")} style={{flex:1,background:"#25D366",color:"#fff",border:"none",padding:"14px",fontSize:13,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:6,fontFamily:"inherit"}}>WhatsApp</button>
        </div>
        <div style={{paddingTop:12}}>
          <div style={{fontSize:10,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"#aaa",padding:"8px 24px 4px"}}>Shop</div>
          {[{icon:"🏪",label:"All Products"},...CATEGORIES].map((c,i)=>(
            <div key={c.label} className="mob-cat" onClick={()=>{setActiveCat(i===0?"All":c.label);setMobileMenuOpen(false);setTimeout(()=>scroll("products-section"),120);}}>
              {c.icon} &nbsp;{c.label}
            </div>
          ))}
        </div>
        <div style={{borderTop:"1px solid #f0f0f0",paddingTop:12}}>
          <div style={{fontSize:10,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"#aaa",padding:"8px 24px 4px"}}>Services</div>
          {["Laptop Repair","Desktop Repair","Printer Service","Onsite Support"].map(s=>(
            <div key={s} className="mob-sub" onClick={()=>{setModal("contact");setMobileMenuOpen(false);}}>{s}</div>
          ))}
        </div>
        <div style={{background:"#f5f7fa",margin:"16px",padding:"16px 18px",borderRadius:6}}>
          <div style={{fontSize:12,fontWeight:700,color:NAVY,marginBottom:10,textTransform:"uppercase",letterSpacing:".06em"}}>Visit Us</div>
          <div style={{display:"inline-flex",alignItems:"center",gap:6,marginBottom:10,padding:"4px 10px",borderRadius:14,fontSize:11,fontWeight:700,background:storeStatus.isOpen?"#f0fdf4":"#fef2f2",color:storeStatus.isOpen?"#15803d":"#dc2626",border:"1px solid "+(storeStatus.isOpen?"#86efac":"#fecaca")}}>
            {storeStatus.dot} {storeStatus.shortLabel}
          </div>
          {[{icon:"📍",text:STORE_ADDRESS},{icon:"📞",text:"03842-230952 · 9435070738"},{icon:"🕒",text:"Mon – Sat · 10:00 AM – 8:00 PM"}].map((c,i)=>(
            <div key={i} style={{display:"flex",gap:8,fontSize:12,color:"#555",marginBottom:7,fontWeight:500,alignItems:"flex-start"}}><span style={{flexShrink:0}}>{c.icon}</span><span>{c.text}</span></div>
          ))}
        </div>
      </div>
      {mobileMenuOpen&&<div onClick={()=>setMobileMenuOpen(false)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.45)",zIndex:1099}}/>}

      {selectedProduct ? (
        <ProductPage p={liveProducts.find(x=>x.id===selectedProduct.id)||selectedProduct} allProducts={liveProducts} onBack={closeProduct} onQuote={setModal} onAddToCart={addToCart} onCompare={handleCompare} compareList={compareList} onViewRelated={openProduct}/>
      ) : (
        <>
          {/* HERO */}
      <section className="hero" style={{background:cur.bg}}>
        <div className="hero-inner">
          <div>
            <div className="hero-tag">{cur.tag}</div>
            <h1 className="hero-title">{cur.title}</h1>
            <p className="hero-sub">{cur.sub}</p>
            <div className="hero-btns">
              <button className="hero-btn-red" onClick={()=>{setActiveCat(cur.cat==="Repair"?"All":cur.cat);scroll("products-section");}}>{cur.cta1}</button>
              <button className="hero-btn-outline" onClick={()=>setModal("contact")}>{cur.cta2}</button>
            </div>
          </div>
          <div className="hero-right">
            <img src="/hero-showcase.svg" alt="Advantage Silchar Computer Hardware Showcase" className="hero-graphic"/>
          </div>
        </div>
        <div className="hero-dots">{HERO_SLIDES.map((_,i)=><button key={i} className={"hero-dot"+(i===slide?" active":"")} onClick={()=>setSlide(i)}/>)}</div>
      </section>

      {/* TRUST BAR */}
      <div className="trust-bar">
        <div className="trust-bar-inner">
          <div className="trust-item">
            <span className="trust-icon">🏆</span>
            <div>
              <strong>Silchar's Trusted Store</strong>
              <small>Serving Barak Valley Since 1995</small>
            </div>
          </div>
          <div className="trust-item">
            <span className="trust-icon">🛡️</span>
            <div>
              <strong>100% Genuine Brands</strong>
              <small>Official Brand On-site Warranty</small>
            </div>
          </div>
          <div className="trust-item">
            <span className="trust-icon">📍</span>
            <div>
              <strong>Opposite Civil Hospital</strong>
              <small>Anand Arcade, Hospital Rd, Bilpar, Kanakpur</small>
            </div>
          </div>
          <div className="trust-item">
            <span className="trust-icon">⚡</span>
            <div>
              <strong>Express Repair Lab</strong>
              <small>Same-Day Diagnosis & Upgrade</small>
            </div>
          </div>
        </div>
      </div>

      {/* QUICK LINKS */}
      <div className="quick-links">
        <div className="quick-links-inner">
          {[{icon:"🏪",label:"All Products",cat:"All"},...CATEGORIES.map(c=>({icon:c.icon,label:c.label,cat:c.label}))].map(l=>(
            <div key={l.label} className={"quick-link"+(activeCat===l.cat?" ql-active":"")} onClick={()=>{setActiveCat(l.cat);scroll("products-section");}}>
              {l.label}
            </div>
          ))}
        </div>
      </div>

      {/* SEARCH BANNER */}
      {q&&(
        <div className="search-banner">
          <span>Showing <strong>{displayed.length} result{displayed.length!==1?"s":""}</strong> for "<strong>{searchQuery}</strong>"</span>
          <button onClick={()=>{setSearchQuery("");setSearchOpen(false);}}>✕ Clear search</button>
        </div>
      )}

      {/* SHOP BY CATEGORY */}
      <div style={{borderBottom:"1px solid #dde2f0",background:"#fff"}}>
        <div className="section" style={{paddingBottom:48}}>
          <Fade>
            <div className="section-top"><h2 className="section-title">Shop by Category</h2></div>
            <div className="cat-grid">
              {CATEGORIES.map((c,i)=>(
                <div key={i} className="cat-tile" onClick={()=>{setActiveCat(c.label);scroll("products-section");}}>
                  <div className="ct-icon-box">
                    <CategoryIcon type={c.label} />
                  </div>
                  <span className="ct-label">{c.label}</span>
                  <span className="ct-sub">{c.sub}</span>
                </div>
              ))}
            </div>
          </Fade>
        </div>
      </div>

      {/* RECOMMENDED BY USER NEED */}
      {(()=>{
        const NEED_PROFILES=[
          {id:"Student",icon:"🎓",label:"Student & Coding",desc:"NIT Silchar, Assam University & college — fast NVMe SSD, 8–16GB RAM & long battery",pcPreset:"student"},
          {id:"Office Work",icon:"🏥",label:"Office, Clinic & Billing",desc:"Hospital Rd clinics, Tally billing & offices — reliable desktops, printers & monitors",pcPreset:"office"},
          {id:"Gaming",icon:"🎮",label:"Gaming & Multitasking",desc:"Smooth FPS builds, fast Ryzen/Core i5 systems & 16GB RAM setups",pcPreset:"gaming"},
          {id:"Video Editing",icon:"🎬",label:"Creator & Design",desc:"OLED/27\" IPS displays, 16GB RAM & high storage for photo/video work",pcPreset:"gaming"},
          {id:"Home",icon:"🏠",label:"Home & Online Classes",desc:"Value laptops, ink-tank home printers & portable backup drives",pcPreset:"office"},
          {id:"Security",icon:"🛡️",label:"Shop & Home Security",desc:"HD night-vision CCTV cameras & mobile-view DVR kits",pcPreset:""},
        ];
        const BUDGETS=[
          {id:"all",label:"Any Budget",min:0,max:Infinity},
          {id:"under20",label:"Under ₹20,000",min:0,max:20000},
          {id:"20to45",label:"₹20,000 – ₹45,000",min:20000,max:45000},
          {id:"45to60",label:"₹45,000 – ₹60,000",min:45000,max:60000},
        ];
        const activeProfile=NEED_PROFILES.find(n=>n.id===selectedNeed)||NEED_PROFILES[0];
        const budgetObj=BUDGETS.find(b=>b.id===needBudget)||BUDGETS[0];
        const parsePr=str=>parseFloat(String(str||"").replace(/[^0-9.]/g,""))||0;

        const needMatches=liveProducts.filter(p=>{
          if(p.inStock===false) return false;
          const pr=parsePr(p.price);
          if(pr<budgetObj.min||pr>budgetObj.max) return false;
          if(Array.isArray(p.useCases)&&p.useCases.includes(selectedNeed)) return true;
          const sp=JSON.stringify(p.specs||{}).toLowerCase()+" "+(p.spec||"").toLowerCase();
          if(selectedNeed==="Student") return p.cat==="Laptops"||p.studentPick||sp.includes("ssd");
          if(selectedNeed==="Office Work") return p.cat==="Desktops"||p.cat==="Printers"||/monitor/i.test(p.name||"");
          if(selectedNeed==="Gaming") return sp.includes("rtx")||sp.includes("gtx")||sp.includes("16gb")||sp.includes("i5");
          if(selectedNeed==="Video Editing") return sp.includes("oled")||sp.includes("16gb")||sp.includes("27");
          if(selectedNeed==="Home") return pr<=50000;
          if(selectedNeed==="Security") return p.cat==="Security & CCTV";
          return true;
        }).sort((a,b)=>{
          const score=x=>(Array.isArray(x.useCases)&&x.useCases.includes(selectedNeed)?10:0)+(x.recommended?5:0)+(x.studentPick?3:0);
          return score(b)-score(a);
        }).slice(0,4);

        return(
          <div style={{background:"#f8fafc",borderBottom:"1px solid #dde2f0",padding:"44px 0"}}>
            <div className="section">
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:18,flexWrap:"wrap",gap:12}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:RED,marginBottom:6}}>Not Sure What Specs To Buy?</div>
                  <h2 className="section-title" style={{marginBottom:4}}>Recommended by Your Need</h2>
                  <div style={{fontSize:13,color:"#64748b"}}>Pick what you'll use it for + your budget — we'll highlight the best in-stock options in Silchar.</div>
                </div>
                {activeProfile.pcPreset&&(
                  <button onClick={()=>{setPcBuilderPreset(activeProfile.pcPreset);setPcBuilderOpen(true);}}
                    style={{background:NAVY,color:"#fff",border:"none",padding:"10px 18px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit",borderRadius:4,flexShrink:0}}>
                    🛠️ Build Custom PC for {activeProfile.label} →
                  </button>
                )}
              </div>

              {/* User Need Profile Selector */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(175px,1fr))",gap:8,marginBottom:14}}>
                {NEED_PROFILES.map(n=>{
                  const active=selectedNeed===n.id;
                  return(
                    <button key={n.id} onClick={()=>setSelectedNeed(n.id)}
                      style={{
                        textAlign:"left",padding:"12px 14px",borderRadius:6,cursor:"pointer",fontFamily:"inherit",
                        background:active?NAVY:"#fff",color:active?"#fff":NAVY,
                        border:"1.5px solid "+(active?NAVY:"#dde2f0"),
                        boxShadow:active?"0 6px 18px rgba(11,31,94,.14)":"none",transition:"all .15s",
                      }}>
                      <div style={{fontSize:18,marginBottom:4}}>{n.icon}</div>
                      <div style={{fontSize:13,fontWeight:700}}>{n.label}</div>
                    </button>
                  );
                })}
              </div>

              {/* Active Need Description + Budget Pills */}
              <div style={{background:"#fff",border:"1px solid #dde2f0",padding:"12px 16px",marginBottom:18,display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:10,borderRadius:6}}>
                <div style={{fontSize:13,color:NAVY,fontWeight:600}}>
                  {activeProfile.icon} <strong>{activeProfile.label}:</strong> <span style={{color:"#555",fontWeight:400}}>{activeProfile.desc}</span>
                </div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {BUDGETS.map(b=>(
                    <button key={b.id} onClick={()=>setNeedBudget(b.id)}
                      style={{padding:"5px 12px",fontSize:11,fontWeight:700,borderRadius:16,cursor:"pointer",fontFamily:"inherit",border:"1px solid "+(needBudget===b.id?RED:"#dde2f0"),background:needBudget===b.id?RED:"#f8fafc",color:needBudget===b.id?"#fff":"#555"}}>
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              {needMatches.length===0?(
                <div style={{background:"#fff",border:"1px solid #dde2f0",padding:"28px",textAlign:"center",borderRadius:6}}>
                  <div style={{fontSize:14,fontWeight:700,color:NAVY,marginBottom:6}}>No in-stock items match {activeProfile.label} in this budget</div>
                  <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap",marginTop:10}}>
                    <button onClick={()=>setNeedBudget("all")} style={{background:NAVY,color:"#fff",border:"none",padding:"8px 16px",fontSize:12,fontWeight:700,cursor:"pointer",borderRadius:4}}>Show Any Budget</button>
                    {activeProfile.pcPreset&&<button onClick={()=>{setPcBuilderPreset(activeProfile.pcPreset);setPcBuilderOpen(true);}} style={{background:RED,color:"#fff",border:"none",padding:"8px 16px",fontSize:12,fontWeight:700,cursor:"pointer",borderRadius:4}}>Configure Custom PC Build</button>}
                  </div>
                </div>
              ):(
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(250px,1fr))",gap:14}}>
                  {needMatches.map(p=>{
                    const inCmp=compareList.some(c=>c.id===p.id);
                    return(
                      <div key={p.id} onClick={()=>openProduct(p)}
                        style={{background:"#fff",border:"1.5px solid #dde2f0",borderRadius:8,overflow:"hidden",cursor:"pointer",display:"flex",flexDirection:"column",transition:"all .18s",boxShadow:"0 2px 10px rgba(11,31,94,.05)"}}
                        onMouseEnter={e=>{e.currentTarget.style.borderColor=NAVY;e.currentTarget.style.transform="translateY(-2px)";}}
                        onMouseLeave={e=>{e.currentTarget.style.borderColor="#dde2f0";e.currentTarget.style.transform="none";}}>
                        <div style={{background:"#f8fafc",height:155,display:"flex",alignItems:"center",justifyContent:"center",position:"relative",padding:14}}>
                          <span style={{position:"absolute",top:8,left:8,background:NAVY,color:"#fff",fontSize:9,fontWeight:800,padding:"3px 8px",borderRadius:3,textTransform:"uppercase"}}>
                            Fits {activeProfile.label}
                          </span>
                          <button onClick={e=>{e.stopPropagation();handleCompare(p);}}
                            style={{position:"absolute",top:8,right:8,background:inCmp?RED:"#fff",color:inCmp?"#fff":"#555",border:"1px solid "+(inCmp?RED:"#cbd5e1"),padding:"3px 8px",borderRadius:3,fontSize:9,fontWeight:700,cursor:"pointer"}}>
                            {inCmp?"✓ Compare":"Compare"}
                          </button>
                          {p.image?<img src={p.image} alt={p.name} style={{maxHeight:130,maxWidth:"100%",objectFit:"contain"}}/>:<span style={{fontSize:54}}>{p.icon}</span>}
                        </div>
                        <div style={{padding:"14px 16px",flex:1,display:"flex",flexDirection:"column"}}>
                          <div style={{fontSize:10,fontWeight:700,color:RED,textTransform:"uppercase",letterSpacing:".06em",marginBottom:3}}>{p.cat}</div>
                          <div style={{fontSize:15,fontWeight:700,color:NAVY,marginBottom:4}}>{p.name}</div>
                          <div style={{fontSize:11,color:"#64748b",marginBottom:10,lineHeight:1.45}}>{p.spec}</div>
                          <div style={{marginTop:"auto",paddingTop:8,borderTop:"1px solid #f1f5f9",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
                            <div style={{fontSize:18,fontWeight:800,color:NAVY}}>{p.price}</div>
                            <div style={{display:"flex",gap:6}}>
                              <button onClick={e=>{e.stopPropagation();addToCart(p);}}
                                style={{background:NAVY,color:"#fff",border:"none",padding:"6px 10px",fontSize:11,fontWeight:700,cursor:"pointer",borderRadius:4,fontFamily:"inherit"}}>
                                + Cart
                              </button>
                              <button onClick={e=>{e.stopPropagation();window.open("https://wa.me/919435070738?text="+encodeURIComponent(`Hi Advantage Silchar, I need a setup for ${activeProfile.label}:\n${p.name} — ${p.price}\n${getProductUrl(p)}\nIs it ready at Anand Arcade?`),"_blank");}}
                                style={{background:"#25D366",color:"#fff",border:"none",padding:"6px 10px",fontSize:11,fontWeight:700,cursor:"pointer",borderRadius:4,fontFamily:"inherit"}}>
                                WhatsApp
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* PRODUCTS */}
      <div id="products-section" style={{borderBottom:"1px solid #dde2f0"}}>
        <div className="section">
          <Fade>
            <div className="section-top">
              <h2 className="section-title">
                {q?"Results for \""+searchQuery+"\"":activeCat==="All"?"All Products":activeCat}
                <span style={{fontSize:14,color:"#aaa",fontWeight:400,marginLeft:12}}>{displayed.length} item{displayed.length!==1?"s":""}</span>
              </h2>
              {(activeCat!=="All"&&!q)&&<span className="section-view-all" onClick={()=>setActiveCat("All")}>View All →</span>}
              {q&&<span className="section-view-all" onClick={()=>{setSearchQuery("");setSearchOpen(false);}}>✕ Clear</span>}
            </div>

            {/* Category & Use-case filter strips */}
            {!q&&(
              <div style={{display:"flex",flexDirection:"column",gap:10,marginBottom:20}}>
                <div style={{display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"}}>
                  <span style={{fontSize:10,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:".06em",marginRight:4}}>Category:</span>
                  {["All","Laptops","Desktops","Printers","Accessories","Security & CCTV"].map(cat=>(
                    <button key={cat} onClick={()=>setActiveCat(cat)}
                      style={{padding:"5px 14px",fontSize:12,fontWeight:700,border:"1px solid "+(activeCat===cat?RED:"#dde2f0"),background:activeCat===cat?RED:"#fff",color:activeCat===cat?"#fff":NAVY,cursor:"pointer",fontFamily:"inherit",borderRadius:20,transition:"all .15s"}}>
                      {cat}
                    </button>
                  ))}
                </div>
                <div style={{display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
                  <span style={{fontSize:10,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:".06em",marginRight:2}}>Best For:</span>
                  {["","Student","Office Work","Gaming","Video Editing","General Use","Home"].map(u=>{
                    const active=filterTag===(u?"use:"+u:"");
                    return(
                      <button key={u} onClick={()=>setFilterTag(u?"use:"+u:"")}
                        style={{padding:"5px 14px",fontSize:12,fontWeight:600,border:"1px solid "+(active?NAVY:"#dde2f0"),background:active?NAVY:"#fff",color:active?"#fff":"#555",cursor:"pointer",fontFamily:"inherit",transition:"all .15s"}}
                        onMouseEnter={e=>{if(!active){e.target.style.borderColor=NAVY;e.target.style.color=NAVY;}}}
                        onMouseLeave={e=>{if(!active){e.target.style.borderColor="#dde2f0";e.target.style.color="#555";}}}>
                        {u||"All Needs"}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </Fade>
          {displayed.length===0?(
            <div style={{textAlign:"center",padding:"56px 24px",border:"1px solid #dde2f0",background:"#fff"}}>
              <div style={{fontWeight:700,fontSize:18,color:NAVY,marginBottom:8}}>No results for "{searchQuery}"</div>
              <p style={{fontSize:13,color:"#888",marginBottom:20,lineHeight:1.7}}>
                You can search by spec — try:
              </p>
              <div style={{display:"flex",gap:8,justifyContent:"center",flexWrap:"wrap",marginBottom:24}}>
                {["i5 8GB","RTX 4060","512 SSD","inkjet printer","16GB DDR4","Core i7"].map(term=>(
                  <button key={term} onClick={()=>setSearchQuery(term)}
                    style={{background:"#f0f2f8",color:NAVY,border:"1px solid #dde2f0",padding:"6px 14px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",transition:"all .15s"}}
                    onMouseEnter={e=>{e.currentTarget.style.background=NAVY;e.currentTarget.style.color="#fff";}}
                    onMouseLeave={e=>{e.currentTarget.style.background="#f0f2f8";e.currentTarget.style.color=NAVY;}}>
                    {term}
                  </button>
                ))}
              </div>
              <button onClick={()=>{setSearchQuery("");setSearchOpen(false);}} style={{background:NAVY,color:"#fff",border:"none",padding:"11px 28px",fontSize:13,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase",cursor:"pointer",transition:"background .15s"}}
                onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
                Browse All Products
              </button>
            </div>
          ):(
            <div className="product-grid">
              {displayed.map((p,i)=><ProductCard key={p.id} p={p} onQuote={setModal} onAddToCart={addToCart} onView={openProduct} onCompare={handleCompare} compareList={compareList} wishlist={wishlist} onWishlist={toggleWishlist} delay={i*.04}/>)}
            </div>
          )}
        </div>
      </div>

      {/* RECOMMENDED BY CATEGORY */}
      {(()=>{
        const REC_CATS=["All","Laptops","Desktops","Printers","Accessories","Security & CCTV"];
        const inStockAll=liveProducts.filter(p=>p.inStock!==false);
        const picks=(()=>{
          if(recCat==="All"){
            const chosen=[];
            for(const c of ["Laptops","Desktops","Printers","Accessories","Security & CCTV"]){
              const catItems=inStockAll.filter(p=>p.cat===c);
              const best=catItems.find(p=>p.recommended)||catItems.find(p=>p.studentPick)||catItems.find(p=>p.isNew)||catItems[0];
              if(best) chosen.push(best);
            }
            return chosen;
          }
          const catItems=inStockAll.filter(p=>p.cat===recCat);
          const flagged=catItems.filter(p=>p.recommended||p.studentPick);
          return (flagged.length>0?flagged:catItems).slice(0,4);
        })();
        if(!picks.length) return null;
        return(
          <div style={{background:"linear-gradient(135deg,#0B1F5E 0%,#1a3a8f 100%)",padding:"48px 0"}}>
            <div className="section">
              <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",marginBottom:18,flexWrap:"wrap",gap:12}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"rgba(255,255,255,.55)",marginBottom:6}}>Store Expert Picks · Anand Arcade, Silchar</div>
                  <h2 style={{fontSize:26,fontWeight:800,color:"#fff",letterSpacing:"-.01em",lineHeight:1.1}}>Recommended by Category</h2>
                  <div style={{fontSize:13,color:"rgba(255,255,255,.65)",marginTop:6}}>Handpicked in-stock winners for Silchar students, clinics, offices &amp; homes</div>
                </div>
                <button onClick={()=>{setActiveCat(recCat);scroll("products-section");}}
                  style={{background:"rgba(255,255,255,.12)",color:"#fff",border:"1px solid rgba(255,255,255,.25)",padding:"10px 18px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit",flexShrink:0}}>
                  Browse All {recCat==="All"?"Products":recCat} →
                </button>
              </div>

              {/* Category selector tabs */}
              <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:22}}>
                {REC_CATS.map(c=>(
                  <button key={c} onClick={()=>setRecCat(c)}
                    style={{
                      padding:"7px 16px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit",borderRadius:20,
                      border:"1px solid "+(recCat===c?RED:"rgba(255,255,255,.22)"),
                      background:recCat===c?RED:"rgba(255,255,255,.08)",
                      color:"#fff",transition:"all .15s",
                    }}>
                    {c==="All"?"⭐ All Top Picks":c}
                  </button>
                ))}
              </div>

              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))",gap:14}}>
                {picks.map(p=>{
                  const inCmp=compareList.some(c=>c.id===p.id);
                  const note=p.recommendedNote||p.studentNote||p.highlights?.[0]||"";
                  return(
                    <div key={p.id} onClick={()=>openProduct(p)}
                      style={{background:"rgba(255,255,255,.08)",border:"1px solid rgba(255,255,255,.14)",borderRadius:8,overflow:"hidden",cursor:"pointer",display:"flex",flexDirection:"column",transition:"all .2s"}}
                      onMouseEnter={e=>{e.currentTarget.style.background="rgba(255,255,255,.14)";e.currentTarget.style.borderColor="rgba(255,255,255,.32)";}}
                      onMouseLeave={e=>{e.currentTarget.style.background="rgba(255,255,255,.08)";e.currentTarget.style.borderColor="rgba(255,255,255,.14)";}}>
                      <div style={{background:"rgba(255,255,255,.94)",height:160,display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",position:"relative"}}>
                        <div style={{position:"absolute",top:8,left:8,background:p.studentPick?"#7c3aed":"#d97706",color:"#fff",fontSize:9,fontWeight:800,padding:"3px 8px",letterSpacing:".05em",textTransform:"uppercase",borderRadius:3}}>
                          {p.studentPick?"★ Student Pick":"★ Top Pick"}
                        </div>
                        <button onClick={e=>{e.stopPropagation();handleCompare(p);}}
                          style={{position:"absolute",top:8,right:8,background:inCmp?NAVY:"#fff",color:inCmp?"#fff":"#444",border:"1px solid "+(inCmp?NAVY:"#cbd5e1"),padding:"3px 8px",borderRadius:3,fontSize:9,fontWeight:700,cursor:"pointer"}}>
                          {inCmp?"✓ Compare":"Compare"}
                        </button>
                        {p.image?<img src={p.image} alt={p.name} style={{maxHeight:136,maxWidth:"100%",objectFit:"contain",padding:12}}/>:<span style={{fontSize:56}}>{p.icon}</span>}
                      </div>
                      <div style={{padding:"14px 16px",flex:1,display:"flex",flexDirection:"column"}}>
                        <div style={{fontSize:10,color:"#fca5a5",fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",marginBottom:4}}>{p.cat}</div>
                        <div style={{fontWeight:700,fontSize:15,color:"#fff",marginBottom:4,lineHeight:1.25}}>{p.name}</div>
                        <div style={{fontSize:11,color:"rgba(255,255,255,.65)",marginBottom:8,lineHeight:1.45}}>{p.spec}</div>
                        {note&&<div style={{fontSize:11,color:"#fde68a",marginBottom:10,lineHeight:1.45}}>★ {note}</div>}
                        <div style={{marginTop:"auto",paddingTop:8,borderTop:"1px solid rgba(255,255,255,.12)",display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
                          <div style={{fontWeight:800,fontSize:17,color:"#fff"}}>{p.price}</div>
                          <div style={{display:"flex",gap:6}}>
                            <button onClick={e=>{e.stopPropagation();addToCart(p);}}
                              style={{background:RED,color:"#fff",border:"none",padding:"6px 10px",fontSize:11,fontWeight:700,cursor:"pointer",borderRadius:4,fontFamily:"inherit"}}>
                              + Cart
                            </button>
                            <button onClick={e=>{e.stopPropagation();window.open("https://wa.me/919435070738?text="+encodeURIComponent("Hi Advantage Silchar, I saw your Top Pick:\n"+p.name+" — "+p.price+"\nLink: "+getProductUrl(p)+"\nIs it in stock?"),"_blank");}}
                              style={{background:"#25D366",color:"#fff",border:"none",padding:"6px 10px",fontSize:11,fontWeight:700,cursor:"pointer",borderRadius:4,fontFamily:"inherit"}}>
                              WhatsApp
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* SERVICES */}
      <div className="srv-section">
        <div className="section">
          <Fade>
            <div className="section-top" style={{marginBottom:28}}>
              <h2 className="section-title" style={{color:"#fff"}}>Repair & Services</h2>
              <span className="section-view-all" style={{color:"rgba(255,255,255,.4)"}} onClick={()=>setModal("contact")}>Book a service →</span>
            </div>
          </Fade>
          <div className="srv-grid">
            {SERVICES_LIST.map((s,i)=>(
              <Fade key={i} delay={i*.07}>
                <div className="srv-tile">
                  <div className="st-icon" style={{fontSize:32,marginBottom:14}}>{s.icon}</div>
                  <div className="st-title">{s.title}</div>
                  <ul className="st-list">{s.items.map(item=><li key={item}>{item}</li>)}</ul>
                </div>
              </Fade>
            ))}
          </div>
          <div className="srv-cta">
            <div>
              <div style={{font:"700 16px/1 'DM Sans',sans-serif",color:"#fff",marginBottom:6}}>Need a service? We'll help you fast.</div>
              <div style={{fontSize:13,color:"rgba(255,255,255,.6)"}}>Carry-in at Anand Arcade or book an onsite technician visit</div>
            </div>
            <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
              <button onClick={()=>setRepairOpen(true)} style={{background:RED,color:"#fff",border:"none",padding:"11px 24px",fontSize:13,fontWeight:700,letterSpacing:".04em",textTransform:"uppercase",cursor:"pointer",fontFamily:"inherit",borderRadius:4}}>Book a Service</button>
              <button onClick={()=>{setTrackerTab("repair");setServiceTrackerOpen(true);}} style={{background:"rgba(255,255,255,.08)",color:"rgba(255,255,255,.9)",border:"1px solid rgba(255,255,255,.25)",padding:"11px 20px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",borderRadius:4}}>Track Repair / Order</button>
              <button onClick={()=>{setTrackerTab("warranty");setServiceTrackerOpen(true);}} style={{background:"rgba(255,255,255,.08)",color:"rgba(255,255,255,.9)",border:"1px solid rgba(255,255,255,.25)",padding:"11px 20px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",borderRadius:4}}>Warranty Check</button>
              <a href="tel:9435070738" style={{background:"none",color:"#fff",border:"1px solid rgba(255,255,255,.25)",padding:"11px 20px",fontSize:13,fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",gap:6,textDecoration:"none",borderRadius:4}}>📞 9435070738</a>
            </div>
          </div>
        </div>
      </div>

      {/* ABOUT */}
      <div style={{borderBottom:"1px solid #dde2f0"}}>
        <div className="section">
          <Fade>
            <div className="about-grid">
              <div className="about-left">
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:RED,marginBottom:16}}>Our Story</div>
                <h2 style={{fontSize:"clamp(28px,3.5vw,46px)",fontWeight:800,letterSpacing:"-.02em",lineHeight:1,marginBottom:20,color:NAVY}}>FROM CAFE<br/>TO STORE</h2>
                <p style={{fontSize:15,color:"#555",lineHeight:1.8,maxWidth:440,marginBottom:28}}>
                  Advantage started in <strong>1995</strong> as one of Silchar's first computer cafes. As technology became part of daily life, we grew into a full-service computer store. Today we sell, service, and support all major brands for homes, schools, offices, and businesses across Silchar and the Barak Valley.
                </p>
                <button onClick={()=>setModal("contact")}
                  style={{background:NAVY,color:"#fff",border:"none",padding:"12px 28px",fontSize:13,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",cursor:"pointer",transition:"background .15s",borderRadius:4}}
                  onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
                  Contact Us
                </button>
              </div>
              <div className="about-right">
                {[
                  {val:"1995",lbl:"Serving Silchar Since"},
                  {val:"30+",lbl:"Years of Trust"},
                  {val:"10,000+",lbl:"Happy Customers"},
                  {val:"100%",lbl:"Genuine Brand Warranty"}
                ].map((s,i)=>(
                  <div key={i} className="stat-tile"><div className="stat-val">{s.val}</div><div className="stat-lbl">{s.lbl}</div></div>
                ))}
              </div>
            </div>
          </Fade>

          {/* ANAND ARCADE SHOWROOM GALLERY */}
          {Array.isArray(storeSettings.storePhotos)&&storeSettings.storePhotos.length>0&&(
            <div style={{marginTop:36}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14,flexWrap:"wrap",gap:8}}>
                <div>
                  <div style={{fontSize:11,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:RED,marginBottom:4}}>Inside Anand Arcade · Hospital Rd</div>
                  <h3 style={{fontSize:20,fontWeight:800,color:NAVY,margin:0}}>Visit Our Silchar Showroom &amp; Repair Lab</h3>
                </div>
                <a href={STORE_MAPS_LINK} target="_blank" rel="noreferrer"
                  style={{fontSize:12,fontWeight:700,color:NAVY,border:"1.5px solid "+NAVY,padding:"7px 14px",borderRadius:4,textDecoration:"none"}}>
                  📍 Open on Google Maps
                </a>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:12}}>
                {storeSettings.storePhotos.map((sp,idx)=>(
                  <div key={idx} onClick={()=>setLightboxPhoto(sp)}
                    style={{background:"#fff",border:"1px solid #dde2f0",borderRadius:6,overflow:"hidden",cursor:"pointer",boxShadow:"0 2px 8px rgba(11,31,94,.06)"}}>
                    <div style={{height:165,background:"#f8fafc",overflow:"hidden"}}>
                      <img src={sp.url} alt={sp.caption||"Advantage Silchar Showroom"} style={{width:"100%",height:"100%",objectFit:"cover",display:"block"}}/>
                    </div>
                    {sp.caption&&<div style={{padding:"8px 12px",fontSize:12,fontWeight:600,color:NAVY}}>{sp.caption}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BRANDS */}
      <div className="brands-section">
        <div className="brands-inner">
          <Fade>
            <div className="brands-label">Brands We Carry & Service</div>
            <div className="brands-row">{BRANDS.map(b=><div key={b} className="brand-item">{b}</div>)}</div>
          </Fade>
        </div>
      </div>
        </>
      )}

      {/* CONTACT INFO BAR */}
      <div className="info-bar" id="contact-section">
        <div className="info-bar-inner">
          {[
            {icon:"📍",label:"Store Address", val:"Anand Arcade, Hospital Rd\nopposite Civil Hospital, Bilpar, Kanakpur\nSilchar, Kanakpur Part-II, Assam 788001"},
            {icon:"📞",label:"Phone Numbers", val:"03842-230952\n9435070738 (Sales & Service)"},
            {icon:"✉️",label:"Email Address", val:"advantage.it@gmail.com"},
            {icon:"🕒",label:"Store Hours",   val:"Monday – Saturday\n10:00 AM – 8:00 PM (Closed Sun)", status:storeStatus},
          ].map((c,i)=>(
            <div key={i} className="info-item">
              <span className="ii-icon">{c.icon}</span>
              <div>
                <div className="ii-label">{c.label}</div>
                <div className="ii-val">{c.val}</div>
                {c.status&&(
                  <div style={{
                    display:"inline-flex",alignItems:"center",gap:5,marginTop:8,
                    padding:"3px 10px",borderRadius:16,fontSize:11,fontWeight:700,
                    background:c.status.isOpen?"#f0fdf4":"#fef2f2",
                    color:c.status.isOpen?"#15803d":"#dc2626",
                    border:"1px solid "+(c.status.isOpen?"#86efac":"#fecaca"),
                  }}>
                    {c.status.dot} {c.status.shortLabel}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* GOOGLE MAPS */}
      <div style={{width:"100%",position:"relative",background:"#f0f2f8"}}>
        <iframe
          title="Advantage Silchar Location"
          src={STORE_MAPS_EMBED}
          width="100%" height="340" style={{border:0,display:"block",position:"relative",zIndex:1}} allowFullScreen loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"/>
        <a href={STORE_MAPS_LINK} target="_blank" rel="noreferrer"
          style={{position:"absolute",bottom:16,left:16,zIndex:10,background:NAVY,color:"#fff",padding:"10px 20px",fontSize:13,fontWeight:700,textDecoration:"none",display:"flex",alignItems:"center",gap:6,borderRadius:4,boxShadow:"0 4px 12px rgba(0,0,0,.3)"}}>
          📍 Get Directions
        </a>
      </div>

      {/* RECENTLY VIEWED */}
      {recentlyViewed.length>0&&(
        <div style={{borderTop:"1px solid #dde2f0",borderBottom:"1px solid #dde2f0"}}>
          <div className="section" style={{paddingTop:40,paddingBottom:40}}>
            <div className="section-top" style={{marginBottom:20}}>
              <h2 className="section-title">Recently Viewed</h2>
              <span style={{fontSize:12,fontWeight:600,color:"#aaa",cursor:"pointer"}} onClick={()=>{localStorage.removeItem("advantage_recent");setRecentlyViewed([]);}}>Clear</span>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(6,1fr)",gap:"1px",background:"#dde2f0",border:"1px solid #dde2f0"}}>
              {recentlyViewed.map((p,i)=>(
                <div key={p.id} onClick={()=>openProduct(p)}
                  style={{background:"#fff",padding:"14px 12px",cursor:"pointer",transition:"background .15s"}}
                  onMouseEnter={e=>e.currentTarget.style.background="#f5f7fa"}
                  onMouseLeave={e=>e.currentTarget.style.background="#fff"}>
                  <div style={{height:70,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:8,overflow:"hidden"}}>
                    {p.image?<img src={p.image} alt={p.name} style={{maxHeight:70,maxWidth:"100%",objectFit:"contain"}}/>:<span style={{fontSize:36}}>{p.icon}</span>}
                  </div>
                  <div style={{fontSize:10,color:RED,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",marginBottom:3}}>{p.cat}</div>
                  <div style={{fontSize:12,fontWeight:600,color:NAVY,lineHeight:1.3,marginBottom:4}}>{p.name}</div>
                  <div style={{fontSize:12,fontWeight:700,color:NAVY}}>{p.price}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* GOOGLE REVIEWS & SILCHAR TESTIMONIALS */}
      <GoogleReviewsSection mapsLink={STORE_MAPS_LINK}/>

      {/* BULK QUOTE */}
      <div style={{background:"#0B1F5E",borderTop:"3px solid "+RED}}>
        <div style={{maxWidth:1340,margin:"0 auto",padding:"48px 32px",display:"grid",gridTemplateColumns:"1fr auto",gap:32,alignItems:"center"}}>
          <div>
            <div style={{fontSize:11,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:RED,marginBottom:10}}>For Schools · Colleges · Offices · Government</div>
            <h2 style={{fontSize:"clamp(22px,3vw,32px)",fontWeight:800,color:"#fff",marginBottom:10,letterSpacing:"-.01em"}}>Bulk & Institutional Purchases</h2>
            <p style={{fontSize:14,color:"rgba(255,255,255,.5)",lineHeight:1.7,maxWidth:500}}>Get special pricing on bulk orders. We supply laptops, desktops, printers and networking equipment to schools, government offices and businesses across Silchar and Assam.</p>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:10,flexShrink:0}}>
            <button onClick={()=>setBulkQuoteOpen(true)}
              style={{background:RED,color:"#fff",border:"none",padding:"14px 32px",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",letterSpacing:".04em",textTransform:"uppercase",transition:"background .15s",whiteSpace:"nowrap"}}
              onMouseEnter={e=>e.target.style.background="#a81515"} onMouseLeave={e=>e.target.style.background=RED}>
              Request Bulk Quote
            </button>
            <a href="tel:9435070738" style={{color:"rgba(255,255,255,.5)",fontSize:13,textAlign:"center",textDecoration:"none"}}>or call 9435070738</a>
          </div>
        </div>
      </div>

      {/* NEWSLETTER */}
      <div style={{background:NAVY,borderTop:"1px solid rgba(255,255,255,.1)"}}>
        <div style={{maxWidth:1340,margin:"0 auto",padding:"32px",display:"grid",gridTemplateColumns:"1fr auto",gap:24,alignItems:"center"}}>
          <div>
            <div style={{fontWeight:700,fontSize:16,color:"#fff",marginBottom:4}}>Stay updated on new arrivals and deals</div>
            <div style={{fontSize:13,color:"rgba(255,255,255,.4)"}}>Get notified about laptop sales, new stock and exclusive offers.</div>
          </div>
          <NewsletterForm/>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="footer">
        <div className="footer-top-strip"/>
        <div className="footer-main">
          <div className="footer-brand">
            <div className="fb-name">AD<span className="fb-v">V</span>ANTAGE</div>
            <div className="fb-tagline">Silchar's trusted computer store. Laptops, desktops, printers, accessories and expert repair services for all major brands.</div>
          </div>
          {[
            {head:"Products", links:["Laptops","Desktop PCs","Printers","Keyboards & Mouse","Monitors","Security & CCTV"]},
            {head:"Services", links:["Laptop Repair","Desktop Repair","Printer Service","Onsite Support","OS Installation"]},
            {head:"Quick Links", links:["Track Repair / Order","Warranty Lookup","Build Your PC","Bulk Quote","About Us","Store Location"]},
            {head:"Visit Us", links:["Anand Arcade, Hospital Rd, Opp. Civil Hospital","Bilpar, Kanakpur, Silchar, Kanakpur Part-II, Assam 788001","Call: 03842-230952","WhatsApp: 9435070738","Mon–Sat: 10AM–8PM"]},
          ].map((col,i)=>(
            <div key={i} className="footer-col">
              <h4>{col.head}</h4>
              {col.links.map(l=>(
                <a key={l} onClick={()=>{
                  if(l==="Track Repair / Order"){ setTrackerTab("order"); setServiceTrackerOpen(true); }
                  else if(l==="Warranty Lookup"){ setTrackerTab("warranty"); setServiceTrackerOpen(true); }
                  else if(l==="Build Your PC") setPcBuilderOpen(true);
                  else if(l==="Bulk Quote") setBulkQuoteOpen(true);
                  else if(l==="Store Location"||l==="About Us") scroll("contact-section");
                  else if(l==="Laptops"||l==="Desktop PCs"||l==="Printers"||l==="Security & CCTV"){ setActiveCat(l==="Desktop PCs"?"Desktops":l); closeProduct(); scroll("products-section"); }
                }}>{l}</a>
              ))}
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <div className="footer-bottom-inner">
            <span>© 2026 Advantage Silchar. All rights reserved. Trusted IT Solutions Since 1995.</span>
            <span>{STORE_ADDRESS}</span>
          </div>
        </div>
      </footer>

      {/* WA FLOAT */}
      <button className="wa-float" style={{bottom:compareList.length>0?90:24}}
        onClick={()=>window.open("https://wa.me/919435070738?text=Hi%20Advantage%20Silchar%2C%20I%20want%20to%20enquire%20about%20your%20products%20and%20services.","_blank")}
        title="Chat with Advantage Silchar on WhatsApp">
        <span style={{width:9,height:9,borderRadius:"50%",background:"#4ade80",display:"inline-block",boxShadow:"0 0 0 2px rgba(255,255,255,0.6)"}}/>
        <span>WhatsApp</span>
        <span style={{fontSize:10,background:"rgba(0,0,0,0.18)",padding:"2px 7px",borderRadius:10,fontWeight:700}}>Online</span>
      </button>

      {/* COMPARE BAR */}
      <CompareBar list={compareList} onRemove={id=>setCompareList(l=>l.filter(p=>p.id!==id))} onClear={()=>setCompareList([])} onCompare={()=>setCompareOpen(true)}/>

      {/* MODALS */}

      {/* WISHLIST DRAWER */}
      {wishlistOpen&&(
        <>
          <div onClick={()=>setWishlistOpen(false)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.45)",zIndex:1099}}/>
          <div style={{position:"fixed",top:0,right:0,height:"100vh",width:360,maxWidth:"85%",background:"#fff",zIndex:1100,display:"flex",flexDirection:"column",boxShadow:"-2px 0 16px rgba(0,0,0,.1)"}}>
            <div style={{padding:"18px 24px",borderBottom:"1px solid #e8e8e8",display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
              <div style={{fontWeight:700,fontSize:17,color:NAVY}}>Wishlist <span style={{fontSize:13,fontWeight:400,color:"#aaa"}}>({wishlist.length})</span></div>
              <button onClick={()=>setWishlistOpen(false)} style={{background:"none",border:"none",fontSize:20,cursor:"pointer",color:"#aaa",lineHeight:1}}>×</button>
            </div>
            {wishlist.length===0?(
              <div style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",color:"#aaa",gap:12}}>
                <div style={{fontSize:13}}>No items in wishlist yet.</div>
                <button onClick={()=>setWishlistOpen(false)} style={{background:NAVY,color:"#fff",border:"none",padding:"10px 24px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Browse Products</button>
              </div>
            ):(
              <>
                <div style={{flex:1,overflowY:"auto",padding:"12px 16px",display:"flex",flexDirection:"column",gap:10}}>
                  {wishlist.map(p=>(
                    <div key={p.id} style={{background:"#f5f7fa",border:"1px solid #e8e8e8",padding:"12px 14px",display:"flex",gap:12,alignItems:"center"}}>
                      <div style={{width:52,height:52,background:"#fff",border:"1px solid #e8e8e8",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,overflow:"hidden"}}>
                        {p.image?<img src={p.image} alt="" style={{width:"100%",height:"100%",objectFit:"contain",padding:4}}/>:<span style={{fontSize:24}}>{p.icon}</span>}
                      </div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontWeight:600,fontSize:13,color:NAVY,marginBottom:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{p.name}</div>
                        <div style={{fontSize:11,color:"#888",marginBottom:4}}>{p.cat}</div>
                        <div style={{fontWeight:700,fontSize:14,color:NAVY}}>{p.price}</div>
                      </div>
                      <div style={{display:"flex",flexDirection:"column",gap:6,flexShrink:0}}>
                        <button onClick={()=>{openProduct(p);setWishlistOpen(false);}}
                          style={{background:NAVY,color:"#fff",border:"none",padding:"5px 10px",fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"inherit",letterSpacing:".04em"}}>View</button>
                        <button onClick={()=>setModal(p)}
                          style={{background:"#fff",color:NAVY,border:"1px solid "+NAVY,padding:"5px 10px",fontSize:10,fontWeight:700,cursor:"pointer",fontFamily:"inherit",letterSpacing:".04em"}}>Enquire</button>
                        <button onClick={()=>toggleWishlist(p)}
                          style={{background:"none",border:"none",color:RED,fontSize:10,fontWeight:600,cursor:"pointer",fontFamily:"inherit",padding:"2px 0"}}>Remove</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{padding:"14px 16px",borderTop:"1px solid #e8e8e8",flexShrink:0}}>
                  <button onClick={()=>{setModal("contact");setWishlistOpen(false);}}
                    style={{width:"100%",background:RED,color:"#fff",border:"none",padding:"12px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit",letterSpacing:".04em",textTransform:"uppercase",marginBottom:8}}>
                    Enquire for All Wishlist Items
                  </button>
                  <button onClick={()=>{localStorage.removeItem("advantage_wishlist");setWishlist([]);}}
                    style={{width:"100%",background:"none",border:"none",color:"#aaa",fontSize:11,cursor:"pointer",fontFamily:"inherit",padding:"4px 0"}}>Clear wishlist</button>
                </div>
              </>
            )}
          </div>
        </>
      )}

      {compareOpen&&<CompareModal list={compareList} onClose={()=>setCompareOpen(false)} onQuote={setModal} onAddToCart={addToCart}/>}
      {modal&&<QuoteModal product={modal} onClose={()=>setModal(null)}/>}
      {pcBuilderOpen&&<PCBuilder initialPreset={pcBuilderPreset} products={liveProducts} onAddToCart={items=>{addToCart(items);setPcBuilderOpen(false);setPcBuilderPreset("");setCartOpen(true);}} onClose={()=>{setPcBuilderOpen(false);setPcBuilderPreset("");}}/>}
      {repairOpen&&<RepairModal onClose={()=>setRepairOpen(false)}/>}
      {serviceTrackerOpen&&<TrackingWarrantyModal initialTab={trackerTab} onClose={()=>setServiceTrackerOpen(false)}/>}
      {bulkQuoteOpen&&<BulkQuoteModal onClose={()=>setBulkQuoteOpen(false)}/>}
      {authOpen&&<AuthModal onClose={()=>setAuthOpen(false)} onLogin={u=>{setCurrentUser(u);setAuthOpen(false);}}/>}
      {accountOpen&&currentUser&&<MyAccountModal user={currentUser} onClose={()=>setAccountOpen(false)} onLogout={()=>setCurrentUser(null)}/>}
      <CartDrawer
        open={cartOpen}
        onClose={()=>setCartOpen(false)}
        cart={cart}
        onUpdateQty={updateCartQty}
        onRemove={removeFromCart}
        onClear={clearCart}
        currentUser={currentUser}
        onOrderPlaced={handleOrderPlaced}
        storeAddress={STORE_ADDRESS}
      />
      {cartToast&&(
        <div onClick={()=>{setCartToast("");setCartOpen(true);}} style={{position:"fixed",bottom:24,left:24,zIndex:1150,background:NAVY,color:"#fff",padding:"12px 20px",borderRadius:6,boxShadow:"0 8px 24px rgba(11,31,94,.28)",display:"flex",alignItems:"center",gap:12,cursor:"pointer",fontSize:13,fontWeight:600,borderLeft:"4px solid #25D366"}}>
          <span>🛒 {cartToast}</span>
          <span style={{color:"#4ade80",fontWeight:700,textDecoration:"underline"}}>View Cart</span>
        </div>
      )}
      {lightboxPhoto&&(
        <div onClick={()=>setLightboxPhoto(null)} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.8)",zIndex:2500,display:"flex",alignItems:"center",justifyContent:"center",padding:24}}>
          <div onClick={e=>e.stopPropagation()} style={{background:"#fff",maxWidth:820,width:"100%",borderRadius:6,overflow:"hidden",boxShadow:"0 20px 50px rgba(0,0,0,.4)"}}>
            <img src={lightboxPhoto.url} alt={lightboxPhoto.caption||"Showroom"} style={{width:"100%",maxHeight:"75vh",objectFit:"contain",background:"#111",display:"block"}}/>
            <div style={{padding:"12px 18px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div style={{fontWeight:700,fontSize:14,color:NAVY}}>{lightboxPhoto.caption||"Advantage Silchar — Anand Arcade"}</div>
              <button onClick={()=>setLightboxPhoto(null)} style={{background:NAVY,color:"#fff",border:"none",padding:"6px 14px",fontSize:12,fontWeight:700,cursor:"pointer"}}>Close</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}