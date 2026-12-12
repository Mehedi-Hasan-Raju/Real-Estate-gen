const COLLECTIONS = {
  "erp_crm_leads": { leadCode:"LEAD-DEMO-001",name:"Demo Buyer",email:"buyer.demo@example.com",phone:"+8801700007001",source:"Website",interestedIn:"Green Valley Residency",budget:8500000,status:"New" },
  "erp_crm_lead_pipeline": { lead:"Demo Buyer",property:"Green Valley Residency",owner:"Sales Team",nextFollowUp:"2026-12-15",status:"New" },
  "erp_crm_customers": { name:"Demo Customer",email:"customer.demo@example.com",phone:"+8801700007002",customerType:"Buyer",preferredContact:"Phone",status:"Active" },
  "erp_crm_seller_intake": { sellerName:"Demo Seller",email:"seller.demo@example.com",phone:"+8801700007003",propertyType:"Apartment",location:"Dhaka",askingPrice:8500000,status:"New" },
  "erp_crm_site_visits": { lead:"Demo Buyer",property:"Green Valley Residency",scheduledAt:"2026-12-15",agent:"Sales Team",feedback:"Initial viewing",status:"Scheduled" },
  "erp_proc_vendors": { name:"Demo Materials Supplier",category:"Material",contact:"Demo Contact",phone:"+8801700007010",email:"supplier.demo@example.com",address:"Dhaka",rating:4,status:"Active" },
  "erp_proc_catalog": { code:"MAT-DEMO-001",name:"Cement 53 Grade",category:"Construction Material",unit:"bag",rate:520,brand:"Demo",specification:"Standard grade" },
  "erp_proc_requisitions": { prNo:"PR-DEMO-001",requester:"Site Engineer",project:"Green Valley Residency",budgetHead:"Construction",item:"Cement 53 Grade",quantity:50,unit:"bag",estimatedRate:520,estimatedAmount:26000,requiredBy:"2026-12-20",justification:"Demo project material requirement",status:"Pending Approval" },
  "erp_proc_rfqs": { rfqNo:"RFQ-DEMO-001",prNo:"PR-DEMO-001",vendor:"Demo Materials Supplier",rate:520,quantity:50,totalAmount:26000,leadTime:4,selected:"No" },
  "erp_proc_purchase_orders": { poNo:"PO-DEMO-001",vendor:"Demo Materials Supplier",prNo:"PR-DEMO-001",project:"Green Valley Residency",budgetHead:"Construction",amount:26000,deliveryDate:"2026-12-22",status:"Draft" },
  "erp_proc_grn": { grnNo:"GRN-DEMO-001",poNo:"PO-DEMO-001",receivedDate:"2026-12-22",receivedQty:50,acceptedQty:50,damagedQty:0,itemCode:"MAT-101",storeId:"STORE-CENTRAL",unitRate:520,status:"Pending Inspection" },
  "erp_proc_bills": { invoiceNo:"INV-DEMO-001",vendor:"Demo Materials Supplier",poNo:"PO-DEMO-001",project:"Green Valley Residency",budgetHead:"Construction",billDate:"2026-12-23",dueDate:"2027-01-22",subtotal:26000,status:"Draft" },
  "erp_proc_payment_requests": { requestNo:"PAY-DEMO-001",invoiceNo:"INV-DEMO-001",vendor:"Demo Materials Supplier",amount:26000,dueDate:"2027-01-22",method:"Bank Transfer",status:"Requested" },
  "erp_proc_vendor_ledger_adjustments": { vendor:"Demo Materials Supplier",reference:"LEDGER-DEMO-001",entryType:"Adjustment",debit:0,credit:0,date:"2026-12-08",note:"Prototype-only sample" },
  "estatepro_workspace_projects": { code:"PRJ-DEMO-001",name:"Green Valley Residency",location:"Uttara, Dhaka",manager:"Project Team",progress:35,budget:125000000,status:"Planning" },
  "estatepro_workspace_milestones": { project:"Green Valley Residency",milestone:"Structure work",owner:"Site Engineer",plannedDate:"2027-01-15",progress:30,status:"In Progress" },
  "estatepro_workspace_tasks": { project:"Green Valley Residency",title:"Prepare demo work package",assignedTo:"Site Team",dueDate:"2026-12-20",status:"Open" },
  "estatepro_workspace_designs": { project:"Green Valley Residency",drawing:"Typical floor plan",revision:"R01",architect:"Design Team",submittedOn:"2026-12-08",status:"Draft" },
  "estatepro_workspace_sales-bookings": { bookingRef:"BK-DEMO-001",customer:"Demo Buyer",phone:"+8801700007001",project:"Green Valley Residency",unit:"A-1001",price:8500000,bookingDate:"2026-12-08",salesPerson:"Sales Team",status:"Reserved" },
  "erp-hrms-attendance": { employee:"Ayesha Rahman",date:"2026-12-08",shift:"Regular",checkIn:"09:00",checkOut:"18:00",hours:9,status:"Present" },
  "erp-hrms-leave_requests": { employee:"Ayesha Rahman",leaveType:"Annual",from:"2026-12-20",to:"2026-12-21",days:2,reason:"Demo leave request",status:"Pending Approval" },
  "erp-hrms-payroll": { employee:"Ayesha Rahman",month:"2026-12",basic:120000,allowances:18000,deductions:6000,net:132000,status:"Calculated" },
  "erp-hrms-recruitment": { position:"Sales Executive",candidate:"Demo Candidate",email:"candidate.demo@example.com",phone:"+8801700007011",stage:"New",expectedSalary:65000,department:"Sales",offerStatus:"Not Started" },
  "erp-hrms-onboarding": { employee:"Demo New Hire",startDate:"2026-12-08",checklist:"Profile; documents; orientation",assets:"",training:"Company orientation",probationEnd:"2027-03-08",status:"In Progress" },
  "erp-hrms-performance_reviews": { employee:"Ayesha Rahman",cycle:"Annual 2026",kpi:"Team delivery",weight:30,rating:4,reviewer:"Management",comments:"Demo appraisal record",status:"Draft" },
  "erp-hrms-ess_requests": { employee:"Ayesha Rahman",requestType:"Profile Update",details:"Demo self-service request",status:"Submitted" },
  "erp-hrms-petty_cash": { requester:"Ayesha Rahman",purpose:"Office supplies",amount:1500,date:"2026-12-08",status:"Pending Accounts Approval" },
  "erp-hrms-meeting_rooms": { room:"Conference Room A",bookedBy:"Ayesha Rahman",date:"2026-12-15",start:"10:00",end:"11:00",purpose:"Demo team meeting",status:"Pending" },
  "erp-hrms-notices": { type:"Notice",subject:"Office timing reminder",department:"All departments",message:"Demo announcement for the prototype.",publishedAt:"2026-12-08",status:"Published" },
  "erp_legal_listings": { reference:"LEG-DEMO-001",title:"Residential Land",location:"Uttara, Dhaka",propertyType:"Land",seller:"Demo Seller",phone:"+8801700007020",price:12000000,status:"Legal Review",documentsReceived:4,documentsRequired:6,flags:[],notes:"Prototype sample listing.",visibility:"Internal Only",history:[] },
  "erp_risk_register": { title:"Demo site delivery risk",project:"Green Valley Residency",category:"Delay",likelihood:3,impact:3,status:"Open",dueDate:"2026-12-20",owner:"Project Manager",tower:"Tower A",milestone:"Structure",description:"Prototype sample project risk.",mitigation:"Review weekly progress and mitigation actions.",notes:"" },
  "estatepro_workspace_work_orders": { name:"Inspect demo work package",project:"Green Valley Residency",owner:"Site Engineer",progress:25,status:"Assigned" },
  "saas-team": { name:"Demo Team Member",email:"team.demo@example.com",role:"HR Executive",department:"HR",status:"Active" },
  "saas-branches": { name:"Demo Branch",code:"BR-DEMO-001",location:"Dhaka",manager:"Branch Manager",status:"Active" },
  "saas-roles": { name:"Demo Read Only Role",description:"Prototype sample role",status:"Active" },
  "saas-approval-history": { reference:"DEMO-APR-001",module:"Procurement",action:"Reviewed",user:"Demo Admin",date:"2026-12-08",notes:"Prototype sample approval history" }
};

const LABEL_FIELDS = /^(name|title|reference|ref|code|prNo|rfqNo|poNo|grnNo|invoiceNo|requestNo|leadCode|bookingRef|issueNo|employeeCode|subject|candidate|item|report|drawing|milestone|description)$/i;
const IDENTIFIER_FIELDS = /^(reference|ref|code|prNo|rfqNo|poNo|grnNo|invoiceNo|requestNo|leadCode|bookingRef|issueNo|employeeCode)$/i;
const AMOUNT_FIELDS = /^(amount|price|rate|budget|budgetAmount|estimatedAmount|subtotal|balance|basic|salary|unitCost|totalAmount)$/i;
const EMAIL_FIELDS = /email/i;
const PHONE_FIELDS = /phone/i;
const SEED_MARKER = "estatepro_all_module_demo_data_v2";
const TEAM_SEED_MARKER = "estatepro_team_engineers_seed_v2";

const SEEDED_TEAM_MEMBERS = [
  { id: "member_001", name: "Mehedi Hasan", email: "mehedi@realestate.com", roleId: "admin", role: "Admin", branchId: "branch_dhaka", status: "Active" },
  { id: "member_002", name: "Rafiq Ahmed", email: "rafiq@realestate.com", roleId: "hr", role: "HR", branchId: "branch_dhaka", status: "Active" },
  { id: "member_003", name: "Nusrat Jahan", email: "nusrat@realestate.com", roleId: "sales", role: "Sales", branchId: "branch_chattogram", status: "Active" },
  { id: "member_004", name: "Tanvir Rahman", email: "tanvir@realestate.com", roleId: "procurement", role: "Procurement", branchId: "branch_dhaka", status: "Active" },
  { id: "member_005", name: "Farhana Islam", email: "farhana@realestate.com", roleId: "accounts", role: "Accounts", branchId: "branch_sylhet", status: "Active" },
  { id: "member_006", name: "Imran Hossain", email: "imran@realestate.com", roleId: "project_manager", role: "Project Manager", branchId: "branch_dhaka", status: "Active" },
  { id: "member_007", name: "Sadia Akter", email: "sadia@realestate.com", roleId: "legal", role: "Legal", branchId: "branch_chattogram", status: "Active" },
  { id: "member_008", name: "Arif Chowdhury", email: "arif@realestate.com", roleId: "architect", role: "Architect", branchId: "branch_sylhet", status: "Active" },
  { id: "member_009", name: "Mahmud Karim", email: "mahmud@realestate.com", roleId: "management", role: "Management", branchId: "branch_dhaka", status: "Active" },
  { id: "member_010", name: "Tariqul Islam", email: "tariqul@realestate.com", roleId: "civil_engineer", role: "Civil Engineer", branchId: "branch_dhaka", status: "Active" },
  { id: "member_011", name: "Kamrul Hasan", email: "kamrul@realestate.com", roleId: "site_engineer", role: "Site Engineer", branchId: "branch_dhaka", status: "Active" },
  { id: "member_012", name: "Nabil Chowdhury", email: "nabil@realestate.com", roleId: "engineer", role: "Engineer", branchId: "branch_chattogram", status: "Active" },
  { id: "member_013", name: "Mina Akter", email: "mina@realestate.com", roleId: "storekeeper", role: "Storekeeper", branchId: "branch_dhaka", status: "Active" }
];

function ensureTeamSeeds() {
  if (localStorage.getItem(TEAM_SEED_MARKER)) return;
  const savedTeam = readRows("saas-team");
  const team = savedTeam.filter(member =>
    !(member?.demoSeed && /^DEMO-saasteam-\d+$/.test(String(member.id)) && !member.roleId)
  );
  const existingIds = new Set(team.map(item => item?.id).filter(Boolean));
  const existingRoles = new Set(team.map(item => item?.roleId).filter(Boolean));
  let changed = team.length !== savedTeam.length;
  SEEDED_TEAM_MEMBERS.forEach(member => {
    if (!existingIds.has(member.id) && !existingRoles.has(member.roleId)) {
      team.push({ ...member, createdAt: new Date().toISOString() });
      existingIds.add(member.id);
      existingRoles.add(member.roleId);
      changed = true;
    }
  });
  if (changed || !localStorage.getItem("saas-team")) {
    localStorage.setItem("saas-team", JSON.stringify(team));
  }
  const savedBranches = readRows("saas-branches");
  const branches = savedBranches.filter(branch =>
    !(branch?.demoSeed && /^DEMO-saasbranches-\d+$/.test(String(branch.id)))
  );
  let branchesChanged = branches.length !== savedBranches.length;
  if (!branches.some(item => item?.id === "branch_dhaka")) {
    branches.unshift(
      { id: "branch_dhaka", name: "Dhaka HQ", code: "BR-DHK", location: "Dhaka", manager: "Mehedi Hasan", status: "Active" },
      { id: "branch_chattogram", name: "Chattogram Branch", code: "BR-CTG", location: "Chattogram", manager: "Nusrat Jahan", status: "Active" },
      { id: "branch_sylhet", name: "Sylhet Branch", code: "BR-SYL", location: "Sylhet", manager: "Arif Chowdhury", status: "Active" }
    );
    branchesChanged = true;
  }
  if (branchesChanged || !localStorage.getItem("saas-branches")) {
    localStorage.setItem("saas-branches", JSON.stringify(branches));
  }
  localStorage.setItem(TEAM_SEED_MARKER, "seeded");
}

function readRows(key) {
  const raw = localStorage.getItem(key);
  if (raw === null) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) {
    throw new Error(`Saved demo collection "${key}" is invalid; expected a list of records.`);
  }
  return parsed;
}

function buildRow(template, key, sequence) {
  const suffix = String(sequence).padStart(3, "0");
  const row = JSON.parse(JSON.stringify(template));
  row.id = `DEMO-${key.replace(/[^a-z0-9]/gi, "").slice(-12)}-${suffix}`;
  row.demoSeed = true;
  Object.entries(row).forEach(([field, value]) => {
    if (field === "id" || field === "demoSeed" || typeof value !== "string") return;
    if (LABEL_FIELDS.test(field)) {
      row[field] = IDENTIFIER_FIELDS.test(field) ? `${value}-${suffix}` : `${value} ${suffix}`;
    }
    if (EMAIL_FIELDS.test(field)) row[field] = value.replace("@", `+${suffix}@`);
    if (PHONE_FIELDS.test(field)) row[field] = value.replace(/\d{3}$/, suffix);
  });
  Object.entries(row).forEach(([field, value]) => {
    if (AMOUNT_FIELDS.test(field) && typeof value === "number") row[field] = Number((value * (1 + sequence / 100)).toFixed(2));
  });
  return row;
}

function ensurePayrollOverviewSample() {
  const rows = readRows("erp-hrms-payroll");
  if (rows.some(row => ["Approved", "Paid"].includes(row?.status))) return;
  const sample = rows.find(row => row?.demoSeed);
  if (!sample) return;
  sample.status = "Paid";
  localStorage.setItem("erp-hrms-payroll", JSON.stringify(rows));
}

export function ensureDemoData(minimum = 7) {
  if (!localStorage.getItem(SEED_MARKER)) {
    Object.entries(COLLECTIONS).forEach(([key, template]) => {
      if (key === "saas-team" || key === "saas-branches") return;

      const rows = readRows(key);
      const seen = new Set(rows.map(row => row?.id).filter(Boolean));
      let sequence = 1;
      while (rows.length < minimum) {
        const next = buildRow(template, key, sequence);
        if (!seen.has(next.id)) {
          rows.push(next);
          seen.add(next.id);
        }
        sequence += 1;
      }
      if (rows.length) localStorage.setItem(key, JSON.stringify(rows));
    });
    localStorage.setItem(SEED_MARKER, "seeded");
  }
  ensureTeamSeeds();
  ensurePayrollOverviewSample();
}
