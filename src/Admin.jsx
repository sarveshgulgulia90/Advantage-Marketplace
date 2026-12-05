import { useState, useEffect } from "react";
import InvoiceModal from "./components/InvoiceModal";
import { OrdersTab, InvoicesTab, StoreSettingsTab, PurchasesTab } from "./components/AdminTabs";
import { getStoreStatus } from "./utils/storeStatus";

const NAVY = "#0B1F5E";
const RED  = "#CC1A1A";
const GREY = "#f5f6f8";
const BORDER = "#e2e4ea";

const API  = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const STORE_ADDRESS = "Anand Arcade, Hospital Rd, opposite Civil Hospital, Bilpar, Kanakpur, Silchar, Kanakpur Part-II, Assam 788001";
const STORAGE_KEY = "advantage_products";

const CATS = ["Laptops","Desktops","Printers","Accessories","Security & CCTV"];
const USE_CASES = ["Student","Office Work","Gaming","Video Editing","General Use","Home"];
const SPEC_KEYS = {
  Laptops:          ["Processor","RAM","Storage","Display","Graphics","Operating System","Battery","Ports","Connectivity","Weight","Warranty"],
  Desktops:         ["Processor","RAM","Storage","Form Factor","Graphics","Operating System","Ports","Connectivity","Warranty"],
  Printers:         ["Type","Print Technology","Print Speed","Print Resolution","Connectivity","Scanner","Paper Size","Page Yield","Warranty"],
  Accessories:      ["Type","Connectivity","Compatibility","Interface","Weight","Warranty"],
  "Security & CCTV":["Type","Resolution","Connectivity","Storage","Power","IR Range","Warranty"],
};
const EMPTY = {name:"",cat:"Laptops",price:"",icon:"💻",isNew:false,inStock:true,onOrder:false,orderDays:"3-5",badge:"",useCases:[],studentPick:false,studentNote:"",quantity:"",lowStockAt:"3",images:[],image:"",spec:"",specs:{},highlights:["","","",""],faqs:[{q:"",a:""},{q:"",a:""}]};

function ls(){ try{ const s=localStorage.getItem(STORAGE_KEY); return s?JSON.parse(s):null; }catch{return null;} }
function ss(a){ localStorage.setItem(STORAGE_KEY,JSON.stringify(a)); }

/* ─── shared input style ─────────────────────────────────────────── */
const INP = {
  width:"100%",border:"1px solid "+BORDER,padding:"9px 12px",
  fontSize:13,outline:"none",fontFamily:"inherit",color:"#111",
  background:"#fff",transition:"border-color .15s",borderRadius:0,
};

function isLowStock(p){
  if(!p) return false;
  if(p.inStock===false) return true;
  if(p.quantity!==undefined && p.quantity!==null && p.quantity!==""){
    const thresh=Number(p.lowStockAt)||3;
    return Number(p.quantity)<=thresh;
  }
  return false;
}

/* ─── Stat card ──────────────────────────────────────────────────── */
function Stat({label,value,alert,warn,onClick,active}){
  return(
    <div onClick={onClick}
      style={{
        background:warn?"#fffbeb":"#fff",
        border:"1.5px solid "+(active?NAVY:warn?"#f59e0b":BORDER),
        padding:"18px 22px",
        flex:1,
        minWidth:110,
        cursor:onClick?"pointer":"default",
        transition:"all .15s",
      }}>
      <div style={{fontSize:26,fontWeight:800,color:alert?RED:warn?"#b45309":NAVY,lineHeight:1}}>{value}</div>
      <div style={{fontSize:11,fontWeight:600,letterSpacing:".06em",textTransform:"uppercase",color:warn?"#92400e":"#999",marginTop:6}}>{label}</div>
    </div>
  );
}

/* ─── PC Price Row ───────────────────────────────────────────────── */
function PcPriceRow({item,category,saveMsg,onSave,onDelete}){
  const[price,setPrice]=useState(item.price||0);
  const[inStock,setInStock]=useState(item.inStock!==false);
  const days=item.updatedAt?Math.floor((Date.now()-new Date(item.updatedAt))/(864e5))+"d ago":"—";
  return(
    <tr style={{borderBottom:"1px solid "+BORDER}}>
      <td style={{padding:"10px 14px",fontSize:13,color:NAVY}}>{item.name}</td>
      <td style={{padding:"10px 14px"}}>
        <div style={{display:"flex",alignItems:"center",gap:4}}>
          <span style={{fontSize:12,color:"#777"}}>Rs.</span>
          <input type="number" value={price} onChange={e=>setPrice(e.target.value)}
            style={{...INP,width:90,padding:"5px 8px"}}
            onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
        </div>
      </td>
      <td style={{padding:"10px 14px"}}>
        <button onClick={()=>setInStock(s=>!s)}
          style={{background:"none",border:"1px solid "+(inStock?"#16a34a":RED),color:inStock?"#16a34a":RED,padding:"3px 10px",fontSize:11,fontWeight:600,cursor:"pointer",letterSpacing:".04em"}}>
          {inStock?"In Stock":"Out of Stock"}
        </button>
      </td>
      <td style={{padding:"10px 14px",fontSize:11,color:"#aaa"}}>{days}</td>
      <td style={{padding:"10px 14px"}}>
        <div style={{display:"flex",gap:6}}>
          <button onClick={()=>onSave(price,inStock,item.name)}
            style={{background:saveMsg?NAVY:GREY,color:saveMsg?"#fff":NAVY,border:"1px solid "+(saveMsg?NAVY:BORDER),padding:"4px 12px",fontSize:11,fontWeight:600,cursor:"pointer",transition:"all .2s"}}>
            {saveMsg||"Save"}
          </button>
          <button onClick={()=>window.confirm("Delete "+item.name+"?")&&onDelete(category,item.componentId)}
            style={{background:"none",border:"1px solid "+BORDER,color:"#999",padding:"4px 10px",fontSize:11,cursor:"pointer"}}>
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}

/* ─── Add Part Form ──────────────────────────────────────────────── */
/* ─── Spec fields per category ───────────────────────────────────── */
const SPEC_FIELDS={
  CPU:        [{key:"socket",label:"Socket",ph:"LGA1700 / AM4 / AM5"},{key:"tdp",label:"TDP (W)",ph:"65"},{key:"brand",label:"Brand",ph:"Intel / AMD"},{key:"hasIGPU",label:"Integrated GPU",type:"bool"}],
  Motherboard:[{key:"socket",label:"Socket",ph:"LGA1700 / AM4 / AM5"},{key:"ramType",label:"RAM Type",ph:"DDR4 / DDR5"},{key:"maxRam",label:"Max RAM GB",ph:"128"}],
  RAM:        [{key:"type",label:"Type",ph:"DDR4 / DDR5"},{key:"size",label:"Size GB",ph:"16"}],
  Storage:    [{key:"type",label:"Type",ph:"NVMe / HDD"},{key:"size",label:"Size GB",ph:"512"}],
  GPU:        [{key:"vram",label:"VRAM GB",ph:"8"},{key:"brand",label:"Brand",ph:"NVIDIA / AMD"}],
  PSU:        [{key:"wattage",label:"Watts",ph:"650"},{key:"rating",label:"Rating",ph:"Gold / Bronze"}],
  Cabinet:    [{key:"formFactor",label:"Form Factor",ph:"ATX / mATX"}],
  Cooler:     [{key:"type",label:"Type",ph:"Air / Liquid"}],
};

function AddPartForm({onAdd}){
  const[cat,setCat]=useState("CPU");
  const[cid,setCid]=useState("");
  const[nm,setNm]=useState("");
  const[pr,setPr]=useState("");
  const[specs,setSpecs]=useState({});
  const[msg,setMsg]=useState("");
  const fields=SPEC_FIELDS[cat]||[];
  function setSpec(k,v){setSpecs(s=>({...s,[k]:v}));}
  async function go(){
    if(!cat||!cid||!nm||!pr){setMsg("All fields required");return;}
    const parsed={};
    for(const[k,v] of Object.entries(specs)){
      parsed[k]=v==="true"?true:v==="false"?false:isNaN(v)||v===""?v:Number(v);
    }
    const ok=await onAdd(cat,cid,nm,pr,parsed);
    if(ok){setCid("");setNm("");setPr("");setSpecs({});setMsg("Added");}
    else setMsg("Failed");
    setTimeout(()=>setMsg(""),2000);
  }
  return(
    <div style={{background:"#fff",border:"1px solid "+BORDER,padding:18,marginBottom:20}}>
      <div style={{fontSize:11,fontWeight:700,color:NAVY,letterSpacing:".08em",textTransform:"uppercase",marginBottom:12}}>Add New Component</div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 2fr 1fr",gap:10,marginBottom:fields.length?12:0}}>
        <div>
          <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Category</label>
          <input style={INP} placeholder="CPU" value={cat} onChange={e=>{setCat(e.target.value);setSpecs({});}} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
        </div>
        <div>
          <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Component ID</label>
          <input style={INP} placeholder="e.g. i5-12400" value={cid} onChange={e=>setCid(e.target.value)} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
        </div>
        <div>
          <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Name</label>
          <input style={INP} placeholder="Full component name" value={nm} onChange={e=>setNm(e.target.value)} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
        </div>
        <div>
          <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Price (Rs.)</label>
          <input style={INP} type="number" placeholder="0" value={pr} onChange={e=>setPr(e.target.value)} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
        </div>
      </div>
      {fields.length>0&&(
        <div style={{marginBottom:12}}>
          <div style={{fontSize:10,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:".06em",marginBottom:8}}>Compatibility Specs (used by PC Builder)</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
            {fields.map(f=>(
              <div key={f.key}>
                <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".04em"}}>{f.label}</label>
                {f.type==="bool"?(
                  <select value={specs[f.key]===undefined?"":String(specs[f.key])} onChange={e=>setSpec(f.key,e.target.value)}
                    style={INP} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}>
                    <option value="">Select</option>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                ):(
                  <input style={INP} placeholder={f.ph} value={specs[f.key]||""} onChange={e=>setSpec(f.key,e.target.value)} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      <div style={{display:"flex",gap:10,alignItems:"center"}}>
        <button onClick={go} style={{background:NAVY,color:"#fff",border:"none",padding:"9px 20px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Add Component</button>
        {msg&&<span style={{fontSize:12,color:msg==="Added"?"#16a34a":RED,fontWeight:600}}>{msg}</span>}
      </div>
    </div>
  );
}

/* ─── Service job inline updater ─────────────────────────────────── */
function EstCostUpdate({job,onUpdate}){
  const[status,setStatus]=useState(job.status);
  const[cost,setCost]=useState(job.estimatedCost||"");
  const[note,setNote]=useState("");
  const[open,setOpen]=useState(false);
  const STATUS_LIST=["Received","Diagnosed","In Progress","Ready for Pickup","Completed","Cancelled"];
  const BORDER="#e2e4ea";
  const NAVY="#0B1F5E";
  const RED="#CC1A1A";

  function save(){
    onUpdate(job.jobId, status, note, cost);
    setOpen(false);
    setNote("");
  }

  if(!open) return(
    <button onClick={()=>setOpen(true)}
      style={{background:"#fff",color:NAVY,border:"1px solid "+NAVY,padding:"6px 14px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap"}}>
      Update
    </button>
  );

  return(
    <div style={{position:"relative"}}>
      <div style={{position:"fixed",inset:0,zIndex:100}} onClick={()=>setOpen(false)}/>
      <div style={{position:"absolute",right:0,top:32,background:"#fff",border:"1px solid "+BORDER,padding:16,zIndex:200,minWidth:260,boxShadow:"0 4px 16px rgba(0,0,0,.1)"}}>
        <div style={{fontSize:11,fontWeight:700,color:NAVY,letterSpacing:".06em",textTransform:"uppercase",marginBottom:10}}>Update Job</div>
        <div style={{marginBottom:8}}>
          <label style={{fontSize:10,color:"#888",fontWeight:600,textTransform:"uppercase",letterSpacing:".05em",display:"block",marginBottom:4}}>Status</label>
          <select value={status} onChange={e=>setStatus(e.target.value)}
            style={{width:"100%",border:"1px solid "+BORDER,padding:"7px 10px",fontSize:12,fontFamily:"inherit",outline:"none",color:"#111",background:"#fff"}}>
            {STATUS_LIST.map(s=><option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div style={{marginBottom:8}}>
          <label style={{fontSize:10,color:"#888",fontWeight:600,textTransform:"uppercase",letterSpacing:".05em",display:"block",marginBottom:4}}>Estimated Cost (Rs.)</label>
          <input type="number" value={cost} onChange={e=>setCost(e.target.value)} placeholder="e.g. 1500"
            style={{width:"100%",border:"1px solid "+BORDER,padding:"7px 10px",fontSize:12,fontFamily:"inherit",outline:"none",color:"#111"}}
            onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
        </div>
        <div style={{marginBottom:12}}>
          <label style={{fontSize:10,color:"#888",fontWeight:600,textTransform:"uppercase",letterSpacing:".05em",display:"block",marginBottom:4}}>Note (optional)</label>
          <input value={note} onChange={e=>setNote(e.target.value)} placeholder="e.g. Motherboard replaced"
            style={{width:"100%",border:"1px solid "+BORDER,padding:"7px 10px",fontSize:12,fontFamily:"inherit",outline:"none",color:"#111"}}
            onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={save}
            style={{flex:1,background:NAVY,color:"#fff",border:"none",padding:"8px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
            Save
          </button>
          <button onClick={()=>setOpen(false)}
            style={{background:"#fff",color:"#888",border:"1px solid "+BORDER,padding:"8px 12px",fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Add Tech Note (without changing status) ────────────────────── */
function AddNoteBtn({job,onAddNote}){
  const[open,setOpen]=useState(false);
  const[note,setNote]=useState("");
  const[saving,setSaving]=useState(false);
  const BORDER="#e2e4ea",NAVY="#0B1F5E";

  async function save(){
    if(!note.trim()) return;
    setSaving(true);
    await onAddNote(job.jobId, note.trim());
    setNote(""); setOpen(false); setSaving(false);
  }

  if(!open) return(
    <button onClick={()=>setOpen(true)}
      style={{background:"#fff",color:"#555",border:"1px solid "+BORDER,padding:"6px 12px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap"}}>
      Add Note
    </button>
  );

  return(
    <div style={{position:"relative"}}>
      <div style={{position:"fixed",inset:0,zIndex:100}} onClick={()=>setOpen(false)}/>
      <div style={{position:"absolute",right:0,top:32,background:"#fff",border:"1px solid "+BORDER,padding:14,zIndex:200,minWidth:260,boxShadow:"0 4px 16px rgba(0,0,0,.1)"}}>
        <div style={{fontSize:11,fontWeight:700,color:NAVY,letterSpacing:".06em",textTransform:"uppercase",marginBottom:8}}>Technician Note</div>
        <textarea value={note} onChange={e=>setNote(e.target.value)} rows={3}
          placeholder="e.g. RAM faulty — ordered replacement&#10;Part arrived — testing in progress&#10;Fixed and ready"
          style={{width:"100%",border:"1px solid "+BORDER,padding:"8px 10px",fontSize:12,fontFamily:"inherit",outline:"none",resize:"vertical",marginBottom:10,color:"#111"}}
          onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}
          autoFocus/>
        <div style={{display:"flex",gap:8}}>
          <button onClick={save} disabled={!note.trim()||saving}
            style={{flex:1,background:NAVY,color:"#fff",border:"none",padding:"8px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
            {saving?"Saving...":"Add Note"}
          </button>
          <button onClick={()=>setOpen(false)}
            style={{background:"#fff",color:"#888",border:"1px solid "+BORDER,padding:"8px 12px",fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Seed Banner ────────────────────────────────────────────────── */
function SeedBanner({products,adminHeaders}){
  const[status,setStatus]=useState(null);
  async function seed(){
    setStatus("loading");
    try{
      const res=await fetch(API+"/products/seed",{method:"POST",headers:{"Content-Type":"application/json",...adminHeaders()},body:JSON.stringify(products)});
      const d=await res.json();
      setStatus(res.ok?"done":d.error?.includes("already")?"exists":"error");
    }catch{setStatus("error");}
  }
  if(status==="done") return <div style={{background:"#f0fdf4",border:"1px solid #86efac",padding:"12px 18px",marginBottom:20,fontSize:13,color:"#15803d"}}>Products seeded to MongoDB successfully.</div>;
  if(status==="exists") return <div style={{background:"#fffbeb",border:"1px solid #fde047",padding:"12px 18px",marginBottom:20,fontSize:13,color:"#854d0e"}}>Products already exist in the database.</div>;
  return(
    <div style={{background:"#fff",border:"1px solid "+BORDER,padding:"14px 18px",marginBottom:20,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:12}}>
      <div>
        <div style={{fontWeight:600,fontSize:13,color:NAVY}}>First time setup — seed products to MongoDB</div>
        <div style={{fontSize:12,color:"#888",marginTop:2}}>Pushes {products.length} products from local list into the database. Run once.</div>
      </div>
      <div style={{display:"flex",gap:10,alignItems:"center"}}>
        {status==="error"&&<span style={{fontSize:12,color:RED}}>Failed — is backend running?</span>}
        <button onClick={seed} disabled={status==="loading"}
          style={{background:NAVY,color:"#fff",border:"none",padding:"9px 20px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",opacity:status==="loading"?.7:1}}>
          {status==="loading"?"Seeding...":"Seed to Database"}
        </button>
      </div>
    </div>
  );
}

/* ─── Inline Price Editor ────────────────────────────────────────── */
function InlinePrice({product,onSave}){
  const[editing,setEditing]=useState(false);
  const[val,setVal]=useState(product.price);
  const[saved,setSaved]=useState(false);
  const NAVY="#0B1F5E",BORDER="#e2e4ea",RED="#CC1A1A";

  function save(){
    if(!val.trim()){setEditing(false);return;}
    onSave(val.trim());
    setSaved(true);
    setEditing(false);
    setTimeout(()=>setSaved(false),1500);
  }

  if(!editing) return(
    <div style={{display:"flex",alignItems:"center",gap:6,flexShrink:0}}
      onClick={()=>{setVal(product.price);setEditing(true);}}>
      <span style={{fontWeight:700,fontSize:14,color:saved?"#16a34a":NAVY,cursor:"pointer",borderBottom:"1px dashed "+(saved?"#16a34a":"#bbb"),transition:"color .2s"}}
        title="Click to edit price">
        {product.price}
      </span>
      <span style={{fontSize:9,color:"#bbb",fontWeight:600,letterSpacing:".04em"}}>EDIT</span>
    </div>
  );

  return(
    <div style={{display:"flex",alignItems:"center",gap:6,flexShrink:0}} onClick={e=>e.stopPropagation()}>
      <input value={val} onChange={e=>setVal(e.target.value)} autoFocus
        onKeyDown={e=>{if(e.key==="Enter")save();if(e.key==="Escape"){setEditing(false);setVal(product.price);}}}
        style={{width:110,border:"1.5px solid "+NAVY,padding:"4px 8px",fontSize:13,fontWeight:700,color:NAVY,fontFamily:"inherit",outline:"none"}}/>
      <button onClick={save} style={{background:NAVY,color:"#fff",border:"none",padding:"4px 10px",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Save</button>
      <button onClick={()=>{setEditing(false);setVal(product.price);}} style={{background:"none",border:"1px solid "+BORDER,color:"#888",padding:"4px 8px",fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>×</button>
    </div>
  );
}

/* ─── Institutional Quotation Generator ─────────────────────────── */
function InstitutionalQuotation(){
  const NAVY="#0B1F5E",RED="#CC1A1A",BORDER="#e2e4ea";
  const[org,setOrg]=useState({name:"",type:"School",address:"",contact:"",phone:"",email:"",gstin:""});
  const[items,setItems]=useState([{desc:"",qty:1,unit:"Nos",rate:"",amount:""}]);
  const[quoteNo]=useState("QTN-"+new Date().getFullYear()+"-"+String(Math.floor(Math.random()*9000)+1000));
  const[date]=useState(new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"}));
  const[validDays,setValidDays]=useState("15");
  const[gst,setGst]=useState(true);
  const[notes,setNotes]=useState("Prices are subject to change without prior notice. Delivery charges extra if applicable.");
  const[terms]=useState([
    "This quotation is valid for "+validDays+" days from the date of issue.",
    "Payment: 100% advance or as mutually agreed.",
    "Delivery: 3–7 working days after order confirmation.",
    "Warranty as per manufacturer terms.",
    "All disputes subject to Silchar jurisdiction only.",
  ]);

  function updateItem(i,field,val){
    setItems(prev=>{
      const updated=[...prev];
      updated[i]={...updated[i],[field]:val};
      if(field==="qty"||field==="rate"){
        const qty=parseFloat(updated[i].qty)||0;
        const rate=parseFloat(updated[i].rate)||0;
        updated[i].amount=(qty*rate).toFixed(2);
      }
      return updated;
    });
  }
  function addItem(){setItems(p=>[...p,{desc:"",qty:1,unit:"Nos",rate:"",amount:""}]);}
  function removeItem(i){setItems(p=>p.filter((_,idx)=>idx!==i));}

  const subtotal=items.reduce((s,it)=>s+(parseFloat(it.amount)||0),0);
  const cgst=gst?(subtotal*0.09):0;
  const sgst=gst?(subtotal*0.09):0;
  const total=subtotal+cgst+sgst;

  function toWords(n){
    const ones=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
    const tens=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
    if(n===0)return"Zero";
    if(n<20)return ones[n];
    if(n<100)return tens[Math.floor(n/10)]+(n%10?" "+ones[n%10]:"");
    if(n<1000)return ones[Math.floor(n/100)]+" Hundred"+(n%100?" "+toWords(n%100):"");
    if(n<100000)return toWords(Math.floor(n/1000))+" Thousand"+(n%1000?" "+toWords(n%1000):"");
    if(n<10000000)return toWords(Math.floor(n/100000))+" Lakh"+(n%100000?" "+toWords(n%100000):"");
    return toWords(Math.floor(n/10000000))+" Crore"+(n%10000000?" "+toWords(n%10000000):"");
  }

  function printQuotation(){
    const rows=items.filter(it=>it.desc).map((it,i)=>`
      <tr>
        <td style="padding:9px 12px;border:1px solid #ddd;text-align:center;">${i+1}</td>
        <td style="padding:9px 12px;border:1px solid #ddd;">${it.desc}</td>
        <td style="padding:9px 12px;border:1px solid #ddd;text-align:center;">${it.qty}</td>
        <td style="padding:9px 12px;border:1px solid #ddd;text-align:center;">${it.unit}</td>
        <td style="padding:9px 12px;border:1px solid #ddd;text-align:right;">Rs.${parseFloat(it.rate||0).toLocaleString("en-IN")}</td>
        <td style="padding:9px 12px;border:1px solid #ddd;text-align:right;font-weight:600;">Rs.${parseFloat(it.amount||0).toLocaleString("en-IN")}</td>
      </tr>`).join("");

    const html=`<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><title>Quotation ${quoteNo}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:Arial,sans-serif;font-size:12px;color:#111;padding:24px;}
  .outer{border:2px solid #0B1F5E;max-width:820px;margin:0 auto;}
  .header{display:flex;justify-content:space-between;align-items:stretch;border-bottom:2px solid #0B1F5E;}
  .header-left{padding:16px 20px;flex:1;border-right:1px solid #ddd;}
  .header-right{padding:16px 20px;width:220px;}
  .store-name{font-size:20px;font-weight:900;color:#0B1F5E;letter-spacing:-.01em;}
  .store-name span{color:#CC1A1A;}
  .store-sub{font-size:10px;color:#666;margin-top:4px;line-height:1.7;}
  .qtn-title{font-size:22px;font-weight:900;color:#CC1A1A;letter-spacing:.06em;text-align:right;}
  .qtn-meta{font-size:11px;color:#666;text-align:right;margin-top:6px;line-height:1.8;}
  .to-from{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #ddd;}
  .box{padding:12px 20px;}
  .box-title{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#888;margin-bottom:6px;}
  .box-name{font-size:14px;font-weight:700;color:#0B1F5E;}
  .box-detail{font-size:11px;color:#555;line-height:1.7;margin-top:3px;}
  .box-right{border-left:1px solid #ddd;}
  table{width:100%;border-collapse:collapse;}
  .tbl-wrap{padding:0 20px 0;}
  thead td{background:#0B1F5E;color:#fff;padding:9px 12px;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;}
  .totals-row{display:flex;border-top:1px solid #ddd;}
  .words{flex:1;padding:14px 20px;border-right:1px solid #ddd;}
  .words .w-label{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#888;margin-bottom:4px;}
  .words .w-val{font-size:12px;font-weight:700;color:#0B1F5E;}
  .totals{width:260px;padding:0;}
  .totals table{border-collapse:collapse;}
  .totals td{padding:7px 14px;border-bottom:1px solid #eee;font-size:12px;}
  .totals td:last-child{text-align:right;font-weight:600;}
  .grand td{background:#0B1F5E;color:#fff;font-weight:700;font-size:14px;border:none;padding:10px 14px;}
  .grand td:last-child{text-align:right;}
  .footer-section{display:grid;grid-template-columns:1fr 1fr;border-top:1px solid #ddd;}
  .terms-box{padding:14px 20px;border-right:1px solid #ddd;}
  .terms-box h4{font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#888;margin-bottom:8px;}
  .terms-box ol{padding-left:14px;font-size:10px;color:#555;line-height:1.9;}
  .stamp-box{padding:14px 20px;display:flex;flex-direction:column;justify-content:space-between;}
  .stamp-line{border-top:1px solid #333;margin-top:48px;padding-top:4px;font-size:10px;color:#888;}
  .sub-footer{background:#0B1F5E;padding:10px 20px;display:flex;justify-content:space-between;align-items:center;}
  .sub-footer span{font-size:10px;color:rgba(255,255,255,.5);}
  @media print{body{padding:0;} button{display:none!important;} .outer{border:2px solid #0B1F5E;}}
</style>
</head>
<body>
<div class="outer">

  <!-- Header -->
  <div class="header">
    <div class="header-left">
      <div class="store-name">AD<span>V</span>ANTAGE <span style="font-size:13px;font-weight:700;color:#666;">SILCHAR</span></div>
      <div class="store-sub">
        ${STORE_ADDRESS}<br/>
        Phone: 03842-230952 / 9435070738 &nbsp;|&nbsp; Email: advantage.it@gmail.com<br/>
        Mon–Sat: 10:00 AM – 8:00 PM
      </div>
    </div>
    <div class="header-right">
      <div class="qtn-title">QUOTATION</div>
      <div class="qtn-meta">
        <strong>Ref No:</strong> ${quoteNo}<br/>
        <strong>Date:</strong> ${date}<br/>
        <strong>Valid for:</strong> ${validDays} days
      </div>
    </div>
  </div>

  <!-- To / From -->
  <div class="to-from">
    <div class="box">
      <div class="box-title">Quotation For</div>
      <div class="box-name">${org.name||"Organisation Name"}</div>
      <div class="box-detail">
        ${org.type}<br/>
        ${org.address?org.address+"<br/>":""}
        ${org.contact?"Attn: "+org.contact+"<br/>":""}
        ${org.phone?org.phone+"<br/>":""}
        ${org.email?org.email+"<br/>":""}
        ${org.gstin?"GSTIN: "+org.gstin:""}
      </div>
    </div>
    <div class="box box-right">
      <div class="box-title">Issued By</div>
      <div class="box-name">Advantage Silchar</div>
      <div class="box-detail">
        Computer Sales &amp; Service<br/>
        Anand Arcade, Hospital Rd, opposite Civil Hospital<br/>
        Bilpar, Kanakpur, Silchar, Kanakpur Part-II<br/>
        Assam 788001, India<br/>
        9435070738
      </div>
    </div>
  </div>

  <!-- Items Table -->
  <div class="tbl-wrap">
    <table style="margin:0;">
      <thead>
        <tr>
          <td style="width:5%;">#</td>
          <td style="width:42%;text-align:left;">Description of Goods / Services</td>
          <td style="width:8%;text-align:center;">Qty</td>
          <td style="width:8%;text-align:center;">Unit</td>
          <td style="width:16%;text-align:right;">Rate (Rs.)</td>
          <td style="width:16%;text-align:right;">Amount (Rs.)</td>
        </tr>
      </thead>
      <tbody>
        ${rows}
        ${items.filter(it=>it.desc).length<6?Array(6-items.filter(it=>it.desc).length).fill('<tr><td style="padding:9px 12px;border:1px solid #ddd;height:32px;">&nbsp;</td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td><td style="border:1px solid #ddd;"></td></tr>').join(""):""}
        ${gst?`
        <tr style="background:#f5f7fa;">
          <td colspan="5" style="padding:8px 12px;border:1px solid #ddd;text-align:right;font-weight:600;">Taxable Amount</td>
          <td style="padding:8px 12px;border:1px solid #ddd;text-align:right;font-weight:600;">Rs.${subtotal.toLocaleString("en-IN")}</td>
        </tr>
        <tr style="background:#f5f7fa;">
          <td colspan="5" style="padding:8px 12px;border:1px solid #ddd;text-align:right;">CGST @ 9%</td>
          <td style="padding:8px 12px;border:1px solid #ddd;text-align:right;">Rs.${cgst.toFixed(2)}</td>
        </tr>
        <tr style="background:#f5f7fa;">
          <td colspan="5" style="padding:8px 12px;border:1px solid #ddd;text-align:right;">SGST @ 9%</td>
          <td style="padding:8px 12px;border:1px solid #ddd;text-align:right;">Rs.${sgst.toFixed(2)}</td>
        </tr>`:""}
      </tbody>
    </table>
  </div>

  <!-- Totals + Amount in Words -->
  <div class="totals-row">
    <div class="words">
      <div class="w-label">Total Amount in Words</div>
      <div class="w-val">Rupees ${toWords(Math.floor(total))} Only</div>
      ${notes?`<div style="margin-top:10px;font-size:11px;color:#666;"><strong>Note:</strong> ${notes}</div>`:""}
    </div>
    <div class="totals">
      <table>
        <tr><td>Sub Total</td><td>Rs.${subtotal.toLocaleString("en-IN")}</td></tr>
        ${gst?`<tr><td>CGST (9%)</td><td>Rs.${cgst.toFixed(2)}</td></tr><tr><td>SGST (9%)</td><td>Rs.${sgst.toFixed(2)}</td></tr>`:""}
        <tr class="grand"><td colspan="2" style="padding:0;">
          <table style="width:100%;border:none;"><tr>
            <td style="padding:10px 14px;border:none;color:#fff;font-weight:700;font-size:14px;">GRAND TOTAL</td>
            <td style="padding:10px 14px;border:none;color:#fff;font-weight:700;font-size:14px;text-align:right;">Rs.${total.toLocaleString("en-IN")}</td>
          </tr></table>
        </td></tr>
      </table>
    </div>
  </div>

  <!-- Terms + Stamp -->
  <div class="footer-section">
    <div class="terms-box">
      <h4>Terms &amp; Conditions</h4>
      <ol>
        <li>This quotation is valid for ${validDays} days from date of issue.</li>
        <li>Payment: 100% advance or as mutually agreed.</li>
        <li>Delivery: 3–7 working days after order confirmation.</li>
        <li>Warranty as per manufacturer terms and conditions.</li>
        <li>Prices subject to change without prior notice.</li>
        <li>All disputes subject to Silchar jurisdiction only.</li>
      </ol>
    </div>
    <div class="stamp-box">
      <div>
        <div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#888;">For Advantage Silchar</div>
        <div class="stamp-line">Authorised Signatory &amp; Stamp</div>
      </div>
      <div>
        <div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#888;">Accepted By (${org.name||"Organisation"})</div>
        <div class="stamp-line">Name, Designation &amp; Stamp</div>
      </div>
    </div>
  </div>

  <div class="sub-footer">
    <span>Advantage Silchar — Est. 1995 | Silchar's trusted computer store</span>
    <span>9435070738 | advantage.it@gmail.com</span>
  </div>

</div>
<br/>
<button onclick="window.print()" style="display:block;margin:16px auto;background:#0B1F5E;color:#fff;border:none;padding:12px 32px;font-size:13px;font-family:Arial;font-weight:700;cursor:pointer;">Print / Save as PDF</button>
</body></html>`;

    const w=window.open("","_blank");
    w.document.write(html);
    w.document.close();
    setTimeout(()=>w.print(),600);
  }

  const INP={border:"1px solid "+BORDER,padding:"8px 11px",fontSize:13,fontFamily:"inherit",outline:"none",width:"100%",color:"#111",background:"#fff"};

  return(
    <div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,marginBottom:20}}>

        {/* Organisation Details */}
        <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
          <div style={{fontSize:11,fontWeight:700,color:NAVY,textTransform:"uppercase",letterSpacing:".08em",marginBottom:14}}>Organisation Details</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div>
              <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Organisation Name *</label>
              <input style={INP} value={org.name} onChange={e=>setOrg(o=>({...o,name:e.target.value}))} placeholder="e.g. Silchar Medical College"
                onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <div>
                <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Type</label>
                <select style={INP} value={org.type} onChange={e=>setOrg(o=>({...o,type:e.target.value}))}
                  onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}>
                  {["School","College","Government Office","Hospital","NGO","Private Company","Other"].map(t=><option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>GSTIN (if applicable)</label>
                <input style={INP} value={org.gstin} onChange={e=>setOrg(o=>({...o,gstin:e.target.value}))} placeholder="18XXXXXXXXXXXXX"
                  onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
              </div>
            </div>
            <div>
              <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Address</label>
              <input style={INP} value={org.address} onChange={e=>setOrg(o=>({...o,address:e.target.value}))} placeholder="Full address"
                onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <div>
                <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Contact Person</label>
                <input style={INP} value={org.contact} onChange={e=>setOrg(o=>({...o,contact:e.target.value}))} placeholder="Name"
                  onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
              </div>
              <div>
                <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Phone</label>
                <input style={INP} value={org.phone} onChange={e=>setOrg(o=>({...o,phone:e.target.value}))} placeholder="Phone Number"
                  onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
              </div>
            </div>
            <div>
              <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Email</label>
              <input style={INP} type="email" value={org.email} onChange={e=>setOrg(o=>({...o,email:e.target.value}))} placeholder="contact@organisation.com"
                onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
            </div>
          </div>
        </div>

        {/* Quotation Settings */}
        <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
          <div style={{fontSize:11,fontWeight:700,color:NAVY,textTransform:"uppercase",letterSpacing:".08em",marginBottom:14}}>Quotation Settings</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              <div>
                <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Reference No</label>
                <input style={{...INP,background:"#f5f7fa",color:"#888"}} value={quoteNo} readOnly/>
              </div>
              <div>
                <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Valid for (days)</label>
                <input style={INP} type="number" value={validDays} onChange={e=>setValidDays(e.target.value)} placeholder="15"
                  onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
              </div>
            </div>
            <div>
              <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Notes</label>
              <textarea style={{...INP,resize:"vertical"}} rows={3} value={notes} onChange={e=>setNotes(e.target.value)}
                onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
            </div>
            <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontSize:13,fontWeight:500,color:NAVY}}>
              <input type="checkbox" checked={gst} onChange={e=>setGst(e.target.checked)} style={{accentColor:NAVY,width:14,height:14}}/>
              Apply GST (CGST 9% + SGST 9% = 18%)
            </label>
            <div style={{background:"#f5f7fa",border:"1px solid "+BORDER,padding:"14px 16px",marginTop:4}}>
              <div style={{fontSize:11,color:"#888",marginBottom:6}}>Estimated Total</div>
              <div style={{fontSize:22,fontWeight:800,color:NAVY}}>Rs.{total.toLocaleString("en-IN")}</div>
              {gst&&<div style={{fontSize:11,color:"#888",marginTop:3}}>Incl. GST · Subtotal: Rs.{subtotal.toLocaleString("en-IN")}</div>}
            </div>
          </div>
        </div>
      </div>

      {/* Items */}
      <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20,marginBottom:16}}>
        <div style={{fontSize:11,fontWeight:700,color:NAVY,textTransform:"uppercase",letterSpacing:".08em",marginBottom:14}}>Items / Products</div>
        <table style={{width:"100%",borderCollapse:"collapse",marginBottom:10}}>
          <thead>
            <tr style={{background:NAVY}}>
              {["#","Description","Qty","Unit","Rate (Rs.)","Amount (Rs.)",""].map(h=>(
                <td key={h} style={{padding:"8px 10px",fontSize:10,fontWeight:700,color:"#fff",textTransform:"uppercase",letterSpacing:".05em",textAlign:h==="Amount (Rs.)"||h==="Rate (Rs.)"?"right":h==="Qty"||h==="Unit"?"center":"left"}}>{h}</td>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((it,i)=>(
              <tr key={i} style={{borderBottom:"1px solid "+BORDER}}>
                <td style={{padding:"7px 10px",fontSize:12,color:"#888",textAlign:"center",width:32}}>{i+1}</td>
                <td style={{padding:"7px 6px",width:"40%"}}>
                  <input value={it.desc} onChange={e=>updateItem(i,"desc",e.target.value)} placeholder="Product / service description" style={{...INP,fontSize:12,padding:"6px 8px"}}
                    onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                </td>
                <td style={{padding:"7px 6px",width:"7%"}}>
                  <input type="number" value={it.qty} onChange={e=>updateItem(i,"qty",e.target.value)} style={{...INP,fontSize:12,padding:"6px 8px",textAlign:"center"}}
                    onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                </td>
                <td style={{padding:"7px 6px",width:"8%"}}>
                  <select value={it.unit} onChange={e=>updateItem(i,"unit",e.target.value)} style={{...INP,fontSize:12,padding:"6px 8px"}}
                    onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}>
                    {["Nos","Set","Box","Pair","Unit"].map(u=><option key={u}>{u}</option>)}
                  </select>
                </td>
                <td style={{padding:"7px 6px",width:"15%"}}>
                  <input type="number" value={it.rate} onChange={e=>updateItem(i,"rate",e.target.value)} placeholder="0" style={{...INP,fontSize:12,padding:"6px 8px",textAlign:"right"}}
                    onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                </td>
                <td style={{padding:"7px 6px",width:"15%"}}>
                  <input value={it.amount?("Rs."+parseFloat(it.amount).toLocaleString("en-IN")):""} readOnly style={{...INP,fontSize:12,padding:"6px 8px",textAlign:"right",background:"#f5f7fa",color:NAVY,fontWeight:700,cursor:"default"}}/>
                </td>
                <td style={{padding:"7px 6px",textAlign:"center",width:32}}>
                  {items.length>1&&<button onClick={()=>removeItem(i)} style={{background:"none",border:"none",color:RED,fontSize:16,cursor:"pointer",fontWeight:700,lineHeight:1}}>×</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button onClick={addItem} style={{background:"#fff",border:"1px dashed "+BORDER,color:"#888",padding:"7px 16px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>+ Add Item</button>
      </div>

      <div style={{display:"flex",gap:10}}>
        <button onClick={printQuotation}
          style={{background:NAVY,color:"#fff",border:"none",padding:"12px 32px",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",letterSpacing:".04em",transition:"background .15s"}}
          onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
          Generate &amp; Print Quotation
        </button>
        <div style={{fontSize:12,color:"#888",display:"flex",alignItems:"center",paddingLeft:8}}>
          Opens a print-ready PDF. Save as PDF or print directly.
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   MAIN ADMIN
═══════════════════════════════════════════════════════════════════ */
export default function Admin({defaultProducts,onExit}){
  const[authed,setAuthed]=useState(false);
  const[adminToken,setAdminToken]=useState("");
  const[pw,setPw]=useState("");
  const[pwErr,setPwErr]=useState("");
  const[pwLoading,setPwLoading]=useState(false);
  const[products,setProducts]=useState(()=>ls()||defaultProducts);
  const[tab,setTab]=useState("products");
  const[form,setForm]=useState(EMPTY);
  const[editId,setEditId]=useState(null);
  const[toast,setToast]=useState(null);
  const[delConfirm,setDelConfirm]=useState(null);
  const[filterCat,setFilterCat]=useState("All");
  const[inquiries,setInquiries]=useState([]);
  const[inqLoading,setInqLoading]=useState(false);
  const[orders,setOrders]=useState([]);
  const[ordersLoading,setOrdersLoading]=useState(false);
  const[invoices,setInvoices]=useState([]);
  const[invoicesLoading,setInvoicesLoading]=useState(false);
  const[purchases,setPurchases]=useState([]);
  const[purchasesLoading,setPurchasesLoading]=useState(false);
  const[restockPrefill,setRestockPrefill]=useState(null);
  const[storeSettings,setStoreSettings]=useState(()=>{
    try{const s=localStorage.getItem("advantage_store_settings");return s?JSON.parse(s):{storeName:"Advantage Silchar",gstin:"",upiId:"",upiName:"Advantage Silchar",bankName:"",accountNo:"",ifsc:"",defaultHsn:"8471",serviceSac:"9987",invoicePrefix:"ADV"};}
    catch{return {storeName:"Advantage Silchar",gstin:"",upiId:"",upiName:"Advantage Silchar",bankName:"",accountNo:"",ifsc:"",defaultHsn:"8471",serviceSac:"9987",invoicePrefix:"ADV"};}
  });
  const[settingsSaving,setSettingsSaving]=useState(false);
  const[pcPrices,setPcPrices]=useState({});
  const[pcLoading,setPcLoading]=useState(false);
  const[pcSaveMsg,setPcSaveMsg]=useState({});
  const[serviceJobs,setServiceJobs]=useState([]);
  const[serviceLoading,setServiceLoading]=useState(false);
  const[svcSearch,setSvcSearch]=useState("");
  const[analytics,setAnalytics]=useState(null);
  const[analyticsLoading,setAnalyticsLoading]=useState(false);
  const[bannerText,setBannerText]=useState(()=>localStorage.getItem("advantage_banner")||"Summer Sale — Up to Rs.5,000 off on Laptops | Student Discount Available | Free OS Installation on all Desktops | Call 9435070738 for Best Deals");
  const[bannerSaved,setBannerSaved]=useState(false);

  function showToast(msg,type="success"){setToast({msg,type});setTimeout(()=>setToast(null),2800);}
  function adminHeaders(){
    return adminToken ? { Authorization: "Bearer " + adminToken } : {};
  }

  async function handleAdminLogin(){
    if(!pw.trim()){ setPwErr("Please enter the admin password."); return; }
    setPwLoading(true); setPwErr("");
    try{
      const res=await fetch(API+"/auth/admin-login",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({password:pw}),
      });
      const d=await res.json();
      if(!res.ok) throw new Error(d.error||"Incorrect password. Please try again.");
      setAdminToken(d.token);
      setAuthed(true);
      setPw("");
    }catch(e){
      setPwErr(e.message||"Unable to verify login. Is the backend server running?");
    }
    setPwLoading(false);
  }

  // Auto-load admin data when logged in
  useEffect(()=>{
    if(authed && adminToken){
      loadInquiries();
      loadServiceJobs();
      loadOrders();
      loadInvoices();
      loadPurchases();
      loadSettings();
    }
  },[authed, adminToken]);

  // Update browser tab title with unread count
  useEffect(()=>{
    const total = inquiries.filter(i=>!i.read).length + serviceJobs.filter(j=>!["Completed","Cancelled"].includes(j.status)).length;
    document.title = total > 0 ? "("+total+") Advantage Admin" : "Advantage Admin";
    return()=>{ document.title = "Advantage Silchar"; };
  },[inquiries, serviceJobs]);
  function persist(arr){setProducts(arr);ss(arr);}

  /* Inquiries */
  async function loadInquiries(){
    setInqLoading(true);
    try{
      const res=await fetch(API+"/inquiries",{headers:adminHeaders()});
      const d=await res.json();
      if(!res.ok)throw new Error(d.error||"Error "+res.status);
      setInquiries(Array.isArray(d)?d:[]);
    }catch(e){showToast(e.message,"error");setInquiries([]);}
    setInqLoading(false);
  }
  async function markRead(id){
    try{await fetch(API+"/inquiries/"+id+"/read",{method:"PUT",headers:adminHeaders()});loadInquiries();}catch{}
  }
  async function deleteInquiry(id){
    try{await fetch(API+"/inquiries/"+id,{method:"DELETE",headers:adminHeaders()});loadInquiries();}catch{}
  }

  /* Orders + Inventory Sync */
  function syncLocalStockUpdates(updatedProducts=[],itemsChanged=[],direction=-1){
    if((!updatedProducts||!updatedProducts.length)&&(!itemsChanged||!itemsChanged.length))return;
    const next=products.map(prod=>{
      const srv=(updatedProducts||[]).find(u=>u.name&&prod.name&&u.name.toLowerCase()===prod.name.toLowerCase());
      if(srv)return{...prod,quantity:srv.quantity,inStock:srv.inStock,price:srv.price||prod.price};
      const item=(itemsChanged||[]).find(it=>(it.desc||it.name||"").trim().toLowerCase()===prod.name.toLowerCase());
      if(item){
        const delta=(parseInt(item.qty||item.quantity,10)||1)*direction;
        if(direction>0){
          const base=prod.quantity!==undefined&&prod.quantity!==null&&prod.quantity!==""?Number(prod.quantity):0;
          const q=Math.max(0,base+delta);
          let nextPrice=prod.price;
          if(item.updateSellPrice){
            const sp=String(item.updateSellPrice).trim();
            nextPrice=sp.startsWith("₹")||/^Rs/i.test(sp)?sp:"₹"+Number(sp.replace(/[^0-9.]/g,"")).toLocaleString("en-IN");
          }
          return{...prod,quantity:String(q),inStock:q>0,price:nextPrice};
        }else if(prod.quantity!==undefined&&prod.quantity!==null&&prod.quantity!==""){
          const q=Math.max(0,Number(prod.quantity)+delta);
          return{...prod,quantity:String(q),inStock:q>0};
        }
      }
      return prod;
    });
    persist(next);
  }

  /* Supplier Purchases */
  async function loadPurchases(){
    setPurchasesLoading(true);
    let srv=[];
    try{
      const res=await fetch(API+"/purchases",{headers:adminHeaders()});
      const d=await res.json();
      if(res.ok&&Array.isArray(d))srv=d;
    }catch{}
    const local=(()=>{try{return JSON.parse(localStorage.getItem("advantage_local_purchases")||"[]");}catch{return[];}})();
    const merged=[...srv,...local.filter(lp=>!srv.some(sp=>sp.purchaseNo===lp.purchaseNo))];
    setPurchases(merged);
    setPurchasesLoading(false);
  }

  async function createPurchase(payload){
    try{
      const res=await fetch(API+"/purchases",{
        method:"POST",
        headers:{"Content-Type":"application/json",...adminHeaders()},
        body:JSON.stringify(payload),
      });
      const d=await res.json();
      if(!res.ok)throw new Error(d.error||"Failed");
      if(payload.addToStock) syncLocalStockUpdates(d.updatedProducts||[],payload.items,1);
      showToast("Purchase logged: "+d.purchase.purchaseNo);
      loadPurchases();
      return true;
    }catch{
      const count=(Number(localStorage.getItem("advantage_local_pur_counter"))||0)+1;
      localStorage.setItem("advantage_local_pur_counter",String(count));
      const no="PUR-"+new Date().getFullYear()+"-"+String(count).padStart(4,"0");
      const totalAmount=(payload.items||[]).reduce((s,it)=>s+(parseFloat(it.amount)||0),0);
      const localDoc={
        ...payload,
        _id:"local_pur_"+Date.now(),
        purchaseNo:no,
        date:new Date().toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric"}),
        totalAmount,
        stockAdded:Boolean(payload.addToStock),
        createdAt:new Date().toISOString(),
      };
      try{
        const list=JSON.parse(localStorage.getItem("advantage_local_purchases")||"[]");
        list.unshift(localDoc);
        localStorage.setItem("advantage_local_purchases",JSON.stringify(list));
      }catch{}
      if(payload.addToStock) syncLocalStockUpdates([],payload.items,1);
      showToast("Purchase saved locally: "+no);
      loadPurchases();
      return true;
    }
  }

  async function updatePurchaseStatus(pur,paymentStatus){
    if(String(pur._id||"").startsWith("local_pur_")||!pur._id){
      try{
        const list=JSON.parse(localStorage.getItem("advantage_local_purchases")||"[]");
        localStorage.setItem("advantage_local_purchases",JSON.stringify(list.map(x=>x.purchaseNo===pur.purchaseNo?{...x,paymentStatus}:x)));
      }catch{}
      loadPurchases();
      return;
    }
    try{
      await fetch(API+"/purchases/"+pur._id,{
        method:"PUT",
        headers:{"Content-Type":"application/json",...adminHeaders()},
        body:JSON.stringify({paymentStatus}),
      });
      loadPurchases();
    }catch{}
  }

  async function deletePurchase(pur){
    if(String(pur._id||"").startsWith("local_pur_")||!pur._id){
      try{
        const list=JSON.parse(localStorage.getItem("advantage_local_purchases")||"[]");
        localStorage.setItem("advantage_local_purchases",JSON.stringify(list.filter(x=>x.purchaseNo!==pur.purchaseNo)));
      }catch{}
      loadPurchases();
      return;
    }
    try{
      await fetch(API+"/purchases/"+pur._id,{method:"DELETE",headers:adminHeaders()});
      loadPurchases();
    }catch{}
  }

  async function loadOrders(){
    setOrdersLoading(true);
    let srvOrders=[];
    try{
      const res=await fetch(API+"/orders",{headers:adminHeaders()});
      const d=await res.json();
      if(res.ok&&Array.isArray(d))srvOrders=d;
    }catch{}
    const localOrders=(()=>{try{return JSON.parse(localStorage.getItem("advantage_local_orders")||"[]");}catch{return[];}})();
    setOrders([...srvOrders,...localOrders]);
    setOrdersLoading(false);
  }

  async function updateOrderStatus(ord,status){
    if(ord.offlineSaved||!ord._id){
      try{
        const list=JSON.parse(localStorage.getItem("advantage_local_orders")||"[]");
        const next=list.map(x=>x.orderNumber===ord.orderNumber?{...x,status}:x);
        localStorage.setItem("advantage_local_orders",JSON.stringify(next));
      }catch{}
      showToast("Order "+ord.orderNumber+" -> "+status);
      loadOrders();
      return;
    }
    try{
      const res=await fetch(API+"/orders/"+ord._id+"/status",{
        method:"PUT",
        headers:{"Content-Type":"application/json",...adminHeaders()},
        body:JSON.stringify({status}),
      });
      const d=await res.json();
      if(!res.ok)throw new Error(d.error||"Failed");
      if(d.updatedProducts?.length)syncLocalStockUpdates(d.updatedProducts);
      showToast("Order "+ord.orderNumber+" -> "+status);
      loadOrders();
    }catch(e){showToast(e.message,"error");}
  }

  /* Saved Invoices */
  async function loadInvoices(q=""){
    setInvoicesLoading(true);
    let srvInvoices=[];
    try{
      const res=await fetch(API+"/invoices"+(q?"?q="+encodeURIComponent(q):""),{headers:adminHeaders()});
      const d=await res.json();
      if(res.ok&&Array.isArray(d))srvInvoices=d;
    }catch{}
    const localInvs=(()=>{try{return JSON.parse(localStorage.getItem("advantage_local_invoices")||"[]");}catch{return[];}})();
    const merged=[...srvInvoices,...localInvs.filter(li=>!srvInvoices.some(si=>si.invoiceNo===li.invoiceNo))];
    setInvoices(merged);
    setInvoicesLoading(false);
  }

  async function updateInvoiceStatus(inv,paymentStatus){
    if(String(inv._id||"").startsWith("local_inv_")||!inv._id){
      try{
        const list=JSON.parse(localStorage.getItem("advantage_local_invoices")||"[]");
        const next=list.map(x=>x.invoiceNo===inv.invoiceNo?{...x,paymentStatus,paidAmount:paymentStatus==="Paid"?x.total:paymentStatus==="Unpaid"?0:x.paidAmount}:x);
        localStorage.setItem("advantage_local_invoices",JSON.stringify(next));
      }catch{}
      showToast(inv.invoiceNo+" marked "+paymentStatus);
      loadInvoices();
      return;
    }
    try{
      const res=await fetch(API+"/invoices/"+inv._id,{
        method:"PUT",
        headers:{"Content-Type":"application/json",...adminHeaders()},
        body:JSON.stringify({paymentStatus}),
      });
      if(!res.ok)throw new Error("Update failed");
      showToast(inv.invoiceNo+" marked "+paymentStatus);
      loadInvoices();
    }catch(e){showToast(e.message,"error");}
  }

  async function deleteInvoice(inv){
    if(String(inv._id||"").startsWith("local_inv_")||!inv._id){
      try{
        const list=JSON.parse(localStorage.getItem("advantage_local_invoices")||"[]");
        localStorage.setItem("advantage_local_invoices",JSON.stringify(list.filter(x=>x.invoiceNo!==inv.invoiceNo)));
      }catch{}
      loadInvoices();
      return;
    }
    try{
      await fetch(API+"/invoices/"+inv._id,{method:"DELETE",headers:adminHeaders()});
      loadInvoices();
    }catch{}
  }

  /* Store Settings */
  async function loadSettings(){
    try{
      const res=await fetch(API+"/settings",{headers:adminHeaders()});
      if(res.ok){
        const d=await res.json();
        setStoreSettings(d);
        localStorage.setItem("advantage_store_settings",JSON.stringify(d));
      }
    }catch{}
  }

  async function saveSettings(formObj){
    setSettingsSaving(true);
    try{
      const res=await fetch(API+"/settings",{
        method:"PUT",
        headers:{"Content-Type":"application/json",...adminHeaders()},
        body:JSON.stringify(formObj),
      });
      const d=await res.json();
      if(!res.ok)throw new Error(d.error||"Failed");
      setStoreSettings(d);
      localStorage.setItem("advantage_store_settings",JSON.stringify(d));
      window.dispatchEvent(new Event("storage"));
      showToast(d.holidayClosed?"Shutter marked CLOSED TODAY":"Store settings saved");
    }catch{
      setStoreSettings(formObj);
      localStorage.setItem("advantage_store_settings",JSON.stringify(formObj));
      window.dispatchEvent(new Event("storage"));
      showToast("Settings saved locally");
    }
    setSettingsSaving(false);
  }

  /* PC Prices */
  async function loadPcPrices(){
    setPcLoading(true);
    try{const res=await fetch(API+"/components");if(res.ok)setPcPrices(await res.json());}catch{}
    setPcLoading(false);
  }
  async function savePcPrice(cat,cid,price,inStock,name){
    try{
      const res=await fetch(API+"/components/"+cat+"/"+cid,{method:"PUT",headers:{"Content-Type":"application/json",...adminHeaders()},body:JSON.stringify({price:Number(price),inStock,name,category:cat,componentId:cid})});
      if(res.ok){setPcSaveMsg(m=>({...m,[cat+":"+cid]:"Saved"}));setTimeout(()=>setPcSaveMsg(m=>({...m,[cat+":"+cid]:""})),2000);loadPcPrices();}
    }catch{}
  }
  async function deletePcPart(cat,cid){
    try{await fetch(API+"/components/"+cat+"/"+cid,{method:"DELETE",headers:adminHeaders()});loadPcPrices();}catch{}
  }
  async function addPcPart(cat,cid,name,price,specs){
    if(!cat||!cid||!name||!price)return false;
    try{
      const res=await fetch(API+"/components/"+cat+"/"+cid,{method:"PUT",headers:{"Content-Type":"application/json",...adminHeaders()},body:JSON.stringify({price:Number(price),inStock:true,name,category:cat,componentId:cid,specs:specs||{}})});
      if(res.ok){loadPcPrices();return true;}
    }catch{}
    return false;
  }
  async function seedPcPrices(){
    const defaults=[
      // CPUs
      {category:"CPU",componentId:"i3-12100",name:"Intel Core i3-12100",price:8500,inStock:true,specs:{socket:"LGA1700",tdp:60,brand:"Intel",hasIGPU:true}},
      {category:"CPU",componentId:"i5-12400",name:"Intel Core i5-12400",price:13000,inStock:true,specs:{socket:"LGA1700",tdp:65,brand:"Intel",hasIGPU:true}},
      {category:"CPU",componentId:"i5-13600k",name:"Intel Core i5-13600K",price:21000,inStock:true,specs:{socket:"LGA1700",tdp:125,brand:"Intel",hasIGPU:true}},
      {category:"CPU",componentId:"i7-12700",name:"Intel Core i7-12700",price:26000,inStock:true,specs:{socket:"LGA1700",tdp:65,brand:"Intel",hasIGPU:true}},
      {category:"CPU",componentId:"r5-5600",name:"AMD Ryzen 5 5600",price:11500,inStock:true,specs:{socket:"AM4",tdp:65,brand:"AMD",hasIGPU:false}},
      {category:"CPU",componentId:"r7-7700x",name:"AMD Ryzen 7 7700X",price:28000,inStock:true,specs:{socket:"AM5",tdp:105,brand:"AMD",hasIGPU:false}},
      // Motherboards
      {category:"Motherboard",componentId:"h610m",name:"MSI H610M Pro-S",price:6500,inStock:true,specs:{socket:"LGA1700",ramType:"DDR4",maxRam:64}},
      {category:"Motherboard",componentId:"b660m",name:"MSI B660M Pro-A",price:9500,inStock:true,specs:{socket:"LGA1700",ramType:"DDR4",maxRam:128}},
      {category:"Motherboard",componentId:"b550m",name:"MSI B550M Pro-VDH",price:8500,inStock:true,specs:{socket:"AM4",ramType:"DDR4",maxRam:128}},
      {category:"Motherboard",componentId:"b650m",name:"MSI B650M Pro-A",price:12500,inStock:true,specs:{socket:"AM5",ramType:"DDR5",maxRam:192}},
      // RAM
      {category:"RAM",componentId:"8d4",name:"8GB DDR4 3200MHz",price:2200,inStock:true,specs:{type:"DDR4",size:8}},
      {category:"RAM",componentId:"16d4",name:"16GB DDR4 3200MHz",price:3800,inStock:true,specs:{type:"DDR4",size:16}},
      {category:"RAM",componentId:"32d4",name:"32GB DDR4 3200MHz",price:7500,inStock:true,specs:{type:"DDR4",size:32}},
      {category:"RAM",componentId:"16d5",name:"16GB DDR5 4800MHz",price:5500,inStock:true,specs:{type:"DDR5",size:16}},
      {category:"RAM",componentId:"32d5",name:"32GB DDR5 4800MHz",price:10000,inStock:true,specs:{type:"DDR5",size:32}},
      // Storage
      {category:"Storage",componentId:"256ssd",name:"256GB NVMe SSD",price:2500,inStock:true,specs:{type:"NVMe",size:256}},
      {category:"Storage",componentId:"512ssd",name:"512GB NVMe SSD",price:3500,inStock:true,specs:{type:"NVMe",size:512}},
      {category:"Storage",componentId:"1tssd",name:"1TB NVMe SSD",price:6500,inStock:true,specs:{type:"NVMe",size:1024}},
      {category:"Storage",componentId:"1thdd",name:"1TB HDD 7200RPM",price:3200,inStock:true,specs:{type:"HDD",size:1024}},
      // GPU
      {category:"GPU",componentId:"none",name:"No GPU (Integrated Graphics)",price:0,inStock:true,specs:{vram:0}},
      {category:"GPU",componentId:"1650",name:"NVIDIA GTX 1650 4GB",price:14000,inStock:true,specs:{vram:4,brand:"NVIDIA"}},
      {category:"GPU",componentId:"3060",name:"NVIDIA RTX 3060 12GB",price:25000,inStock:true,specs:{vram:12,brand:"NVIDIA"}},
      {category:"GPU",componentId:"4060",name:"NVIDIA RTX 4060 8GB",price:32000,inStock:true,specs:{vram:8,brand:"NVIDIA"}},
      {category:"GPU",componentId:"rx6600",name:"AMD RX 6600 8GB",price:22000,inStock:true,specs:{vram:8,brand:"AMD"}},
      // Cabinet
      {category:"Cabinet",componentId:"basic",name:"Basic ATX Cabinet",price:2500,inStock:true,specs:{formFactor:"ATX"}},
      {category:"Cabinet",componentId:"mid",name:"Mid Tower ATX",price:4500,inStock:true,specs:{formFactor:"ATX"}},
      {category:"Cabinet",componentId:"midglass",name:"Mid Tower with Glass",price:5500,inStock:true,specs:{formFactor:"ATX"}},
      // PSU
      {category:"PSU",componentId:"450w",name:"450W 80+ Standard",price:3000,inStock:true,specs:{wattage:450,rating:"Standard"}},
      {category:"PSU",componentId:"550wb",name:"550W 80+ Bronze",price:4500,inStock:true,specs:{wattage:550,rating:"Bronze"}},
      {category:"PSU",componentId:"650wg",name:"650W 80+ Gold",price:6500,inStock:true,specs:{wattage:650,rating:"Gold"}},
      {category:"PSU",componentId:"750wg",name:"750W 80+ Gold",price:8000,inStock:true,specs:{wattage:750,rating:"Gold"}},
      // Cooler
      {category:"Cooler",componentId:"stock",name:"Stock Cooler (Included)",price:0,inStock:true,specs:{type:"Air"}},
      {category:"Cooler",componentId:"hm212",name:"Cooler Master Hyper 212",price:2500,inStock:true,specs:{type:"Air"}},
      {category:"Cooler",componentId:"aio240",name:"240mm AIO Liquid Cooler",price:6000,inStock:true,specs:{type:"Liquid"}},
    ];
    try{
      const res=await fetch(API+"/components/seed",{method:"POST",headers:{"Content-Type":"application/json",...adminHeaders()},body:JSON.stringify(defaults)});
      const d=await res.json();showToast(d.message||"Seeded");loadPcPrices();
    }catch{showToast("Seed failed","error");}
  }

  /* Service Jobs */
  async function loadServiceJobs(){
    setServiceLoading(true);
    try{
      const res=await fetch(API+"/service/all",{headers:adminHeaders()});
      const d=await res.json();
      if(!res.ok)throw new Error(d.error||"Error");
      setServiceJobs(Array.isArray(d)?d:[]);
    }catch(e){showToast(e.message,"error");setServiceJobs([]);}
    setServiceLoading(false);
  }
  async function updateJobStatus(jobId,status,note,estimatedCost){
    try{
      const body={status,note:note||""};
      if(estimatedCost!==undefined&&estimatedCost!=="") body.estimatedCost=Number(estimatedCost);
      const res=await fetch(API+"/service/"+jobId+"/status",{method:"PUT",headers:{"Content-Type":"application/json",...adminHeaders()},body:JSON.stringify(body)});
      if(!res.ok)throw new Error("Failed");
      showToast("Job updated — "+status);loadServiceJobs();
    }catch(e){showToast(e.message,"error");}
  }
  async function deleteServiceJob(jobId){
    try{await fetch(API+"/service/"+jobId,{method:"DELETE",headers:adminHeaders()});loadServiceJobs();}catch{}
  }

  function printServiceReport(jobs){
    const now=new Date();
    const monthStart=new Date(now.getFullYear(),now.getMonth(),1);
    const monthName=now.toLocaleString("en-IN",{month:"long",year:"numeric"});
    const thisMonth=jobs.filter(j=>new Date(j.createdAt)>=monthStart);
    const completed=thisMonth.filter(j=>j.status==="Completed");
    const pending=thisMonth.filter(j=>!["Completed","Cancelled"].includes(j.status));
    const cancelled=thisMonth.filter(j=>j.status==="Cancelled");
    const revenue=completed.reduce((s,j)=>s+(j.estimatedCost||0),0);

    // Issue frequency
    const issueCounts={};
    thisMonth.forEach(j=>{
      const key=(j.deviceType||"Other")+" — "+(j.issue||"General");
      issueCounts[key]=(issueCounts[key]||0)+1;
    });
    const topIssues=Object.entries(issueCounts).sort((a,b)=>b[1]-a[1]).slice(0,5);

    // Device breakdown
    const deviceCounts={};
    thisMonth.forEach(j=>{ deviceCounts[j.deviceType]=(deviceCounts[j.deviceType]||0)+1; });

    const rows=thisMonth.map(j=>`
      <tr>
        <td style="padding:7px 10px;border-bottom:1px solid #eee;font-family:monospace;font-size:11px;">${j.jobId}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #eee;">${j.customerName}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #eee;">${j.deviceType} ${j.brand||""}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #eee;font-size:11px;">${j.issue||"—"}</td>
        <td style="padding:7px 10px;border-bottom:1px solid #eee;text-align:center;">
          <span style="background:${j.status==="Completed"?"#dcfce7":j.status==="Cancelled"?"#fee2e2":"#fef9c3"};color:${j.status==="Completed"?"#15803d":j.status==="Cancelled"?"#dc2626":"#854d0e"};padding:2px 8px;font-size:10px;font-weight:700;">${j.status}</span>
        </td>
        <td style="padding:7px 10px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">${j.estimatedCost>0?"Rs."+j.estimatedCost.toLocaleString("en-IN"):"—"}</td>
      </tr>`).join("");

    const html=`<!DOCTYPE html>
<html><head><meta charset="UTF-8"/><title>Service Report — ${monthName}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:Arial,sans-serif;font-size:12px;color:#111;padding:28px;}
  .header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0B1F5E;padding-bottom:14px;margin-bottom:20px;}
  .store-name{font-size:20px;font-weight:900;color:#0B1F5E;}
  .store-name span{color:#CC1A1A;}
  h2{color:#0B1F5E;font-size:16px;margin-bottom:4px;}
  .kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:20px;}
  .kpi{border:1px solid #e2e4ea;padding:14px;text-align:center;}
  .kpi .num{font-size:28px;font-weight:800;color:#0B1F5E;}
  .kpi .lbl{font-size:10px;color:#888;text-transform:uppercase;letter-spacing:.06em;margin-top:4px;}
  .kpi.green .num{color:#16a34a;}
  .kpi.red .num{color:#CC1A1A;}
  .section{margin-bottom:20px;}
  .section h3{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#888;margin-bottom:10px;border-bottom:1px solid #eee;padding-bottom:6px;}
  table{width:100%;border-collapse:collapse;}
  th{background:#0B1F5E;color:#fff;padding:8px 10px;font-size:10px;text-transform:uppercase;letter-spacing:.05em;font-weight:700;}
  @media print{button{display:none;}}
</style>
</head>
<body>
<div class="header">
  <div>
    <div class="store-name">AD<span>V</span>ANTAGE SILCHAR</div>
    <div style="font-size:11px;color:#666;margin-top:4px;">${STORE_ADDRESS}</div>
  </div>
  <div style="text-align:right;">
    <h2>Service Department Report</h2>
    <div style="font-size:13px;color:#888;">${monthName}</div>
    <div style="font-size:11px;color:#aaa;">Generated: ${now.toLocaleDateString("en-IN",{day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"})}</div>
  </div>
</div>

<div class="kpi-grid">
  <div class="kpi"><div class="num">${thisMonth.length}</div><div class="lbl">Total Jobs</div></div>
  <div class="kpi green"><div class="num">${completed.length}</div><div class="lbl">Completed</div></div>
  <div class="kpi"><div class="num">${pending.length}</div><div class="lbl">Pending</div></div>
  <div class="kpi ${revenue>0?"green":""}"><div class="num">${revenue>0?"Rs."+revenue.toLocaleString("en-IN"):"—"}</div><div class="lbl">Est. Revenue</div></div>
</div>

<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
  <div class="section">
    <h3>Top Issues</h3>
    ${topIssues.map(([issue,count])=>`
      <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #f5f5f5;font-size:12px;">
        <span>${issue}</span><strong>${count}</strong>
      </div>`).join("")||"<div style='color:#aaa;font-size:12px;'>No data</div>"}
  </div>
  <div class="section">
    <h3>By Device Type</h3>
    ${Object.entries(deviceCounts).map(([dev,cnt])=>`
      <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #f5f5f5;font-size:12px;">
        <span>${dev}</span><strong>${cnt}</strong>
      </div>`).join("")||"<div style='color:#aaa;font-size:12px;'>No data</div>"}
  </div>
</div>

<div class="section">
  <h3>All Jobs This Month (${thisMonth.length})</h3>
  ${thisMonth.length>0?`
  <table>
    <thead><tr>
      <th>Job ID</th><th style="text-align:left;">Customer</th><th style="text-align:left;">Device</th><th style="text-align:left;">Issue</th><th>Status</th><th style="text-align:right;">Est. Cost</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`:"<div style='color:#aaa;padding:20px;text-align:center;'>No jobs this month</div>"}
</div>

<div style="margin-top:24px;padding:14px;background:#f5f7fa;border:1px solid #e2e4ea;display:flex;justify-content:space-between;font-size:12px;">
  <span><strong>Completed:</strong> ${completed.length} &nbsp;|&nbsp; <strong>Pending:</strong> ${pending.length} &nbsp;|&nbsp; <strong>Cancelled:</strong> ${cancelled.length}</span>
  <span><strong>Estimated Revenue:</strong> ${revenue>0?"Rs."+revenue.toLocaleString("en-IN"):"Not recorded"}</span>
</div>

<button onclick="window.print()" style="margin-top:20px;background:#0B1F5E;color:#fff;border:none;padding:10px 28px;font-size:13px;cursor:pointer;">Print / Save as PDF</button>
</body></html>`;

    const w=window.open("","_blank");
    w.document.write(html);
    w.document.close();
    setTimeout(()=>w.print(),500);
  }

  async function addNoteToJob(jobId, note){
    try{
      const res=await fetch(API+"/service/"+jobId+"/note",{
        method:"POST",
        headers:{"Content-Type":"application/json",...adminHeaders()},
        body:JSON.stringify({note})
      });
      if(!res.ok) throw new Error("Failed");
      showToast("Note added");
      loadServiceJobs();
    }catch(e){showToast(e.message,"error");}
  }

  /* Analytics */
  async function loadAnalytics(){
    setAnalyticsLoading(true);
    try{
      const[inqRes,svcRes]=await Promise.all([
        fetch(API+"/inquiries",{headers:adminHeaders()}),
        fetch(API+"/service/all",{headers:adminHeaders()}),
      ]);
      const inqRaw=inqRes.ok?await inqRes.json():[];
      const svcRaw=svcRes.ok?await svcRes.json():[];
      const inqData=Array.isArray(inqRaw)?inqRaw:[];
      const svcData=Array.isArray(svcRaw)?svcRaw:[];
      const now=new Date();
      const last7=new Date(now-7*864e5);
      const last30=new Date(now-30*864e5);
      const prodCount={};
      inqData.forEach(i=>{if(i.product&&i.product!=="General"){prodCount[i.product]=(prodCount[i.product]||0)+1;}});
      const topProducts=Object.entries(prodCount).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([name,count])=>({name,count}));
      const dailyMap={};
      for(let i=6;i>=0;i--){
        const d=new Date(now-i*864e5);
        const key=d.toLocaleDateString("en-IN",{day:"numeric",month:"short"});
        dailyMap[key]=0;
      }
      inqData.filter(i=>new Date(i.createdAt)>last7).forEach(i=>{
        const key=new Date(i.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"});
        if(dailyMap[key]!==undefined)dailyMap[key]++;
      });
      setAnalytics({
        totalEnquiries:inqData.length,
        enquiriesLast7:inqData.filter(i=>new Date(i.createdAt)>last7).length,
        enquiriesLast30:inqData.filter(i=>new Date(i.createdAt)>last30).length,
        unread:inqData.filter(i=>!i.read).length,
        totalProducts:products.length,
        outOfStock:products.filter(p=>p.inStock===false).length,
        outOfStockList:products.filter(p=>p.inStock===false),
        activeJobs:svcData.filter(j=>!["Completed","Cancelled"].includes(j.status)).length,
        totalServiceJobs:svcData.length,
        topProducts,
        dailyEnquiries:Object.entries(dailyMap).map(([date,count])=>({date,count})),
      });
    }catch(e){showToast(e.message,"error");}
    setAnalyticsLoading(false);
  }

  const[invoiceData,setInvoiceData]=useState(null);

  function generateInvoice(inq){
    setInvoiceData(inq);
  }
  async function loadAllReviews(){
    setRevLoading(true);
    try{
      const res=await fetch(API+"/reviews",{headers:adminHeaders()});
      const d=await res.json();
      if(res.ok) setAllReviews(Array.isArray(d)?d:[]);
    }catch{}
    setRevLoading(false);
  }

  async function deleteReview(id){
    try{await fetch(API+"/reviews/"+id,{method:"DELETE",headers:adminHeaders()});loadAllReviews();}catch{}
  }

  const[customers,setCustomers]=useState([]);
  const[custLoading,setCustLoading]=useState(false);

  async function loadCustomers(){
    setCustLoading(true);
    try{
      const res=await fetch(API+"/auth/all-users",{headers:adminHeaders()});
      const d=await res.json();
      if(res.ok) setCustomers(Array.isArray(d)?d:[]);
    }catch{}
    setCustLoading(false);
  }
  function saveBanner(){localStorage.setItem("advantage_banner",bannerText);setBannerSaved(true);setTimeout(()=>setBannerSaved(false),2000);showToast("Banner saved. Refresh website to see it.");}

  /* Products */
  function handleSave(){
    if(!form.name.trim()||!form.price.trim()){showToast("Name and Price required","error");return;}
    const spec=form.spec.trim()||Object.values(form.specs).filter(Boolean).slice(0,4).join(" · ");
    const highlights=form.highlights.filter(h=>h.trim());
    if(editId!==null){
      const existing=products.find(p=>p.id===editId);
      // Save price history if price changed
      const priceHistory=existing?.priceHistory||[];
      if(existing&&existing.price!==form.price.trim()){
        priceHistory.unshift({price:existing.price,date:new Date().toISOString()});
      }
      persist(products.map(p=>p.id===editId?{...form,id:editId,spec,highlights,priceHistory:priceHistory.slice(0,5)}:p));
      showToast('"'+form.name+'" updated');
    }else{
      persist([...products,{...form,id:Date.now(),spec,highlights,priceHistory:[]}]);
      showToast('"'+form.name+'" added');
    }
    setForm(EMPTY);setEditId(null);setTab("products");
  }
  function handleEdit(p){
    setForm({name:p.name,cat:p.cat,price:p.price,icon:p.icon||"💻",isNew:p.isNew||false,inStock:p.inStock!==false,onOrder:p.onOrder||false,orderDays:p.orderDays||"3-5",badge:p.badge||"",useCases:p.useCases||[],quantity:p.quantity||"",lowStockAt:p.lowStockAt||"3",image:p.image||"",images:p.images||(p.image?[p.image]:[]),spec:p.spec||"",specs:p.specs||{},highlights:p.highlights?.length?p.highlights:["","","",""],faqs:p.faqs?.length?p.faqs:[{q:"",a:""},{q:"",a:""}]});
    setEditId(p.id);setTab("add");window.scrollTo({top:0,behavior:"smooth"});
  }
  function handleDelete(id){persist(products.filter(p=>p.id!==id));setDelConfirm(null);showToast("Product deleted","error");}
  function toggleNew(id){persist(products.map(p=>p.id===id?{...p,isNew:!p.isNew}:p));}
  function toggleStock(id){persist(products.map(p=>p.id===id?{...p,inStock:p.inStock===false}:p));}

  const lowStockProducts=products.filter(isLowStock);
  const filtered=filterCat==="All"?products:filterCat==="__LOW_STOCK__"?lowStockProducts:products.filter(p=>p.cat===filterCat);
  const newCount=inquiries.filter(i=>!i.read).length;

  /* ─── Styles ─────────────────────────────────────────────────── */
  const pendingOrderCount=orders.filter(o=>o.status==="Pending").length;
  const TABS=[
    {key:"products",label:"Products ("+products.length+")"},
    {key:"add",label:editId!==null?"Edit Product":"Add Product"},
    {key:"orders",label:"Orders"+(pendingOrderCount>0?" ("+pendingOrderCount+")":""),onClick:()=>loadOrders()},
    {key:"invoices",label:"Invoices ("+invoices.length+")",onClick:()=>loadInvoices()},
    {key:"purchases",label:"Purchases ("+purchases.length+")",onClick:()=>loadPurchases()},
    {key:"inquiries",label:"Enquiries"+(newCount>0?" ("+newCount+")":""),onClick:()=>loadInquiries()},
    {key:"pcprices",label:"PC Prices",onClick:()=>loadPcPrices()},
    {key:"service",label:"Service Jobs",onClick:()=>loadServiceJobs()},
    {key:"reviews",label:"Reviews",onClick:()=>loadAllReviews()},
    {key:"customers",label:"Customers",onClick:()=>loadCustomers()},
    {key:"quotation",label:"Quotation"},
    {key:"analytics",label:"Analytics",onClick:()=>loadAnalytics()},
    {key:"settings",label:"Settings",onClick:()=>loadSettings()},
    {key:"banner",label:"Banner"},
  ];

  const STATUS_LIST=["Received","Diagnosed","In Progress","Ready for Pickup","Completed","Cancelled"];
  const STATUS_COLOR={"Received":"#d97706","Diagnosed":"#0891b2","In Progress":"#7c3aed","Ready for Pickup":"#16a34a","Completed":"#16a34a","Cancelled":"#dc2626"};

  /* ─── Login ──────────────────────────────────────────────────── */
  if(!authed) return(
    <div style={{minHeight:"100vh",background:GREY,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'DM Sans',sans-serif",padding:20}}>
      <style>{"@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');*{box-sizing:border-box;margin:0;padding:0;}"}</style>
      <div style={{background:"#fff",width:"100%",maxWidth:380,padding:"40px 36px",border:"1px solid "+BORDER}}>
        <div style={{display:"flex",alignItems:"center",marginBottom:32}}>
          <div style={{background:NAVY,padding:"5px 12px",display:"flex",alignItems:"center"}}>
            <span style={{fontSize:18,fontWeight:800,color:"#fff"}}>AD</span>
            <span style={{fontSize:18,fontWeight:800,color:RED}}>V</span>
            <span style={{fontSize:18,fontWeight:800,color:"#fff"}}>ANTAGE</span>
          </div>
          <div style={{background:"#fff",border:"1px solid "+NAVY,padding:"2px 8px",display:"flex",alignItems:"center"}}>
            <span style={{fontSize:8,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:NAVY}}>ADMIN</span>
          </div>
        </div>
        <div style={{fontSize:11,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"#aaa",marginBottom:6}}>Server-Verified Admin Access</div>
        <div style={{fontSize:22,fontWeight:800,color:NAVY,marginBottom:8}}>Sign In</div>
        <div style={{fontSize:12,color:"#777",marginBottom:20}}>Enter administrator password to receive a signed session token.</div>
        <input type="password" placeholder="Enter Admin Password" value={pw} autoFocus
          onChange={e=>{setPw(e.target.value);setPwErr("");}}
          onKeyDown={e=>e.key==="Enter"&&handleAdminLogin()}
          style={{...INP,borderColor:pwErr?RED:BORDER,marginBottom:8,padding:"11px 12px",fontSize:14}}
          onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=pwErr?RED:BORDER}/>
        {pwErr&&<div style={{fontSize:12,color:RED,marginBottom:10}}>{pwErr}</div>}
        <button onClick={handleAdminLogin} disabled={pwLoading}
          style={{width:"100%",background:NAVY,color:"#fff",border:"none",padding:"12px",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",letterSpacing:".04em",opacity:pwLoading?.7:1}}>
          {pwLoading?"Verifying...":"Sign In"}
        </button>
        <button onClick={onExit} style={{width:"100%",marginTop:10,background:"none",border:"none",fontSize:12,color:"#aaa",cursor:"pointer",padding:"8px 0",fontFamily:"inherit"}}>Back to website</button>
      </div>
    </div>
  );

  /* ─── Main ───────────────────────────────────────────────────── */
  return(
    <div style={{minHeight:"100vh",background:GREY,fontFamily:"'DM Sans',sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        .adm-inp{width:100%;border:1px solid ${BORDER};padding:9px 12px;font-size:13px;outline:none;background:#fff;font-family:inherit;color:#111;transition:border-color .15s;}
        .adm-inp:focus{border-color:${NAVY};}
        .adm-inp select{appearance:none;}
      `}</style>

      {/* Top bar */}
      <div style={{background:NAVY,height:52,display:"flex",alignItems:"center",justifyContent:"space-between",padding:"0 32px",position:"sticky",top:0,zIndex:100}}>
        <div style={{display:"flex",alignItems:"center"}}>
          <div style={{background:"rgba(255,255,255,.08)",padding:"4px 10px",display:"flex",alignItems:"center"}}>
            <span style={{fontSize:15,fontWeight:800,color:"#fff"}}>AD</span>
            <span style={{fontSize:15,fontWeight:800,color:RED}}>V</span>
            <span style={{fontSize:15,fontWeight:800,color:"#fff"}}>ANTAGE</span>
          </div>
          <div style={{borderLeft:"2px solid "+RED,marginLeft:0,padding:"2px 8px"}}>
            <span style={{fontSize:9,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"rgba(255,255,255,.5)"}}>ADMIN PANEL</span>
          </div>
        </div>
        <div style={{display:"flex",gap:10,alignItems:"center"}}>
          {(()=>{
            const st=getStoreStatus(storeSettings);
            return(
              <button
                onClick={()=>saveSettings({...storeSettings,holidayClosed:!storeSettings.holidayClosed,holidayReason:storeSettings.holidayReason||(!storeSettings.holidayClosed?"Holiday / Closed Today":"")})}
                title="Click to toggle Holiday Shutter status"
                style={{
                  background:st.isHoliday?"rgba(239,68,68,.25)":"rgba(34,197,94,.2)",
                  color:st.isHoliday?"#fecaca":"#86efac",
                  border:"1px solid "+(st.isHoliday?"rgba(252,165,165,.45)":"rgba(134,239,172,.4)"),
                  padding:"5px 12px",fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"inherit",borderRadius:20
                }}>
                {st.dot} {st.isHoliday?"Holiday Closed (Click to Re-open)":st.shortLabel}
              </button>
            );
          })()}
          <span style={{fontSize:11,color:"rgba(255,255,255,.35)"}}>{products.length} products</span>
          <button onClick={onExit} style={{background:"none",border:"1px solid rgba(255,255,255,.2)",color:"rgba(255,255,255,.7)",padding:"6px 14px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit",letterSpacing:".04em"}}>View Website</button>
          <button onClick={()=>{setAuthed(false);setAdminToken("");setPw("");}} style={{background:"none",border:"none",color:"rgba(255,255,255,.3)",padding:"6px 10px",fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>Logout</button>
        </div>
      </div>

      <div style={{maxWidth:1200,margin:"0 auto",padding:"28px 24px"}}>

        {/* Stats */}
        <div style={{display:"flex",gap:10,marginBottom:20,flexWrap:"wrap"}}>
          <Stat label="Total Products" value={products.length} onClick={()=>{setTab("products");setFilterCat("All");}} active={tab==="products"&&filterCat==="All"}/>
          {CATS.map(c=><Stat key={c} label={c.replace(" & CCTV","")} value={products.filter(p=>p.cat===c).length} onClick={()=>{setTab("products");setFilterCat(c);}} active={tab==="products"&&filterCat===c}/>)}
          <Stat label="New" value={products.filter(p=>p.isNew).length}/>
          <Stat
            label="Low Stock"
            value={lowStockProducts.length}
            warn={lowStockProducts.length>0}
            active={tab==="products"&&filterCat==="__LOW_STOCK__"}
            onClick={()=>{setTab("products");setFilterCat("__LOW_STOCK__");}}
          />
          <Stat label="Out of Stock" value={products.filter(p=>p.inStock===false).length} alert/>
        </div>

        <SeedBanner products={products} adminHeaders={adminHeaders}/>

        {/* Tabs */}
        <div style={{display:"flex",gap:0,marginBottom:24,borderBottom:"2px solid "+BORDER,flexWrap:"wrap"}}>
          {TABS.map(t=>(
            <button key={t.key}
              onClick={()=>{setTab(t.key);t.onClick&&t.onClick();if(!editId&&t.key==="add")setForm(EMPTY);}}
              style={{padding:"10px 18px",fontSize:12,fontWeight:600,border:"none",background:"none",cursor:"pointer",fontFamily:"inherit",letterSpacing:".03em",color:tab===t.key?NAVY:"#888",borderBottom:"2px solid "+(tab===t.key?NAVY:"transparent"),marginBottom:-2,transition:"all .15s",whiteSpace:"nowrap"}}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ══ PRODUCTS ══ */}
        {tab==="products"&&(
          <div>
            <div style={{display:"flex",gap:8,marginBottom:18,flexWrap:"wrap",justifyContent:"space-between",alignItems:"center"}}>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {["All",...CATS].map(c=>(
                  <button key={c} onClick={()=>setFilterCat(c)}
                    style={{padding:"5px 14px",fontSize:12,fontWeight:600,border:"1px solid "+(filterCat===c?NAVY:BORDER),background:filterCat===c?NAVY:"#fff",color:filterCat===c?"#fff":"#555",cursor:"pointer",fontFamily:"inherit",transition:"all .15s"}}>
                    {c}
                  </button>
                ))}
                <button onClick={()=>setFilterCat("__LOW_STOCK__")}
                  style={{
                    padding:"5px 14px",
                    fontSize:12,
                    fontWeight:700,
                    border:"1px solid "+(filterCat==="__LOW_STOCK__"?"#b45309":lowStockProducts.length>0?"#f59e0b":BORDER),
                    background:filterCat==="__LOW_STOCK__"?"#b45309":lowStockProducts.length>0?"#fffbeb":"#fff",
                    color:filterCat==="__LOW_STOCK__"?"#fff":lowStockProducts.length>0?"#b45309":"#666",
                    cursor:"pointer",
                    fontFamily:"inherit",
                    transition:"all .15s",
                  }}>
                  Low Stock Items ({lowStockProducts.length})
                </button>
              </div>
              <div style={{display:"flex",gap:8}}>
                <button onClick={()=>document.getElementById("csv-import").click()}
                  style={{background:"none",border:"1px solid "+NAVY,padding:"5px 14px",fontSize:11,fontWeight:600,color:NAVY,cursor:"pointer",fontFamily:"inherit"}}>
                  Import CSV
                </button>
                <input id="csv-import" type="file" accept=".csv" style={{display:"none"}} onChange={e=>{
                  const file=e.target.files[0];
                  if(!file) return;
                  const reader=new FileReader();
                  reader.onload=ev=>{
                    try{
                      const text=ev.target.result;
                      const lines=text.split("\n").filter(l=>l.trim());
                      const headers=lines[0].split(",").map(h=>h.trim().toLowerCase());
                      const imported=[];
                      for(let i=1;i<lines.length;i++){
                        // Simple CSV parse (handles quoted fields)
                        const vals=[];
                        let cur="",inQ=false;
                        for(const ch of lines[i]){
                          if(ch==='"') inQ=!inQ;
                          else if(ch===','&&!inQ){vals.push(cur);cur="";}
                          else cur+=ch;
                        }
                        vals.push(cur);
                        const row={};
                        headers.forEach((h,idx)=>row[h]=(vals[idx]||"").trim());
                        if(row.name&&row.price){
                          imported.push({
                            id:Date.now()+i,
                            name:row.name,
                            cat:row.category||row.cat||"Laptops",
                            price:row.price,
                            icon:row.icon||"💻",
                            isNew:row.isnew==="true"||row.isnew==="yes",
                            inStock:row.instock!=="false"&&row.instock!=="no",
                            image:row.image||"",
                            images:row.image?[row.image]:[],
                            spec:row.spec||row.summary||"",
                            specs:{},
                            highlights:(row.highlights||"").split("|").filter(Boolean),
                          });
                        }
                      }
                      if(imported.length>0){
                        persist([...products,...imported]);
                        showToast(imported.length+" products imported from CSV");
                      }else{
                        showToast("No valid rows found. Check CSV format.","error");
                      }
                    }catch(err){
                      showToast("Failed to parse CSV: "+err.message,"error");
                    }
                    e.target.value="";
                  };
                  reader.readAsText(file);
                }}/>
                <button onClick={()=>{
                  const headers=["name","category","price","icon","isNew","inStock","image","spec","highlights"];
                  const rows=products.map(p=>[
                    '"'+p.name.replace(/"/g,'""')+'"',
                    p.cat, p.price, p.icon||"", p.isNew?"true":"false",
                    p.inStock===false?"false":"true",
                    p.image||"",
                    '"'+(p.spec||"").replace(/"/g,'""')+'"',
                    '"'+(p.highlights||[]).join("|")+'"'
                  ].join(","));
                  const csv=[headers.join(","),...rows].join("\n");
                  const blob=new Blob([csv],{type:"text/csv"});
                  const url=URL.createObjectURL(blob);
                  const a=document.createElement("a");
                  a.href=url; a.download="advantage-products.csv";
                  a.click();
                  URL.revokeObjectURL(url);
                }} style={{background:"none",border:"1px solid "+BORDER,padding:"5px 14px",fontSize:11,fontWeight:600,color:"#888",cursor:"pointer",fontFamily:"inherit"}}>
                  Export CSV
                </button>
                <button onClick={()=>window.confirm("Reset to defaults?")&&persist(defaultProducts)}
                  style={{background:"none",border:"1px solid "+BORDER,padding:"5px 14px",fontSize:11,fontWeight:600,color:"#888",cursor:"pointer",fontFamily:"inherit"}}>
                  Reset to Defaults
                </button>
              </div>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {filtered.length===0&&<div style={{textAlign:"center",padding:"48px",background:"#fff",border:"1px solid "+BORDER,color:"#aaa",fontSize:13}}>No products in this category.</div>}
              {filtered.map(p=>{
                const low=isLowStock(p);
                const hasQty=p.quantity!==undefined&&p.quantity!==null&&p.quantity!=="";
                return(
                <div key={p.id} style={{background:low?"#fffdf5":"#fff",border:"1px solid "+(low?"#fcd34d":BORDER),padding:"12px 16px",display:"flex",alignItems:"center",gap:14,transition:"border-color .15s"}}
                  onMouseEnter={e=>e.currentTarget.style.borderColor=NAVY}
                  onMouseLeave={e=>e.currentTarget.style.borderColor=low?"#fcd34d":BORDER}>
                  {p.image?<img src={p.image} alt="" style={{width:44,height:44,objectFit:"contain",flexShrink:0}}/>:<div style={{width:44,height:44,background:GREY,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>{p.icon}</div>}
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:2,flexWrap:"wrap"}}>
                      <span style={{fontWeight:700,fontSize:14,color:NAVY}}>{p.name}</span>
                      {p.isNew&&<span style={{background:RED,color:"#fff",fontSize:9,fontWeight:700,padding:"1px 6px",letterSpacing:".06em",textTransform:"uppercase"}}>NEW</span>}
                      {p.inStock===false&&<span style={{background:"#fff",color:"#dc2626",border:"1px solid #dc2626",fontSize:9,fontWeight:700,padding:"1px 6px",letterSpacing:".06em",textTransform:"uppercase"}}>OUT OF STOCK</span>}
                      {hasQty&&<span style={{background:low?"#fef3c7":"#f0fdf4",color:low?"#b45309":"#15803d",border:"1px solid "+(low?"#f59e0b":"#86efac"),fontSize:9,fontWeight:700,padding:"1px 6px",letterSpacing:".04em",textTransform:"uppercase"}}>Qty: {p.quantity}{low?" (Low)":""}</span>}
                    </div>
                    <div style={{fontSize:11,color:"#aaa"}}>{p.cat} &nbsp;·&nbsp; {p.spec}</div>
                  </div>
                  <InlinePrice product={p} onSave={newPrice=>{
                    const priceHistory=p.priceHistory||[];
                    if(p.price!==newPrice) priceHistory.unshift({price:p.price,date:new Date().toISOString()});
                    persist(products.map(x=>x.id===p.id?{...x,price:newPrice,priceHistory:priceHistory.slice(0,5)}:x));
                    showToast("Price updated");
                  }}/>
                  <div style={{display:"flex",gap:6,flexShrink:0,flexWrap:"wrap"}}>
                    <button onClick={()=>{setRestockPrefill(p);setTab("purchases");loadPurchases();}}
                      style={{padding:"4px 10px",fontSize:11,fontWeight:700,border:"1px solid #f59e0b",background:"#fffbeb",color:"#b45309",cursor:"pointer",fontFamily:"inherit"}}>
                      + Restock
                    </button>
                    <button onClick={()=>toggleNew(p.id)} style={{padding:"4px 10px",fontSize:11,fontWeight:600,border:"1px solid "+BORDER,background:"#fff",color:p.isNew?RED:"#888",cursor:"pointer",fontFamily:"inherit"}}>
                      {p.isNew?"Remove New":"Mark New"}
                    </button>
                    <button onClick={()=>toggleStock(p.id)} style={{padding:"4px 10px",fontSize:11,fontWeight:600,border:"1px solid "+BORDER,background:"#fff",color:p.inStock===false&&!p.onOrder?"#d97706":p.onOrder?"#d97706":"#16a34a",cursor:"pointer",fontFamily:"inherit"}}>
                      {p.onOrder?"On Order":p.inStock===false?"Mark In Stock":"Mark Out"}
                    </button>
                    <button onClick={()=>{
                      const dup={...p,id:Date.now(),name:p.name+" (Copy)",isNew:false};
                      persist([...products,dup]);
                      handleEdit(dup);
                      showToast("Duplicated — edit and save");
                    }} style={{padding:"4px 10px",fontSize:11,fontWeight:600,border:"1px solid "+BORDER,background:"#fff",color:"#555",cursor:"pointer",fontFamily:"inherit"}}>
                      Duplicate
                    </button>
                    <button onClick={()=>handleEdit(p)} style={{padding:"4px 12px",fontSize:11,fontWeight:600,border:"1px solid "+NAVY,background:"#fff",color:NAVY,cursor:"pointer",fontFamily:"inherit"}}>Edit</button>
                    <button onClick={()=>setDelConfirm(p.id)} style={{padding:"4px 12px",fontSize:11,fontWeight:600,border:"1px solid "+BORDER,background:"#fff",color:RED,cursor:"pointer",fontFamily:"inherit"}}>Delete</button>
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ══ ADD / EDIT ══ */}
        {tab==="add"&&(
          <div style={{display:"grid",gridTemplateColumns:"1fr 300px",gap:20,alignItems:"start"}}>
            <div style={{display:"flex",flexDirection:"column",gap:16}}>

              {/* Basic */}
              <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:NAVY,marginBottom:14}}>Basic Info</div>
                <div style={{display:"flex",flexDirection:"column",gap:10}}>
                  <div>
                    <label style={{fontSize:11,color:"#888",fontWeight:600,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Product Name *</label>
                    <input className="adm-inp" value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))} placeholder="e.g. HP Pavilion 15"
                      onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                  </div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                    <div>
                      <label style={{fontSize:11,color:"#888",fontWeight:600,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Category</label>
                      <select className="adm-inp" value={form.cat} onChange={e=>setForm(f=>({...f,cat:e.target.value,specs:{}}))}
                        onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}>
                        {CATS.map(c=><option key={c}>{c}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={{fontSize:11,color:"#888",fontWeight:600,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Price *</label>
                      <input className="adm-inp" placeholder="e.g. Rs.52,990" value={form.price} onChange={e=>setForm(f=>({...f,price:e.target.value}))}
                        onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:20,flexWrap:"wrap"}}>
                    <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontSize:13,fontWeight:500,color:NAVY}}>
                      <input type="checkbox" checked={form.isNew} onChange={e=>setForm(f=>({...f,isNew:e.target.checked}))} style={{accentColor:RED,width:14,height:14}}/>
                      Mark as New
                    </label>
                    <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontSize:13,fontWeight:500,color:"#16a34a"}}>
                      <input type="checkbox" checked={form.inStock!==false&&!form.onOrder} onChange={e=>setForm(f=>({...f,inStock:e.target.checked,onOrder:false}))} style={{accentColor:"#16a34a",width:14,height:14}}/>
                      In Stock
                    </label>
                    <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontSize:13,fontWeight:500,color:"#d97706"}}>
                      <input type="checkbox" checked={!!form.onOrder} onChange={e=>setForm(f=>({...f,onOrder:e.target.checked,inStock:e.target.checked?false:f.inStock}))} style={{accentColor:"#d97706",width:14,height:14}}/>
                      Available on Order
                    </label>
                    {form.onOrder&&(
                      <div style={{display:"flex",alignItems:"center",gap:6}}>
                        <span style={{fontSize:12,color:"#888"}}>Days:</span>
                        <input value={form.orderDays||"3-5"} onChange={e=>setForm(f=>({...f,orderDays:e.target.value}))}
                          placeholder="3-5" style={{width:60,border:"1px solid #dde2f0",padding:"3px 8px",fontSize:12,fontFamily:"inherit",outline:"none"}}/>
                      </div>
                    )}
                    <label style={{display:"flex",alignItems:"center",gap:6,cursor:"pointer",fontSize:13,fontWeight:500,color:"#7c3aed"}}>
                      <input type="checkbox" checked={!!form.studentPick} onChange={e=>setForm(f=>({...f,studentPick:e.target.checked}))} style={{accentColor:"#7c3aed",width:14,height:14}}/>
                      Student Pick
                    </label>
                  </div>
                  {form.studentPick&&(
                    <div style={{marginTop:8}}>
                      <label style={{fontSize:10,color:"#888",fontWeight:700,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Student Note (optional)</label>
                      <input className="adm-inp" value={form.studentNote||""} onChange={e=>setForm(f=>({...f,studentNote:e.target.value}))}
                        placeholder="e.g. Approved for NIT CSE labs · Good for Assam University students"
                        onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                    </div>
                  )}
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                    <div>
                      <label style={{fontSize:11,color:"#888",fontWeight:600,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Stock Quantity</label>
                      <input className="adm-inp" type="number" min="0" placeholder="e.g. 5" value={form.quantity}
                        onChange={e=>setForm(f=>({...f,quantity:e.target.value,inStock:e.target.value===""?f.inStock:Number(e.target.value)>0}))}
                        onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                      <div style={{fontSize:10,color:"#aaa",marginTop:3}}>Leave blank if not tracking quantity</div>
                    </div>
                    <div>
                      <label style={{fontSize:11,color:"#888",fontWeight:600,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Low Stock Alert Below</label>
                      <input className="adm-inp" type="number" min="1" placeholder="3" value={form.lowStockAt}
                        onChange={e=>setForm(f=>({...f,lowStockAt:e.target.value}))}
                        onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                      <div style={{fontSize:10,color:"#aaa",marginTop:3}}>Show warning when stock falls below this</div>
                    </div>
                  </div>
                  <div>
                    <label style={{fontSize:11,color:"#888",fontWeight:600,display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Promotional Badge</label>
                    <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                      {["","Hot Deal","Best Seller","Limited Stock","Clearance","New Arrival"].map(b=>(
                        <button key={b} type="button" onClick={()=>setForm(f=>({...f,badge:b}))}
                          style={{padding:"4px 12px",fontSize:11,fontWeight:600,border:"1px solid "+(form.badge===b?NAVY:BORDER),background:form.badge===b?NAVY:"#fff",color:form.badge===b?"#fff":"#555",cursor:"pointer",fontFamily:"inherit",transition:"all .15s"}}>
                          {b||"None"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Use Cases */}
              <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:NAVY,marginBottom:6}}>Best For (Use Cases)</div>
                <div style={{fontSize:11,color:"#aaa",marginBottom:12}}>Tag this product so customers can filter by what they need it for.</div>
                <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                  {USE_CASES.map(u=>{
                    const sel=(form.useCases||[]).includes(u);
                    return(
                      <button key={u} type="button" onClick={()=>setForm(f=>({...f,useCases:sel?(f.useCases||[]).filter(x=>x!==u):[...(f.useCases||[]),u]}))}
                        style={{padding:"5px 14px",fontSize:12,fontWeight:600,border:"1px solid "+(sel?NAVY:BORDER),background:sel?NAVY:"#fff",color:sel?"#fff":"#555",cursor:"pointer",fontFamily:"inherit",transition:"all .15s"}}>
                        {u}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Image Gallery */}
              <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:NAVY,marginBottom:14}}>Product Images</div>
                <div style={{border:"1px dashed "+BORDER,padding:20,textAlign:"center",background:GREY,cursor:"pointer",marginBottom:12}}
                  onClick={()=>document.getElementById("img-up").click()}
                  onDragOver={e=>e.preventDefault()}
                  onDrop={e=>{
                    e.preventDefault();
                    const files=Array.from(e.dataTransfer.files).filter(f=>f.type.startsWith("image/"));
                    files.forEach(f=>{
                      const r=new FileReader();
                      r.onload=ev=>setForm(fm=>({
                        ...fm,
                        image: fm.image||ev.target.result,
                        images: [...(fm.images||[]), ev.target.result]
                      }));
                      r.readAsDataURL(f);
                    });
                  }}>
                  <input id="img-up" type="file" accept="image/*" multiple style={{display:"none"}}
                    onChange={e=>{
                      const files=Array.from(e.target.files);
                      files.forEach(f=>{
                        const r=new FileReader();
                        r.onload=ev=>setForm(fm=>({
                          ...fm,
                          image: fm.image||ev.target.result,
                          images: [...(fm.images||[]), ev.target.result]
                        }));
                        r.readAsDataURL(f);
                      });
                    }}/>
                  <div style={{fontSize:12,color:"#aaa"}}>Click or drag to upload — multiple images allowed</div>
                </div>

                {/* Thumbnail grid */}
                {(form.images&&form.images.length>0)&&(
                  <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,marginBottom:12}}>
                    {form.images.map((img,i)=>(
                      <div key={i} style={{position:"relative",border:"2px solid "+(form.image===img?NAVY:BORDER),background:"#fff",padding:4,cursor:"pointer"}}
                        onClick={()=>setForm(f=>({...f,image:img}))}>
                        <img src={img} alt="" style={{width:"100%",height:60,objectFit:"contain"}}/>
                        {form.image===img&&<div style={{position:"absolute",bottom:2,left:2,background:NAVY,color:"#fff",fontSize:8,fontWeight:700,padding:"1px 5px"}}>MAIN</div>}
                        <button onClick={e=>{
                          e.stopPropagation();
                          setForm(f=>{
                            const newImages=f.images.filter((_,idx)=>idx!==i);
                            return {...f, images:newImages, image: f.image===img?(newImages[0]||""):f.image};
                          });
                        }} style={{position:"absolute",top:-6,right:-6,background:RED,color:"#fff",border:"none",width:16,height:16,borderRadius:"50%",fontSize:9,cursor:"pointer",fontWeight:700,lineHeight:1}}>×</button>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{fontSize:10,color:"#aaa",marginBottom:10}}>Click a thumbnail to set it as the main image. First upload becomes main by default.</div>

                <label style={{fontSize:11,color:"#888",fontWeight:600,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Or paste image URL</label>
                <div style={{display:"flex",gap:8}}>
                  <input id="img-url-inp" className="adm-inp" placeholder="https://..." onKeyDown={e=>{
                    if(e.key==="Enter"&&e.target.value.trim()){
                      const url=e.target.value.trim();
                      setForm(f=>({...f,image:f.image||url,images:[...(f.images||[]),url]}));
                      e.target.value="";
                    }
                  }}/>
                  <button onClick={()=>{
                    const inp=document.getElementById("img-url-inp");
                    if(inp.value.trim()){
                      const url=inp.value.trim();
                      setForm(f=>({...f,image:f.image||url,images:[...(f.images||[]),url]}));
                      inp.value="";
                    }
                  }} style={{background:NAVY,color:"#fff",border:"none",padding:"0 16px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Add</button>
                </div>
              </div>

              {/* Specs */}
              <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:NAVY,marginBottom:14}}>Specifications</div>
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {(SPEC_KEYS[form.cat]||SPEC_KEYS.Accessories).map(k=>(
                    <div key={k} style={{display:"grid",gridTemplateColumns:"140px 1fr",gap:10,alignItems:"center"}}>
                      <span style={{fontSize:12,fontWeight:600,color:"#555"}}>{k}</span>
                      <input className="adm-inp" value={form.specs[k]||""} onChange={e=>setForm(f=>({...f,specs:{...f.specs,[k]:e.target.value}}))} placeholder={k}
                        onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                    </div>
                  ))}
                </div>
                <div style={{marginTop:12}}>
                  <label style={{fontSize:11,color:"#888",fontWeight:600,display:"block",marginBottom:4,textTransform:"uppercase",letterSpacing:".05em"}}>Short Summary (auto-generated if blank)</label>
                  <input className="adm-inp" value={form.spec} onChange={e=>setForm(f=>({...f,spec:e.target.value}))} placeholder="e.g. Intel i5 · 8GB · 512GB SSD"
                    onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                </div>
              </div>

              {/* Highlights */}
              <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:NAVY,marginBottom:12}}>Key Highlights</div>
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {[0,1,2,3].map(i=>(
                    <input key={i} className="adm-inp" placeholder={"Highlight "+(i+1)} value={form.highlights[i]||""}
                      onChange={e=>{const h=[...form.highlights];h[i]=e.target.value;setForm(f=>({...f,highlights:h}));}}
                      onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                  ))}
                </div>
              </div>


              {/* FAQ */}
              <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:NAVY,marginBottom:4}}>FAQ — Common Questions</div>
                <div style={{fontSize:11,color:"#aaa",marginBottom:12}}>Shown on product page. Reduces "does this have Windows?" messages on WhatsApp.</div>
                <div style={{display:"flex",flexDirection:"column",gap:10}}>
                  {(form.faqs||[]).map((faq,i)=>(
                    <div key={i} style={{background:"#f5f7fa",border:"1px solid "+BORDER,padding:"12px 14px",position:"relative"}}>
                      <button type="button" onClick={()=>setForm(f=>({...f,faqs:f.faqs.filter((_,idx)=>idx!==i)}))}
                        style={{position:"absolute",top:8,right:8,background:"none",border:"none",color:"#bbb",fontSize:14,cursor:"pointer",fontWeight:700}}>×</button>
                      <input className="adm-inp" placeholder="Question e.g. Does it come with Windows?" value={faq.q}
                        onChange={e=>{const fs=[...form.faqs];fs[i]={...fs[i],q:e.target.value};setForm(fm=>({...fm,faqs:fs}));}}
                        style={{marginBottom:8}} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                      <textarea className="adm-inp" placeholder="Answer e.g. Yes, comes with Windows 11 Home." value={faq.a} rows={2}
                        onChange={e=>{const fs=[...form.faqs];fs[i]={...fs[i],a:e.target.value};setForm(fm=>({...fm,faqs:fs}));}}
                        style={{resize:"vertical"}} onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
                    </div>
                  ))}
                  <button type="button" onClick={()=>setForm(f=>({...f,faqs:[...(f.faqs||[]),{q:"",a:""}]}))}
                    style={{background:"none",border:"1px dashed "+BORDER,color:"#888",padding:"8px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                    + Add Question
                  </button>
                </div>
              </div>

              <div style={{display:"flex",gap:10}}>
                <button onClick={handleSave}
                  style={{flex:1,background:NAVY,color:"#fff",border:"none",padding:"13px",fontSize:14,fontWeight:700,cursor:"pointer",fontFamily:"inherit",letterSpacing:".04em",transition:"background .15s"}}
                  onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
                  {editId!==null?"Update Product":"Add Product"}
                </button>
                <button onClick={()=>{setForm(EMPTY);setEditId(null);setTab("products");}}
                  style={{padding:"13px 20px",background:"#fff",border:"1px solid "+BORDER,color:"#666",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                  Cancel
                </button>
              </div>
            </div>

            {/* Preview */}
            <div style={{background:"#fff",border:"1px solid "+BORDER,padding:18,position:"sticky",top:64}}>
              <div style={{fontSize:11,fontWeight:700,letterSpacing:".08em",textTransform:"uppercase",color:"#aaa",marginBottom:12}}>Preview</div>
              <div style={{background:GREY,height:130,display:"flex",alignItems:"center",justifyContent:"center",marginBottom:12,overflow:"hidden",position:"relative"}}>
                {form.isNew&&<span style={{position:"absolute",top:6,left:6,background:RED,color:"#fff",fontSize:9,fontWeight:700,padding:"2px 6px",letterSpacing:".06em",textTransform:"uppercase"}}>NEW</span>}
                {form.image?<img src={form.image} alt="" style={{maxHeight:130,maxWidth:"100%",objectFit:"contain",padding:8}}/>:<span style={{fontSize:48}}>{form.icon}</span>}
              </div>
              <div style={{fontSize:10,color:RED,fontWeight:700,letterSpacing:".06em",textTransform:"uppercase",marginBottom:3}}>{form.cat}</div>
              <div style={{fontWeight:700,fontSize:14,color:NAVY,marginBottom:4,lineHeight:1.2}}>{form.name||"Product Name"}</div>
              <div style={{fontSize:11,color:"#aaa",marginBottom:8}}>{form.spec||Object.values(form.specs).filter(Boolean).slice(0,3).join(" · ")||"Specifications"}</div>
              <div style={{fontWeight:800,fontSize:18,color:NAVY}}>{form.price||"Rs.0,000"}</div>
              {form.highlights.filter(h=>h).map((h,i)=>(
                <div key={i} style={{fontSize:11,color:"#444",marginTop:6,display:"flex",gap:5,alignItems:"flex-start"}}>
                  <span style={{color:RED,fontWeight:700,flexShrink:0}}>—</span>{h}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ ENQUIRIES ══ */}
        {tab==="inquiries"&&(
          <div>
            {inqLoading&&<div style={{textAlign:"center",padding:40,color:"#aaa",fontSize:13}}>Loading enquiries...</div>}
            {!inqLoading&&inquiries.length===0&&<div style={{textAlign:"center",padding:"48px",background:"#fff",border:"1px solid "+BORDER,color:"#aaa",fontSize:13}}>No enquiries yet.</div>}
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {inquiries.map(inq=>(
                <div key={inq._id||inq.id} style={{background:"#fff",border:"1px solid "+(inq.read?BORDER:NAVY),padding:"16px 18px",display:"flex",gap:16,alignItems:"flex-start"}}>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4,flexWrap:"wrap"}}>
                      <span style={{fontWeight:700,fontSize:14,color:NAVY}}>{inq.name}</span>
                      <span style={{fontSize:12,color:"#888"}}>{inq.phone}</span>
                      {inq.email&&<span style={{fontSize:12,color:"#888"}}>{inq.email}</span>}
                      {!inq.read&&<span style={{background:RED,color:"#fff",fontSize:9,fontWeight:700,padding:"1px 6px",letterSpacing:".04em",textTransform:"uppercase"}}>New</span>}
                    </div>
                    <div style={{fontSize:11,color:RED,fontWeight:600,marginBottom:4,letterSpacing:".03em",textTransform:"uppercase"}}>{inq.product}</div>
                    <div style={{fontSize:13,color:"#444",lineHeight:1.6,whiteSpace:"pre-line"}}>{inq.message}</div>
                    <div style={{fontSize:11,color:"#bbb",marginTop:6}}>{new Date(inq.createdAt).toLocaleString("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"})}</div>
                  </div>
                  <div style={{display:"flex",gap:6,flexShrink:0,flexDirection:"column",minWidth:130}}>
                    <a href={"https://wa.me/91"+inq.phone.replace(/[^0-9]/g,"")+"?text="+encodeURIComponent("Hi "+inq.name+", regarding your enquiry about "+inq.product+"...")}
                      target="_blank" rel="noreferrer"
                      style={{background:"#25D366",color:"#fff",padding:"7px 12px",fontSize:11,fontWeight:600,cursor:"pointer",textDecoration:"none",textAlign:"center",display:"block"}}>
                      WhatsApp
                    </a>
                    <button onClick={()=>generateInvoice(inq)}
                      style={{background:NAVY,color:"#fff",border:"none",padding:"7px 12px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit",letterSpacing:".03em"}}>
                      Generate Invoice
                    </button>
                    {!inq.read&&(
                      <button onClick={()=>markRead(inq._id||inq.id)}
                        style={{background:"#fff",color:NAVY,border:"1px solid "+NAVY,padding:"6px 12px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                        Mark Read
                      </button>
                    )}
                    <button onClick={()=>deleteInquiry(inq._id||inq.id)}
                      style={{background:"#fff",color:RED,border:"1px solid "+BORDER,padding:"6px 12px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ PC PRICES ══ */}
        {tab==="pcprices"&&(
          <div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16,flexWrap:"wrap",gap:10}}>
              <div>
                <div style={{fontWeight:700,fontSize:15,color:NAVY}}>PC Component Prices</div>
                <div style={{fontSize:12,color:"#888",marginTop:2}}>Edit prices and stock. Changes appear in PC Builder immediately.</div>
              </div>
              <button onClick={seedPcPrices} style={{background:"#fff",color:NAVY,border:"1px solid "+NAVY,padding:"8px 16px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Seed Default Prices</button>
            </div>
            <AddPartForm onAdd={addPcPart}/>
            {pcLoading&&<div style={{textAlign:"center",padding:40,color:"#aaa",fontSize:13}}>Loading...</div>}
            {!pcLoading&&Object.keys(pcPrices).length===0&&(
              <div style={{background:"#fffbeb",border:"1px solid #fde047",padding:"12px 16px",fontSize:13,color:"#854d0e"}}>No prices in database. Click "Seed Default Prices" to start.</div>
            )}
            {Object.entries(pcPrices).map(([category,items])=>(
              <div key={category} style={{marginBottom:20}}>
                <div style={{fontSize:11,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:NAVY,marginBottom:8,paddingBottom:6,borderBottom:"1px solid "+BORDER}}>{category}</div>
                <table style={{width:"100%",borderCollapse:"collapse",background:"#fff",border:"1px solid "+BORDER}}>
                  <thead>
                    <tr style={{borderBottom:"1px solid "+BORDER}}>
                      {["Component","Price","Stock","Updated","Actions"].map(h=>(
                        <td key={h} style={{padding:"8px 14px",fontSize:10,fontWeight:700,color:"#aaa",textTransform:"uppercase",letterSpacing:".06em"}}>{h}</td>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(item=>(
                      <PcPriceRow key={item.componentId} item={item} category={category}
                        saveMsg={pcSaveMsg[category+":"+item.componentId]||""}
                        onSave={(price,inStock,name)=>savePcPrice(category,item.componentId,price,inStock,name)}
                        onDelete={deletePcPart}/>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}

        {/* ══ SERVICE JOBS ══ */}
        {tab==="service"&&(
          <div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16,flexWrap:"wrap",gap:10}}>
              <div style={{background:"#fffbeb",border:"1px solid #fde047",padding:"10px 16px",fontSize:12,color:"#854d0e",flex:1}}>
                Service jobs are created automatically when customers book a repair.
              </div>
              <button onClick={()=>printServiceReport(serviceJobs)}
                style={{background:NAVY,color:"#fff",border:"none",padding:"10px 20px",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit",whiteSpace:"nowrap",transition:"background .15s"}}
                onMouseEnter={e=>e.target.style.background=RED} onMouseLeave={e=>e.target.style.background=NAVY}>
                Monthly Report
              </button>
            </div>
            {/* Search bar */}
            <div style={{marginBottom:14}}>
              <input
                placeholder="Search by customer name or phone number..."
                onChange={e=>setSvcSearch(e.target.value)}
                style={{width:"100%",border:"1px solid "+BORDER,padding:"10px 14px",fontSize:13,fontFamily:"inherit",outline:"none",color:"#111",transition:"border-color .15s"}}
                onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
            </div>
            {serviceLoading&&<div style={{textAlign:"center",padding:40,color:"#aaa",fontSize:13}}>Loading...</div>}
            {!serviceLoading&&serviceJobs.length===0&&<div style={{textAlign:"center",padding:"48px",background:"#fff",border:"1px solid "+BORDER,color:"#aaa",fontSize:13}}>No service jobs yet.</div>}
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {(svcSearch.trim()
                ? serviceJobs.filter(j=>
                    j.customerName?.toLowerCase().includes(svcSearch.toLowerCase())||
                    j.phone?.includes(svcSearch)||
                    j.jobId?.toLowerCase().includes(svcSearch.toLowerCase())
                  )
                : serviceJobs
              ).map(job=>(
                <div key={job._id} style={{background:"#fff",border:"1px solid "+BORDER,padding:"14px 16px",transition:"border-color .15s"}}
                  onMouseEnter={e=>e.currentTarget.style.borderColor=NAVY}
                  onMouseLeave={e=>e.currentTarget.style.borderColor=BORDER}>
                  <div style={{display:"flex",gap:14,alignItems:"flex-start",flexWrap:"wrap"}}>
                    <div style={{flex:1,minWidth:200}}>
                      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3,flexWrap:"wrap"}}>
                        <span style={{fontWeight:700,fontSize:14,color:NAVY}}>{job.customerName}</span>
                        <span style={{fontSize:12,color:"#888"}}>{job.phone}</span>
                        <span style={{background:GREY,color:NAVY,fontSize:10,fontWeight:700,padding:"2px 8px",fontFamily:"monospace",border:"1px solid "+BORDER}}>{job.jobId}</span>
                      </div>
                      <div style={{fontSize:12,color:"#555",marginBottom:3}}>{job.deviceType} {job.brand} {job.model}</div>
                      <div style={{fontSize:11,color:"#888",marginBottom:6}}>{job.issue}</div>
                      <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
                        <span style={{background:STATUS_COLOR[job.status]||"#888",color:"#fff",fontSize:9,fontWeight:700,padding:"2px 8px",letterSpacing:".06em",textTransform:"uppercase"}}>{job.status}</span>
                        <span style={{fontSize:10,color:"#bbb"}}>{new Date(job.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>
                        {job.serviceType&&<span style={{fontSize:10,color:"#aaa"}}>{job.serviceType}</span>}
                        {job.estimatedCost>0&&<span style={{fontSize:11,fontWeight:700,color:NAVY,background:"#f0f2f8",padding:"1px 8px",border:"1px solid #dde2f0"}}>Est. Rs.{job.estimatedCost.toLocaleString()}</span>}
                      </div>

                      {/* Timeline / Notes */}
                      {job.timeline&&job.timeline.length>0&&(
                        <div style={{marginTop:12,borderLeft:"2px solid #dde2f0",paddingLeft:12}}>
                          {job.timeline.map((t,i)=>(
                            <div key={i} style={{marginBottom:6,position:"relative"}}>
                              <div style={{position:"absolute",left:-17,top:4,width:8,height:8,borderRadius:"50%",background:i===job.timeline.length-1?NAVY:"#dde2f0",border:"2px solid "+(i===job.timeline.length-1?NAVY:"#bbb")}}/>
                              <div style={{display:"flex",alignItems:"baseline",gap:8,flexWrap:"wrap"}}>
                                <span style={{fontSize:11,fontWeight:700,color:i===job.timeline.length-1?NAVY:"#888"}}>{t.status}</span>
                                <span style={{fontSize:10,color:"#bbb"}}>{new Date(t.date).toLocaleDateString("en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</span>
                              </div>
                              {t.note&&<div style={{fontSize:11,color:"#555",marginTop:1,fontStyle:"italic"}}>{t.note}</div>}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{display:"flex",gap:6,flexShrink:0,alignItems:"flex-start",flexWrap:"wrap"}}>
                      <EstCostUpdate job={job} onUpdate={updateJobStatus}/>
                      <AddNoteBtn job={job} onAddNote={addNoteToJob}/>
                      <button onClick={()=>setInvoiceData({name:job.customerName,phone:job.phone,email:"",product:"Repair: "+job.deviceType+" "+job.brand,estimatedCost:job.estimatedCost})}
                        style={{background:NAVY,color:"#fff",border:"none",padding:"6px 12px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                        Invoice
                      </button>
                      <a href={"https://wa.me/91"+job.phone.replace(/[^0-9]/g,"")+"?text="+encodeURIComponent("Hi "+job.customerName+", your "+job.deviceType+" repair (Job: "+job.jobId+") status is now: "+job.status+". Call 9435070738 for details.")}
                        target="_blank" rel="noreferrer"
                        style={{background:"#25D366",color:"#fff",padding:"6px 12px",fontSize:11,fontWeight:600,textDecoration:"none",whiteSpace:"nowrap"}}>
                        Notify
                      </a>
                      <button onClick={()=>window.confirm("Delete job "+job.jobId+"?")&&deleteServiceJob(job.jobId)}
                        style={{background:"#fff",color:RED,border:"1px solid "+BORDER,padding:"6px 10px",fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ ANALYTICS ══ */}
        {tab==="analytics"&&(
          <div>
            {analyticsLoading&&<div style={{textAlign:"center",padding:60,color:"#aaa",fontSize:13}}>Loading analytics...</div>}
            {!analyticsLoading&&!analytics&&(
              <div style={{textAlign:"center",padding:"48px",background:"#fff",border:"1px solid "+BORDER}}>
                <div style={{fontSize:13,color:"#aaa",marginBottom:14}}>Load your store analytics</div>
                <button onClick={loadAnalytics} style={{background:NAVY,color:"#fff",border:"none",padding:"10px 24px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Load Analytics</button>
              </div>
            )}
            {analytics&&(
              <div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,marginBottom:18}}>
                  {[
                    {label:"Total Enquiries",value:analytics.totalEnquiries},
                    {label:"Last 7 Days",value:analytics.enquiriesLast7},
                    {label:"Unread",value:analytics.unread,alert:analytics.unread>0},
                    {label:"Active Repairs",value:analytics.activeJobs},
                    {label:"Total Products",value:analytics.totalProducts},
                    {label:"Out of Stock",value:analytics.outOfStock,alert:analytics.outOfStock>0},
                    {label:"Last 30 Days",value:analytics.enquiriesLast30},
                    {label:"Total Service Jobs",value:analytics.totalServiceJobs},
                  ].map((k,i)=><Stat key={i} label={k.label} value={k.value} alert={k.alert}/>)}
                </div>

                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
                  <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
                    <div style={{fontWeight:700,fontSize:13,color:NAVY,marginBottom:14,letterSpacing:".02em"}}>Enquiries — Last 7 Days</div>
                    {(()=>{
                      const max=Math.max(...analytics.dailyEnquiries.map(d=>d.count),1);
                      return(
                        <div style={{display:"flex",alignItems:"flex-end",gap:6,height:90}}>
                          {analytics.dailyEnquiries.map((d,i)=>(
                            <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                              <div style={{fontSize:10,fontWeight:700,color:NAVY}}>{d.count||""}</div>
                              <div style={{width:"100%",background:d.count>0?NAVY:BORDER,height:Math.max((d.count/max)*72,2)+"px"}}/>
                              <div style={{fontSize:9,color:"#aaa",textAlign:"center"}}>{d.date}</div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>

                  <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
                    <div style={{fontWeight:700,fontSize:13,color:NAVY,marginBottom:14,letterSpacing:".02em"}}>Top Products by Enquiries</div>
                    {analytics.topProducts.length===0?<div style={{color:"#aaa",fontSize:12}}>No product enquiries yet.</div>:
                      analytics.topProducts.slice(0,5).map((p,i)=>(
                        <div key={i} style={{display:"flex",alignItems:"center",gap:10,marginBottom:8,padding:"6px 0",borderBottom:"1px solid "+BORDER}}>
                          <span style={{fontSize:11,fontWeight:800,color:i===0?RED:NAVY,minWidth:18}}>{i+1}</span>
                          <span style={{fontSize:12,color:NAVY,flex:1}}>{p.name}</span>
                          <span style={{fontSize:11,color:"#aaa"}}>{p.count}</span>
                        </div>
                      ))
                    }
                  </div>
                </div>

                {analytics.outOfStockList.length>0&&(
                  <div style={{background:"#fff",border:"1px solid #fde047",padding:18,marginBottom:16}}>
                    <div style={{fontWeight:700,fontSize:13,color:"#854d0e",marginBottom:10}}>Out of Stock ({analytics.outOfStockList.length})</div>
                    {analytics.outOfStockList.map(p=>(
                      <div key={p.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:"1px solid "+BORDER}}>
                        <div><span style={{fontWeight:600,fontSize:13,color:NAVY}}>{p.name}</span><span style={{fontSize:11,color:"#aaa",marginLeft:8}}>{p.cat}</span></div>
                        <button onClick={()=>{persist(products.map(x=>x.id===p.id?{...x,inStock:true}:x));showToast(p.name+" marked in stock");loadAnalytics();}}
                          style={{background:"#fff",color:"#16a34a",border:"1px solid #16a34a",padding:"4px 10px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                          Mark In Stock
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <button onClick={loadAnalytics} style={{background:"#fff",color:NAVY,border:"1px solid "+BORDER,padding:"7px 16px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Refresh</button>
              </div>
            )}
          </div>
        )}

        {/* ══ BANNER ══ */}
        {tab==="banner"&&(
          <div>
            <div style={{background:"#fff",border:"1px solid "+BORDER,padding:22,marginBottom:14}}>
              <div style={{fontWeight:700,fontSize:15,color:NAVY,marginBottom:4}}>Scrolling Promo Banner</div>
              <div style={{fontSize:12,color:"#888",marginBottom:16}}>This text scrolls across the top of the website. Customers see it on every visit.</div>
              <label style={{fontSize:11,color:"#888",fontWeight:600,display:"block",marginBottom:6,textTransform:"uppercase",letterSpacing:".05em"}}>Banner Text</label>
              <textarea value={bannerText} onChange={e=>setBannerText(e.target.value)} rows={3}
                style={{...INP,resize:"vertical",marginBottom:14,padding:"10px 12px",fontSize:13}}
                onFocus={e=>e.target.style.borderColor=NAVY} onBlur={e=>e.target.style.borderColor=BORDER}/>
              <div style={{fontSize:11,color:"#888",fontWeight:600,textTransform:"uppercase",letterSpacing:".05em",marginBottom:6}}>Preview</div>
              <div style={{background:RED,overflow:"hidden",height:30,display:"flex",alignItems:"center",marginBottom:16}}>
                <style>{"@keyframes bm{0%{transform:translateX(100%)}100%{transform:translateX(-100%)}}.bmar{display:inline-block;animation:bm 20s linear infinite;white-space:nowrap;padding-left:100%;}"}</style>
                <div className="bmar" style={{fontSize:12,fontWeight:600,color:"#fff"}} dangerouslySetInnerHTML={{__html:bannerText}}/>
              </div>
              <div style={{display:"flex",gap:10}}>
                <button onClick={saveBanner}
                  style={{background:bannerSaved?"#16a34a":NAVY,color:"#fff",border:"none",padding:"10px 24px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",transition:"background .2s"}}>
                  {bannerSaved?"Saved":"Save Banner"}
                </button>
                <button onClick={()=>setBannerText("Summer Sale — Up to Rs.5,000 off on Laptops | Student Discount Available | Free OS Installation on all Desktops | Call 9435070738")}
                  style={{background:"#fff",border:"1px solid "+BORDER,color:"#666",padding:"10px 18px",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>
                  Reset to Default
                </button>
              </div>
              <div style={{marginTop:12,fontSize:12,color:"#aaa"}}>After saving, refresh the website to see the updated banner.</div>
            </div>

            <div style={{background:"#fff",border:"1px solid "+BORDER,padding:20}}>
              <div style={{fontWeight:700,fontSize:13,color:NAVY,marginBottom:12}}>Quick Templates</div>
              {[
                "Summer Sale — Up to Rs.5,000 off on Laptops | Call 9435070738 for Best Deals",
                "Student Special — Extra Rs.1,000 off on all Laptops | Valid this month only",
                "New Arrivals — Latest HP and Dell Laptops in stock | Visit Anand Arcade, Silchar",
                "Free Diagnosis — Bring your laptop for free checkup | No fix, no charge",
                "Dussehra Sale — Special prices on Desktops, Laptops and Printers | Limited stock",
              ].map((t,i)=>(
                <div key={i} onClick={()=>setBannerText(t)}
                  style={{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",border:"1px solid "+BORDER,cursor:"pointer",marginBottom:6,background:"#fff",transition:"border-color .15s"}}
                  onMouseEnter={e=>e.currentTarget.style.borderColor=NAVY}
                  onMouseLeave={e=>e.currentTarget.style.borderColor=BORDER}>
                  <div style={{flex:1,fontSize:12,color:"#444"}}>{t}</div>
                  <button style={{background:NAVY,color:"#fff",border:"none",padding:"4px 12px",fontSize:11,fontWeight:600,cursor:"pointer",flexShrink:0,fontFamily:"inherit"}}>Use</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ ORDERS TAB ══ */}
        {tab==="orders"&&(
          <OrdersTab
            orders={orders}
            loading={ordersLoading}
            onRefresh={loadOrders}
            onUpdateStatus={updateOrderStatus}
            onGenerateInvoice={ord=>setInvoiceData({
              name:ord.shippingAddress?.name||"",
              phone:ord.shippingAddress?.phone||"",
              email:ord.shippingAddress?.email||"",
              sourceType:"Order",
              sourceId:ord._id||ord.orderNumber,
              items:ord.products||[],
              paymentMethod:ord.paymentMethod||"Cash / UPI",
            })}
          />
        )}

        {/* ══ INVOICES TAB ══ */}
        {tab==="invoices"&&(
          <InvoicesTab
            invoices={invoices}
            loading={invoicesLoading}
            onSearch={q=>loadInvoices(q)}
            onOpenInvoice={inv=>setInvoiceData(inv)}
            onNewInvoice={()=>setInvoiceData({sourceType:"Direct",name:"",phone:"",email:""})}
            onUpdateStatus={updateInvoiceStatus}
            onDelete={deleteInvoice}
          />
        )}

        {/* ══ PURCHASES TAB ══ */}
        {tab==="purchases"&&(
          <PurchasesTab
            purchases={purchases}
            loading={purchasesLoading}
            products={products}
            lowStockProducts={lowStockProducts}
            prefillProduct={restockPrefill}
            onClearPrefill={()=>setRestockPrefill(null)}
            onCreatePurchase={createPurchase}
            onUpdateStatus={updatePurchaseStatus}
            onDelete={deletePurchase}
          />
        )}

        {/* ══ SETTINGS TAB ══ */}
        {tab==="settings"&&(
          <StoreSettingsTab settings={storeSettings} onSave={saveSettings} saving={settingsSaving}/>
        )}

        {/* ══ QUOTATION TAB ══ */}
        {tab==="quotation"&&<InstitutionalQuotation btkn={adminToken}/>}


        {/* ══ REVIEWS TAB ══ */}
        {tab==="reviews"&&(
          <div>
            <div style={{fontWeight:700,fontSize:15,color:NAVY,marginBottom:14}}>Customer Reviews</div>
            {revLoading&&<div style={{textAlign:"center",padding:40,color:"#aaa",fontSize:13}}>Loading...</div>}
            {!revLoading&&allReviews.length===0&&<div style={{textAlign:"center",padding:"48px",background:"#fff",border:"1px solid "+BORDER,color:"#aaa",fontSize:13}}>No reviews yet.</div>}
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              {allReviews.map(r=>(
                <div key={r._id} style={{background:"#fff",border:"1px solid "+BORDER,padding:"14px 18px",display:"flex",gap:14,alignItems:"flex-start"}}>
                  <div style={{flex:1}}>
                    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4,flexWrap:"wrap"}}>
                      <span style={{fontWeight:700,fontSize:13,color:NAVY}}>{r.name}</span>
                      <span style={{fontSize:11,color:"#aaa"}}>{new Date(r.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span>
                      <div style={{display:"flex",gap:1}}>{[1,2,3,4,5].map(n=><span key={n} style={{fontSize:12,color:r.rating>=n?"#f59e0b":"#ddd"}}>★</span>)}</div>
                      <span style={{fontSize:11,fontWeight:700,color:r.rating>=4?"#16a34a":r.rating>=3?"#d97706":RED}}>{r.rating}/5</span>
                    </div>
                    <div style={{fontSize:11,color:RED,fontWeight:600,marginBottom:4,textTransform:"uppercase",letterSpacing:".04em"}}>{r.productName}</div>
                    {r.comment&&<div style={{fontSize:13,color:"#444",lineHeight:1.6}}>{r.comment}</div>}
                  </div>
                  <button onClick={()=>deleteReview(r._id)}
                    style={{background:"#fff",color:RED,border:"1px solid "+BORDER,padding:"6px 12px",fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit",flexShrink:0}}>
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ CUSTOMERS TAB ══ */}
        {tab==="customers"&&(
          <div>
            <div style={{fontWeight:700,fontSize:15,color:NAVY,marginBottom:14}}>Registered Customers</div>
            {custLoading&&<div style={{textAlign:"center",padding:40,color:"#aaa",fontSize:13}}>Loading...</div>}
            {!custLoading&&customers.length===0&&<div style={{textAlign:"center",padding:"48px",background:"#fff",border:"1px solid "+BORDER,color:"#aaa",fontSize:13}}>No registered customers yet.</div>}
            {customers.length>0&&(
              <table style={{width:"100%",borderCollapse:"collapse",background:"#fff",border:"1px solid "+BORDER}}>
                <thead>
                  <tr style={{background:NAVY}}>
                    {["Name","Email","Phone","Joined",""].map(h=>(
                      <td key={h} style={{padding:"9px 14px",fontSize:10,fontWeight:700,color:"#fff",textTransform:"uppercase",letterSpacing:".06em"}}>{h}</td>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {customers.map(c=>(
                    <tr key={c._id} style={{borderBottom:"1px solid "+BORDER}}>
                      <td style={{padding:"10px 14px",fontSize:13,fontWeight:600,color:NAVY}}>{c.name}</td>
                      <td style={{padding:"10px 14px",fontSize:12,color:"#555"}}>{c.email}</td>
                      <td style={{padding:"10px 14px",fontSize:12,color:"#555"}}>{c.phone||"—"}</td>
                      <td style={{padding:"10px 14px",fontSize:11,color:"#aaa"}}>{new Date(c.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</td>
                      <td style={{padding:"10px 14px"}}>
                        <a href={"https://wa.me/91"+c.phone?.replace(/[^0-9]/g,"")} target="_blank" rel="noreferrer"
                          style={{background:"#25D366",color:"#fff",padding:"4px 10px",fontSize:10,fontWeight:600,textDecoration:"none",display:c.phone?"inline":"none"}}>
                          WhatsApp
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

      </div>

      {/* Invoice Modal */}
      {invoiceData&&(
        <InvoiceModal
          inq={invoiceData}
          products={products}
          pcPrices={pcPrices}
          settings={storeSettings}
          adminHeaders={adminHeaders}
          onClose={()=>setInvoiceData(null)}
          onSaved={(_,updatedProducts,deductItems)=>{
            syncLocalStockUpdates(updatedProducts,deductItems);
            loadInvoices();
          }}
        />
      )}

      {/* Delete Modal */}
      {delConfirm&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,.4)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:20}}>
          <div style={{background:"#fff",maxWidth:340,width:"100%",padding:"32px 28px",border:"1px solid "+BORDER}}>
            <div style={{fontWeight:700,fontSize:18,color:NAVY,marginBottom:8}}>Delete this product?</div>
            <p style={{fontSize:13,color:"#666",marginBottom:24}}>This cannot be undone.</p>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setDelConfirm(null)} style={{flex:1,background:"#fff",border:"1px solid "+BORDER,padding:"10px",fontSize:13,fontWeight:600,cursor:"pointer",fontFamily:"inherit",color:"#555"}}>Cancel</button>
              <button onClick={()=>handleDelete(delConfirm)} style={{flex:1,background:RED,color:"#fff",border:"none",padding:"10px",fontSize:13,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast&&(
        <div style={{position:"fixed",bottom:24,left:"50%",transform:"translateX(-50%)",background:toast.type==="error"?RED:NAVY,color:"#fff",padding:"10px 20px",fontSize:13,fontWeight:600,zIndex:3000,boxShadow:"0 4px 16px rgba(0,0,0,.15)",whiteSpace:"nowrap"}}>
          {toast.msg}
        </div>
      )}
    </div>
  );
}