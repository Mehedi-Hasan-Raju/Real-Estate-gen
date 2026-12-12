import { permissions } from "../core/permissions.js";
import {
  createBooking,
  ensureFinanceDemoData,
  postCustomerReceipt
} from "../../../finance/accounting.js";

const KEY_PREFIX = "estatepro_workspace_";
const money = n => `৳${Number(n || 0).toLocaleString("en-BD")}`;
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({
  "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
}[c]));
const makeId = () => globalThis.crypto?.randomUUID?.() || `REC-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;

const CONFIG = {
  reports: {
    title:"Business Reports", subtitle:"Monitor operational performance across projects, sales and inventory.",
    collection:"reports", report:true, fields:[
      ["report","Report","text"],["metric","Metric","text"],["value","Current value","text"],
      ["period","Period","text"],["status","Status","text"]
    ], samples:[]
  },
  projects: {
    title:"Project Management", subtitle:"Plan developments, track delivery and manage project ownership.",
    collection:"projects", fields:[
      ["name","Project name","text",true],["code","Project code","text",true],
      ["location","Location","text",true],["manager","Project manager","text",true],
      ["units","Total units","number"],["budget","Approved budget (৳)","number"],
      ["startDate","Start date","date"],["endDate","Target completion","date"],
      ["status","Status","select:Planning|In Progress|On Hold|Completed",true]
    ],
    samples:[
      {name:"Lakeview Residence",code:"PRJ-001",location:"Uttara, Dhaka",manager:"A. Rahman",units:120,budget:185000000,startDate:"2026-01-10",endDate:"2027-12-30",status:"In Progress"},
      {name:"Green Heights",code:"PRJ-002",location:"Bashundhara, Dhaka",manager:"S. Ahmed",units:84,budget:142000000,startDate:"2026-03-01",endDate:"2028-03-31",status:"Planning"},
      {name:"Riverside Villas",code:"PRJ-003",location:"Purbachal, Dhaka",manager:"M. Karim",units:36,budget:96000000,startDate:"2025-05-01",endDate:"2026-12-30",status:"On Hold"}
    ]
  },
  milestones: {
    title:"Project Milestones", subtitle:"Track key construction and delivery milestones against planned dates.",
    collection:"milestones", fields:[
      ["project","Project","text",true],["milestone","Milestone","text",true],
      ["owner","Responsible person","text",true],["plannedDate","Planned date","date",true],
      ["actualDate","Actual date","date"],["progress","Progress (%)","number"],
      ["status","Status","select:Not Started|In Progress|At Risk|Completed",true]
    ],
    samples:[
      {project:"Lakeview Residence",milestone:"Foundation completion",owner:"Site Team A",plannedDate:"2026-12-20",actualDate:"",progress:75,status:"In Progress"},
      {project:"Lakeview Residence",milestone:"Basement slab",owner:"Civil Team",plannedDate:"2027-01-18",actualDate:"",progress:20,status:"At Risk"},
      {project:"Green Heights",milestone:"Design approval",owner:"Architect Team",plannedDate:"2026-12-15",actualDate:"",progress:100,status:"Completed"}
    ]
  },
  architect: {
    title:"Architect Portal", subtitle:"Coordinate drawings, revisions, design submissions and approvals.",
    collection:"designs", fields:[
      ["project","Project","text",true],["drawing","Drawing / package","text",true],
      ["revision","Revision","text",true],["architect","Assigned architect","text",true],
      ["submittedOn","Submitted on","date"],["reviewer","Reviewer","text"],
      ["status","Review status","select:Draft|Submitted|Under Review|Changes Required|Approved",true],
      ["notes","Notes","textarea"]
    ],
    samples:[
      {project:"Lakeview Residence",drawing:"Typical floor plan",revision:"R03",architect:"N. Islam",submittedOn:"2026-12-02",reviewer:"Design Head",status:"Under Review",notes:"Core layout review"},
      {project:"Green Heights",drawing:"Elevation package",revision:"R01",architect:"T. Sultana",submittedOn:"2026-11-28",reviewer:"Project Director",status:"Changes Required",notes:"Revise balcony detail"}
    ]
  },
  inventory: {
    title:"Inventory Management", subtitle:"Manage construction materials, stock movements and reorder levels.",
    collection:"inventory", fields:[
      ["itemCode","Item code","text",true],["item","Item name","text",true],
      ["category","Category","select:Cement|Steel|Electrical|Plumbing|Finishing|Other",true],
      ["warehouse","Warehouse / site","text",true],["unit","Unit","text",true],
      ["onHand","Available quantity","number",true],["reorder","Reorder level","number"],
      ["unitCost","Unit cost (৳)","number"],["status","Status","select:Available|Low Stock|Out of Stock",true]
    ],
    samples:[
      {itemCode:"MAT-001",item:"Portland cement",category:"Cement",warehouse:"Lakeview Site",unit:"Bag",onHand:420,reorder:150,unitCost:520,status:"Available"},
      {itemCode:"MAT-002",item:"Rebar 16mm",category:"Steel",warehouse:"Central Store",unit:"Ton",onHand:8,reorder:12,unitCost:92000,status:"Low Stock"},
      {itemCode:"MAT-003",item:"PVC pipe 4 inch",category:"Plumbing",warehouse:"Green Heights",unit:"Length",onHand:0,reorder:40,unitCost:780,status:"Out of Stock"}
    ]
  },
  "sales-bookings": {
    title:"Sales & Bookings", subtitle:"Track unit availability, customer reservations and booking progress.",
    collection:"bookings", fields:[
      ["bookingRef","Booking reference","text",true],["customer","Customer name","text",true],
      ["phone","Phone","tel",true],["project","Project","text",true],
      ["unit","Unit / apartment","text",true],["area","Area (sq ft)","number"],
      ["price","Agreed price (৳)","number",true],["bookingDate","Booking date","date",true],
      ["salesPerson","Sales executive","text"],["status","Booking status","select:Reserved|Booked|Agreement Pending|Confirmed|Cancelled",true]
    ],
    samples:[
      {bookingRef:"BK-26031",customer:"Nusrat Jahan",phone:"01700000001",project:"Lakeview Residence",unit:"A-5B",area:1450,price:12500000,bookingDate:"2026-12-01",salesPerson:"R. Hossain",status:"Booked"},
      {bookingRef:"BK-26032",customer:"Fahim Chowdhury",phone:"01700000002",project:"Green Heights",unit:"B-8A",area:1620,price:14800000,bookingDate:"2026-12-04",salesPerson:"S. Akter",status:"Reserved"}
    ]
  },
  "sales-units": { title:"Unit Inventory", subtitle:"Manage sellable units, availability and booking locks.", collection:"salesUnits", fields:[["project","Project","text",true],["tower","Tower","text"],["floor","Floor","text"],["unit","Unit","text",true],["area","Size (sq ft)","number",true],["facing","Facing","text"],["basePrice","Base price (BDT)","number",true],["status","Unit status","select:Available|Locked|Booked|Sold|Handed Over",true]], samples:[{project:"Lakeview Residence",tower:"A",floor:"5",unit:"A-5B",area:1450,facing:"South",basePrice:12500000,status:"Available"},{project:"Green Heights",tower:"B",floor:"8",unit:"B-8A",area:1620,facing:"East",basePrice:14800000,status:"Available"}] },
  "sales-pricing": { title:"Price Book & Discounts", subtitle:"Set unit price plans and track discounts that need approval.", collection:"salesPricing", fields:[["plan","Price plan","text",true],["project","Project","text",true],["unit","Unit / type","text"],["validFrom","Valid from","date"],["validTo","Valid to","date"],["basePrice","Base price (BDT)","number",true],["discount","Discount (BDT)","number"],["approval","Discount approval","select:Not Required|Pending|Approved|Rejected",true]], samples:[{plan:"Winter 2026",project:"Lakeview Residence",unit:"A-5B",validFrom:"2026-12-01",validTo:"2027-01-31",basePrice:12500000,discount:0,approval:"Not Required"}] },
  "sales-installments": { title:"Installment Plans", subtitle:"Create payment plan templates and schedules per booking.", collection:"salesInstallments", fields:[["bookingRef","Booking reference","text",true],["customer","Customer","text",true],["project","Project","text",true],["unit","Unit","text",true],["installment","Installment","text",true],["dueDate","Due date","date",true],["amount","Amount (BDT)","number",true],["trigger","Schedule basis","select:Down Payment|Quarterly|Milestone",true],["status","Status","select:Scheduled|Due|Paid|Overdue",true]], samples:[{bookingRef:"BK-26031",customer:"Nusrat Jahan",project:"Lakeview Residence",unit:"A-5B",installment:"Booking payment",dueDate:"2026-12-01",amount:1250000,trigger:"Down Payment",status:"Due"},{bookingRef:"BK-26031",customer:"Nusrat Jahan",project:"Lakeview Residence",unit:"A-5B",installment:"Structure milestone",dueDate:"2027-06-01",amount:2500000,trigger:"Milestone",status:"Scheduled"}] },
  "sales-receipts": { title:"Receipts & Collections", subtitle:"Record installment receipts and review customer balances in Accounts Receivable.", collection:"salesReceipts", fields:[["receiptRef","Receipt reference","text",true],["bookingRef","Booking reference","text",true],["customer","Customer","text",true],["installment","Installment","text",true],["date","Payment date","date",true],["amount","Amount (BDT)","number",true],["mode","Payment mode","select:Bank Transfer|Cheque|Cash|Card|Online",true],["bankRef","Bank reference","text"],["posting","AR posting status","select:Pending|Posted|Failed|Duplicate",true]], samples:[{receiptRef:"RCPT-DEMO-01",bookingRef:"BK-26031",customer:"Nusrat Jahan",installment:"Booking payment",date:"2026-12-01",amount:1250000,mode:"Bank Transfer",bankRef:"DEMO-REF-01",posting:"Pending"}] },
  "sales-documents": { title:"Customer Documents", subtitle:"Track customer document references held in the shared Document Vault.", collection:"salesDocuments", fields:[["customer","Customer","text",true],["bookingRef","Booking reference","text"],["documentType","Document type","select:NID|Photo|Nominee|Agreement|Receipt|Other",true],["vaultRef","Vault document ID","text",true],["access","Access","select:Restricted|Sales and Accounts|Customer",true],["status","Status","select:Requested|Uploaded to Vault|Verified|Expired",true]], samples:[{customer:"Nusrat Jahan",bookingRef:"BK-26031",documentType:"Agreement",vaultRef:"VAULT-DEMO-001",access:"Restricted",status:"Uploaded to Vault"}] },
  "sales-handover": { title:"Handover Checklist", subtitle:"Track inspection and completion requirements before approval and unit handover.", collection:"salesHandover", fields:[["bookingRef","Booking reference","text",true],["customer","Customer","text",true],["project","Project","text",true],["unit","Unit","text",true],["inspection","Inspection","select:Pending|Passed|Needs Work",true],["snagList","Snag list","select:Open|Resolved|None",true],["certificate","Completion certificate","select:Pending|Attached to Vault|Verified",true],["approval","Handover approval","select:Pending|Approved|Rejected",true],["status","Handover status","select:Not Ready|Ready for Approval|Approved|Handed Over",true]], samples:[{bookingRef:"BK-26031",customer:"Nusrat Jahan",project:"Lakeview Residence",unit:"A-5B",inspection:"Pending",snagList:"Open",certificate:"Pending",approval:"Pending",status:"Not Ready"}] }
  }
};

function readRows(id, config) {
  if (id === "reports") {
    const projects=readRows("projects",CONFIG.projects);
    const bookings=readRows("sales-bookings",CONFIG["sales-bookings"]);
    const stock=readRows("inventory",CONFIG.inventory);
    const milestones=readRows("milestones",CONFIG.milestones);
    const snapshot=[
      {report:"Project portfolio",metric:"Total projects",value:projects.length,period:"Current",status:"Live"},
      {report:"Project portfolio",metric:"Active projects",value:projects.filter(x=>x.status==="In Progress").length,period:"Current",status:"Live"},
      {report:"Sales performance",metric:"Total bookings",value:bookings.length,period:"Current",status:"Live"},
      {report:"Sales performance",metric:"Booked value",value:money(bookings.filter(x=>x.status!=="Cancelled").reduce((s,x)=>s+Number(x.price||0),0)),period:"Current",status:"Live"},
      {report:"Inventory summary",metric:"Stock items",value:stock.length,period:"Current",status:"Live"},
      {report:"Inventory summary",metric:"Low stock items",value:stock.filter(x=>x.status==="Low Stock"||Number(x.onHand)<=Number(x.reorder)).length,period:"Current",status:"Attention"},
      {report:"Delivery tracking",metric:"Milestones completed",value:milestones.filter(x=>x.status==="Completed").length,period:"Current",status:"Live"}
    ];
    return snapshot.map((row,i)=>({id:`RPT-${i+1}`,...row}));
  }
  try {
    const saved = JSON.parse(localStorage.getItem(KEY_PREFIX + id) || "null");
    if (Array.isArray(saved)) {
      if (saved.length || !(config.samples || []).length) return saved;
      const seeded=(config.samples||[]).map((row,i)=>({id:`${id.toUpperCase()}-${i+1}`,...row,createdAt:new Date().toISOString()}));
      localStorage.setItem(KEY_PREFIX + id, JSON.stringify(seeded));
      return seeded;
    }
  } catch {}
  const seeded = (config.samples || []).map((row,i)=>({id:`${id.toUpperCase()}-${i+1}`,...row,createdAt:new Date().toISOString()}));
  localStorage.setItem(KEY_PREFIX + id, JSON.stringify(seeded));
  return seeded;
}
function writeRows(id, rows) { localStorage.setItem(KEY_PREFIX + id, JSON.stringify(rows)); }

export async function initWorkspaceModule(container, roleId, user, moduleId) {
  const config = CONFIG[moduleId];
  if (!config) throw new Error(`No workspace configuration found for ${moduleId}`);
  let rows = readRows(moduleId, config);
  if (moduleId === "sales-bookings") {
    ensureFinanceDemoData();
    rows
      .filter(row => ["Booked", "Confirmed"].includes(row.status))
      .forEach(createBooking);
  }
  if (moduleId === "sales-units") {
    const bookings=readRows("sales-bookings",CONFIG["sales-bookings"]);
    const locked=readRows("sales-units",CONFIG["sales-units"]);
    let changed=false;
    bookings.filter(row=>["Reserved","Booked","Confirmed"].includes(row.status)).forEach(booking=>{
      const unit=locked.find(row=>row.project===booking.project&&row.unit===booking.unit);
      if(unit&&unit.status==="Available") {unit.status=booking.status==="Reserved"?"Locked":"Booked";unit.bookingRef=booking.bookingRef;changed=true;}
    });
    if(changed) writeRows("sales-units",locked);
  }
  const can = action => permissions.can(roleId,moduleId,action==="delete"?"edit":action);
  const currencyFields = new Set(["budget","price","unitCost"]);
  const stats = () => {
    if (moduleId==="reports") return [
      ["Projects",rows.filter(x=>x.report==="Project portfolio"&&x.metric==="Total projects").reduce((n,x)=>n+Number(x.value||0),0),"building"],
      ["Bookings",rows.filter(x=>x.metric==="Total bookings").reduce((n,x)=>n+Number(x.value||0),0),"calendar-check"],
      ["Stock items",rows.filter(x=>x.metric==="Stock items").reduce((n,x)=>n+Number(x.value||0),0),"boxes"],
      ["Milestones done",rows.filter(x=>x.metric==="Milestones completed").reduce((n,x)=>n+Number(x.value||0),0),"flag"]
    ];
    if (moduleId==="inventory") return [
      ["Total items",rows.length,"boxes"],["Low stock",rows.filter(x=>x.status==="Low Stock"||Number(x.onHand)<=Number(x.reorder)).length,"alert-triangle"],["Out of stock",rows.filter(x=>x.status==="Out of Stock"||Number(x.onHand)===0).length,"package-x"],["Stock value",money(rows.reduce((s,x)=>s+Number(x.onHand||0)*Number(x.unitCost||0),0)),"wallet"]
    ];
    if (moduleId==="sales-bookings") return [
      ["Total bookings",rows.length,"calendar-check"],["Booked",rows.filter(x=>["Booked","Confirmed"].includes(x.status)).length,"check-circle"],["Pending",rows.filter(x=>["Reserved","Agreement Pending"].includes(x.status)).length,"clock"],["Booking value",money(rows.filter(x=>x.status!=="Cancelled").reduce((s,x)=>s+Number(x.price||0),0)),"banknote"]
    ];
    if (moduleId==="milestones") return [
      ["Milestones",rows.length,"flag"],["Completed",rows.filter(x=>x.status==="Completed").length,"check-circle"],["At risk",rows.filter(x=>x.status==="At Risk").length,"alert-triangle"],["Average progress",`${Math.round(rows.reduce((s,x)=>s+Number(x.progress||0),0)/(rows.length||1))}%`,"chart"]
    ];
    if (moduleId==="projects") return [
      ["Total projects",rows.length,"building"],["In progress",rows.filter(x=>x.status==="In Progress").length,"activity"],["Planning",rows.filter(x=>x.status==="Planning").length,"clipboard"],["Portfolio budget",money(rows.reduce((s,x)=>s+Number(x.budget||0),0)),"wallet"]
    ];
    if (moduleId==="architect") return [
      ["Design packages",rows.length,"draft"],["Under review",rows.filter(x=>x.status==="Under Review").length,"eye"],["Changes required",rows.filter(x=>x.status==="Changes Required").length,"edit"],["Approved",rows.filter(x=>x.status==="Approved").length,"check-circle"]
    ];
    return [["Records",rows.length,"database"],["Active",rows.filter(x=>x.status==="Active"||x.status==="In Progress").length,"activity"],["Completed",rows.filter(x=>x.status==="Completed").length,"check-circle"],["Needs attention",rows.filter(x=>x.status==="At Risk"||x.status==="Changes Required").length,"alert-triangle"]];
  };
  const render = (query="",status="") => {
    rows = readRows(moduleId,config);
    const filtered = rows.filter(row => {
      const haystack = Object.values(row).join(" ").toLowerCase();
      return haystack.includes(query.toLowerCase()) && (!status || row.status===status);
    });
    const metricMarkup = stats().map(([label,value,icon])=>`<article class="ws-stat"><span class="ws-stat-icon" aria-hidden="true">${iconSymbol(icon)}</span><span class="ws-stat-label">${esc(label)}</span><strong>${esc(value)}</strong></article>`).join("");
    const headers = config.fields.map(([key,label])=>`<th>${esc(label)}</th>`).join("");
    const body = filtered.map(row=>`<tr data-row="${esc(row.id)}">${config.fields.map(([key,label])=>{
      let value=row[key] ?? "—";
      if(currencyFields.has(key)&&value!=="—") value=money(value);
      if(key==="status") return `<td><span class="ws-status ${String(value).toLowerCase().replace(/[^a-z]+/g,"-")}">${esc(value)}</span></td>`;
      if(key==="progress") return `<td><div class="ws-progress"><span style="width:${Math.max(0,Math.min(100,Number(value)||0))}%"></span></div><small>${esc(value)}%</small></td>`;
      return `<td>${esc(value)}</td>`;
    }).join("")}<td class="ws-actions">${(!config.report&&can("edit"))?`<button class="ws-icon-btn" data-edit="${esc(row.id)}" title="Edit" aria-label="Edit record">✎</button>`:""}${(!config.report&&can("delete"))?`<button class="ws-icon-btn danger" data-delete="${esc(row.id)}" title="Delete" aria-label="Delete record">⌫</button>`:""}<button class="ws-icon-btn" data-view="${esc(row.id)}" title="View details" aria-label="View details">↗</button></td></tr>`).join("");
    const salesLinks = [["sales-units","Units","sales/units.html"],["sales-pricing","Price book","sales/pricing.html"],["sales-bookings","Bookings","sales/sales-bookings/sales-bookings.html"],["sales-installments","Installments","sales/installments.html"],["sales-receipts","Collections","sales/receipts.html"],["sales-documents","Customer documents","sales/customer-documents.html"],["sales-handover","Handover","sales/handover.html"],["customers","CRM customers","crm/customers.html"],["projects","Projects","projects/project-management/project-management.html"],["accounts-receivable","Accounts Receivable","finance/accounts-receivable.html"],["approvals","Approval workflows","administration/approvals.html"],["documents","Document Vault","administration/documents.html"]];
    const salesNav = moduleId.startsWith("sales-") ? `<nav class="ws-report-links" aria-label="Sales workflows">${salesLinks.map(([id,label,path])=>`<a href="${moduleId==="sales-bookings"?"../../":"../"}${path}"${id===moduleId?' aria-current="page"':''}>${esc(label)}</a>`).join("")}</nav>` : "";
    container.innerHTML = `<section class="ws-page">
      <header class="ws-header"><div><span class="ws-eyebrow">REAL ESTATE ERP / ${esc(config.title.toUpperCase())}</span><h1>${esc(config.title)}</h1><p>${esc(config.subtitle)}</p></div><div class="ws-toolbar">${can("export")?'<button class="ws-btn ws-btn-light" data-export>⇩ Export CSV</button>':""}${can("create")&&!config.report?'<button class="ws-btn ws-btn-primary" data-create>＋ Add new</button>':""}</div></header>
      ${salesNav}<div class="ws-stats">${metricMarkup}</div>
      ${config.report?renderReports(rows):""}
      <section class="ws-panel"><div class="ws-panel-head"><div><h2>${config.report?"Report data":"Records"}</h2><p>${filtered.length} record(s) shown</p></div><div class="ws-filters"><input class="ws-input" data-search placeholder="Search records..." aria-label="Search records"><select class="ws-input" data-status aria-label="Filter by status"><option value="">All statuses</option>${[...new Set(rows.map(x=>x.status).filter(Boolean))].map(s=>`<option>${esc(s)}</option>`).join("")}</select></div></div>
      <div class="ws-table-wrap"><table class="ws-table"><thead><tr>${headers}<th>Actions</th></tr></thead><tbody>${body||`<tr><td colspan="${config.fields.length+1}" class="ws-empty">No records found. ${can("create")?"Add a record to get started.":""}</td></tr>`}</tbody></table></div></section>
      <p class="ws-footnote">Prototype data is stored in this browser only. It is not connected to a live ERP database.</p>
      <dialog class="ws-dialog" data-dialog><form method="dialog" data-record-form><div class="ws-dialog-head"><div><span class="ws-eyebrow">WORKSPACE RECORD</span><h2 data-dialog-title>Add record</h2></div><button type="button" class="ws-close" data-form-close aria-label="Close">×</button></div><div class="ws-form-grid">${config.fields.map(([key,label,type,required])=>fieldMarkup(key,label,type,required)).join("")}</div><div class="ws-dialog-actions"><button type="button" class="ws-btn ws-btn-light" data-form-close>Cancel</button><button class="ws-btn ws-btn-primary" value="save" data-save>Save record</button></div></form></dialog>
      <dialog class="ws-dialog ws-detail-dialog" data-detail><div class="ws-dialog-head"><h2>Record details</h2><button class="ws-close" data-detail-close aria-label="Close">×</button></div><div data-detail-content></div></dialog>
    </section>`;
    const searchEl=container.querySelector("[data-search]");
    const statusEl=container.querySelector("[data-status]");
    searchEl?.addEventListener("input",()=>render(searchEl.value,statusEl?.value||""));
    statusEl?.addEventListener("change",()=>render(searchEl?.value||"",statusEl.value));
    container.querySelector("[data-create]")?.addEventListener("click",()=>openForm());
    container.querySelectorAll("[data-edit]").forEach(btn=>btn.addEventListener("click",()=>openForm(rows.find(x=>x.id===btn.dataset.edit))));
    container.querySelectorAll("[data-delete]").forEach(btn=>btn.addEventListener("click",()=>{
      const record = rows.find(row => row.id === btn.dataset.delete);
      if (moduleId === "sales-bookings" && ["Booked", "Confirmed"].includes(record?.status)) {
        alert("Reverse the booking's finance entries before deleting a booked sale.");
        return;
      }
      if(!confirm("Delete this record? This cannot be undone.")) return;
      writeRows(moduleId,rows.filter(x=>x.id!==btn.dataset.delete)); render(searchEl?.value||"",statusEl?.value||"");
    }));
    container.querySelectorAll("[data-view]").forEach(btn=>btn.addEventListener("click",()=>{
      const row=rows.find(x=>x.id===btn.dataset.view); if(!row)return;
      container.querySelector("[data-detail-content]").innerHTML=`<dl class="ws-detail-grid">${config.fields.map(([key,label])=>`<div><dt>${esc(label)}</dt><dd>${esc(row[key]??"—")}</dd></div>`).join("")}<div><dt>Record ID</dt><dd>${esc(row.id)}</dd></div></dl>`;
      container.querySelector("[data-detail]").showModal();
    }));
    container.querySelector("[data-detail-close]")?.addEventListener("click",()=>container.querySelector("[data-detail]").close());
    container.querySelector("[data-export]")?.addEventListener("click",()=>exportCSV(rows,config));
    const dialog=container.querySelector("[data-dialog]");
    container.querySelectorAll("[data-form-close]").forEach(button=>{
      button.addEventListener("click",()=>{
        dialog.close();
      });
    });
    function openForm(record=null) {
      if(!can(record?"edit":"create")) return;
      const form=container.querySelector("[data-record-form]");
      form.reset(); form.dataset.editId=record?.id||"";
      container.querySelector("[data-dialog-title]").textContent=record?"Edit record":"Add record";
      config.fields.forEach(([key])=>{const input=form.elements.namedItem(key); if(input) input.value=record?.[key]??"";});
      dialog.showModal();
    }
    container.querySelector("[data-record-form]").addEventListener("submit",event=>{
      if(event.submitter?.dataset.save===undefined) return;
      event.preventDefault();
      try {
        const form=event.currentTarget, data={};
        for(const [key,label,type,required] of config.fields) {
          const input=form.elements.namedItem(key); const value=input?.value?.trim()??"";
          if(required&&!value){input?.focus();return;}
          data[key]=type==="number"?(Number(value)||0):value;
        }
        const editId=form.dataset.editId;
        const previous=rows.find(row=>row.id===editId);
        if(moduleId==="sales-handover"&&["Approved","Handed Over"].includes(data.status)) {
          if(data.inspection!=="Passed"||!["Resolved","None"].includes(data.snagList)||data.certificate!=="Verified") throw new Error("Complete and verify the inspection, snag list and completion certificate before approval.");
          const installments=readRows("sales-installments",CONFIG["sales-installments"]).filter(item=>item.bookingRef===data.bookingRef);
          if(!installments.length||installments.some(item=>item.status!=="Paid")) throw new Error("All installment records must be paid before handover approval.");
        }
        if(moduleId==="sales-handover"&&data.status==="Handed Over"&&data.approval!=="Approved") throw new Error("Handover requires an approved checklist.");
        if(moduleId==="sales-receipts"&&data.posting==="Posted") {
          ensureFinanceDemoData();
          postCustomerReceipt({reference:data.receiptRef,bookingRef:data.bookingRef,customer:data.customer,amount:data.amount,date:data.date,mode:data.mode,bankReference:data.bankRef,source:"Sales Phase 8 Receipt"});
        }
        if(moduleId==="sales-bookings"&&previous&&["Booked","Confirmed"].includes(previous.status)&&!["Booked","Confirmed"].includes(data.status)) {
          throw new Error("Reverse the booking's finance entries before changing a booked sale to a non-booked status.");
        }
        const nextRecord=editId
          ? {...previous,...data,updatedAt:new Date().toISOString()}
          : {id:makeId(),...data,createdAt:new Date().toISOString()};
        if(moduleId==="sales-bookings") {
          const unitConfig=CONFIG["sales-units"], units=readRows("sales-units",unitConfig);
          const match=units.find(unit=>unit.project===data.project&&unit.unit===data.unit);
          if(match&&["Reserved","Booked","Confirmed"].includes(data.status)) {
            if(match.status!=="Available"&&previous?.status!==data.status) throw new Error("This unit is not available to reserve.");
          }
        }
        if(moduleId==="sales-handover"&&data.status==="Handed Over") {
          const units=readRows("sales-units",CONFIG["sales-units"]);
          writeRows("sales-units",units.map(unit=>unit.project===data.project&&unit.unit===data.unit?{...unit,status:"Handed Over"}:unit));
        }
        if(moduleId==="sales-bookings"&&["Booked","Confirmed"].includes(data.status)) {
          createBooking(nextRecord);
        }
        if(moduleId==="sales-bookings") {
          const units=readRows("sales-units",CONFIG["sales-units"]);
          const moved=previous&&(previous.project!==data.project||previous.unit!==data.unit);
          const nextUnits=units.map(unit=>{
            if(previous&&unit.project===previous.project&&unit.unit===previous.unit&&unit.bookingRef===previous.bookingRef&&(data.status==="Cancelled"||moved)) return {...unit,status:"Available",bookingRef:""};
            if(unit.project===data.project&&unit.unit===data.unit&&["Reserved","Booked","Confirmed"].includes(data.status)) return {...unit,status:data.status==="Reserved"?"Locked":"Booked",bookingRef:data.bookingRef};
            return unit;
          });
          writeRows("sales-units",nextUnits);
        }
        const next=editId?rows.map(r=>r.id===editId?nextRecord:r):[nextRecord,...rows];
        writeRows(moduleId,next); dialog.close(); render();
      } catch(error) {
        alert(error.message||"Unable to save record.");
      }
    });
  };
  render();
  return () => {};
}
function fieldMarkup(key,label,type,required) {
  const attrs=`name="${esc(key)}" ${required?"required":""} ${type==="number"?'min="0" step="any"':""}`;
  if(type.startsWith("select:")) return `<label class="ws-field"><span>${esc(label)}${required?" *":""}</span><select ${attrs}><option value="">Select...</option>${type.slice(7).split("|").map(x=>`<option>${esc(x)}</option>`).join("")}</select></label>`;
  if(type==="textarea") return `<label class="ws-field ws-field-wide"><span>${esc(label)}${required?" *":""}</span><textarea ${attrs} rows="3"></textarea></label>`;
  return `<label class="ws-field"><span>${esc(label)}${required?" *":""}</span><input type="${type}" ${attrs}></label>`;
}
function iconSymbol(name) {
  const symbols={"boxes":"▦","alert-triangle":"⚠","package-x":"□","wallet":"৳","calendar-check":"▣","check-circle":"✓","clock":"◷","banknote":"৳","flag":"⚑","chart":"▥","building":"⌂","activity":"⌁","clipboard":"▤","draft":"▧","eye":"◎","edit":"✎","database":"▦"};
  return symbols[name]||"•";
}
function renderReports(rows) {
  const groups=[
    ["Projects",rows.length||0],["Completed",rows.filter(r=>r.status==="Completed").length],["In progress",rows.filter(r=>r.status==="In Progress").length],["At risk",rows.filter(r=>r.status==="At Risk").length]
  ];
  return `<div class="ws-report-grid">${groups.map(([label,value])=>`<article class="ws-report-card"><span>${esc(label)}</span><strong>${value}</strong><div class="ws-report-track"><i style="width:${Math.min(100,Number(value)*12)}%"></i></div></article>`).join("")}</div><section class="ws-panel ws-report-note"><h2>Report centre</h2><p>Use the export action to download the currently available report records. Operational dashboards update when records are added or changed in their source modules.</p><div class="ws-report-links"><a href="../../projects/project-management/project-management.html">Project portfolio</a><a href="../../sales/sales-bookings/sales-bookings.html">Sales bookings</a><a href="../../inventory/inventory-management/inventory-management.html">Inventory</a></div></section>`;
}
function exportCSV(rows,config) {
  const columns=config.fields.map(([key,label])=>({key,label}));
  const csv=[columns.map(c=>quote(c.label)).join(","),...rows.map(row=>columns.map(c=>quote(row[c.key]??"")).join(","))].join("\r\n");
  const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});
  const url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download=`${config.collection}-${new Date().toISOString().slice(0,10)}.csv`;a.click();URL.revokeObjectURL(url);
}
function quote(value){return `"${String(value).replace(/"/g,'""')}"`;}
