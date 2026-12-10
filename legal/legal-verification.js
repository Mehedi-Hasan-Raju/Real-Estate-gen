/* =========================================================
   LEGAL VERIFICATION
   Seller listing intake, configurable checklist, Legal →
   Compliance → Management → Publish, risk holds and re-review.
   LocalStorage prototype; sensitive documents are references only.
========================================================= */
import { permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";
const KEY="erp_legal_listings";
const CHECKS=["Deed","Mutation","Tax receipt","NID","Power of Attorney (POA)","Land map","Khatian","Other supporting document"];
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"[]")}catch{return[]}};
const write=x=>localStorage.setItem(KEY,JSON.stringify(x));
const makeId=()=>crypto?.randomUUID?.()||`LEG-${Date.now()}`;
export function initLegalVerificationModule(root,roleId="legal",user={}){
 let q="",filter="All",modal=null;
 const allowed=a=>permissions.can(roleId,"legal-verification",a);
 const stages=["Draft","Legal Review","Compliance Review","Management Approval","Approved","Published","On Hold","Pending Re-approval","Rejected"];
 function log(action,item,desc){try{storage.logActivity(action,"legal_verification",item.id,{user_id:user?.id||user?.name||"prototype-user",description:desc})}catch{}}
 function render(){
  const rows=read().filter(x=>(filter==="All"||x.status===filter)&&JSON.stringify(x).toLowerCase().includes(q.toLowerCase()));
  const all=read();
  root.innerHTML=`<section class="erp-module"><div class="erp-module-heading"><div><span class="erp-section-eyebrow">SELLER POST APPROVAL</span><h1>Legal Verification</h1><p>Verify ownership evidence and control listing publication.</p></div><div class="erp-module-actions">${allowed("create")?'<button class="erp-btn erp-btn-primary" data-add>+ New Seller Listing</button>':''}${allowed("export")?'<button class="erp-btn erp-btn-secondary" data-export>Export CSV</button>':''}</div></div>
  <div class="erp-stat-grid"><article class="erp-stat-card"><span>Total listings</span><strong>${all.length}</strong></article><article class="erp-stat-card"><span>Pending review</span><strong>${all.filter(x=>/Review|Approval|re-approval/.test(x.status)).length}</strong></article><article class="erp-stat-card"><span>Risk holds</span><strong>${all.filter(x=>x.riskFlag).length}</strong></article><article class="erp-stat-card"><span>Published</span><strong>${all.filter(x=>x.status==="Published").length}</strong></article></div>
  <div class="erp-card"><div class="erp-card-header"><div><h2>Seller listing register</h2><p>Only fully approved listings may be published.</p></div><input class="erp-search" data-search placeholder="Search seller, property or ID..." value="${esc(q)}"><select data-filter class="erp-search"><option>All</option>${stages.map(s=>`<option ${filter===s?"selected":""}>${s}</option>`).join("")}</select></div>
  <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Listing / Seller</th><th>Property type</th><th>Location</th><th>Checklist</th><th>Risk</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.length?rows.map(x=>`<tr><td><strong>${esc(x.title)}</strong><br><small>${esc(x.seller)} · ${esc(x.id.slice(0,8))}</small></td><td>${esc(x.propertyType)}</td><td>${esc(x.location)}</td><td>${x.documents.filter(d=>d.checked).length}/${x.documents.length}</td><td>${x.riskFlag?`<span class="erp-status erp-status-danger">${esc(x.riskReason||"Flagged")}</span>`:"—"}</td><td><span class="erp-status" data-status="${esc(x.status)}">${esc(x.status)}</span></td><td class="erp-row-actions">${allowed("edit")?`<button class="erp-btn erp-btn-small" data-edit="${esc(x.id)}">Open</button>`:"—"} ${allowed("approve")&&["Legal Review","Compliance Review","Management Approval","Pending Re-approval"].includes(x.status)?`<button class="erp-btn erp-btn-small" data-advance="${esc(x.id)}">Review stage</button>`:""}</td></tr>`).join(""):`<tr><td colspan="7" class="erp-empty">No seller listings found.</td></tr>`}</tbody></table></div></div>
  <div class="erp-card erp-note"><strong>Publication rule:</strong> internal/website visibility is enabled only after Management Approval. Any material edit to an approved listing resets it to Pending Re-approval. Document uploads are represented by Vault references; do not store sensitive identity deeds here.</div></section>`;
  root.querySelector("[data-search]")?.addEventListener("input",e=>{q=e.target.value;const p=e.target.selectionStart;render();const n=root.querySelector("[data-search]");n?.focus();n?.setSelectionRange(p,p)});
  root.querySelector("[data-filter]")?.addEventListener("change",e=>{filter=e.target.value;render()});
  root.querySelector("[data-add]")?.addEventListener("click",()=>open());
  root.querySelector("[data-export]")?.addEventListener("click",exportCSV);
  root.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>open(read().find(x=>x.id===b.dataset.edit)));
  root.querySelectorAll("[data-advance]").forEach(b=>b.onclick=()=>advance(b.dataset.advance));
 }
 function open(item=null){
  if(!allowed(item?"edit":"create"))return;
  const docs=item?.documents||CHECKS.map(name=>({name,checked:false,reference:""}));
  modal=document.createElement("div");modal.className="erp-modal-backdrop";
  modal.innerHTML=`<div class="erp-modal erp-modal-wide"><div class="erp-modal-head"><h2>${item?"Review / Edit":"Create"} seller listing</h2><button data-close type="button">×</button></div><form data-form><div class="erp-form-grid">
  <label class="erp-field"><span>Listing title</span><input name="title" required value="${esc(item?.title)}"></label><label class="erp-field"><span>Seller name</span><input name="seller" required value="${esc(item?.seller)}"></label>
  <label class="erp-field"><span>Property type</span><select name="propertyType">${["Land","Apartment","Commercial"].map(x=>`<option ${item?.propertyType===x?"selected":""}>${x}</option>`).join("")}</select></label>
  <label class="erp-field"><span>Location</span><input name="location" required value="${esc(item?.location)}"></label>
  <label class="erp-field"><span>Asking price</span><input name="price" type="number" min="0" required value="${esc(item?.price)}"></label>
  <label class="erp-field"><span>Visibility after approval</span><select name="visibility"><option ${item?.visibility==="Internal"?"selected":""}>Internal</option><option ${item?.visibility==="Website"?"selected":""}>Website</option></select></label>
  </div><h3>Document checklist</h3><div class="erp-checklist">${docs.map((d,i)=>`<div class="erp-check-row"><label><input type="checkbox" name="doc_${i}" ${d.checked?"checked":""}> ${esc(d.name)}</label><input name="ref_${i}" placeholder="Vault reference / note" value="${esc(d.reference)}"></div>`).join("")}</div>
  <label class="erp-field"><span>Legal notes / verification summary</span><textarea name="notes">${esc(item?.notes)}</textarea></label>
  <div class="erp-form-grid"><label class="erp-field"><span>Risk flag</span><select name="riskFlag"><option value="false" ${!item?.riskFlag?"selected":""}>No risk flagged</option><option value="true" ${item?.riskFlag?"selected":""}>Flag and hold</option></select></label><label class="erp-field"><span>Risk reason</span><input name="riskReason" value="${esc(item?.riskReason)}" placeholder="Dispute, missing record, mismatch..."></label></div>
  <div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button class="erp-btn erp-btn-primary">Save listing</button></div></form></div>`;
  root.appendChild(modal);modal.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>modal.remove());
  modal.querySelector("form").onsubmit=e=>{e.preventDefault();const fd=new FormData(e.currentTarget),docsOut=docs.map((d,i)=>({name:d.name,checked:fd.has(`doc_${i}`),reference:fd.get(`ref_${i}`)||""}));const old=read(),data={title:fd.get("title"),seller:fd.get("seller"),propertyType:fd.get("propertyType"),location:fd.get("location"),price:Number(fd.get("price")),visibility:fd.get("visibility"),documents:docsOut,notes:fd.get("notes"),riskFlag:fd.get("riskFlag")==="true",riskReason:fd.get("riskReason")};
   if(item){const i=old.findIndex(x=>x.id===item.id);const changed=String(item.price)!==String(data.price)||item.title!==data.title||item.location!==data.location;const updated={...item,...data,updatedAt:new Date().toISOString()};if(item.status==="Approved"||item.status==="Published"||item.status==="Pending re-approval")updated.status="Pending re-approval";if(data.riskFlag)updated.status="On Hold";old[i]=updated;log("UPDATE",updated,changed?"Listing changed; approval reset":"Listing evidence updated");}
   else{const created={id:makeId(),...data,status:data.riskFlag?"On Hold":"Draft",createdAt:new Date().toISOString(),history:[]};old.unshift(created);log("CREATE",created,"Seller listing draft created");}
   write(old);modal.remove();render();};
 }
 function advance(id){if(!permissions.can(roleId,"legal-verification","approve"))return;const rows=read(),x=rows.find(r=>r.id===id);if(!x)return;if(x.riskFlag){alert("Risk hold is active. Resolve the risk flag before approval.");return;}const order=["Draft","Legal Review","Compliance Review","Management Approval","Approved","Published"];let current=x.status==="Pending re-approval"?"Draft":x.status;let idx=order.indexOf(current);if(idx<0)idx=0;let next=order[Math.min(idx+1,order.length-1)];x.status=next;x.history=[...(x.history||[]),{stage:next,by:user?.name||roleId,at:new Date().toISOString()}];if(next==="Published")x.publishedAt=new Date().toISOString();write(rows);log("APPROVE",x,`Verification moved to ${next}`);render();}
 function exportCSV(){const rows=read();if(!rows.length)return;const cols=["id","title","seller","propertyType","location","price","status","visibility","riskFlag"];const csv=[cols.join(","),...rows.map(x=>cols.map(k=>`"${String(x[k]??"").replace(/"/g,'""')}"`).join(","))].join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="legal-verification.csv";a.click();URL.revokeObjectURL(a.href);}
 render();return{destroy(){modal?.remove();root.innerHTML=""},refresh:render};
}
export const initDocumentsReviewModule=initLegalVerificationModule;
