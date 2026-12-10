/* =========================================================
   HRMS MODULE
   HTML5 + CSS3 + Vanilla JS; LocalStorage prototype only.
   Covers Employee Master, Attendance, Leave, Payroll,
   Recruitment, Onboarding, Performance, ESS, Petty Cash,
   Meeting Rooms, Internal Chat/Notices and HR Analytics.
========================================================= */
import { permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";
import { postPettyCash } from "../finance/accounting.js";
import { notifications } from "../assets/js/core/notifications.js";
import { routeUrl } from "../assets/js/core/routes.js";
import {
  deleteVaultFile,
  getVaultFile,
  isVaultFileTypeAllowed,
  saveVaultFile,
  VAULT_FILE_MAX_SIZE
} from "../assets/js/core/document-vault-files.js";
import { getActiveApprovalWorkflow } from "../administration/approvals.js";

const PREFIX = "erp-hrms-";
const EMPLOYEE_EMPLOYMENT_FIELDS = [
  ["employeeCode","Employee ID","text",true],["name","Full name","text",true],
  ["email","Work email","email",true],["phone","Phone","text",false],
  ["department","Department","text",true],["designation","Designation","text",true],
  ["reportingManager","Reporting manager","text",false],["workLocation","Work location","text",false],
  ["salary","Monthly basic salary","number",true],["allowances","Monthly allowances","number",false],
  ["standardDeductions","Standard deductions","number",false],["bankAccount","Bank account","text",false],
  ["contractType","Contract type","select:Permanent|Full-Time|Contract|Probation|Intern",true],
  ["joinDate","Joining date","date",true],["probationEnd","Probation end","date",false],
  ["status","Status","select:Active|On Leave|Resigned",true]
];
const EMPLOYEE_PERSONAL_FIELDS = [
  ["dob","Date of birth","date",false],["gender","Gender","select:|Male|Female|Other",false],
  ["maritalStatus","Marital status","select:|Single|Married|Other",false],["bloodGroup","Blood group","select:|A+|A-|B+|B-|AB+|AB-|O+|O-",false],
  ["nid","National ID / Passport","text",false],["nationality","Nationality","text",false],
  ["personalEmail","Personal email","email",false],["address","Present address","textarea",false],
  ["emergencyContactName","Emergency contact name","text",false],["emergencyContactPhone","Emergency contact phone","text",false]
];
const AREAS = {
  employees: { title:"Employee Master", key:"employees", fields:[
    ...EMPLOYEE_EMPLOYMENT_FIELDS,
    ...EMPLOYEE_PERSONAL_FIELDS
  ]},
  attendance:{title:"Attendance",key:"attendance",fields:[
    ["employee","Employee","text",true],["date","Date","date",true],
    ["shift","Shift","select:General|Morning|Evening|Night",true],
    ["checkIn","Check-in","time",false],["checkOut","Check-out","time",false],
    ["hours","Worked hours","number",false],["status","Status","select:Present|Late|Absent|Half Day|Overtime",true]
  ]},
  leave:{title:"Leave Management",key:"leave_requests",fields:[
    ["employee","Employee","text",true],["leaveType","Leave type","select:Annual|Casual|Sick|Maternity|Paternity|Unpaid",true],
    ["from","From","date",true],["to","To","date",true],["days","Days (calculated)","number",false],
    ["reason","Reason","textarea",true],["status","Status","select:Draft|Pending Approval|Approved|Rejected",true]
  ]},
  payroll:{title:"Payroll",key:"payroll",fields:[
    ["employee","Employee","text",true],["month","Payroll month","month",true],
    ["basic","Basic salary","number",true],["allowances","Allowances","number",false],
    ["deductions","Deductions","number",false],["net","Net payable","number",false],
    ["status","Status","select:Draft|Calculated|Approved|Paid",true]
  ]},
  recruitment:{title:"Recruitment",key:"recruitment",fields:[
    ["position","Position","text",true],["candidate","Candidate name","text",true],
    ["email","Email","email",true],["phone","Phone","text",false],
    ["stage","Pipeline stage","select:Applied|Shortlisted|Interview|Offer|Onboard|Hired|Rejected",true],
    ["interviewDate","Interview date","date",false],["interviewScore","Interview score (1-5)","number",false],
    ["interviewFeedback","Interview feedback","textarea",false],["offerStatus","Offer status","select:Not Started|Pending Approval|Approved|Sent|Accepted|Declined",false],
    ["joiningDate","Joining date","date",false],["department","Department","text",false],
    ["expectedSalary","Expected salary","number",false]
  ]},
  onboarding:{title:"Onboarding",key:"onboarding",fields:[
    ["employee","Employee / candidate","text",true],["startDate","Start date","date",true],
    ["checklist","Checklist items","textarea",true],["assets","Assigned assets","text",false],
    ["training","Training plan","text",false],["probationEnd","Probation end","date",false],
    ["status","Status","select:Not Started|In Progress|Completed",true]
  ]},
  performance:{title:"Performance & KPI",key:"performance_reviews",fields:[
    ["employee","Employee","text",true],["cycle","Appraisal cycle","text",true],
    ["kpi","KPI / Objective","text",true],["weight","Weight (%)","number",true],
    ["rating","Rating (1-5)","number",false],["reviewer","Reviewer","text",false],
    ["comments","Review comments","textarea",false],["status","Status","select:Draft|Submitted|Reviewed|Closed",true]
  ]},
  "employee-self-service":{title:"Employee Self Service",key:"ess_requests",fields:[
    ["employee","Employee","text",true],["requestType","Request type","select:Profile Update|Leave|Attendance Correction|Payslip Copy|Document",true],
    ["details","Request details","textarea",true],["status","Status","select:Submitted|In Review|Completed|Rejected",true]
  ]},
  "petty-cash":{title:"Petty Cash Voucher",key:"petty_cash",fields:[
    ["requester","Requester","text",true],["purpose","Purpose","text",true],
    ["amount","Amount","number",true],["date","Request date","date",true],
    ["attachmentRef","Attachment / Vault reference","text",false],
    ["status","Status","select:Requested|Pending Accounts Approval|Approved|Disbursed|Settled|Rejected",true]
  ]},
  "meeting-rooms":{title:"Meeting Room Booking",key:"meeting_rooms",fields:[
    ["room","Meeting room","text",true],["bookedBy","Booked by","text",true],
    ["date","Date","date",true],["start","Start time","time",true],
    ["end","End time","time",true],["purpose","Purpose","text",true],
    ["status","Status","select:Pending|Approved|Rejected|Completed",true]
  ]},
  "internal-chat":{title:"Internal Chat & Notices",key:"notices",fields:[
    ["type","Type","select:Notice|Circular|Policy|Department Message",true],
    ["subject","Subject","text",true],["department","Department","text",false],
    ["message","Message","textarea",true],["publishedAt","Publish date","date",false],
    ["status","Status","select:Draft|Published|Archived",true]
  ]}
};
const DEMO_RECORDS = {
  employees: [
    { employeeCode:"EMP-001",name:"Ayesha Rahman",email:"ayesha.rahman@estatepro.bd",phone:"+880 1700-000001",department:"Management",designation:"General Manager",reportingManager:"Board of Directors",workLocation:"Dhaka Head Office",salary:120000,allowances:18000,standardDeductions:6000,bankAccount:"AC-001-1200",contractType:"Full-Time",joinDate:"2020-01-15",status:"Active",dob:"1988-04-12",gender:"Female",maritalStatus:"Married",bloodGroup:"O+",nid:"1988269123401",nationality:"Bangladeshi",personalEmail:"ayesha.personal@example.com",address:"House 14, Road 7, Gulshan-1, Dhaka",emergencyContactName:"Tariq Rahman",emergencyContactPhone:"+880 1711-000101" },
    { employeeCode:"EMP-002",name:"Farzana Islam",email:"farzana.islam@estatepro.bd",phone:"+880 1700-000002",department:"HR",designation:"HR Executive",reportingManager:"Ayesha Rahman",workLocation:"Dhaka Head Office",salary:65000,allowances:9000,standardDeductions:3000,bankAccount:"AC-002-1200",contractType:"Full-Time",joinDate:"2021-03-08",status:"Active",dob:"1993-08-22",gender:"Female",maritalStatus:"Single",bloodGroup:"A+",nid:"1993269123402",nationality:"Bangladeshi",personalEmail:"farzana.personal@example.com",address:"Flat 4B, Dhanmondi-9A, Dhaka",emergencyContactName:"Kamrul Islam",emergencyContactPhone:"+880 1711-000102" },
    { employeeCode:"EMP-003",name:"Tanvir Ahmed",email:"tanvir.ahmed@estatepro.bd",phone:"+880 1700-000003",department:"Sales",designation:"Sales Executive",reportingManager:"Ayesha Rahman",workLocation:"Uttara Branch",salary:75000,allowances:12000,standardDeductions:4000,bankAccount:"AC-003-1200",contractType:"Full-Time",joinDate:"2022-06-20",status:"Active",dob:"1994-11-05",gender:"Male",maritalStatus:"Married",bloodGroup:"B+",nid:"1994269123403",nationality:"Bangladeshi",personalEmail:"tanvir.personal@example.com",address:"Sector 11, Road 12, Uttara, Dhaka",emergencyContactName:"Nadia Ahmed",emergencyContactPhone:"+880 1711-000103" },
    { employeeCode:"EMP-004",name:"Nusrat Jahan",email:"nusrat.jahan@estatepro.bd",phone:"+880 1700-000004",department:"Accounts",designation:"Accountant",reportingManager:"Ayesha Rahman",workLocation:"Dhaka Head Office",salary:70000,allowances:10000,standardDeductions:3500,bankAccount:"AC-004-1200",contractType:"Full-Time",joinDate:"2023-02-12",status:"On Leave",dob:"1992-02-18",gender:"Female",maritalStatus:"Married",bloodGroup:"AB+",nid:"1992269123404",nationality:"Bangladeshi",personalEmail:"nusrat.personal@example.com",address:"Block D, Banani, Dhaka",emergencyContactName:"Mahmud Hasan",emergencyContactPhone:"+880 1711-000104" },
    { employeeCode:"EMP-005",name:"Imran Hossain",email:"imran.hossain@estatepro.bd",phone:"+880 1700-000005",department:"Projects",designation:"Project Manager",reportingManager:"Ayesha Rahman",workLocation:"Purbachal Site Office",salary:100000,allowances:15000,standardDeductions:5000,bankAccount:"AC-005-1200",contractType:"Full-Time",joinDate:"2024-09-01",status:"Active",dob:"1989-07-30",gender:"Male",maritalStatus:"Married",bloodGroup:"O+",nid:"1989269123405",nationality:"Bangladeshi",personalEmail:"imran.personal@example.com",address:"Block F, Bashundhara R/A, Dhaka",emergencyContactName:"Salma Hossain",emergencyContactPhone:"+880 1711-000105" },
    { employeeCode:"EMP-006",name:"Sadia Karim",email:"sadia.karim@estatepro.bd",phone:"+880 1700-000006",department:"Architecture",designation:"Architect",reportingManager:"Imran Hossain",workLocation:"Dhaka Head Office",salary:90000,allowances:13000,standardDeductions:4500,bankAccount:"AC-006-1200",contractType:"Full-Time",joinDate:"2025-07-10",status:"Active",dob:"1995-01-25",gender:"Female",maritalStatus:"Single",bloodGroup:"A+",nid:"1995269123406",nationality:"Bangladeshi",personalEmail:"sadia.personal@example.com",address:"Lalmatia, Block C, Dhaka",emergencyContactName:"Rezaul Karim",emergencyContactPhone:"+880 1711-000106" },
    { employeeCode:"EMP-007",name:"Demo Employee",email:"demo.employee@estatepro.bd",phone:"+880 1700-000007",department:"Procurement",designation:"Procurement Officer",reportingManager:"Ayesha Rahman",workLocation:"Dhaka Head Office",salary:68000,allowances:8000,standardDeductions:3000,bankAccount:"AC-007-1200",contractType:"Permanent",joinDate:"2026-01-05",status:"Active",dob:"1996-06-14",gender:"Male",maritalStatus:"Single",bloodGroup:"B+",nid:"1996269123407",nationality:"Bangladeshi",personalEmail:"demo.personal@example.com",address:"Mirpur DOHS, Road 4, Dhaka",emergencyContactName:"Rafiq Ahmed",emergencyContactPhone:"+880 1711-000107" }
  ],
  attendance: [
    { employee:"Nadia Karim",date:"2026-05-04",shift:"General",checkIn:"08:55",checkOut:"17:10",hours:8.25,status:"Present" },
    { employee:"Samiul Hasan",date:"2026-05-04",shift:"General",checkIn:"09:18",checkOut:"17:05",hours:7.8,status:"Late",lateMinutes:8 },
    { employee:"Maliha Chowdhury",date:"2026-05-04",shift:"General",checkIn:"",checkOut:"",hours:0,status:"Absent" },
    { employee:"Nadia Karim",date:"2026-04-06",shift:"General",checkIn:"09:25",checkOut:"18:05",hours:8.67,status:"Overtime",overtimeHours:0.67 },
    { employee:"Rayan Ahmed",date:"2026-03-16",shift:"Morning",checkIn:"07:00",checkOut:"16:30",hours:9.5,status:"Overtime",overtimeHours:1.5 }
  ],
  leave: [
    { employee:"Ayesha Rahman",leaveType:"Annual",from:"2026-01-05",to:"2026-01-10",days:6,reason:"Family vacation",status:"Approved",approvalLevel:2 },
    { employee:"Farzana Islam",leaveType:"Sick",from:"2026-02-02",to:"2026-02-04",days:3,reason:"Medical recovery",status:"Approved",approvalLevel:2 },
    { employee:"Tanvir Ahmed",leaveType:"Casual",from:"2026-03-12",to:"2026-03-13",days:2,reason:"Personal commitment",status:"Approved",approvalLevel:2 },
    { employee:"Sadia Karim",leaveType:"Annual",from:"2026-04-20",to:"2026-04-24",days:5,reason:"Personal travel",status:"Approved",approvalLevel:2 }
  ],
  payroll: [
    { employee:"Nadia Karim",month:"2026-11",basic:85000,allowances:12000,deductions:2500,net:94500,status:"Paid" },
    { employee:"Samiul Hasan",month:"2026-11",basic:62000,allowances:8000,deductions:1800,net:68200,status:"Approved" },
    { employee:"Rayan Ahmed",month:"2026-11",basic:70000,allowances:9000,deductions:2200,net:76800,status:"Draft" }
  ],
  recruitment: [
    { position:"Sales Executive",candidate:"Tanjim Rahman",email:"tanjim.rahman@example.com",phone:"+880 1700-000201",stage:"Interview",interviewDate:"2026-06-09",expectedSalary:55000,department:"Sales",offerStatus:"Not Started" },
    { position:"Project Architect",candidate:"Farah Islam",email:"farah.islam@example.com",phone:"+880 1700-000202",stage:"Shortlisted",interviewDate:"2026-06-11",expectedSalary:82000,department:"Projects",offerStatus:"Not Started" },
    { position:"Accounts Assistant",candidate:"Afnan Kabir",email:"afnan.kabir@example.com",phone:"+880 1700-000203",stage:"Applied",interviewDate:"",expectedSalary:42000,department:"Finance",offerStatus:"Not Started" }
  ],
  onboarding: [
    { employee:"Rayan Ahmed",startDate:"2025-02-03",checklist:"ID verified; safety briefing; site access",assets:"Laptop; site helmet",training:"Site safety and reporting",probationEnd:"2025-08-03",status:"Completed" },
    { employee:"Farah Islam",startDate:"2026-12-14",checklist:"Offer signed; documents pending",assets:"Laptop",training:"Design systems orientation",probationEnd:"2027-06-14",status:"In Progress" },
    { employee:"Tanjim Rahman",startDate:"2026-12-21",checklist:"Offer approval pending",assets:"",training:"Sales onboarding",probationEnd:"2027-06-21",status:"Not Started" }
  ],
  performance: [
    { employee:"Nadia Karim",cycle:"2026 H2",kpi:"Improve hiring turnaround",weight:40,rating:4.5,reviewer:"Operations Director",comments:"Strong delivery across departments.",status:"Reviewed" },
    { employee:"Samiul Hasan",cycle:"2026 H2",kpi:"Qualified lead conversion",weight:50,rating:4.1,reviewer:"Sales Manager",comments:"Consistent follow-up with prospects.",status:"Submitted" },
    { employee:"Rayan Ahmed",cycle:"2026 H2",kpi:"Milestone completion",weight:45,rating:3.8,reviewer:"Project Manager",comments:"Review in progress.",status:"Draft" }
  ],
  "employee-self-service": [
    { employee:"Samiul Hasan",requestType:"Profile Update",details:"Update emergency contact details.",status:"Submitted" },
    { employee:"Nadia Karim",requestType:"Payslip Copy",details:"Request copy of November payslip.",status:"Completed" },
    { employee:"Rayan Ahmed",requestType:"Attendance Correction",details:"Correct check-out time for 2026-12-02.",status:"In Review" }
  ],
  "petty-cash": [
    { requester:"Rayan Ahmed",purpose:"Site safety supplies",amount:4200,date:"2026-12-03",attachmentRef:"VAULT-PC-204",status:"Pending Accounts Approval" },
    { requester:"Nadia Karim",purpose:"Interview refreshments",amount:1850,date:"2026-11-27",attachmentRef:"VAULT-PC-198",status:"Approved" },
    { requester:"Samiul Hasan",purpose:"Local client transport",amount:1200,date:"2026-05-24",attachmentRef:"VAULT-PC-192",status:"Settled" },
    { requester:"Rayan Ahmed",purpose:"Site transport",amount:2500,date:"2026-06-01",attachmentRef:"VAULT-PC-205",status:"Disbursed" }
  ],
  "meeting-rooms": [
    { room:"Boardroom A",bookedBy:"Nadia Karim",date:"2026-12-08",start:"10:00",end:"11:00",purpose:"Monthly workforce review",status:"Approved" },
    { room:"Meeting Room 2",bookedBy:"Samiul Hasan",date:"2026-12-08",start:"14:00",end:"14:45",purpose:"Client requirements call",status:"Pending" },
    { room:"Project Room",bookedBy:"Rayan Ahmed",date:"2026-12-09",start:"09:30",end:"10:30",purpose:"Site progress coordination",status:"Completed" }
  ],
  "internal-chat": [
    { type:"Policy",subject:"December leave planning",department:"All departments",message:"Submit planned leave requests before the monthly roster is finalized.",publishedAt:"2026-12-01",status:"Published" },
    { type:"Department Message",subject:"Quarterly sales review",department:"Sales",message:"Prepare pipeline updates for the upcoming review.",publishedAt:"2026-12-05",status:"Published" },
    { type:"Circular",subject:"Office maintenance window",department:"All departments",message:"The office network will be maintained outside business hours.",publishedAt:"2026-12-10",status:"Draft" }
  ]
};
const DEMO_SEED_KEY = `${PREFIX}demo_seed_v3`;
const DEMO_UPGRADE_KEY = `${PREFIX}demo_workflows_v3`;
const esc = value => String(value ?? "").replace(/[&<>"']/g, character =>
  ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[character])
);
const read = key => {
  try {
    const value = JSON.parse(localStorage.getItem(PREFIX + key) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
};
const write = (key, rows) => localStorage.setItem(PREFIX + key, JSON.stringify(rows));
const readValue = (key, fallback) => {
  try {
    const value = localStorage.getItem(PREFIX + key);
    return value === null ? fallback : JSON.parse(value);
  } catch {
    return fallback;
  }
};
const writeValue = (key, value) => localStorage.setItem(PREFIX + key, JSON.stringify(value));
const id = () => globalThis.crypto?.randomUUID?.() ||
  `HR-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const can = (role, module, action) => permissions.can(role, module, action);
const localDateISO = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const todayISO = () => localDateISO(new Date());
const currentMonth = () => todayISO().slice(0, 7);
const money = value => `৳${Number(value || 0).toLocaleString("en-BD", { maximumFractionDigits: 2 })}`;
const DEFAULT_ATTENDANCE_RULES = {
  standardHours: 8,
  lateGraceMinutes: 10,
  shifts: { General: "09:00", Morning: "07:00", Evening: "14:00", Night: "22:00" }
};
const DEFAULT_LEAVE_POLICIES = [
  { leaveType: "Annual", annualDays: 18, maxConsecutiveDays: 10, advanceNoticeDays: 7 },
  { leaveType: "Casual", annualDays: 14, maxConsecutiveDays: 10, advanceNoticeDays: 2 },
  { leaveType: "Sick", annualDays: 10, maxConsecutiveDays: 10, medicalCertificateAfter: 3 },
  { leaveType: "Maternity", annualDays: 120, maxConsecutiveDays: 120 },
  { leaveType: "Paternity", annualDays: 10, maxConsecutiveDays: 10 },
  { leaveType: "Unpaid", annualDays: 0, maxConsecutiveDays: 365 }
];
const DEFAULT_CHECKLIST = [
  "Identity and employment documents verified",
  "Contract signed and filed",
  "Payroll and bank details added",
  "Assets assigned",
  "Safety and policy orientation completed",
  "Role training completed"
];

function seedDemoData() {
  if (!localStorage.getItem(DEMO_SEED_KEY)) {
    Object.entries(DEMO_RECORDS).forEach(([area, records]) => {
      const storageKey = AREAS[area].key;
      const current = read(storageKey);
      if (current.length) return;
      write(storageKey, records.map((record, index) => ({
        id: `HR-${area}-${index + 1}`,
        ...record
      })));
    });

    const seedCollection = (key, records) => {
      if (!read(key).length) {
        write(key, records.map((record, index) => ({ id: `HR-${key}-${index + 1}`, ...record })));
      }
    };
    seedCollection("job_posts", [
      { title: "Sales Executive", department: "Sales", openings: 2, dueDate: "2026-07-31", status: "Open" },
      { title: "Project Architect", department: "Projects", openings: 1, dueDate: "2026-07-15", status: "Open" },
      { title: "Accounts Assistant", department: "Finance", openings: 1, dueDate: "2026-06-30", status: "Open" }
    ]);
    seedCollection("leave_policies", DEFAULT_LEAVE_POLICIES);
    seedCollection("shift_rosters", [
      { employee: "Rayan Ahmed", shift: "Morning", effectiveFrom: "2026-01-01", effectiveTo: "2026-12-31" },
      { employee: "Samiul Hasan", shift: "General", effectiveFrom: "2026-01-01", effectiveTo: "2026-12-31" }
    ]);
    seedCollection("performance_cycles", [
      { name: "2026 H1", startDate: "2026-01-01", endDate: "2026-06-30", status: "Open" },
      { name: "2026 H2", startDate: "2026-07-01", endDate: "2026-12-31", status: "Open" }
    ]);
    if (localStorage.getItem(PREFIX + "attendance_rules") === null) {
      writeValue("attendance_rules", DEFAULT_ATTENDANCE_RULES);
    }
    localStorage.setItem(DEMO_SEED_KEY, "true");
  }

  const employees = read("employees");
  while (employees.length < 7) {
    const seed = DEMO_RECORDS.employees.find(candidate =>
      !employees.some(employee => employee.employeeCode === candidate.employeeCode)
    );
    if (!seed) break;
    employees.push({ id: `HR-employees-${seed.employeeCode}`, ...seed });
  }
  write("employees", employees);

  DEMO_RECORDS.employees.forEach(seed => {
    const record = employees.find(item => item.employeeCode === seed.employeeCode);
    if (!record) return;
    [
      "allowances", "standardDeductions", "bankAccount", "reportingManager",
      "workLocation", "dob", "gender", "maritalStatus", "bloodGroup", "nid",
      "nationality", "personalEmail", "address", "emergencyContactName",
      "emergencyContactPhone"
    ].forEach(key => {
      if (record[key] === undefined || record[key] === "") record[key] = seed[key];
    });
  });
  write("employees", employees);

  // Merge any legacy "candidates" storage into unified "recruitment" storage.
  const legacyCandidates = read("candidates");
  const recruitmentRows = read("recruitment");
  if (legacyCandidates.length) {
    legacyCandidates.forEach(item => {
      if (!recruitmentRows.some(existing =>
        existing.id === item.id ||
        (item.email && existing.email && existing.email.toLowerCase() === item.email.toLowerCase())
      )) {
        recruitmentRows.push(item);
      }
    });
    write("recruitment", recruitmentRows);
  }

  recruitmentRows.filter(item => String(item.id || "").startsWith("HR-recruitment-")).forEach(candidate => {
    const sample = DEMO_RECORDS.recruitment.find(item => item.email === candidate.email);
    if (sample) {
      if (!candidate.department) candidate.department = sample.department;
      if (!candidate.offerStatus) candidate.offerStatus = "Not Started";
    }
  });
  write("recruitment", recruitmentRows);

  if (!localStorage.getItem(DEMO_UPGRADE_KEY)) {
    const attendance = read("attendance");
    DEMO_RECORDS.attendance.forEach((seed, index) => {
      const seedId = `HR-attendance-${index + 1}`;
      if (index >= 3 && !attendance.some(item => item.id === seedId)) {
        attendance.push({ id: seedId, ...seed });
      }
    });
    write("attendance", attendance);

    const pettyCash = read("petty_cash");
    const cashSample = DEMO_RECORDS["petty-cash"][3];
    if (cashSample && !pettyCash.some(item => item.id === "HR-petty-cash-4")) {
      pettyCash.push({ id: "HR-petty-cash-4", ...cashSample });
      write("petty_cash", pettyCash);
    }

    const leaveRows = read("leave_requests");
    const workflow = getActiveApprovalWorkflow("Leave Request");
    if (workflow) {
      leaveRows.filter(item => String(item.id || "").startsWith("HR-leave-") && item.status === "Pending Approval").forEach(record => {
        if (!record.workflowId) record.workflowId = workflow.id;
        if (!Number.isFinite(Number(record.approvalLevel))) record.approvalLevel = 0;
        if (!Array.isArray(record.approvalHistory)) record.approvalHistory = [];
      });
      write("leave_requests", leaveRows);
    }
    if (!read("performance_history").length) {
      write("performance_history", read("performance_reviews").filter(item => item.status === "Reviewed").map(item => ({
        ...item, snapshotAt: item.reviewedAt || item.createdAt || new Date().toISOString()
      })));
    }
  }

  // Ensure Recruitment Interviews & Offers registers are populated from Recruitment candidates if empty
  if (!read("interviews").length) {
    const initialInterviews = read("recruitment")
      .filter(c => ["Interview", "Offer", "Onboard", "Hired"].includes(c.stage) || c.interviewDate)
      .map((c, idx) => ({
        id: `HR-int-${idx + 1}`,
        candidateId: c.id,
        candidate: c.candidate,
        position: c.position,
        department: c.department || "General",
        date: c.interviewDate || todayISO(),
        time: "11:00",
        interviewer: "HR & Department Lead",
        mode: "In-Person",
        score: c.interviewScore || "",
        feedback: c.interviewFeedback || "",
        status: ["Offer", "Onboard", "Hired"].includes(c.stage) ? "Passed" : c.stage === "Rejected" ? "Failed" : "Scheduled"
      }));
    if (initialInterviews.length) write("interviews", initialInterviews);
  }
  if (!read("offers").length) {
    const initialOffers = read("recruitment")
      .filter(c => ["Offer", "Onboard", "Hired"].includes(c.stage) || (c.offerStatus && c.offerStatus !== "Not Started"))
      .map((c, idx) => ({
        id: `HR-off-${idx + 1}`,
        candidateId: c.id,
        candidate: c.candidate,
        email: c.email,
        position: c.position,
        department: c.department || "General",
        salary: Number(c.expectedSalary || 55000),
        joiningDate: c.joiningDate || todayISO(),
        status: c.offerStatus === "Not Started" ? "Pending Approval" : (c.offerStatus || "Pending Approval")
      }));
    if (initialOffers.length) write("offers", initialOffers);
  }

  const hiredCandidates = read("recruitment").filter(item =>
    ["Hired", "Onboard"].includes(item.stage) || item.offerStatus === "Joined"
  );
  const hiredEmployees = read("employees");
  const onboardings = read("onboarding");
  hiredCandidates.forEach(candidate => {
    const employee = hiredEmployees.find(item =>
      item.id === candidate.employeeId ||
      item.sourceCandidateId === candidate.id ||
      (item.email && item.email.toLowerCase() === String(candidate.email || "").toLowerCase())
    );
    if (!employee) return;
    let onboarding = onboardings.find(item =>
      item.sourceCandidateId === candidate.id || item.employee === employee.name
    );
    const joinDate = employee.joinDate || candidate.joiningDate || todayISO();
    const probationEnd = new Date(`${joinDate}T00:00:00`);
    probationEnd.setMonth(probationEnd.getMonth() + 6);
    if (!onboarding) {
      onboarding = {
        id: id(), employee: employee.name, employeeCode: employee.employeeCode,
        sourceCandidateId: candidate.id, startDate: joinDate,
        checklist: DEFAULT_CHECKLIST.join("; "),
        checklistItems: DEFAULT_CHECKLIST.map(label => ({ label, done: false })),
        assets: "", training: "Role-specific orientation and safety training",
        probationEnd: localDateISO(probationEnd),
        status: joinDate > todayISO() ? "Not Started" : "In Progress",
        createdAt: new Date().toISOString()
      };
      onboardings.unshift(onboarding);
    } else {
      onboarding.sourceCandidateId = candidate.id;
      onboarding.employeeCode = employee.employeeCode;
      onboarding.startDate = joinDate;
      onboarding.probationEnd = localDateISO(probationEnd);
      onboarding.checklistItems ||= DEFAULT_CHECKLIST.map(label => ({ label, done: false }));
      onboarding.checklist = onboarding.checklistItems.map(task => `${task.done ? "[x] " : "[ ] "}${task.label}`).join("; ");
      onboarding.status = onboarding.checklistItems.every(task => task.done)
        ? "Completed"
        : joinDate > todayISO() ? "Not Started" : "In Progress";
    }
  });
  write("onboarding", onboardings);
  localStorage.setItem(DEMO_UPGRADE_KEY, "true");

  // Ensure Demo Employee (EMP-007) has sample attendance & approved payslip for ESS testing
  const essAtt = read("attendance");
  if (!essAtt.some(a => a.employee === "Demo Employee")) {
    essAtt.unshift(
      { id: "HR-att-demo-1", employee: "Demo Employee", date: todayISO(), shift: "General", checkIn: "08:58", checkOut: "17:15", hours: 8.28, status: "Present", source: "Self Service" },
      { id: "HR-att-demo-2", employee: "Demo Employee", date: "2026-12-08", shift: "General", checkIn: "09:16", checkOut: "17:30", hours: 8.23, status: "Late", lateMinutes: 6, source: "Device CSV" }
    );
    write("attendance", essAtt);
  }
  const essPay = read("payroll");
  if (!essPay.some(p => p.employee === "Demo Employee")) {
    essPay.unshift({
      id: "HR-pay-demo-1",
      employee: "Demo Employee",
      employeeCode: "EMP-007",
      month: "2026-11",
      basic: 68000,
      allowances: 8000,
      overtimePay: 1200,
      deductions: 3000,
      net: 74200,
      status: "Paid"
    });
    write("payroll", essPay);
  }
}

function audit(action, collection, record, user, details = "") {
  try {
    storage.logActivity(action.toUpperCase(), `hrms_${collection}`, record?.id || "—", {
      user_id: user?.id || user?.name || "prototype-user",
      description: details || `${action} ${collection}`
    });
  } catch (error) {
    console.error("Could not write HR activity to the shared audit trail.", error);
  }
}


function notify({
  title,
  message,
  role,
  module,
  category = "task",
  type = "info"
}) {
  try {
    notifications.create({
      title,
      message,
      category,
      recipientRole: role || null,
      module,
      ...(module ? { actionUrl: routeUrl(module) } : {}),
      type
    });
  } catch (error) {
    console.error("Could not create the HR workflow notification.", error);
  }
}


function dynamicOptions(name, value, area) {
  if (["employee", "employeeName"].includes(name)) {
    const options = read("employees").map(employee => employee.name).filter(Boolean);
    if (value && !options.includes(value)) options.push(value);
    return [...new Set(options)];
  }
  if (name === "cycle" && area === "performance") {
    const options = read("performance_cycles").map(cycle => cycle.name);
    if (value && !options.includes(value)) options.push(value);
    return [...new Set(options)];
  }
  if (name === "position" && area === "recruitment") {
    const options = read("job_posts").filter(job => job.status === "Open").map(job => job.title);
    if (value && !options.includes(value)) options.push(value);
    return [...new Set(options)];
  }
  return null;
}

function renderField(field, value = "", area = "") {
  const [name, label, type, required] = field;
  const req = required ? "required" : "";
  const options = dynamicOptions(name, value, area);
  if (type === "textarea") {
    return `<label class="erp-field"><span>${esc(label)}</span><textarea name="${esc(name)}" ${req}>${esc(value)}</textarea></label>`;
  }
  if (options) {
    return `<label class="erp-field"><span>${esc(label)}</span><select name="${esc(name)}" ${req}>
      ${options.map(option => `<option value="${esc(option)}" ${option === value ? "selected" : ""}>${esc(option)}</option>`).join("")}
    </select></label>`;
  }
  if (type.startsWith("select:")) {
    return `<label class="erp-field"><span>${esc(label)}</span><select name="${esc(name)}" ${req}>
      ${type.slice(7).split("|").map(option => `<option value="${esc(option)}" ${option === value ? "selected" : ""}>${esc(option)}</option>`).join("")}
    </select></label>`;
  }
  return `<label class="erp-field"><span>${esc(label)}</span><input name="${esc(name)}" type="${esc(type)}" value="${esc(value)}" ${req}></label>`;
}

function inclusiveDays(from, to) {
  if (!from || !to) return 0;
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) return 0;
  return Math.floor((end - start) / 86400000) + 1;
}

function overlapDays(from, to, rangeStart, rangeEnd) {
  const start = from > rangeStart ? from : rangeStart;
  const end = to < rangeEnd ? to : rangeEnd;
  return start <= end ? inclusiveDays(start, end) : 0;
}

function minutesOf(value) {
  const [hours, minutes] = String(value || "").split(":").map(Number);
  return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : null;
}

function calculateAttendance(record) {
  const rules = readValue("attendance_rules", DEFAULT_ATTENDANCE_RULES);
  const start = minutesOf(record.checkIn);
  const end = minutesOf(record.checkOut);
  const shiftStart = minutesOf(rules.shifts?.[record.shift] || "09:00");
  const grace = Math.max(0, Number(rules.lateGraceMinutes) || 0);
  if (start === null || end === null) {
    return { ...record, hours: 0, overtimeHours: 0, lateMinutes: 0, status: start === null ? "Absent" : "In Progress" };
  }
  const durationMinutes = (end - start + 1440) % 1440;
  const hours = Math.round(durationMinutes / 60 * 100) / 100;
  const lateMinutes = shiftStart === null ? 0 : Math.max(0, start - shiftStart - grace);
  const standardHours = Math.max(1, Number(rules.standardHours) || 8);
  const overtimeHours = Math.round(Math.max(0, hours - standardHours) * 100) / 100;
  return {
    ...record,
    hours,
    overtimeHours,
    lateMinutes,
    status: overtimeHours > 0 ? "Overtime" : lateMinutes > 0 ? "Late" : "Present"
  };
}

function employeeForUser(user) {
  const employees = read("employees");
  const userName = String(user?.name || "").trim().toLowerCase();
  const email = String(user?.email || "").trim().toLowerCase();
  return employees.find(employee =>
    (user?.employeeId && [employee.id, employee.employeeCode].includes(user.employeeId)) ||
    (email && String(employee.email || "").toLowerCase() === email) ||
    (userName && String(employee.name || "").trim().toLowerCase() === userName)
  ) || null;
}

function assignedLeaveWorkflow() {
  const workflow = getActiveApprovalWorkflow("Leave Request");
  if (!workflow) {
    throw new Error("No Active Leave Request approval workflow is configured. Configure it in Approval Workflows before submitting leave.");
  }
  return workflow;
}

function leaveUsed(employee, leaveType, year = String(new Date().getFullYear())) {
  return read("leave_requests")
    .filter(record => record.employee === employee && record.leaveType === leaveType &&
      record.status === "Approved" && String(record.from || "").slice(0, 4) === year)
    .reduce((sum, record) => sum + Number(record.days || inclusiveDays(record.from, record.to)), 0);
}

function leaveBalance(employee, leaveType) {
  const policy = read("leave_policies").find(item => item.leaveType === leaveType);
  if (!policy) return 0;
  return Math.max(0, Number(policy.annualDays || 0) - leaveUsed(employee, leaveType));
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? esc(value) : date.toLocaleDateString();
}

function downloadFile(filename, content, mimeType) {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function saveVaultAttachment(file, { name, category, entityId, roleId, user }) {
  if (!file) return null;
  if (file.size > VAULT_FILE_MAX_SIZE) throw new Error("Vault attachments must not exceed 10 MB.");
  if (!isVaultFileTypeAllowed(file)) throw new Error("This file type is not supported by the Document Vault.");

  const fileId = id();
  await saveVaultFile(fileId, file);
  try {
    const document = storage.create("vault_documents", {
      name,
      category,
      project: `HR record ${entityId}`,
      fileId,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      version: 1,
      versions: [],
      accessRoles: [...new Set(["admin", "hr", roleId].filter(Boolean))],
      uploadedBy: user?.id || "",
      uploadedByName: user?.name || "HR User",
      is_deleted: false
    });
    return document.id;
  } catch (error) {
    try {
      await deleteVaultFile(fileId);
    } catch (cleanupError) {
      console.error("Could not clean up an incomplete HR Vault upload.", cleanupError);
    }
    throw error;
  }
}

function parseCSVLine(line) {
  const values = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"' && quoted) {
      value += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      values.push(value.trim());
      value = "";
    } else {
      value += character;
    }
  }
  values.push(value.trim());
  return values;
}

function csvEscape(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export function initHRMSModule(root, roleId = "hr", user = {}, area = "employees") {
  seedDemoData();
  const selected = AREAS[area] ? area : "employees";
  if (selected === "petty-cash" && ["admin", "hr", "accounts"].includes(roleId)) {
    const vouchers = read("petty_cash");
    let updated = false;
    vouchers.forEach(voucher => {
      if (voucher.status !== "Settled" || voucher.ledgerJournalId) return;
      try {
        const journal = postPettyCash({
          voucherNo: `HR-PC-${voucher.id}`,
          date: voucher.date,
          amount: Number(voucher.actualAmount ?? voucher.amount),
          description: voucher.purpose,
          attachmentRef: voucher.settlementReceiptRef || voucher.attachmentRef
        });
        voucher.ledgerJournalId = journal.id;
        updated = true;
      } catch (error) {
        console.error(`Could not sync settled petty-cash voucher ${voucher.id} to Finance.`, error);
        alert(error.message || `Could not post settled petty-cash voucher ${voucher.id}.`);
      }
    });
    if (updated) write("petty_cash", vouchers);
  }
  let activeArea = selected;
  let query = "";
  let deptFilter = "All";
  let statusFilter = "All";
  let recruitmentTab = "candidates";
  let recruitmentStageFilter = "All";
  let selectedOnboardingId = read("onboarding")[0]?.id || null;
  let onboardingTab = "checklist";
  let modal = null;
  const allowed = action =>
    can(roleId, activeArea, action) ||
    (activeArea === "employees" && can(roleId, "team", action));
  const all = () => read(AREAS[activeArea].key);
  const saveRows = rows => write(AREAS[activeArea].key, rows);
  const employeeNames = () => read("employees").map(employee => employee.name).filter(Boolean);

  function visibleRows() {
    let records = all();
    if (activeArea === "employees") {
      if (deptFilter !== "All") {
        records = records.filter(record => String(record.department || "") === deptFilter);
      }
      if (statusFilter !== "All") {
        records = records.filter(record => String(record.status || "") === statusFilter);
      }
      return records;
    }
    if (activeArea === "recruitment") {
      if (recruitmentStageFilter !== "All") {
        records = records.filter(record => String(record.stage || "") === recruitmentStageFilter);
      }
      return records;
    }
    if (activeArea === "employee-self-service") {
      if (["admin", "hr"].includes(roleId)) return records;
      const employee = employeeForUser(user);
      const currentName = employee?.name || String(user?.name || "");
      return records.filter(record =>
        record.userId === user?.id ||
        (currentName && String(record.employee || "").toLowerCase() === currentName.toLowerCase())
      );
    }
    if (activeArea === "petty-cash" && !["admin", "hr", "accounts"].includes(roleId)) {
      return records.filter(record => String(record.requester || "").toLowerCase() === String(user?.name || "").toLowerCase());
    }
    if (activeArea === "internal-chat") {
      const department = employeeForUser(user)?.department || user?.department;
      return records.filter(record =>
        ["admin", "hr"].includes(roleId) ||
        record.status === "Published" &&
        (!record.department || record.department === "All departments" || record.department === department)
      );
    }
    return records;
  }

  function actionsFor(record) {
    const actions = [];
    const editable = can(roleId, activeArea, "edit") ||
      (activeArea === "employees" && can(roleId, "team", "edit"));
    if (activeArea === "employees") {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="view-profile" data-id="${esc(record.id || record.employeeCode)}">Profile</button>`);
    }
    if (editable && !(
      (activeArea === "leave" && record.status !== "Draft") ||
      (activeArea === "petty-cash" && ["Approved", "Disbursed", "Settled", "Rejected"].includes(record.status)) ||
      (activeArea === "payroll" && ["Approved", "Paid"].includes(record.status)) ||
      (activeArea === "performance" && record.status === "Closed")
    )) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="edit" data-id="${esc(record.id)}">Edit</button>`);
    }
    if (activeArea === "employees" && record.vaultDocumentIds?.length) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="vault">Vault (${record.vaultDocumentIds.length})</button>`);
    }
    if (activeArea === "employee-self-service" && ["admin", "hr"].includes(roleId) &&
      ["Submitted", "In Review"].includes(record.status)) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="ess-review" data-id="${esc(record.id)}">Complete request</button>`);
    }

    if (activeArea === "leave" && record.status === "Pending Approval" && can(roleId, activeArea, "approve")) {
      const workflow = getActiveApprovalWorkflow("Leave Request");
      const assigned = workflow?.levels?.[Number(record.approvalLevel) || 0]?.roleId;
      if (roleId === "admin" || roleId === assigned) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="leave-approve" data-id="${esc(record.id)}">Approve</button>`);
        actions.push(`<button class="erp-btn erp-btn-small" data-action="leave-reject" data-id="${esc(record.id)}">Reject</button>`);
      }
    }
    if (activeArea === "payroll" && record.status === "Calculated" && can(roleId, activeArea, "approve")) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="payroll-approve" data-id="${esc(record.id)}">Approve</button>`);
    }
    if (activeArea === "payroll" && ["Approved", "Paid"].includes(record.status)) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="payslip" data-id="${esc(record.id)}">Payslip</button>`);
    }
    if (activeArea === "recruitment") {
      if (["Applied", "Shortlisted", "Interview"].includes(record.stage) && can(roleId, activeArea, "edit")) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="candidate-next" data-id="${esc(record.id)}">${record.stage === "Interview" ? "Complete interview" : "Advance"}</button>`);
      }
      if (record.offerStatus === "Pending Approval" && can(roleId, activeArea, "approve")) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="offer-approve" data-id="${esc(record.id)}">Approve offer</button>`);
      }
      if (record.offerStatus === "Approved" && can(roleId, activeArea, "edit")) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="offer-send" data-id="${esc(record.id)}">Send offer</button>`);
      }
      if (record.offerStatus === "Sent" && can(roleId, activeArea, "edit")) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="offer-accept" data-id="${esc(record.id)}">Record acceptance</button>`);
      }
      if (record.offerStatus === "Accepted" && can(roleId, activeArea, "edit")) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="candidate-join" data-id="${esc(record.id)}">Mark joined</button>`);
      }
      if (!["Onboard", "Rejected"].includes(record.stage) && can(roleId, activeArea, "edit")) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="candidate-onboard" data-id="${esc(record.id)}">Onboard</button>`);
      }
      if (record.employeeId || record.employeeCode) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="view-profile" data-id="${esc(record.employeeId || record.employeeCode)}">Employee Profile</button>`);
      }
    }
    if (activeArea === "onboarding" && !["Completed", "Not Started"].includes(record.status) && can(roleId, activeArea, "edit")) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="onboarding-next" data-id="${esc(record.id)}">Complete next task</button>`);
    }
    if (activeArea === "onboarding" && record.status === "Not Started" && can(roleId, activeArea, "edit")) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="onboarding-start" data-id="${esc(record.id)}">Start onboarding</button>`);
    }
    if (activeArea === "performance" && can(roleId, activeArea, "edit") && ["Draft", "Submitted"].includes(record.status)) {
      const label = record.status === "Draft" ? "Submit review" : "Review";
      if (record.status === "Draft" || can(roleId, activeArea, "approve")) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="performance-review" data-id="${esc(record.id)}">${label}</button>`);
      }
    }
    if (activeArea === "petty-cash") {
      if (record.status === "Pending Accounts Approval" && ["accounts", "admin"].includes(roleId) && can(roleId, activeArea, "approve")) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="cash-approve" data-id="${esc(record.id)}">Accounts approve</button>`);
      }
      if (record.status === "Approved" && ["accounts", "admin"].includes(roleId) && can(roleId, activeArea, "approve")) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="cash-disburse" data-id="${esc(record.id)}">Disburse</button>`);
      }
      if (record.status === "Disbursed" &&
        (roleId === "admin" || String(record.requester).toLowerCase() === String(user?.name || "").toLowerCase())) {
        actions.push(`<button class="erp-btn erp-btn-small" data-action="cash-settle" data-id="${esc(record.id)}">Settle</button>`);
      }
    }
    if (activeArea === "meeting-rooms" && record.status === "Pending" && can(roleId, activeArea, "approve")) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="meeting-approve" data-id="${esc(record.id)}">Approve</button>`);
      actions.push(`<button class="erp-btn erp-btn-small" data-action="meeting-reject" data-id="${esc(record.id)}">Reject</button>`);
    }
    if (activeArea === "internal-chat" && record.type === "Department Message" && record.status === "Published") {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="chat-reply" data-id="${esc(record.id)}">Reply</button>`);
    }
    if (activeArea === "internal-chat" && record.status === "Draft" && can(roleId, activeArea, "edit")) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="notice-publish" data-id="${esc(record.id)}">Publish</button>`);
    }
    if (activeArea === "internal-chat" && record.status === "Published" && can(roleId, activeArea, "edit")) {
      actions.push(`<button class="erp-btn erp-btn-small" data-action="notice-archive" data-id="${esc(record.id)}">Archive</button>`);
    }
    return actions.join(" ") || "—";
  }

  function renderToolbar() {
    const buttons = [];
    if (activeArea === "attendance") {
      if (allowed("create")) {
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="clock-in">Clock in</button>');
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="geo-clock-in">Geo clock in</button>');
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="clock-out">Clock out</button>');
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="roster">Assign shift</button>');
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="attendance-rules">Attendance rules</button>');
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="device-import">Import device CSV</button>');
      }
    } else if (activeArea === "employee-self-service" && allowed("create")) {
      buttons.push('<button class="erp-btn erp-btn-secondary" data-action="clock-in">Clock in</button>');
      buttons.push('<button class="erp-btn erp-btn-secondary" data-action="geo-clock-in">Geo clock in</button>');
      buttons.push('<button class="erp-btn erp-btn-secondary" data-action="clock-out">Clock out</button>');
    } else if (activeArea === "payroll") {
      if (allowed("create") || can(roleId, activeArea, "export")) {
        buttons.push(`<label class="erp-field hrms-month-filter"><span>Month</span><input type="month" data-run-month value="${currentMonth()}"></label>`);
      }
      if (allowed("create")) {
        buttons.push('<button class="erp-btn erp-btn-primary" data-action="run-payroll">Run payroll</button>');
      }
      if (can(roleId, activeArea, "export")) {
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="bank-advice">Bank advice CSV</button>');
      }
    } else if (activeArea === "employees") {
      if (allowed("create")) {
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="bulk-import">Bulk Import CSV</button>');
      }
    } else if (activeArea === "recruitment") {
      if (allowed("create")) {
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="add-job">+ Job post</button>');
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="add-interview">+ Schedule interview</button>');
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="add-offer">+ Create offer</button>');
      }
    } else if (activeArea === "leave" && can(roleId, activeArea, "edit")) {
      buttons.push('<button class="erp-btn erp-btn-secondary" data-action="leave-policy">Leave policies</button>');
    } else if (activeArea === "performance") {
      if (allowed("create")) buttons.push('<button class="erp-btn erp-btn-secondary" data-action="add-cycle">+ Appraisal cycle</button>');
      if (can(roleId, activeArea, "approve")) buttons.push('<button class="erp-btn erp-btn-secondary" data-action="close-cycle">Close cycle</button>');
    }
    if (allowed("create")) buttons.push('<button class="erp-btn erp-btn-primary" data-action="add">+ Add Record</button>');
    if (can(roleId, activeArea, "export")) buttons.push('<button class="erp-btn erp-btn-secondary" data-action="export">Export CSV</button>');
    return buttons.join("");
  }

  function workspaceMarkup() {
    if (activeArea === "attendance") {
      const todayRecords = read("attendance").filter(record => record.date === todayISO());
      const own = todayRecords.find(record => record.employee === (employeeForUser(user)?.name || user?.name));
      const rules = readValue("attendance_rules", DEFAULT_ATTENDANCE_RULES);
      return `<div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Today present</span><strong>${todayRecords.filter(item => ["Present", "Late", "Overtime", "In Progress"].includes(item.status)).length}</strong></article>
        <article class="erp-stat-card"><span>Late arrivals</span><strong>${todayRecords.filter(item => item.status === "Late").length}</strong></article>
        <article class="erp-stat-card"><span>My shift</span><strong>${esc(own?.shift || "Not clocked in")}</strong></article>
        <article class="erp-stat-card"><span>Standard hours</span><strong>${Number(rules.standardHours) || 8}</strong></article>
      </div>`;
    }
    if (activeArea === "leave") {
      const policies = read("leave_policies");
      const people = read("employees");
      const balances = people.slice(0, 8).map(person => `<tr><td>${esc(person.name)}</td>${policies.slice(0, 4).map(policy =>
        `<td>${leaveBalance(person.name, policy.leaveType)} / ${Number(policy.annualDays) || 0}</td>`
      ).join("")}</tr>`).join("");
      const upcoming = read("leave_requests").filter(record =>
        record.status !== "Rejected" && record.to >= todayISO()
      ).sort((a, b) => a.from.localeCompare(b.from)).slice(0, 5);
      return `<div class="erp-card hrms-workspace-card"><div class="erp-card-header"><div><h2>Policy balances & leave calendar</h2><p>Balances use approved leave from the current calendar year.</p></div></div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Employee</th>${policies.slice(0, 4).map(policy => `<th>${esc(policy.leaveType)} remaining</th>`).join("")}</tr></thead><tbody>${balances || '<tr><td colspan="5">No employee records.</td></tr>'}</tbody></table></div>
        <div class="hrms-upcoming"><strong>Upcoming leave</strong>${upcoming.map(item =>
          `<span>${esc(item.employee)} · ${formatDate(item.from)} to ${formatDate(item.to)} · ${esc(item.status)}</span>`
        ).join("") || "<span>No upcoming leave.</span>"}</div>
      </div>`;
    }
    if (activeArea === "payroll") {
      const rows = read("payroll");
      const month = currentMonth();
      const monthly = rows.filter(row => row.month === month);
      return `<div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Payroll records this month</span><strong>${monthly.length}</strong></article>
        <article class="erp-stat-card"><span>Net payroll this month</span><strong>${money(monthly.reduce((sum, row) => sum + Number(row.net || 0), 0))}</strong></article>
        <article class="erp-stat-card"><span>Awaiting approval</span><strong>${rows.filter(row => row.status === "Calculated").length}</strong></article>
      </div>`;
    }
    if (activeArea === "recruitment") {
      const candidates = read("recruitment");
      const jobs = read("job_posts");
      const interviews = read("interviews");
      const offers = read("offers");
      const stages = ["All", "Applied", "Shortlisted", "Interview", "Offer", "Onboard", "Rejected"];
      const stageCounts = stages.map(st => ({
        stage: st,
        count: st === "All"
          ? candidates.length
          : candidates.filter(c => (c.stage === "Hired" && st === "Onboard") || c.stage === st).length
      }));
      return `<div class="hrms-pipeline-strip">
        ${stageCounts.map(item => `
          <button type="button" class="hrms-pipeline-stage${recruitmentStageFilter === item.stage ? " is-active" : ""}" data-stage-filter="${esc(item.stage)}">
            <span>${esc(item.stage === "All" ? "Total Candidates" : item.stage)}</span>
            <strong>${item.count}</strong>
          </button>
        `).join("")}
      </div>
      <nav class="hrms-detail-tabs" role="tablist">
        ${[
          ["candidates", `Candidates (${candidates.length})`],
          ["jobs", `Job Openings (${jobs.length})`],
          ["interviews", `Interviews (${interviews.length})`],
          ["offers", `Offers (${offers.length})`]
        ].map(([tabId, label]) => `
          <button type="button" data-rec-tab="${esc(tabId)}" class="${recruitmentTab === tabId ? "is-active" : ""}">${esc(label)}</button>
        `).join("")}
      </nav>`;
    }
    if (activeArea === "onboarding") {
      return renderOnboardingWorkspace();
    }
    if (activeArea === "employee-self-service") {
      const employee = employeeForUser(user);
      const name = employee?.name || String(user?.name || "");
      const attendance = read("attendance").filter(row => row.employee === name).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
      const payroll = read("payroll").filter(row => row.employee === name && ["Approved", "Paid"].includes(row.status)).sort((a, b) => b.month.localeCompare(a.month));
      return `<div class="erp-stat-grid">
        <article class="erp-stat-card"><span>My employee profile</span><strong>${employee ? esc(employee.employeeCode) : "Not linked"}</strong><small>${employee ? `${esc(employee.department)} · ${esc(employee.designation)}` : "Use your employee name when signing in or link an employee record."}</small></article>
        <article class="erp-stat-card"><span>Recent attendance</span><strong>${attendance.length ? esc(attendance[0].status) : "No records"}</strong><small>${attendance.length ? `${formatDate(attendance[0].date)} · ${esc(attendance[0].hours || 0)} hours` : "Attendance records appear here when linked."}</small></article>
        <article class="erp-stat-card"><span>Latest payslip</span><strong>${payroll[0] ? esc(payroll[0].month) : "Not available"}</strong>${payroll[0] ? `<button class="erp-btn erp-btn-small" data-action="self-payslip" data-id="${esc(payroll[0].id)}">Download</button>` : "<small>Approved payroll payslips appear here.</small>"}</article>
      </div><div class="erp-card hrms-workspace-card"><strong>My attendance</strong><div class="hrms-upcoming">${attendance.map(row => `<span>${formatDate(row.date)} · ${esc(row.shift)} · ${esc(row.checkIn || "—")}–${esc(row.checkOut || "—")} · ${esc(row.status)}</span>`).join("") || "<span>No attendance records linked to your profile.</span>"}</div></div>`;
    }
    if (activeArea === "performance") {
      const cycles = read("performance_cycles");
      const history = read("performance_history").slice(0, 5);
      return `<div class="erp-card hrms-workspace-card"><div class="erp-card-header"><div><h2>Appraisal cycles</h2><p>Close only after each employee's KPI weight totals 100% and ratings are recorded.</p></div></div>
        <div class="hrms-job-grid">${cycles.map(cycle => `<article class="erp-stat-card"><span>${esc(cycle.status)}</span><strong>${esc(cycle.name)}</strong><small>${formatDate(cycle.startDate)} – ${formatDate(cycle.endDate)}</small></article>`).join("") || "<p>No appraisal cycles configured.</p>"}</div>
        <div class="hrms-upcoming"><strong>Recent review history</strong>${history.map(item => `<span>${esc(item.employee)} · ${esc(item.cycle)} · ${esc(item.kpi)} · rating ${esc(item.rating || "—")} · ${formatDate(String(item.snapshotAt || "").slice(0, 10))}</span>`).join("") || "<span>No completed review history yet.</span>"}</div>
      </div>`;
    }
    return "";
  }

  function renderRecruitmentTabPanel() {
    if (recruitmentTab === "jobs") {
      const jobs = read("job_posts").filter(job => JSON.stringify(job).toLowerCase().includes(query.toLowerCase()));
      return `<div class="erp-card"><div class="erp-card-header"><div><h2>Job Openings</h2><p>Manage open requisitions connected to the candidate pipeline.</p></div><input class="erp-search" data-search placeholder="Search job openings..." value="${esc(query)}"></div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Position</th><th>Department</th><th>Openings</th><th>Closing date</th><th>Applicants</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${jobs.length ? jobs.map(job => {
            const count = read("recruitment").filter(c => String(c.position || "").toLowerCase() === String(job.title || "").toLowerCase()).length;
            return `<tr><td>${esc(job.title)}</td><td>${esc(job.department)}</td><td>${Number(job.openings) || 1}</td><td>${formatDate(job.dueDate)}</td><td>${count}</td><td><span class="erp-status">${esc(job.status)}</span></td><td class="erp-row-actions">${can(roleId, "recruitment", "edit") ? `<button class="erp-btn erp-btn-small" data-job-toggle="${esc(job.id)}">${job.status === "Open" ? "Close" : "Reopen"}</button>` : "—"}</td></tr>`;
          }).join("") : '<tr><td colspan="7" class="erp-empty">No job posts match your search.</td></tr>'}
        </tbody></table></div></div>`;
    }
    if (recruitmentTab === "interviews") {
      const interviews = read("interviews").filter(item => JSON.stringify(item).toLowerCase().includes(query.toLowerCase()));
      return `<div class="erp-card"><div class="erp-card-header"><div><h2>Interview Schedule</h2><p>Passing an interview moves the candidate to Offer &amp; creates an offer record.</p></div><input class="erp-search" data-search placeholder="Search interviews..." value="${esc(query)}"></div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Candidate</th><th>Position</th><th>Date &amp; Time</th><th>Interviewer</th><th>Mode</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${interviews.length ? interviews.map(item => `<tr>
            <td><strong>${esc(item.candidate)}</strong></td>
            <td>${esc(item.position)}</td>
            <td>${formatDate(item.date)} ${esc(item.time || "")}</td>
            <td>${esc(item.interviewer || "HR Panel")}</td>
            <td>${esc(item.mode || "In-Person")}</td>
            <td><span class="erp-status">${esc(item.status || "Scheduled")}</span></td>
            <td class="erp-row-actions">${item.status === "Scheduled" && can(roleId, "recruitment", "edit") ? `<button class="erp-btn erp-btn-small" data-int-result="Passed" data-id="${esc(item.id)}">Pass → Offer</button> <button class="erp-btn erp-btn-small" data-int-result="Failed" data-id="${esc(item.id)}">Reject</button>` : esc(item.feedback || "Completed")}</td>
          </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No interviews scheduled yet.</td></tr>'}
        </tbody></table></div></div>`;
    }
    if (recruitmentTab === "offers") {
      const offers = read("offers").filter(item => JSON.stringify(item).toLowerCase().includes(query.toLowerCase()));
      return `<div class="erp-card"><div class="erp-card-header"><div><h2>Offers &amp; Joining</h2><p>Complete Joining immediately syncs the candidate into Employee Master and Onboarding.</p></div><input class="erp-search" data-search placeholder="Search offers..." value="${esc(query)}"></div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Candidate</th><th>Position</th><th>Department</th><th>Offered Salary</th><th>Joining Date</th><th>Status</th><th>Actions</th></tr></thead><tbody>
          ${offers.length ? offers.map(item => `<tr>
            <td><strong>${esc(item.candidate)}</strong></td>
            <td>${esc(item.position)}</td>
            <td>${esc(item.department || "General")}</td>
            <td>${money(item.salary)}</td>
            <td>${formatDate(item.joiningDate)}</td>
            <td><span class="erp-status">${esc(item.status || "Pending Approval")}</span></td>
            <td class="erp-row-actions">
              ${item.status === "Pending Approval" && can(roleId, "recruitment", "approve") ? `<button class="erp-btn erp-btn-small" data-offer-step="Approved" data-id="${esc(item.id)}">Approve</button>` : ""}
              ${item.status === "Approved" && can(roleId, "recruitment", "edit") ? `<button class="erp-btn erp-btn-small" data-offer-step="Sent" data-id="${esc(item.id)}">Send</button>` : ""}
              ${item.status === "Sent" && can(roleId, "recruitment", "edit") ? `<button class="erp-btn erp-btn-small" data-offer-step="Accepted" data-id="${esc(item.id)}">Mark Accepted</button>` : ""}
              ${item.status === "Accepted" && can(roleId, "recruitment", "edit") ? `<button class="erp-btn erp-btn-small" data-offer-join="${esc(item.id)}">Complete Joining → Employee</button>` : ""}
              ${item.status === "Joined" && item.employeeId ? `<a class="erp-btn erp-btn-small" href="./employee-details.html?id=${encodeURIComponent(item.employeeId)}">View Profile</a>` : ""}
            </td>
          </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No job offers created yet.</td></tr>'}
        </tbody></table></div></div>`;
    }
    return null;
  }

  function ensureOnboardingStructure(record) {
    if (!Array.isArray(record.checklistItems) || !record.checklistItems.length) {
      const parsed = String(record.checklist || "")
        .split(/[;\n]+/)
        .map(item => item.trim())
        .filter(Boolean)
        .map(label => ({
          label: label.replace(/^\[[xX ]\]\s*/, ""),
          done: /^\[[xX]\]/.test(label) || record.status === "Completed"
        }));
      record.checklistItems = parsed.length
        ? parsed
        : DEFAULT_CHECKLIST.map(label => ({ label, done: record.status === "Completed" }));
    }
    if (!Array.isArray(record.assetItems)) {
      record.assetItems = String(record.assets || "")
        .split(/[;,]+/)
        .map(s => s.trim())
        .filter(Boolean);
    }
    return record;
  }

  function renderOnboardingWorkspace() {
    const records = read("onboarding").map(ensureOnboardingStructure);
    write("onboarding", records);
    const employees = read("employees");
    const selectedRec = records.find(r => r.id === selectedOnboardingId) || records[0] || null;
    if (selectedRec) selectedOnboardingId = selectedRec.id;

    const cardsMarkup = records.length
      ? `<div class="hrms-onboard-grid">${records.map(rec => {
          const total = rec.checklistItems.length || 1;
          const done = rec.checklistItems.filter(i => i.done).length;
          const pct = Math.round((done / total) * 100);
          const emp = employees.find(e => e.employeeCode === rec.employeeCode || e.name === rec.employee);
          return `<article class="hrms-onboard-card${selectedRec?.id === rec.id ? " is-selected" : ""}" data-select-onboard="${esc(rec.id)}">
            <div class="hrms-onboard-card-head">
              <div>
                <strong>${esc(rec.employee)}</strong>
                <small>${esc(emp?.designation || "Employee")} · ${esc(emp?.department || "General")}${rec.employeeCode ? ` · ${esc(rec.employeeCode)}` : ""}</small>
              </div>
              <span class="erp-status">${esc(rec.status)}</span>
            </div>
            <div class="hrms-progress-track"><div class="hrms-progress-fill" style="width:${pct}%"></div></div>
            <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted)">
              <span>Checklist: ${done}/${total} (${pct}%)</span>
              <span>Start: ${formatDate(rec.startDate)}</span>
            </div>
          </article>`;
        }).join("")}</div>`
      : '<div class="erp-card"><div class="erp-empty">No onboarding records yet.</div></div>';

    if (!selectedRec) return cardsMarkup;

    const emp = employees.find(e => e.employeeCode === selectedRec.employeeCode || e.name === selectedRec.employee);
    let detailBody = "";
    if (onboardingTab === "checklist") {
      detailBody = `<div class="hrms-checklist-list">
        ${selectedRec.checklistItems.map((item, idx) => `
          <div class="hrms-checklist-item${item.done ? " is-done" : ""}">
            <label>
              <input type="checkbox" data-toggle-check="${idx}" data-onboard-id="${esc(selectedRec.id)}" ${item.done ? "checked" : ""} ${can(roleId, "onboarding", "edit") ? "" : "disabled"}>
              <span>${esc(item.label)}</span>
            </label>
            <span class="erp-status">${item.done ? "Done" : "Pending"}</span>
          </div>
        `).join("")}
      </div>`;
    } else if (onboardingTab === "assets") {
      detailBody = `<div class="hrms-doc-list">
        ${selectedRec.assetItems.length ? selectedRec.assetItems.map((asset, idx) => `
          <div class="hrms-doc-row">
            <div class="hrms-doc-meta"><strong>${esc(asset)}</strong><small>Assigned to ${esc(selectedRec.employee)}</small></div>
            ${can(roleId, "onboarding", "edit") ? `<button type="button" class="erp-btn erp-btn-small" data-remove-asset="${idx}" data-onboard-id="${esc(selectedRec.id)}">Remove</button>` : ""}
          </div>
        `).join("") : '<div class="erp-empty">No assets assigned yet.</div>'}
        ${can(roleId, "onboarding", "edit") ? `<form class="hrms-upload-bar" data-add-asset-form="${esc(selectedRec.id)}" style="grid-template-columns:1fr auto">
          <label class="erp-field"><span>Assign Asset (Laptop, ID Card, Phone, Safety Kit)</span><input type="text" name="assetName" required placeholder="e.g. MacBook Air M2 / Office ID Card"></label>
          <button type="submit" class="erp-btn erp-btn-primary">Assign Asset</button>
        </form>` : ""}
      </div>`;
    } else if (onboardingTab === "training") {
      detailBody = `<div class="hrms-profile-grid">
        <div class="hrms-profile-item hrms-profile-item-wide"><span>Assigned Training Plan</span><strong>${esc(selectedRec.training || "Standard company induction & role training")}</strong></div>
        <div class="hrms-profile-item"><span>Training Status</span><strong>${selectedRec.trainingCompleted ? `Completed (${formatDate(String(selectedRec.trainingCompletedAt || "").slice(0, 10))})` : "Scheduled / In Progress"}</strong></div>
      </div>
      ${can(roleId, "onboarding", "edit") && !selectedRec.trainingCompleted ? `<div style="margin-top:12px"><button type="button" class="erp-btn erp-btn-primary" data-complete-training="${esc(selectedRec.id)}">Mark Training Completed</button></div>` : ""}`;
    } else if (onboardingTab === "probation") {
      const isPermanent = emp?.contractType === "Permanent" || emp?.contractType === "Full-Time" || selectedRec.probationConfirmed;
      detailBody = `<div class="hrms-profile-grid">
        <div class="hrms-profile-item"><span>Start Date</span><strong>${formatDate(selectedRec.startDate)}</strong></div>
        <div class="hrms-profile-item"><span>Probation End Date</span><strong>${formatDate(selectedRec.probationEnd)}</strong></div>
        <div class="hrms-profile-item"><span>Contract Status</span><strong>${esc(emp?.contractType || (selectedRec.probationConfirmed ? "Permanent" : "Probation"))}</strong></div>
      </div>
      <div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap">
        ${can(roleId, "onboarding", "edit") && !isPermanent ? `<button type="button" class="erp-btn erp-btn-primary" data-confirm-probation="${esc(selectedRec.id)}">Confirm Permanent Employment</button>` : ""}
        ${emp ? `<a class="erp-btn erp-btn-secondary" href="./employee-details.html?id=${encodeURIComponent(emp.id || emp.employeeCode)}">Open Employee Profile</a>` : ""}
      </div>`;
    }

    return `${cardsMarkup}
      <div class="erp-card hrms-workspace-card">
        <div class="erp-card-header">
          <div>
            <h2>Onboarding Workspace — ${esc(selectedRec.employee)}</h2>
            <p>${esc(emp?.department || "General")} · Started ${formatDate(selectedRec.startDate)} · Probation ends ${formatDate(selectedRec.probationEnd)}</p>
          </div>
          ${emp ? `<a class="erp-btn erp-btn-secondary" href="./employee-details.html?id=${encodeURIComponent(emp.id || emp.employeeCode)}">Employee Profile</a>` : ""}
        </div>
        <nav class="hrms-detail-tabs" role="tablist">
          ${[
            ["checklist", "Checklist"],
            ["assets", `Assets (${selectedRec.assetItems.length})`],
            ["training", "Training"],
            ["probation", "Probation & Confirmation"]
          ].map(([tId, label]) => `
            <button type="button" data-onboard-tab="${esc(tId)}" class="${onboardingTab === tId ? "is-active" : ""}">${esc(label)}</button>
          `).join("")}
        </nav>
        ${detailBody}
      </div>`;
  }

  function render() {
    const cfg = AREAS[activeArea];
    const rows = visibleRows().filter(record =>
      JSON.stringify(record).toLowerCase().includes(query.toLowerCase())
    );
    const tableFields = cfg.fields.filter(([name]) => !["status", "stage"].includes(name)).slice(0, 5);
    const emptyMessage = activeArea === "employee-self-service"
      ? "No self-service requests are linked to your account yet."
      : "No records yet. Add the first record to begin.";

    const allEmployees = activeArea === "employees" ? read("employees") : [];
    const empDepartments = ["All", ...new Set(allEmployees.map(e => e.department).filter(Boolean))];
    const empStatuses = ["All", "Active", "On Leave", "Resigned"];
    const employeeFilterControls = activeArea === "employees"
      ? `<select class="hrms-filter-select" data-emp-dept aria-label="Filter by department">${empDepartments.map(d => `<option value="${esc(d)}"${deptFilter === d ? " selected" : ""}>${esc(d === "All" ? "All Departments" : d)}</option>`).join("")}</select>
         <select class="hrms-filter-select" data-emp-status aria-label="Filter by status">${empStatuses.map(s => `<option value="${esc(s)}"${statusFilter === s ? " selected" : ""}>${esc(s === "All" ? "All Statuses" : s)}</option>`).join("")}</select>`
      : "";

    const recruitmentCustomTab = activeArea === "recruitment" ? renderRecruitmentTabPanel() : null;

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div><span class="erp-section-eyebrow">PEOPLE & OPERATIONS</span><h1>${esc(cfg.title)}</h1><p>Connected HR workflows with approval, employee and finance records.</p></div>
        <div class="erp-module-actions${activeArea === "payroll" ? " hrms-payroll-actions" : ""}">${renderToolbar()}</div>
      </div>
      ${workspaceMarkup()}
      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Total records</span><strong>${visibleRows().length}</strong></article>
        <article class="erp-stat-card"><span>Active / approved</span><strong>${visibleRows().filter(row => /active|approved|paid|completed|published|hired|onboard/i.test(row.status || row.stage || "")).length}</strong></article>
        <article class="erp-stat-card"><span>Pending review</span><strong>${visibleRows().filter(row => /pending|submitted|in review|draft|calculated/i.test(row.status || row.stage || "")).length}</strong></article>
      </div>
      ${recruitmentCustomTab || `<div class="erp-card">
        <div class="erp-card-header">
          <div><h2>${esc(cfg.title)} register</h2><p>Workflow actions are available according to your permissions.</p></div>
          <div class="hrms-filter-bar">${employeeFilterControls}<input class="erp-search" data-search placeholder="Search records..." value="${esc(query)}"></div>
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr>${tableFields.map(field => `<th>${esc(field[1])}</th>`).join("")}<th>Status</th><th>Actions</th></tr></thead><tbody>
          ${rows.length ? rows.map(record => {
            const status = activeArea === "recruitment" ? record.stage : record.status || record.stage || "Recorded";
            const rowAttr = activeArea === "employees"
              ? ` class="hrms-clickable-row" data-profile-id="${esc(record.id || record.employeeCode)}" title="Click to open employee profile"`
              : "";
            const cells = tableFields.map(([fieldName]) => {
              const rawVal = record[fieldName] || "—";
              if (activeArea === "employees" && fieldName === "name") {
                const badge = record.source === "Recruitment"
                  ? '<span class="hrms-source-badge">Onboarded</span>'
                  : record.source === "Bulk Import"
                    ? '<span class="hrms-source-badge">Imported</span>'
                    : "";
                return `<td><a class="hrms-profile-link" href="./employee-details.html?id=${encodeURIComponent(record.id || record.employeeCode)}">${esc(rawVal)}</a>${badge}</td>`;
              }
              return `<td>${esc(rawVal)}</td>`;
            }).join("");
            return `<tr${rowAttr}>${cells}<td><span class="erp-status" data-status="${esc(status)}">${esc(status)}</span></td><td class="erp-row-actions">${actionsFor(record)}</td></tr>`;
          }).join("") : `<tr><td colspan="${tableFields.length + 2}" class="erp-empty">${esc(emptyMessage)}</td></tr>`}
        </tbody></table></div>
      </div>`}
    </section>`;

    root.querySelectorAll("[data-profile-id]").forEach(row => {
      row.addEventListener("click", event => {
        if (event.target.closest(".erp-row-actions, button, a")) return;
        window.location.href = `./employee-details.html?id=${encodeURIComponent(row.dataset.profileId)}`;
      });
    });

    root.querySelector("[data-emp-dept]")?.addEventListener("change", event => {
      deptFilter = event.target.value;
      render();
    });
    root.querySelector("[data-emp-status]")?.addEventListener("change", event => {
      statusFilter = event.target.value;
      render();
    });
    root.querySelectorAll("[data-stage-filter]").forEach(btn => {
      btn.addEventListener("click", () => {
        recruitmentStageFilter = btn.dataset.stageFilter;
        recruitmentTab = "candidates";
        render();
      });
    });
    root.querySelectorAll("[data-rec-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        recruitmentTab = btn.dataset.recTab;
        render();
      });
    });
    root.querySelectorAll("[data-job-toggle]").forEach(btn => {
      btn.addEventListener("click", () => {
        const jobs = read("job_posts");
        const job = jobs.find(j => j.id === btn.dataset.jobToggle);
        if (!job) return;
        job.status = job.status === "Open" ? "Closed" : "Open";
        write("job_posts", jobs);
        audit("update", "job_posts", job, user, `Job opening status changed to ${job.status}.`);
        render();
      });
    });
    root.querySelectorAll("[data-int-result]").forEach(btn => {
      btn.addEventListener("click", () => handleInterviewResult(btn.dataset.id, btn.dataset.intResult));
    });
    root.querySelectorAll("[data-offer-step]").forEach(btn => {
      btn.addEventListener("click", () => handleOfferTransition(btn.dataset.id, btn.dataset.offerStep));
    });
    root.querySelectorAll("[data-offer-join]").forEach(btn => {
      btn.addEventListener("click", () => handleOfferJoin(btn.dataset.offerJoin));
    });
    root.querySelectorAll("[data-select-onboard]").forEach(card => {
      card.addEventListener("click", () => {
        selectedOnboardingId = card.dataset.selectOnboard;
        render();
      });
    });
    root.querySelectorAll("[data-onboard-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        onboardingTab = btn.dataset.onboardTab;
        render();
      });
    });
    root.querySelectorAll("[data-toggle-check]").forEach(checkbox => {
      checkbox.addEventListener("change", () => toggleOnboardingChecklistItem(checkbox.dataset.onboardId, Number(checkbox.dataset.toggleCheck)));
    });
    root.querySelector("[data-add-asset-form]")?.addEventListener("submit", event => {
      event.preventDefault();
      const oid = event.currentTarget.dataset.addAssetForm;
      const name = String(new FormData(event.currentTarget).get("assetName") || "").trim();
      if (!name) return;
      const rowsList = read("onboarding").map(ensureOnboardingStructure);
      const rec = rowsList.find(r => r.id === oid);
      if (!rec) return;
      rec.assetItems.push(name);
      rec.assets = rec.assetItems.join("; ");
      write("onboarding", rowsList);
      audit("update", "onboarding", rec, user, `Assigned onboarding asset: ${name}`);
      render();
    });
    root.querySelectorAll("[data-remove-asset]").forEach(btn => {
      btn.addEventListener("click", () => {
        const oid = btn.dataset.onboardId;
        const idx = Number(btn.dataset.removeAsset);
        const rowsList = read("onboarding").map(ensureOnboardingStructure);
        const rec = rowsList.find(r => r.id === oid);
        if (!rec) return;
        rec.assetItems.splice(idx, 1);
        rec.assets = rec.assetItems.join("; ");
        write("onboarding", rowsList);
        render();
      });
    });
    root.querySelectorAll("[data-complete-training]").forEach(btn => {
      btn.addEventListener("click", () => {
        const rowsList = read("onboarding");
        const rec = rowsList.find(r => r.id === btn.dataset.completeTraining);
        if (!rec) return;
        rec.trainingCompleted = true;
        rec.trainingCompletedAt = new Date().toISOString();
        write("onboarding", rowsList);
        audit("update", "onboarding", rec, user, "Completed onboarding training.");
        render();
      });
    });
    root.querySelectorAll("[data-confirm-probation]").forEach(btn => {
      btn.addEventListener("click", () => confirmOnboardingProbation(btn.dataset.confirmProbation));
    });

    root.querySelector("[data-search]")?.addEventListener("input", event => {
      query = event.target.value;
      const position = event.target.selectionStart;
      render();
      const input = root.querySelector("[data-search]");
      input?.focus();
      input?.setSelectionRange(position, position);
    });
    root.querySelector("[data-run-month]")?.addEventListener("change", event => {
      event.target.dataset.selectedMonth = event.target.value;
    });
    root.querySelectorAll("[data-action]").forEach(button => {
      button.addEventListener("click", () => handleAction(button.dataset.action, button.dataset.id));
    });
  }

  function formStatus(record) {
    if (record) return record.status || record.stage;
    return {
      leave: "Pending Approval",
      payroll: "Draft",
      recruitment: "Applied",
      onboarding: "Not Started",
      performance: "Draft",
      "employee-self-service": "Submitted",
      "petty-cash": "Pending Accounts Approval",
      "meeting-rooms": "Pending",
      "internal-chat": "Draft"
    }[activeArea] || "Active";
  }

  function openForm(record = null) {
    if (!allowed(record ? "edit" : "create")) return;
    if (activeArea === "petty-cash" && record && ["Approved", "Disbursed", "Settled", "Rejected"].includes(record.status)) {
      alert("A submitted petty-cash voucher cannot be edited after Accounts review.");
      return;
    }
    const config = AREAS[activeArea];
    let fields = config.fields.filter(([name]) =>
      (activeArea === "employees" || name !== "status") &&
      !(activeArea === "recruitment" && !record && ["stage", "interviewScore", "interviewFeedback", "offerStatus"].includes(name)) &&
      !(activeArea === "petty-cash" && name === "attachmentRef")
    );
    if (activeArea === "employee-self-service") {
      fields = fields.filter(([name]) => name !== "employee");
      fields = [
        ["requestType", "Request type", "select:Profile Update|Leave|Attendance Correction|Payslip Copy|Document", true],
        ["details", "Request details", "textarea", true],
        ["leaveType", "Leave type (for a leave request)", "select:Annual|Casual|Sick|Maternity|Paternity|Unpaid", false],
        ["from", "Leave from", "date", false],
        ["to", "Leave to", "date", false]
      ];
    }
    const extraFields = [];
    if (activeArea === "employees") {
      extraFields.push(["documentCategory", "Document category", "select:NID|Contract|Other"]);
      extraFields.push(["employeeDocument", "Upload employee document to Vault (optional)", "file"]);
    }
    if (activeArea === "petty-cash") {
      extraFields.push(["attachmentFile", "Request attachment (Vault, optional)", "file"]);
    }
    const fieldMarkup = fields.map(field => renderField(field, record?.[field[0]] ?? "", activeArea)).join("") +
      extraFields.map(([name, label, type]) => type === "file"
        ? `<label class="erp-field"><span>${esc(label)}</span><input type="file" name="${esc(name)}" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx"></label>`
        : renderField([name, label, type, false], "", activeArea)
      ).join("");

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal erp-modal-wide"><div class="erp-modal-head"><h2>${record ? "Edit" : "Add"} ${esc(config.title)} record</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-form><div class="erp-form-grid">${fieldMarkup}</div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button class="erp-btn erp-btn-primary" type="submit">Save record</button></div></form></div>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-form]").addEventListener("submit", event => {
      event.preventDefault();
      saveForm(event.currentTarget, record);
    });
  }

  async function saveForm(form, existing) {
    const config = AREAS[activeArea];
    const formData = new FormData(form);
    const employeeDocument = formData.get("employeeDocument");
    const attachmentFile = formData.get("attachmentFile");
    const data = {};
    for (const [name, value] of formData.entries()) {
      if (["employeeDocument", "attachmentFile"].includes(name) || value instanceof File) continue;
      const field = config.fields.find(item => item[0] === name);
      data[name] = field?.[2] === "number" ? (value === "" ? 0 : Number(value)) : String(value).trim();
    }
    const rows = all();
    const timestamp = new Date().toISOString();

    if (activeArea === "leave" || (activeArea === "employee-self-service" && data.requestType === "Leave")) {
      const from = activeArea === "leave" ? data.from : data.from;
      const to = activeArea === "leave" ? data.to : data.to;
      const days = inclusiveDays(from, to);
      if (!days) {
        alert("Enter a valid leave date range.");
        return;
      }
      const leaveType = data.leaveType;
      if (!leaveType) {
        alert("Choose a leave type.");
        return;
      }
      const policy = read("leave_policies").find(item => item.leaveType === leaveType);
      if (policy?.maxConsecutiveDays && days > Number(policy.maxConsecutiveDays)) {
        alert(`${leaveType} leave is limited to ${policy.maxConsecutiveDays} consecutive days by policy.`);
        return;
      }
      const employeeName = activeArea === "leave"
        ? data.employee
        : (employeeForUser(user)?.name || user?.name || "");
      if (leaveType !== "Unpaid" && days > leaveBalance(employeeName, leaveType) && !existing) {
        alert(`${employeeName} has only ${leaveBalance(employeeName, leaveType)} ${leaveType} day(s) remaining.`);
        return;
      }
      data.days = days;
      if (activeArea === "employee-self-service") {
        const essRecord = {
          id: id(), employee: employeeName, userId: user?.id || "",
          requestType: data.requestType, details: data.details,
          status: "Submitted", createdAt: timestamp
        };
        rows.unshift(essRecord);
        saveRows(rows);
        try {
          const workflow = assignedLeaveWorkflow();
          const leaveRows = read("leave_requests");
          const leaveRecord = {
            id: id(), employee: employeeName, leaveType, from, to, days,
            reason: data.details, status: "Pending Approval",
            workflowId: workflow.id, approvalLevel: 0, approvalHistory: [],
            sourceRequestId: essRecord.id, createdAt: timestamp
          };
          leaveRows.unshift(leaveRecord);
          write("leave_requests", leaveRows);
          const assignedRole = workflow.levels[0]?.roleId;
          notify({ title: "Leave request submitted", message: `${employeeName} requested ${days} day(s) of ${leaveType} leave.`, role: assignedRole, module: "leave" });
        } catch (error) {
          rows.shift();
          saveRows(rows);
          alert(error.message || "Leave request could not be submitted.");
          return;
        }
        audit("create", config.key, essRecord, user, "Employee self-service leave request submitted.");
        modal?.remove();
        render();
        return;
      }
      try {
        const workflow = assignedLeaveWorkflow();
        data.workflowId = workflow.id;
        data.approvalLevel = 0;
        data.approvalHistory = [];
      } catch (error) {
        alert(error.message || "Leave approval workflow is unavailable.");
        return;
      }
    }

    if (activeArea === "meeting-rooms") {
      if (minutesOf(data.start) === null || minutesOf(data.end) === null || minutesOf(data.end) <= minutesOf(data.start)) {
        alert("Meeting end time must be later than its start time.");
        return;
      }
      const conflict = rows.some(record =>
        record.id !== existing?.id &&
        record.room.toLowerCase() === String(data.room || "").toLowerCase() &&
        record.date === data.date &&
        !["Rejected", "Cancelled"].includes(record.status) &&
        minutesOf(data.start) < minutesOf(record.end) &&
        minutesOf(data.end) > minutesOf(record.start)
      );
      if (conflict) {
        alert("This room already has an overlapping booking for the selected time.");
        return;
      }
      data.bookedBy = user?.name || data.bookedBy;
    }

    if (activeArea === "performance") {
      const weight = Number(data.weight);
      const rating = data.rating === "" || data.rating === undefined ? null : Number(data.rating);
      if (!Number.isFinite(weight) || weight <= 0 || weight > 100) {
        alert("KPI weight must be greater than 0 and no more than 100%.");
        return;
      }
      if (rating !== null && (!Number.isFinite(rating) || rating < 1 || rating > 5)) {
        alert("Performance rating must be between 1 and 5.");
        return;
      }
      const others = rows.filter(row => row.id !== existing?.id && row.employee === data.employee && row.cycle === data.cycle && row.status !== "Closed");
      if (others.reduce((sum, row) => sum + Number(row.weight || 0), 0) + weight > 100) {
        alert("KPI weights for an employee and appraisal cycle cannot exceed 100%.");
        return;
      }
    }

    if (activeArea === "recruitment" && data.expectedSalary !== undefined && Number(data.expectedSalary) < 0) {
      alert("Expected salary cannot be negative.");
      return;
    }
    if (activeArea === "recruitment" && !data.department) {
      data.department = read("job_posts").find(job => job.title === data.position)?.department || "";
    }

    if (activeArea === "employees" && !existing) {
      const duplicateCode = data.employeeCode && rows.some(item =>
        String(item.employeeCode || "").toLowerCase() === data.employeeCode.toLowerCase()
      );
      const duplicateEmail = data.email && rows.some(item =>
        String(item.email || "").toLowerCase() === data.email.toLowerCase()
      );
      if (duplicateCode) {
        alert(`Employee ID "${data.employeeCode}" already exists.`);
        return;
      }
      if (duplicateEmail) {
        alert(`An employee with email "${data.email}" already exists.`);
        return;
      }
    }

    let record;
    if (existing) {
      const index = rows.findIndex(item => item.id === existing.id);
      if (index < 0) return;
      record = { ...rows[index], ...data, updatedAt: timestamp };
      if (activeArea === "attendance") {
        record = calculateAttendance({ ...record, source: record.source || "Manual entry" });
      }
      rows[index] = record;
    } else {
      record = {
        id: id(),
        ...data,
        status: formStatus(null),
        createdAt: timestamp,
        createdBy: user?.id || ""
      };
      if (activeArea === "employee-self-service") {
        const employee = employeeForUser(user);
        record.employee = employee?.name || user?.name || "";
        record.employeeCode = employee?.employeeCode || "";
        record.userId = user?.id || "";
      }
      if (activeArea === "petty-cash") {
        record.requester = user?.name || data.requester;
        record.approvalHistory = [];
        record.actualAmount = null;
      }
      if (activeArea === "attendance") {
        record.source = "Manual entry";
        Object.assign(record, calculateAttendance(record));
      }
      if (activeArea === "payroll" && !Number(record.net)) {
        record.net = Math.max(0, Number(record.basic || 0) + Number(record.allowances || 0) - Number(record.deductions || 0));
      }
      if (activeArea === "performance") record.reviewer = data.reviewer || user?.name || "";
      if (activeArea === "internal-chat") {
        record.publishedAt = data.type === "Department Message" ? todayISO() : data.publishedAt;
        record.status = data.type === "Department Message" ? "Published" : "Draft";
        record.sender = user?.name || "";
        record.userId = user?.id || "";
        record.conversationId = record.id;
      }
      if (activeArea === "recruitment") {
        record.stage = data.stage || "Applied";
        record.offerStatus = data.offerStatus || "Not Started";
      }
      if (activeArea === "onboarding" && !Array.isArray(record.checklistItems)) {
        record.checklistItems = String(record.checklist || "").split(/[;\n]+/).map(label => label.trim()).filter(Boolean)
          .map(label => ({ label, done: false }));
      }
      rows.unshift(record);
    }

    try {
      if (activeArea === "employees" && employeeDocument instanceof File && employeeDocument.size) {
        const documentId = await saveVaultAttachment(employeeDocument, {
          name: `${record.employeeCode} - ${employeeDocument.name}`,
          category: String(formData.get("documentCategory") || "Other"),
          entityId: record.employeeCode,
          roleId,
          user
        });
        record.vaultDocumentIds = [...new Set([...(record.vaultDocumentIds || []), documentId])];
      }
      if (activeArea === "petty-cash" && attachmentFile instanceof File && attachmentFile.size) {
        const documentId = await saveVaultAttachment(attachmentFile, {
          name: `${record.id} - ${attachmentFile.name}`,
          category: "Invoice",
          entityId: record.id,
          roleId,
          user
        });
        record.attachmentRef = documentId;
        record.attachmentName = attachmentFile.name;
      }
    } catch (error) {
      if (!existing) rows.shift();
      saveRows(rows);
      alert(error.message || "The Vault attachment could not be saved.");
      return;
    }

    if (activeArea === "leave" && !existing) {
      const workflow = getActiveApprovalWorkflow("Leave Request");
      notify({
        title: "Leave request submitted",
        message: `${record.employee} requested ${record.days} day(s) of ${record.leaveType} leave.`,
        role: workflow?.levels?.[0]?.roleId,
        module: "leave"
      });
    }
    if (activeArea === "petty-cash" && !existing) {
      notify({ title: "Petty cash approval required", message: `${record.requester} requested ${money(record.amount)} for ${record.purpose}.`, role: "accounts", module: "petty-cash" });
    }
    if (activeArea === "employee-self-service" && !existing && data.requestType !== "Leave") {
      record.employee = employeeForUser(user)?.name || user?.name || "";
      notify({ title: "Employee request submitted", message: `${record.employee} submitted a ${record.requestType} request.`, role: "hr", module: "employee-self-service" });
    }
    saveRows(rows);
    if (activeArea === "recruitment" && ["Onboard", "Hired"].includes(record.stage)) {
      onboardCandidateRecord(record);
    }
    audit(existing ? "update" : "create", config.key, record, user);
    modal?.remove();
    render();
  }

  function openJobForm() {
    if (!allowed("create")) return;
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal"><div class="erp-modal-head"><h2>Post a job</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-form><div class="erp-form-grid">
        ${renderField(["title", "Position title", "text", true])}
        ${renderField(["department", "Department", "text", true])}
        ${renderField(["openings", "Number of openings", "number", true], 1)}
        ${renderField(["dueDate", "Application closing date", "date", true])}
        ${renderField(["description", "Role description", "textarea", true])}
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button class="erp-btn erp-btn-primary">Publish job post</button></div></form></div>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-form]").addEventListener("submit", event => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const record = {
        id: id(), title: String(formData.get("title")).trim(),
        department: String(formData.get("department")).trim(),
        openings: Number(formData.get("openings")),
        dueDate: String(formData.get("dueDate")),
        description: String(formData.get("description")).trim(),
        status: "Open", createdAt: new Date().toISOString()
      };
      if (record.openings < 1 || !record.title || !record.department) {
        alert("Enter a job title, department and at least one opening.");
        return;
      }
      const jobs = read("job_posts");
      jobs.unshift(record);
      write("job_posts", jobs);
      audit("create", "job_posts", record, user);
      modal.remove();
      render();
    });
  }

  function openInterviewModal() {
    if (!allowed("create")) return;
    const candidates = read("recruitment").filter(c => c.stage !== "Rejected");
    if (!candidates.length) {
      alert("Add a candidate before scheduling an interview.");
      return;
    }
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal"><div class="erp-modal-head"><h2>Schedule Interview</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-form><div class="erp-form-grid">
        <label class="erp-field"><span>Candidate *</span><select name="candidateId" required>${candidates.map(c => `<option value="${esc(c.id)}">${esc(c.candidate)} — ${esc(c.position)} (${esc(c.stage)})</option>`).join("")}</select></label>
        ${renderField(["date", "Interview Date", "date", true], todayISO())}
        ${renderField(["time", "Interview Time", "time", true], "11:00")}
        ${renderField(["interviewer", "Interviewer / Panel", "text", true], user?.name || "HR & Department Lead")}
        ${renderField(["mode", "Mode", "select:In-Person|Video Call|Phone Screening", true], "In-Person")}
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button class="erp-btn erp-btn-primary">Schedule Interview</button></div></form></div>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(btn => btn.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = new FormData(event.currentTarget);
      const cid = String(fd.get("candidateId"));
      const recs = read("recruitment");
      const cand = recs.find(c => c.id === cid);
      if (!cand) return;
      const interview = {
        id: id(),
        candidateId: cand.id,
        candidate: cand.candidate,
        position: cand.position,
        department: cand.department || "General",
        date: String(fd.get("date")),
        time: String(fd.get("time")),
        interviewer: String(fd.get("interviewer")).trim(),
        mode: String(fd.get("mode")),
        status: "Scheduled",
        createdAt: new Date().toISOString()
      };
      const interviews = read("interviews");
      interviews.unshift(interview);
      write("interviews", interviews);
      cand.stage = "Interview";
      cand.interviewDate = interview.date;
      cand.updatedAt = new Date().toISOString();
      write("recruitment", recs);
      audit("create", "interviews", interview, user, `Scheduled interview for ${cand.candidate}.`);
      notify({
        title: "Interview scheduled",
        message: `${cand.candidate} scheduled for ${cand.position} on ${formatDate(interview.date)} at ${interview.time}.`,
        role: "hr",
        module: "recruitment",
        category: "deadline"
      });
      modal.remove();
      recruitmentTab = "interviews";
      render();
    });
  }

  function openOfferModal() {
    if (!allowed("create")) return;
    const candidates = read("recruitment").filter(c => !["Rejected", "Onboard"].includes(c.stage));
    if (!candidates.length) {
      alert("No eligible candidates available for an offer.");
      return;
    }
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal"><div class="erp-modal-head"><h2>Create Job Offer</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-form><div class="erp-form-grid">
        <label class="erp-field"><span>Candidate *</span><select name="candidateId" required>${candidates.map(c => `<option value="${esc(c.id)}">${esc(c.candidate)} — ${esc(c.position)} (${esc(c.stage)})</option>`).join("")}</select></label>
        ${renderField(["salary", "Offered Monthly Salary (BDT)", "number", true], candidates[0]?.expectedSalary || 55000)}
        ${renderField(["joiningDate", "Proposed Joining Date", "date", true], todayISO())}
        ${renderField(["department", "Department", "text", true], candidates[0]?.department || "General")}
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button class="erp-btn erp-btn-primary">Create Offer</button></div></form></div>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(btn => btn.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = new FormData(event.currentTarget);
      const cid = String(fd.get("candidateId"));
      const recs = read("recruitment");
      const cand = recs.find(c => c.id === cid);
      if (!cand) return;
      const salary = Number(fd.get("salary") || cand.expectedSalary || 55000);
      const joiningDate = String(fd.get("joiningDate") || todayISO());
      const department = String(fd.get("department") || cand.department || "General").trim();
      const offer = {
        id: id(),
        candidateId: cand.id,
        candidate: cand.candidate,
        email: cand.email,
        position: cand.position,
        department,
        salary,
        joiningDate,
        status: "Pending Approval",
        createdAt: new Date().toISOString()
      };
      const offers = read("offers");
      offers.unshift(offer);
      write("offers", offers);
      cand.stage = "Offer";
      cand.offerStatus = "Pending Approval";
      cand.expectedSalary = salary;
      cand.joiningDate = joiningDate;
      cand.department = department;
      cand.updatedAt = new Date().toISOString();
      write("recruitment", recs);
      audit("create", "offers", offer, user, `Created job offer for ${cand.candidate}.`);
      notify({
        title: "Job offer pending approval",
        message: `Offer for ${cand.candidate} (${cand.position}, ${money(salary)}) awaits management/HR approval.`,
        role: "admin",
        module: "recruitment",
        category: "approval"
      });
      modal.remove();
      recruitmentTab = "offers";
      render();
    });
  }

  function handleInterviewResult(interviewId, resultStatus) {
    if (!can(roleId, "recruitment", "edit")) return;
    const interviews = read("interviews");
    const interview = interviews.find(i => i.id === interviewId);
    if (!interview) return;
    const scoreInput = resultStatus === "Passed"
      ? window.prompt("Interview score (1-5):", interview.score || "4")
      : window.prompt("Rejection feedback / notes:", interview.feedback || "");
    if (scoreInput === null) return;
    interview.status = resultStatus;
    if (resultStatus === "Passed") {
      interview.score = Math.min(5, Math.max(1, Number(scoreInput) || 4));
      interview.feedback = window.prompt("Interview feedback:", interview.feedback || "Recommended for offer") || "";
    } else {
      interview.feedback = String(scoreInput || "Not shortlisted after interview");
    }
    interview.updatedAt = new Date().toISOString();
    write("interviews", interviews);

    const recs = read("recruitment");
    const cand = recs.find(c => c.id === interview.candidateId || c.candidate === interview.candidate);
    if (cand) {
      cand.stage = resultStatus === "Passed" ? "Offer" : "Rejected";
      cand.interviewScore = interview.score || cand.interviewScore;
      cand.interviewFeedback = interview.feedback;
      cand.offerStatus = resultStatus === "Passed" ? "Pending Approval" : "Not Started";
      cand.updatedAt = new Date().toISOString();
      write("recruitment", recs);

      if (resultStatus === "Passed") {
        const offers = read("offers");
        if (!offers.some(o => o.candidateId === cand.id)) {
          offers.unshift({
            id: id(),
            candidateId: cand.id,
            candidate: cand.candidate,
            email: cand.email,
            position: cand.position,
            department: cand.department || "General",
            salary: Number(cand.expectedSalary || 55000),
            joiningDate: cand.joiningDate || todayISO(),
            status: "Pending Approval",
            createdAt: new Date().toISOString()
          });
          write("offers", offers);
        }
        notify({
          title: "Candidate passed interview → Offer ready",
          message: `${cand.candidate} passed the interview for ${cand.position} and moved to Offer stage.`,
          role: "admin",
          module: "recruitment",
          category: "approval",
          type: "success"
        });
      }
    }
    audit("update", "interviews", interview, user, `Interview marked ${resultStatus}.`);
    render();
  }

  function handleOfferTransition(offerId, nextStatus) {
    const offers = read("offers");
    const offer = offers.find(o => o.id === offerId);
    if (!offer) return;
    if (nextStatus === "Approved" && !can(roleId, "recruitment", "approve")) return;
    if (nextStatus !== "Approved" && !can(roleId, "recruitment", "edit")) return;
    offer.status = nextStatus;
    offer.updatedAt = new Date().toISOString();
    write("offers", offers);

    const recs = read("recruitment");
    const cand = recs.find(c => c.id === offer.candidateId || c.candidate === offer.candidate);
    if (cand) {
      cand.offerStatus = nextStatus;
      cand.stage = "Offer";
      cand.updatedAt = new Date().toISOString();
      write("recruitment", recs);
    }
    if (nextStatus === "Approved") {
      notify({
        title: "Offer approved — ready to send",
        message: `Offer for ${offer.candidate} (${offer.position}) was approved. Send to candidate.`,
        role: "hr",
        module: "recruitment",
        category: "task",
        type: "success"
      });
    } else if (nextStatus === "Accepted") {
      notify({
        title: "Offer accepted — ready to onboard",
        message: `${offer.candidate} accepted the offer for ${offer.position}. Complete joining to sync to Employee Master.`,
        role: "hr",
        module: "recruitment",
        category: "task",
        type: "success"
      });
    }
    audit("update", "offers", offer, user, `Offer moved to ${nextStatus}.`);
    render();
  }

  function handleOfferJoin(offerId) {
    const offers = read("offers");
    const offer = offers.find(o => o.id === offerId);
    if (!offer) return;
    const recs = read("recruitment");
    const cand = recs.find(c => c.id === offer.candidateId || c.candidate === offer.candidate);
    if (!cand) return;
    const employee = onboardCandidateRecord(cand, { skipDateCheck: true });
    if (!employee) return;
    offer.status = "Joined";
    offer.employeeId = employee.id;
    offer.employeeCode = employee.employeeCode;
    offer.updatedAt = new Date().toISOString();
    write("offers", offers);
    render();
  }

  function openLeavePolicyForm() {
    const policies = read("leave_policies");
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal"><div class="erp-modal-head"><h2>Leave policy balances</h2><button type="button" data-close aria-label="Close">×</button></div>
      <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Leave type</th><th>Annual allowance</th><th>Max consecutive days</th><th></th></tr></thead><tbody>
        ${policies.map((policy, index) => `<tr><td>${esc(policy.leaveType)}</td><td><input type="number" min="0" data-policy-annual="${index}" value="${Number(policy.annualDays) || 0}"></td><td><input type="number" min="1" data-policy-max="${index}" value="${Number(policy.maxConsecutiveDays) || 1}"></td><td><button class="erp-btn erp-btn-small" data-save-policy="${index}">Save</button></td></tr>`).join("")}
      </tbody></table></div></div>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    modal.querySelectorAll("[data-save-policy]").forEach(button => button.addEventListener("click", () => {
      const index = Number(button.dataset.savePolicy);
      const annualDays = Number(modal.querySelector(`[data-policy-annual="${index}"]`).value);
      const maxConsecutiveDays = Number(modal.querySelector(`[data-policy-max="${index}"]`).value);
      if (annualDays < 0 || maxConsecutiveDays < 1) {
        alert("Annual allowance must be 0 or greater and consecutive days must be at least 1.");
        return;
      }
      policies[index] = { ...policies[index], annualDays, maxConsecutiveDays };
      write("leave_policies", policies);
      render();
    }));
  }

  function openAttendanceRules() {
    const rules = readValue("attendance_rules", DEFAULT_ATTENDANCE_RULES);
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal"><div class="erp-modal-head"><h2>Attendance rules</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-form><div class="erp-form-grid">
        ${renderField(["standardHours", "Standard shift hours", "number", true], rules.standardHours)}
        ${renderField(["lateGraceMinutes", "Late grace minutes", "number", true], rules.lateGraceMinutes)}
        ${Object.entries(rules.shifts || DEFAULT_ATTENDANCE_RULES.shifts).map(([name, time]) => renderField([`shift_${name}`, `${name} shift starts`, "time", true], time)).join("")}
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button class="erp-btn erp-btn-primary">Save rules</button></div></form></div>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-form]").addEventListener("submit", event => {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      const standardHours = Number(data.get("standardHours"));
      const lateGraceMinutes = Number(data.get("lateGraceMinutes"));
      if (standardHours <= 0 || lateGraceMinutes < 0) {
        alert("Standard hours must be positive and grace minutes cannot be negative.");
        return;
      }
      const shifts = {};
      Object.keys(DEFAULT_ATTENDANCE_RULES.shifts).forEach(name => { shifts[name] = String(data.get(`shift_${name}`)); });
      writeValue("attendance_rules", { standardHours, lateGraceMinutes, shifts });
      modal.remove();
      render();
    });
  }

  function openRosterForm() {
    const shifts = Object.keys(DEFAULT_ATTENDANCE_RULES.shifts);
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal"><div class="erp-modal-head"><h2>Assign employee shift</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-form><div class="erp-form-grid">
        ${renderField(["employee", "Employee", "text", true])}
        ${renderField(["shift", "Shift", `select:${shifts.join("|")}`, true])}
        ${renderField(["effectiveFrom", "Effective from", "date", true], todayISO())}
        ${renderField(["effectiveTo", "Effective to", "date", true], `${new Date().getFullYear()}-12-31`)}
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button class="erp-btn erp-btn-primary">Save roster</button></div></form></div>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-form]").addEventListener("submit", event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget));
      if (data.effectiveTo < data.effectiveFrom) {
        alert("The roster end date must be on or after its start date.");
        return;
      }
      const roster = read("shift_rosters");
      roster.unshift({ id: id(), ...data, createdBy: user?.name, createdAt: new Date().toISOString() });
      write("shift_rosters", roster);
      modal.remove();
      render();
    });
  }

  function rosterShift(employee, date) {
    const roster = read("shift_rosters").find(item =>
      item.employee === employee && item.effectiveFrom <= date && item.effectiveTo >= date
    );
    return roster?.shift || "General";
  }

  function saveClockEvent(type, coordinates = null) {
    if (!allowed("create")) return;
    const employee = employeeForUser(user);
    const name = employee?.name || user?.name || "Employee";
    const date = todayISO();
    const rows = read("attendance");
    let record = rows.find(item => item.employee === name && item.date === date);
    if (!record) {
      record = { id: id(), employee: name, date, shift: rosterShift(name, date), status: "In Progress", source: "Self Service" };
      rows.unshift(record);
    }
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    if (type === "in") {
      if (record.checkIn) {
        alert("A check-in is already recorded for today.");
        return;
      }
      record.checkIn = time;
      record.shift = rosterShift(name, date);
    } else {
      if (!record.checkIn) {
        alert("Clock in before recording a clock-out.");
        return;
      }
      if (record.checkOut) {
        alert("A clock-out is already recorded for today.");
        return;
      }
      record.checkOut = time;
    }
    if (coordinates) record.location = `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`;
    record = calculateAttendance(record);
    const index = rows.findIndex(item => item.id === record.id);
    rows[index] = record;
    write("attendance", rows);
    audit(type === "in" ? "clock_in" : "clock_out", "attendance", record, user, `Attendance clock-${type} recorded.`);
    render();
  }

  function geoClockIn() {
    if (!navigator.geolocation) {
      alert("Geolocation is not available in this browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      position => saveClockEvent("in", position.coords),
      error => alert(`Location could not be verified: ${error.message}`),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  async function importAttendance(file) {
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (lines.length < 2) {
      alert("The device CSV must include a header row and at least one attendance record.");
      return;
    }
    const headings = parseCSVLine(lines.shift()).map(value => value.toLowerCase().replace(/[\s_-]/g, ""));
    const column = (...names) => names.map(name => headings.indexOf(name)).find(index => index >= 0);
    const employeeColumn = column("employee", "employeename", "name");
    const dateColumn = column("date", "attendancedate");
    const inColumn = column("checkin", "clockin");
    const outColumn = column("checkout", "clockout");
    if ([employeeColumn, dateColumn, inColumn, outColumn].some(index => index === undefined)) {
      alert("CSV headers must include Employee, Date, Check-in and Check-out.");
      return;
    }
    const rows = read("attendance");
    let imported = 0;
    lines.forEach(line => {
      const values = parseCSVLine(line);
      const employee = values[employeeColumn]?.trim();
      const date = values[dateColumn]?.trim();
      if (!employee || !date) return;
      const shiftColumn = column("shift");
      const shift = values[shiftColumn] || rosterShift(employee, date);
      const record = calculateAttendance({
        employee, date, shift,
        checkIn: values[inColumn]?.trim(),
        checkOut: values[outColumn]?.trim(),
        source: "Device import"
      });
      const existingIndex = rows.findIndex(item => item.employee === employee && item.date === date);
      if (existingIndex >= 0) rows[existingIndex] = { ...rows[existingIndex], ...record };
      else rows.unshift({ id: id(), ...record });
      imported += 1;
    });
    if (!imported) {
      alert("No valid attendance rows were found in the selected file.");
      return;
    }
    write("attendance", rows);
    audit("import", "attendance", { id: file.name }, user, `${imported} attendance row(s) imported from a device CSV.`);
    alert(`${imported} device attendance row(s) imported.`);
    render();
  }

  function runPayroll(month) {
    if (!allowed("create")) return;
    if (!/^\d{4}-\d{2}$/.test(month || "")) {
      alert("Choose a valid payroll month.");
      return;
    }
    const employees = read("employees").filter(employee => employee.status !== "Resigned");
    const payroll = read("payroll");
    const attendance = read("attendance").filter(record => record.date?.startsWith(month));
    const leaves = read("leave_requests").filter(record => record.status === "Approved");
    let created = 0;
    employees.forEach(employee => {
      if (payroll.some(record => record.month === month && record.employee === employee.name)) return;
      const basic = Number(employee.salary || 0);
      const allowances = Number(employee.allowances || 0);
      const standardDeductions = Number(employee.standardDeductions || 0);
      const overtimeHours = attendance.filter(record => record.employee === employee.name)
        .reduce((sum, record) => sum + Number(record.overtimeHours || 0), 0);
      const overtimePay = Math.round(basic / (22 * 8) * 1.5 * overtimeHours * 100) / 100;
      const monthStart = `${month}-01`;
      const monthEnd = localDateISO(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0));
      const unpaidDays = leaves.filter(record =>
        record.employee === employee.name && record.leaveType === "Unpaid"
      ).reduce((sum, record) => sum + overlapDays(record.from, record.to, monthStart, monthEnd), 0);
      const unpaidDeduction = Math.round(basic / 30 * unpaidDays * 100) / 100;
      const deductions = standardDeductions + unpaidDeduction;
      payroll.unshift({
        id: id(), employee: employee.name, employeeCode: employee.employeeCode,
        month, basic, allowances, overtimeHours, overtimePay, unpaidDays,
        unpaidDeduction, deductions, net: Math.max(0, basic + allowances + overtimePay - deductions),
        bankAccount: employee.bankAccount || "", status: "Calculated",
        createdAt: new Date().toISOString(), approvalHistory: []
      });
      created += 1;
    });
    if (!created) {
      alert(`Payroll already exists for every eligible employee in ${month}.`);
      return;
    }
    write("payroll", payroll);
    audit("run", "payroll", { id: month }, user, `Payroll calculated for ${month}; ${created} employee record(s).`);
    render();
  }

  function downloadPayslip(record) {
    if (!record) return;
    const employee = read("employees").find(item => item.name === record.employee);
    const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Payslip ${esc(record.month)}</title>
      <body style="font:15px Arial,sans-serif;max-width:720px;margin:40px auto;color:#222">
      <h1>EstatePro Payslip</h1><p>${esc(record.month)} · ${esc(record.employee)}</p>
      <p>Employee ID: ${esc(record.employeeCode || employee?.employeeCode || "—")}</p>
      <table style="width:100%;border-collapse:collapse"><tbody>
      ${[["Basic salary", record.basic], ["Allowances", record.allowances], ["Overtime", record.overtimePay], ["Deductions", -Number(record.deductions || 0)]].map(([label, amount]) => `<tr><td style="padding:10px;border-bottom:1px solid #ddd">${label}</td><td style="padding:10px;border-bottom:1px solid #ddd;text-align:right">${money(amount)}</td></tr>`).join("")}
      <tr><th style="padding:12px;text-align:left">Net payable</th><th style="padding:12px;text-align:right">${money(record.net)}</th></tr>
      </tbody></table><p>Status: ${esc(record.status)}</p></body></html>`;
    downloadFile(`payslip-${record.employeeCode || "employee"}-${record.month}.html`, html, "text/html");
  }

  function exportBankAdvice(month) {
    if (!can(roleId, activeArea, "export")) return;
    const records = read("payroll").filter(record =>
      record.month === month && ["Approved", "Paid"].includes(record.status)
    );
    if (!records.length) {
      alert(`No approved payroll records are available for ${month}.`);
      return;
    }
    const headers = ["Employee ID", "Employee", "Bank account", "Month", "Net payable"];
    const lines = [headers.map(csvEscape).join(","), ...records.map(record => [
      record.employeeCode, record.employee, record.bankAccount, record.month, record.net
    ].map(csvEscape).join(","))];
    downloadFile(`bank-advice-${month}.csv`, lines.join("\r\n"), "text/csv");
  }

  function approveLeave(recordId, decision) {
    if (!can(roleId, "leave", "approve")) return;
    const records = read("leave_requests");
    const record = records.find(item => item.id === recordId);
    if (!record || record.status !== "Pending Approval") return;
    const workflow = getActiveApprovalWorkflow("Leave Request");
    const level = workflow?.levels?.[Number(record.approvalLevel) || 0];
    if (!workflow || !level) {
      alert("The Leave Request approval workflow is no longer valid. Ask an administrator to review its configuration.");
      return;
    }
    if (roleId !== "admin" && roleId !== level.roleId) {
      alert(`This request is assigned to ${permissions.getRoleLabel(level.roleId)}.`);
      return;
    }
    const history = [...(record.approvalHistory || []), {
      level: level.name, roleId, action: decision,
      user: user?.name || roleId, at: new Date().toISOString()
    }];
    if (decision === "Rejected") {
      record.status = "Rejected";
    } else {
      const nextLevel = (Number(record.approvalLevel) || 0) + 1;
      record.approvalLevel = nextLevel;
      record.status = nextLevel >= workflow.levels.length ? "Approved" : "Pending Approval";
      record.approvedBy = record.status === "Approved" ? user?.name || roleId : record.approvedBy;
      record.approvedAt = record.status === "Approved" ? new Date().toISOString() : record.approvedAt;
    }
    record.approvalHistory = history;
    write("leave_requests", records);
    if (record.status === "Approved") syncApprovedLeaveToAttendance(record);
    if (record.sourceRequestId) {
      const requests = read("ess_requests");
      const request = requests.find(item => item.id === record.sourceRequestId);
      if (request && ["Approved", "Rejected"].includes(record.status)) {
        request.status = record.status === "Approved" ? "Completed" : "Rejected";
        write("ess_requests", requests);
      }
    }
    audit(decision.toLowerCase(), "leave_requests", record, user, `Leave approval ${decision.toLowerCase()} at ${level.name}.`);
    if (record.status === "Pending Approval") {
      const next = workflow.levels[record.approvalLevel];
      notify({ title: "Leave approval assigned", message: `${record.employee}'s leave request needs ${next.name}.`, role: next.roleId, module: "leave" });
    }
    render();
  }

  function approvePayroll(recordId) {
    if (!can(roleId, "payroll", "approve")) return;
    const rows = read("payroll");
    const record = rows.find(item => item.id === recordId);
    if (!record || record.status !== "Calculated") return;
    record.status = "Approved";
    record.approvedBy = user?.name || roleId;
    record.approvedAt = new Date().toISOString();
    write("payroll", rows);
    audit("approve", "payroll", record, user, `Payroll ${record.month} approved.`);
    render();
  }

  function syncApprovedLeaveToAttendance(leaveRecord) {
    if (leaveRecord.status !== "Approved") return;
    const records = read("attendance");
    const start = new Date(`${leaveRecord.from}T00:00:00`);
    const end = new Date(`${leaveRecord.to}T00:00:00`);
    for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
      const dateKey = localDateISO(date);
      const existing = records.find(item => item.employee === leaveRecord.employee && item.date === dateKey);
      if (existing) {
        if (["Absent", "In Progress"].includes(existing.status)) {
          existing.status = "On Leave";
          existing.leaveRequestId = leaveRecord.id;
          existing.source = "Approved leave sync";
        }
        continue;
      }
      records.unshift({
        id: id(),
        employee: leaveRecord.employee,
        date: dateKey,
        shift: rosterShift(leaveRecord.employee, dateKey),
        checkIn: "",
        checkOut: "",
        hours: 0,
        overtimeHours: 0,
        status: "On Leave",
        source: "Approved leave sync",
        leaveRequestId: leaveRecord.id
      });
    }
    write("attendance", records);
  }

  function onboardCandidateRecord(candidate, { skipDateCheck = false } = {}) {
    if (!candidate) return null;
    const employees = read("employees");
    const joinDate = candidate.joiningDate || todayISO();
    if (!skipDateCheck && joinDate > todayISO()) {
      alert(`The candidate is scheduled to join on ${formatDate(joinDate)}. Mark joined on or after that date.`);
      return null;
    }

    let employee = employees.find(item =>
      (candidate.employeeId && item.id === candidate.employeeId) ||
      (candidate.id && item.sourceCandidateId === candidate.id) ||
      (item.email && candidate.email && item.email.toLowerCase() === String(candidate.email).toLowerCase())
    );

    const probationEnd = new Date(`${joinDate}T00:00:00`);
    probationEnd.setMonth(probationEnd.getMonth() + 6);
    const probationEndISO = localDateISO(probationEnd);

    if (!employee) {
      const codeNumber = String(employees.length + 1).padStart(3, "0");
      let employeeCode = `EMP-${codeNumber}`;
      while (employees.some(item => item.employeeCode === employeeCode)) {
        employeeCode = `EMP-${Date.now().toString().slice(-6)}`;
      }
      employee = {
        id: id(),
        employeeCode,
        name: candidate.candidate,
        email: candidate.email || "",
        phone: candidate.phone || "",
        department: candidate.department || candidate.position || "General",
        designation: candidate.position || "Employee",
        reportingManager: candidate.reportingManager || "",
        workLocation: candidate.workLocation || "Dhaka Head Office",
        salary: Number(candidate.expectedSalary || 0),
        allowances: 0,
        standardDeductions: 0,
        bankAccount: "",
        contractType: "Probation",
        joinDate,
        probationEnd: probationEndISO,
        status: "Active",
        dob: candidate.dob || "",
        gender: candidate.gender || "",
        maritalStatus: candidate.maritalStatus || "",
        bloodGroup: candidate.bloodGroup || "",
        nid: candidate.nid || "",
        nationality: candidate.nationality || "Bangladeshi",
        personalEmail: candidate.personalEmail || candidate.email || "",
        address: candidate.address || "",
        emergencyContactName: candidate.emergencyContactName || "",
        emergencyContactPhone: candidate.emergencyContactPhone || "",
        source: "Recruitment",
        sourceCandidateId: candidate.id,
        onboardedAt: new Date().toISOString(),
        employmentHistory: [
          {
            title: "Onboarded from Recruitment",
            date: joinDate,
            detail: `Joined as ${candidate.position || "Employee"} (${candidate.department || "General"})`
          }
        ],
        createdAt: new Date().toISOString()
      };
      employees.unshift(employee);
      write("employees", employees);
    } else {
      employee.sourceCandidateId ||= candidate.id;
      employee.source ||= "Recruitment";
      employee.onboardedAt ||= new Date().toISOString();
      employee.employmentHistory = Array.isArray(employee.employmentHistory) ? employee.employmentHistory : [];
      if (!employee.employmentHistory.some(h => h.title === "Onboarded from Recruitment")) {
        employee.employmentHistory.unshift({
          title: "Onboarded from Recruitment",
          date: joinDate,
          detail: `Synced from candidate ${candidate.candidate}`
        });
      }
      write("employees", employees);
    }

    const onboardings = read("onboarding");
    const onboarding = onboardings.find(item =>
      item.sourceCandidateId === candidate.id ||
      item.employeeCode === employee.employeeCode ||
      item.employee === employee.name
    );
    if (onboarding) {
      onboarding.employeeCode = employee.employeeCode;
      onboarding.sourceCandidateId = candidate.id;
      onboarding.startDate = joinDate;
      onboarding.probationEnd = probationEndISO;
      onboarding.checklistItems ||= DEFAULT_CHECKLIST.map(label => ({ label, done: false }));
      onboarding.checklist = onboarding.checklistItems.map(task => `${task.done ? "[x] " : "[ ] "}${task.label}`).join("; ");
      onboarding.status = onboarding.checklistItems.every(task => task.done) ? "Completed" : "In Progress";
      onboarding.startedAt ||= new Date().toISOString();
    } else {
      onboardings.unshift({
        id: id(),
        employee: employee.name,
        employeeCode: employee.employeeCode,
        sourceCandidateId: candidate.id,
        startDate: joinDate,
        checklist: DEFAULT_CHECKLIST.join("; "),
        checklistItems: DEFAULT_CHECKLIST.map(label => ({ label, done: false })),
        assets: "",
        training: "Role-specific orientation and safety training",
        probationEnd: probationEndISO,
        status: joinDate > todayISO() ? "Not Started" : "In Progress",
        createdAt: new Date().toISOString()
      });
    }
    write("onboarding", onboardings);

    candidate.stage = "Onboard";
    if (candidate.offerStatus === "Accepted") {
      candidate.offerStatus = "Joined";
    }
    candidate.onboardedAt = new Date().toISOString();
    candidate.joinedAt ||= candidate.onboardedAt;
    candidate.employeeId = employee.id;
    candidate.employeeCode = employee.employeeCode;

    const recruitmentRows = read("recruitment");
    const candidateIndex = recruitmentRows.findIndex(item => item.id === candidate.id);
    if (candidateIndex >= 0) {
      recruitmentRows[candidateIndex] = candidate;
      write("recruitment", recruitmentRows);
    }

    audit("onboard", "recruitment", candidate, user, `Candidate moved to Onboard and synced to Employee Master (${employee.employeeCode}).`);
    notify({
      title: "Candidate onboarded to Employee Master",
      message: `${employee.name} (${employee.employeeCode}) moved from Recruitment to Employee Master as ${employee.designation}.`,
      role: "hr",
      module: "employees",
      category: "task",
      type: "success"
    });
    return employee;
  }

  function candidateStage(recordId) {
    if (!can(roleId, "recruitment", "edit")) return;
    const candidates = read("recruitment");
    const candidate = candidates.find(item => item.id === recordId);
    if (!candidate) return;
    if (candidate.stage === "Applied") candidate.stage = "Shortlisted";
    else if (candidate.stage === "Shortlisted") {
      candidate.stage = "Interview";
      candidate.interviewDate ||= todayISO();
    } else if (candidate.stage === "Interview") {
      const rawScore = window.prompt("Interview score (1-5):", candidate.interviewScore || "4");
      if (rawScore === null) return;
      const score = Number(rawScore);
      if (score < 1 || score > 5 || !Number.isFinite(score)) {
        alert("Interview score must be between 1 and 5.");
        return;
      }
      candidate.interviewScore = score;
      candidate.interviewFeedback = window.prompt("Interview feedback:", candidate.interviewFeedback || "") || "";
      candidate.stage = score >= 3 ? "Offer" : "Rejected";
      candidate.offerStatus = score >= 3 ? "Pending Approval" : "Not Started";
    }
    candidate.updatedAt = new Date().toISOString();
    write("recruitment", candidates);
    audit("update", "recruitment", candidate, user, `Candidate moved to ${candidate.stage}.`);
    render();
  }

  function updateCandidateOffer(recordId, action) {
    const candidates = read("recruitment");
    const candidate = candidates.find(item => item.id === recordId);
    if (!candidate) return;
    if (action === "approve" && (!can(roleId, "recruitment", "approve") || candidate.offerStatus !== "Pending Approval")) return;
    if (action !== "approve" && !can(roleId, "recruitment", "edit")) return;
    const next = { approve: "Approved", send: "Sent", accept: "Accepted" }[action];
    candidate.offerStatus = next;
    candidate.offerHistory = [...(candidate.offerHistory || []), {
      status: next, user: user?.name || roleId, at: new Date().toISOString()
    }];
    if (action === "send") candidate.offerSentAt = new Date().toISOString();
    if (action === "accept") candidate.offerAcceptedAt = new Date().toISOString();
    write("recruitment", candidates);
    audit(action, "recruitment", candidate, user, `Offer status changed to ${next}.`);
    render();
  }

  function markCandidateJoined(recordId, { skipDateCheck = false } = {}) {
    if (!can(roleId, "recruitment", "edit")) return;
    const candidates = read("recruitment");
    const candidate = candidates.find(item => item.id === recordId);
    if (!candidate) return;
    if (!skipDateCheck && candidate.offerStatus !== "Accepted") return;
    const employee = onboardCandidateRecord(candidate, { skipDateCheck });
    if (!employee) return;
    render();
  }

  function parseEmployeeImportCSV(csvText) {
    const lines = String(csvText || "")
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      return { valid: [], errors: ["Include a header row and at least one employee row."] };
    }

    const headerAliases = {
      employeeid: "employeeCode",
      employeecode: "employeeCode",
      code: "employeeCode",
      id: "employeeCode",
      fullname: "name",
      name: "name",
      employeename: "name",
      email: "email",
      workemail: "email",
      phone: "phone",
      mobile: "phone",
      department: "department",
      dept: "department",
      designation: "designation",
      role: "designation",
      position: "designation",
      jobtitle: "designation",
      reportingmanager: "reportingManager",
      manager: "reportingManager",
      worklocation: "workLocation",
      location: "workLocation",
      branch: "workLocation",
      salary: "salary",
      basicsalary: "salary",
      monthlybasicsalary: "salary",
      allowances: "allowances",
      monthlyallowances: "allowances",
      standarddeductions: "standardDeductions",
      deductions: "standardDeductions",
      bankaccount: "bankAccount",
      contracttype: "contractType",
      joindate: "joinDate",
      joiningdate: "joinDate",
      probationend: "probationEnd",
      status: "status",
      dob: "dob",
      dateofbirth: "dob",
      gender: "gender",
      maritalstatus: "maritalStatus",
      bloodgroup: "bloodGroup",
      nid: "nid",
      nationalid: "nid",
      passport: "nid",
      nationality: "nationality",
      personalemail: "personalEmail",
      address: "address",
      presentaddress: "address",
      emergencycontactname: "emergencyContactName",
      emergencycontact: "emergencyContactName",
      emergencycontactphone: "emergencyContactPhone",
      emergencyphone: "emergencyContactPhone"
    };

    const headers = parseCSVLine(lines[0]).map(header =>
      headerAliases[header.toLowerCase().replace(/[^a-z0-9]/g, "")] || ""
    );

    const valid = [];
    const errors = [];

    lines.slice(1).forEach((line, index) => {
      const cells = parseCSVLine(line);
      const row = {};
      headers.forEach((fieldKey, cellIndex) => {
        if (fieldKey) row[fieldKey] = String(cells[cellIndex] ?? "").trim();
      });

      const missing = [];
      if (!row.name) missing.push("name");
      if (!row.email) missing.push("email");
      if (!row.department) missing.push("department");
      if (!row.designation) missing.push("designation");

      if (missing.length) {
        errors.push(`Row ${index + 2}: missing ${missing.join(", ")}.`);
        return;
      }

      valid.push({
        employeeCode: row.employeeCode || "",
        name: row.name,
        email: row.email,
        phone: row.phone || "",
        department: row.department,
        designation: row.designation,
        reportingManager: row.reportingManager || "",
        workLocation: row.workLocation || "Dhaka Head Office",
        salary: Number(row.salary || 0) || 0,
        allowances: Number(row.allowances || 0) || 0,
        standardDeductions: Number(row.standardDeductions || 0) || 0,
        bankAccount: row.bankAccount || "",
        contractType: row.contractType || "Permanent",
        joinDate: row.joinDate || todayISO(),
        probationEnd: row.probationEnd || "",
        status: ["Active", "On Leave", "Resigned"].includes(row.status) ? row.status : "Active",
        dob: row.dob || "",
        gender: row.gender || "",
        maritalStatus: row.maritalStatus || "",
        bloodGroup: row.bloodGroup || "",
        nid: row.nid || "",
        nationality: row.nationality || "Bangladeshi",
        personalEmail: row.personalEmail || "",
        address: row.address || "",
        emergencyContactName: row.emergencyContactName || "",
        emergencyContactPhone: row.emergencyContactPhone || ""
      });
    });

    return { valid, errors };
  }

  function openBulkImportModal() {
    if (!allowed("create")) return;

    const sampleCSV = [
      "employeeCode,name,email,phone,department,designation,salary,allowances,standardDeductions,contractType,joinDate,status,dob,gender,nid,address,emergencyContactName,emergencyContactPhone",
      "EMP-101,Mehedi Hasan,mehedi.hasan@estatepro.bd,+880 1712-000101,Sales,Senior Sales Executive,75000,10000,2500,Permanent,2026-12-01,Active,1994-05-14,Male,1994269123491,\"Road 12, Uttara, Dhaka\",Karim Hasan,+880 1711-998877",
      "EMP-102,Nadia Sultana,nadia.sultana@estatepro.bd,+880 1712-000102,HR,HR Coordinator,58000,8000,2000,Probation,2026-12-05,Active,1996-09-20,Female,1996269123492,\"Block B, Banani, Dhaka\",Salma Begum,+880 1711-887766"
    ].join("\r\n");

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal erp-modal-wide">
      <div class="erp-modal-head">
        <h2>Bulk Import Employees (CSV)</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </div>
      <form data-bulk-form>
        <div class="erp-form-grid">
          <div class="erp-field" style="grid-column:1/-1">
            <span>Step 1 · Download CSV template (optional)</span>
            <div>
              <button type="button" class="erp-btn erp-btn-secondary" data-download-sample>Download Sample CSV</button>
            </div>
          </div>
          <label class="erp-field">
            <span>Step 2 · Upload CSV file</span>
            <input type="file" name="csvFile" accept=".csv,text/csv">
          </label>
          <label class="erp-field">
            <span>Duplicate handling</span>
            <select name="duplicateMode">
              <option value="skip">Skip existing Employee ID / Email</option>
              <option value="update">Update existing records</option>
            </select>
          </label>
          <label class="erp-field" style="grid-column:1/-1">
            <span>CSV data (auto-filled from file or paste directly)</span>
            <textarea name="csvText" rows="7" placeholder="employeeCode,name,email,phone,department,designation,salary,joinDate"></textarea>
          </label>
        </div>
        <div class="hrms-import-preview" id="hrms-import-preview">
          Select a CSV file or paste CSV rows above to preview import readiness.
        </div>
        <div class="erp-modal-actions">
          <button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button>
          <button type="submit" class="erp-btn erp-btn-primary">Import Employees</button>
        </div>
      </form>
    </div>`;

    root.appendChild(modal);

    const form = modal.querySelector("[data-bulk-form]");
    const fileInput = form.querySelector('input[name="csvFile"]');
    const textarea = form.querySelector('textarea[name="csvText"]');
    const preview = form.querySelector("#hrms-import-preview");

    const refreshPreview = () => {
      const text = textarea.value.trim();
      if (!text) {
        preview.innerHTML = "Select a CSV file or paste CSV rows above to preview import readiness.";
        return;
      }
      const { valid, errors } = parseEmployeeImportCSV(text);
      preview.innerHTML = `
        <strong>${valid.length} valid employee row(s) ready to import</strong>
        ${errors.length ? `<ul>${errors.slice(0, 6).map(err => `<li>${esc(err)}</li>`).join("")}${errors.length > 6 ? `<li>...and ${errors.length - 6} more issue(s)</li>` : ""}</ul>` : ""}
      `;
    };

    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-download-sample]")?.addEventListener("click", () => {
      downloadFile("employee-import-template.csv", sampleCSV, "text/csv");
    });

    fileInput?.addEventListener("change", async () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      textarea.value = await file.text();
      refreshPreview();
    });

    textarea?.addEventListener("input", refreshPreview);

    form.addEventListener("submit", event => {
      event.preventDefault();
      const text = textarea.value.trim();
      const duplicateMode = form.querySelector('select[name="duplicateMode"]')?.value || "skip";
      const { valid, errors } = parseEmployeeImportCSV(text);

      if (!valid.length) {
        alert(errors[0] || "No valid employee rows found in the CSV.");
        return;
      }

      const employees = read("employees");
      let added = 0;
      let updated = 0;
      let skipped = 0;
      const now = new Date().toISOString();

      valid.forEach((row, index) => {
        const existingIndex = employees.findIndex(item =>
          (row.employeeCode && item.employeeCode && item.employeeCode.toLowerCase() === row.employeeCode.toLowerCase()) ||
          (row.email && item.email && item.email.toLowerCase() === row.email.toLowerCase())
        );

        if (existingIndex >= 0) {
          if (duplicateMode === "update") {
            employees[existingIndex] = {
              ...employees[existingIndex],
              ...row,
              employeeCode: row.employeeCode || employees[existingIndex].employeeCode,
              updatedAt: now
            };
            updated += 1;
          } else {
            skipped += 1;
          }
          return;
        }

        let code = row.employeeCode;
        if (!code) {
          let seq = employees.length + added + index + 1;
          code = `EMP-${String(seq).padStart(3, "0")}`;
          while (employees.some(item => item.employeeCode === code)) {
            seq += 1;
            code = `EMP-${String(seq).padStart(3, "0")}`;
          }
        }

        employees.unshift({
          id: id(),
          ...row,
          employeeCode: code,
          source: "Bulk Import",
          createdAt: now,
          createdBy: user?.id || ""
        });
        added += 1;
      });

      write("employees", employees);
      audit("bulk-import", "employees", { id: `import-${Date.now()}` }, user, `Bulk imported employees: ${added} added, ${updated} updated, ${skipped} skipped.`);
      if (added + updated > 0) {
        notify({
          title: "Employee bulk import completed",
          message: `${added} employee(s) added, ${updated} updated, ${skipped} skipped.`,
          role: "hr",
          module: "employees",
          category: "task",
          type: "success"
        });
      }

      modal.remove();
      render();
      alert(`Import finished: ${added} added, ${updated} updated, ${skipped} skipped.${errors.length ? `\n\n${errors.length} row(s) had missing required fields.` : ""}`);
    });
  }

  function completeOnboardingTask(recordId) {
    const rows = read("onboarding");
    const record = rows.find(item => item.id === recordId);
    if (!record || !can(roleId, "onboarding", "edit")) return;
    let tasks = Array.isArray(record.checklistItems) ? record.checklistItems : [];
    if (!tasks.length) {
      tasks = String(record.checklist || "").split(/[;\n]+/).map(label => label.trim()).filter(Boolean)
        .map(label => ({ label, done: false }));
    }
    const nextTask = tasks.find(task => !task.done);
    if (!nextTask) {
      alert("All onboarding checklist items are already complete.");
      return;
    }
    nextTask.done = true;
    record.checklistItems = tasks;
    record.checklist = tasks.map(task => `${task.done ? "[x] " : "[ ] "}${task.label}`).join("; ");
    record.status = tasks.every(task => task.done) ? "Completed" : "In Progress";
    record.updatedAt = new Date().toISOString();
    write("onboarding", rows);
    audit("update", "onboarding", record, user, `Completed onboarding task: ${nextTask.label}`);
    render();
  }

  function startOnboarding(recordId) {
    const rows = read("onboarding");
    const record = rows.find(item => item.id === recordId);
    if (!record || record.status !== "Not Started" || !can(roleId, "onboarding", "edit")) return;
    if (record.startDate > todayISO()) {
      alert(`Onboarding starts on ${formatDate(record.startDate)}.`);
      return;
    }
    record.status = "In Progress";
    record.startedAt = new Date().toISOString();
    write("onboarding", rows);
    audit("start", "onboarding", record, user, "Onboarding checklist started.");
    render();
  }

  function toggleOnboardingChecklistItem(recordId, index) {
    if (!can(roleId, "onboarding", "edit")) return;
    const rows = read("onboarding").map(ensureOnboardingStructure);
    const record = rows.find(item => item.id === recordId);
    if (!record || !record.checklistItems[index]) return;
    const targetItem = record.checklistItems[index];
    targetItem.done = !targetItem.done;
    record.checklist = record.checklistItems.map(task => `${task.done ? "[x] " : "[ ] "}${task.label}`).join("; ");
    record.status = record.checklistItems.every(task => task.done) ? "Completed" : "In Progress";
    record.updatedAt = new Date().toISOString();
    write("onboarding", rows);
    audit("update", "onboarding", record, user, `${targetItem.done ? "Completed" : "Reopened"} onboarding item: ${targetItem.label}`);
    if (record.status === "Completed") {
      notify({
        title: "Employee onboarding completed",
        message: `${record.employee} completed 100% of their onboarding checklist.`,
        role: "hr",
        module: "onboarding",
        category: "task",
        type: "success"
      });
    }
    render();
  }

  function confirmOnboardingProbation(recordId) {
    if (!can(roleId, "onboarding", "edit")) return;
    const rows = read("onboarding");
    const record = rows.find(item => item.id === recordId);
    if (!record) return;
    record.probationConfirmed = true;
    record.probationConfirmedAt = new Date().toISOString();
    write("onboarding", rows);

    const employees = read("employees");
    const emp = employees.find(e => e.employeeCode === record.employeeCode || e.name === record.employee);
    if (emp) {
      emp.contractType = "Permanent";
      emp.employmentHistory = Array.isArray(emp.employmentHistory) ? emp.employmentHistory : [];
      emp.employmentHistory.unshift({
        title: "Probation Confirmed — Permanent",
        date: todayISO(),
        detail: `Confirmed by ${user?.name || roleId}`
      });
      emp.updatedAt = new Date().toISOString();
      write("employees", employees);
    }
    notify({
      title: "Probation confirmed",
      message: `${record.employee} has been confirmed as a Permanent employee.`,
      role: "hr",
      module: "employees",
      category: "task",
      type: "success"
    });
    audit("update", "onboarding", record, user, `Probation confirmed for ${record.employee}.`);
    render();
  }

  function reviewPerformance(recordId) {
    const rows = read("performance_reviews");
    const record = rows.find(item => item.id === recordId);
    if (!record || record.status === "Closed") return;
    if (record.status === "Draft" && can(roleId, "performance", "edit")) {
      record.status = "Submitted";
    } else if (record.status === "Submitted" && can(roleId, "performance", "approve")) {
      record.status = "Reviewed";
      record.reviewer = user?.name || roleId;
      record.reviewedAt = new Date().toISOString();
      const history = read("performance_history");
      history.unshift({ ...record, snapshotAt: record.reviewedAt });
      write("performance_history", history);
    } else {
      return;
    }
    write("performance_reviews", rows);
    audit("update", "performance_reviews", record, user, `Performance review status changed to ${record.status}.`);
    render();
  }

  function openCycleForm() {
    if (!allowed("create")) return;
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal"><div class="erp-modal-head"><h2>Create appraisal cycle</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-form><div class="erp-form-grid">
        ${renderField(["name", "Cycle name", "text", true])}
        ${renderField(["startDate", "Start date", "date", true])}
        ${renderField(["endDate", "End date", "date", true])}
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button class="erp-btn erp-btn-primary">Create cycle</button></div></form></div>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-form]").addEventListener("submit", event => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(event.currentTarget));
      if (data.endDate < data.startDate) {
        alert("Cycle end date must be on or after the start date.");
        return;
      }
      const cycles = read("performance_cycles");
      if (cycles.some(cycle => cycle.name.toLowerCase() === data.name.toLowerCase())) {
        alert("An appraisal cycle with this name already exists.");
        return;
      }
      cycles.unshift({ id: id(), ...data, status: "Open" });
      write("performance_cycles", cycles);
      modal.remove();
      render();
    });
  }

  function closePerformanceCycle() {
    const cycles = read("performance_cycles").filter(cycle => cycle.status === "Open");
    if (!cycles.length || !can(roleId, "performance", "approve")) {
      alert("There are no open appraisal cycles you can close.");
      return;
    }
    const name = window.prompt(`Enter the cycle to close:\n${cycles.map(cycle => cycle.name).join("\n")}`, cycles[0].name);
    if (!name) return;
    const cycle = cycles.find(item => item.name === name.trim());
    if (!cycle) {
      alert("Choose an exact open appraisal cycle name.");
      return;
    }
    const reviews = read("performance_reviews").filter(item => item.cycle === cycle.name);
    const employees = [...new Set(reviews.map(item => item.employee))];
    const incomplete = employees.filter(employee => {
      const employeeRows = reviews.filter(item => item.employee === employee);
      return Math.round(employeeRows.reduce((sum, item) => sum + Number(item.weight || 0), 0) * 100) / 100 !== 100 ||
        employeeRows.some(item => !Number(item.rating));
    });
    if (incomplete.length) {
      alert(`Cycle cannot close: KPI weights must total 100% and every KPI needs a rating for ${incomplete.join(", ")}.`);
      return;
    }
    cycle.status = "Closed";
    cycle.closedAt = new Date().toISOString();
    cycle.closedBy = user?.name || roleId;
    write("performance_cycles", read("performance_cycles").map(item => item.id === cycle.id ? cycle : item));
    const allReviews = read("performance_reviews").map(item =>
      item.cycle === cycle.name ? { ...item, status: "Closed", closedAt: cycle.closedAt } : item
    );
    write("performance_reviews", allReviews);
    const history = read("performance_history");
    reviews.forEach(item => history.unshift({ ...item, status: "Closed", snapshotAt: cycle.closedAt }));
    write("performance_history", history);
    render();
  }

  function openSettlementForm(recordId) {
    const record = read("petty_cash").find(item => item.id === recordId);
    if (!record || record.status !== "Disbursed") return;
    if (roleId !== "admin" && String(record.requester).toLowerCase() !== String(user?.name || "").toLowerCase()) {
      alert("Only the requester can settle this voucher.");
      return;
    }
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal"><div class="erp-modal-head"><h2>Settle petty-cash voucher</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-form><div class="erp-form-grid">
        ${renderField(["actualAmount", "Actual amount spent", "number", true], record.amount)}
        ${renderField(["settlementNote", "Settlement note", "textarea", true])}
        <label class="erp-field"><span>Receipt attachment (required)</span><input name="receipt" type="file" required accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx"></label>
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button class="erp-btn erp-btn-primary">Submit settlement</button></div></form></div>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-form]").addEventListener("submit", async event => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const actualAmount = Number(formData.get("actualAmount"));
      const receipt = formData.get("receipt");
      if (!Number.isFinite(actualAmount) || actualAmount < 0 || !(receipt instanceof File) || !receipt.size) {
        alert("Enter a valid actual amount and attach the receipt.");
        return;
      }
      try {
        const receiptId = await saveVaultAttachment(receipt, {
          name: `${record.id} settlement receipt - ${receipt.name}`,
          category: "Invoice",
          entityId: record.id,
          roleId,
          user
        });
        const journal = postPettyCash({
          voucherNo: `HR-PC-${record.id}`,
          date: record.date,
          amount: actualAmount,
          description: record.purpose,
          attachmentRef: receiptId || record.attachmentRef
        });
        const rows = read("petty_cash");
        const index = rows.findIndex(item => item.id === record.id);
        rows[index] = {
          ...rows[index],
          status: "Settled",
          actualAmount,
          settlementNote: String(formData.get("settlementNote")).trim(),
          settlementReceiptRef: receiptId,
          ledgerJournalId: journal.id,
          settledAt: new Date().toISOString()
        };
        write("petty_cash", rows);
        audit("settle", "petty_cash", rows[index], user, "Petty cash settled, receipt stored in Vault, and Finance posting created.");
        modal.remove();
        render();
      } catch (error) {
        alert(error.message || "Petty-cash settlement could not be posted.");
      }
    });
  }

  function reviewPettyCash(recordId, action) {
    if (!can(roleId, "petty-cash", "approve")) return;
    const rows = read("petty_cash");
    const record = rows.find(item => item.id === recordId);
    if (!record) return;
    if (action === "approve" && record.status === "Pending Accounts Approval" && ["accounts", "admin"].includes(roleId)) {
      record.status = "Approved";
      record.approvedBy = user?.name || roleId;
      record.approvedAt = new Date().toISOString();
      record.approvalHistory = [...(record.approvalHistory || []), { roleId, user: record.approvedBy, action: "Approved", at: record.approvedAt }];
    } else if (action === "disburse" && record.status === "Approved" && ["accounts", "admin"].includes(roleId)) {
      record.status = "Disbursed";
      record.disbursedBy = user?.name || roleId;
      record.disbursedAt = new Date().toISOString();
    } else {
      return;
    }
    write("petty_cash", rows);
    audit(action, "petty_cash", record, user, `Petty cash ${action}d.`);
    render();
  }

  function reviewMeeting(recordId, status) {
    if (!can(roleId, "meeting-rooms", "approve")) return;
    const rows = read("meeting_rooms");
    const record = rows.find(item => item.id === recordId && item.status === "Pending");
    if (!record) return;
    record.status = status;
    record.reviewedBy = user?.name || roleId;
    record.reviewedAt = new Date().toISOString();
    write("meeting_rooms", rows);
    audit(status.toLowerCase(), "meeting_rooms", record, user);
    render();
  }

  function replyToMessage(recordId) {
    const source = read("notices").find(item => item.id === recordId);
    if (!source || !can(roleId, "internal-chat", "create")) return;
    const message = window.prompt(`Reply to "${source.subject}":`);
    if (!message?.trim()) return;
    const rows = read("notices");
    const reply = {
      id: id(), type: "Department Message",
      subject: `Re: ${source.subject}`,
      department: source.department || "All departments",
      message: message.trim(),
      publishedAt: todayISO(), status: "Published",
      sender: user?.name || "", userId: user?.id || "",
      conversationId: source.conversationId || source.id,
      replyTo: source.id, createdAt: new Date().toISOString()
    };
    rows.unshift(reply);
    write("notices", rows);
    audit("reply", "notices", reply, user, `Replied in conversation ${reply.conversationId}.`);
    render();
  }

  function updateNotice(recordId, status) {
    if (!can(roleId, "internal-chat", "edit")) return;
    const rows = read("notices");
    const record = rows.find(item => item.id === recordId);
    if (!record || !["Published", "Archived"].includes(status)) return;
    record.status = status;
    record.publishedAt = status === "Published" ? todayISO() : record.publishedAt;
    record.updatedAt = new Date().toISOString();
    write("notices", rows);
    audit(status.toLowerCase(), "notices", record, user);
    render();
  }

  function reviewESSRequest(recordId) {
    if (!["admin", "hr"].includes(roleId)) return;
    const records = read("ess_requests");
    const record = records.find(item => item.id === recordId);
    if (!record || !["Submitted", "In Review"].includes(record.status)) return;
    record.status = "Completed";
    record.processedBy = user?.name || roleId;
    record.processedAt = new Date().toISOString();
    write("ess_requests", records);
    audit("complete", "ess_requests", record, user, `${record.requestType} self-service request completed.`);
    render();
  }

  function exportCSV() {
    if (!can(roleId, activeArea, "export")) return;
    const rows = visibleRows();
    if (!rows.length) {
      alert("There are no records to export.");
      return;
    }
    const keys = Object.keys(rows[0]);
    const csv = [keys.map(csvEscape).join(","), ...rows.map(record =>
      keys.map(key => csvEscape(typeof record[key] === "object" ? JSON.stringify(record[key]) : record[key])).join(",")
    )].join("\r\n");
    downloadFile(`hrms-${activeArea}.csv`, csv, "text/csv");
  }

  async function handleAction(action, recordId) {
    if (action === "add") return openForm();
    if (action === "edit") return openForm(all().find(record => record.id === recordId));
    if (action === "view-profile") {
      window.location.href = `./employee-details.html?id=${encodeURIComponent(recordId)}`;
      return;
    }
    if (action === "bulk-import") return openBulkImportModal();
    if (action === "export") return exportCSV();
    if (action === "clock-in") return saveClockEvent("in");
    if (action === "clock-out") return saveClockEvent("out");
    if (action === "geo-clock-in") return geoClockIn();
    if (action === "roster") return openRosterForm();
    if (action === "attendance-rules") return openAttendanceRules();
    if (action === "device-import") {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".csv,text/csv";
      input.onchange = () => importAttendance(input.files?.[0]).catch(error => alert(error.message || "Attendance import failed."));
      input.click();
      return;
    }
    if (action === "run-payroll") return runPayroll(root.querySelector("[data-run-month]")?.value);
    if (action === "bank-advice") return exportBankAdvice(root.querySelector("[data-run-month]")?.value || currentMonth());
    if (action === "payslip" || action === "self-payslip") {
      const record = read("payroll").find(item => item.id === recordId);
      return downloadPayslip(record);
    }
    if (action === "leave-policy") return openLeavePolicyForm();
    if (action === "leave-approve") return approveLeave(recordId, "Approved");
    if (action === "leave-reject") return approveLeave(recordId, "Rejected");
    if (action === "payroll-approve") return approvePayroll(recordId);
    if (action === "add-job") return openJobForm();
    if (action === "add-interview") return openInterviewModal();
    if (action === "add-offer") return openOfferModal();
    if (action === "candidate-next") return candidateStage(recordId);
    if (action === "offer-approve") return updateCandidateOffer(recordId, "approve");
    if (action === "offer-send") return updateCandidateOffer(recordId, "send");
    if (action === "offer-accept") return updateCandidateOffer(recordId, "accept");
    if (action === "candidate-join") return markCandidateJoined(recordId);
    if (action === "candidate-onboard") return markCandidateJoined(recordId, { skipDateCheck: true });
    if (action === "onboarding-next") return completeOnboardingTask(recordId);
    if (action === "onboarding-start") return startOnboarding(recordId);
    if (action === "performance-review") return reviewPerformance(recordId);
    if (action === "add-cycle") return openCycleForm();
    if (action === "close-cycle") return closePerformanceCycle();
    if (action === "cash-approve") return reviewPettyCash(recordId, "approve");
    if (action === "cash-disburse") return reviewPettyCash(recordId, "disburse");
    if (action === "cash-settle") return openSettlementForm(recordId);
    if (action === "meeting-approve") return reviewMeeting(recordId, "Approved");
    if (action === "meeting-reject") return reviewMeeting(recordId, "Rejected");
    if (action === "chat-reply") return replyToMessage(recordId);
    if (action === "notice-publish") return updateNotice(recordId, "Published");
    if (action === "notice-archive") return updateNotice(recordId, "Archived");
    if (action === "ess-review") return reviewESSRequest(recordId);
    if (action === "vault") {
      if (can(roleId, "documents", "view")) window.location.href = routeUrl("documents");
      else alert("Document Vault access is required to view employee documents.");
    }
  }

  render();
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}

function chartBars(title, rows) {
  const maximum = Math.max(1, ...rows.map(row => Number(row.value) || 0));
  return `<div class="erp-card hrms-chart-card"><div class="erp-card-header"><div><h2>${esc(title)}</h2></div></div>
    ${rows.length ? rows.map(row => `<div class="hrms-chart-row"><span>${esc(row.label)}</span><div class="hrms-chart-track"><i style="width:${Math.max(0, Math.min(100, Number(row.value) / maximum * 100))}%"></i></div><strong>${esc(row.display ?? row.value)}</strong></div>`).join("") : "<p>No source data available.</p>"}
  </div>`;
}

export function initHRAnalyticsModule(root, roleId = "hr", user = {}) {
  seedDemoData();
  const canViewAnalytics = can(roleId, "hrms-overview", "view");
  const permitted = {
    employees: canViewAnalytics ? read("employees") : null,
    attendance: canViewAnalytics ? read("attendance") : null,
    payroll: canViewAnalytics ? read("payroll") : null,
    performance: canViewAnalytics ? read("performance_reviews") : null
  };
  const widgets = [];
  if (permitted.employees) {
    const counts = {};
    permitted.employees.filter(item => item.status !== "Resigned").forEach(item => {
      counts[item.department || "Unassigned"] = (counts[item.department || "Unassigned"] || 0) + 1;
    });
    widgets.push(`<div class="erp-stat-grid"><article class="erp-stat-card"><span>Headcount</span><strong>${permitted.employees.filter(item => item.status !== "Resigned").length}</strong></article><article class="erp-stat-card"><span>Departments</span><strong>${Object.keys(counts).length}</strong></article><article class="erp-stat-card"><span>On leave</span><strong>${permitted.employees.filter(item => item.status === "On Leave").length}</strong></article></div>`);
    widgets.push(chartBars("Headcount by department", Object.entries(counts).map(([label, value]) => ({ label, value }))));
  }
  if (permitted.attendance) {
    const monthly = {};
    permitted.attendance.forEach(item => {
      const month = String(item.date || "").slice(0, 7);
      if (month) monthly[month] = (monthly[month] || 0) + (item.status === "Absent" ? 0 : 1);
    });
    widgets.push(chartBars("Attendance trend", Object.entries(monthly).sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([label, value]) => ({ label, value }))));
  }
  if (permitted.payroll) {
    const monthly = {};
    permitted.payroll.filter(item => ["Approved", "Paid"].includes(item.status)).forEach(item => {
      monthly[item.month] = (monthly[item.month] || 0) + Number(item.net || 0);
    });
    widgets.push(chartBars("Approved payroll summary", Object.entries(monthly).sort(([a], [b]) => a.localeCompare(b)).slice(-6).map(([label, value]) => ({ label, value: Math.round(value), display: money(value) }))));
  }
  if (permitted.performance) {
    const statuses = {};
    permitted.performance.forEach(item => { statuses[item.status || "Draft"] = (statuses[item.status || "Draft"] || 0) + 1; });
    widgets.push(chartBars("KPI review status", Object.entries(statuses).map(([label, value]) => ({ label, value }))));
    const rated = permitted.performance.filter(item => Number(item.rating) > 0);
    const weighted = rated.reduce((sum, item) => sum + Number(item.rating) * Number(item.weight || 0), 0);
    const weight = rated.reduce((sum, item) => sum + Number(item.weight || 0), 0);
    widgets.unshift(`<div class="erp-stat-grid"><article class="erp-stat-card"><span>Reviews</span><strong>${permitted.performance.length}</strong></article><article class="erp-stat-card"><span>Weighted KPI rating</span><strong>${weight ? (weighted / weight).toFixed(2) : "—"} / 5</strong></article><article class="erp-stat-card"><span>Open reviews</span><strong>${permitted.performance.filter(item => !["Reviewed", "Closed"].includes(item.status)).length}</strong></article></div>`);
  }
  root.innerHTML = `<section class="erp-module">
    <div class="erp-module-heading"><div><span class="erp-section-eyebrow">PEOPLE & OPERATIONS</span><h1>HR Analytics</h1><p>Live summaries from permitted Employee, Attendance, Payroll and Performance records.</p></div>
      ${can(roleId, "hrms-overview", "export") ? '<div class="erp-module-actions"><button class="erp-btn erp-btn-secondary" data-export-hr-analytics>Export summary</button></div>' : ""}
    </div>
    ${widgets.join("") || '<div class="erp-card"><p>No HR datasets are available to your permissions.</p></div>'}
  </section>`;
  root.querySelector("[data-export-hr-analytics]")?.addEventListener("click", () => {
    const employeeRows = permitted.employees || [];
    const attendanceRows = permitted.attendance || [];
    const payrollRows = permitted.payroll || [];
    const performanceRows = permitted.performance || [];
    const byDepartment = {};
    employeeRows.filter(item => item.status !== "Resigned").forEach(item => {
      byDepartment[item.department || "Unassigned"] = (byDepartment[item.department || "Unassigned"] || 0) + 1;
    });
    const summary = {
      headcount: employeeRows.filter(item => item.status !== "Resigned").length,
      headcountByDepartment: byDepartment,
      attendanceRecords: attendanceRows.length,
      payroll: payrollRows.filter(item => ["Approved", "Paid"].includes(item.status)).reduce((totals, item) => {
        totals[item.month] = (totals[item.month] || 0) + Number(item.net || 0);
        return totals;
      }, {}),
      performanceReviewStatuses: performanceRows.reduce((totals, item) => {
        totals[item.status || "Draft"] = (totals[item.status || "Draft"] || 0) + 1;
        return totals;
      }, {})
    };
    downloadFile("hr-analytics-summary.json", JSON.stringify({ generatedAt: new Date().toISOString(), generatedBy: user?.name, summary }, null, 2), "application/json");
  });
  return { destroy() { root.innerHTML = ""; } };
}

export const initEmployeesModule = (root, role, user) => initHRMSModule(root, role, user, "employees");
export const initAttendanceModule = (root, role, user) => initHRMSModule(root, role, user, "attendance");
export const initLeaveModule = (root, role, user) => initHRMSModule(root, role, user, "leave");
export const initPayrollModule = (root, role, user) => initHRMSModule(root, role, user, "payroll");
export const initRecruitmentModule = (root, role, user) => initHRMSModule(root, role, user, "recruitment");
export const initOnboardingModule = (root, role, user) => initHRMSModule(root, role, user, "onboarding");
export const initPerformanceModule = (root, role, user) => initHRMSModule(root, role, user, "performance");
export function initEmployeeSelfServiceModule(root, roleId = "hr", user = {}) {
  seedDemoData();
  const canView = can(roleId, "employee-self-service", "view");
  const canCreate = can(roleId, "employee-self-service", "create");
  if (!canView) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Employee Self Service.</p></div></section>`;
    return;
  }

  const isPrivilegedHR = ["admin", "hr"].includes(roleId);
  const employeesList = read("employees");
  const matchedOwn = employeeForUser(user);
  let selectedEmpKey = matchedOwn?.employeeCode || (isPrivilegedHR ? employeesList[0]?.employeeCode : "") || "";
  let activeTab = "overview"; // "overview" | "leave" | "attendance" | "payslips" | "profile"
  let leaveStatusFilter = "All";
  let leaveQuery = "";
  let attMonthFilter = "";
  let modal = null;

  function activeEmployee() {
    const list = read("employees");
    if (!isPrivilegedHR) {
      return employeeForUser(user) || {
        id: user?.id || "ESS-USER",
        employeeCode: "ESS-SELF",
        name: user?.name || "Employee",
        email: user?.email || "",
        phone: user?.phone || "",
        department: user?.department || "General",
        designation: permissions.getRoleLabel?.(roleId) || roleId,
        contractType: "Permanent",
        status: "Active",
        salary: 0,
        allowances: 0,
        standardDeductions: 0,
        _virtualOnly: true
      };
    }
    return list.find(e => e.employeeCode === selectedEmpKey || e.id === selectedEmpKey) || list[0] || null;
  }

  function formatPayslipHTML(record, employee) {
    return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Payslip ${esc(record.month)}</title>
      <body style="font:14px Arial,sans-serif;max-width:740px;margin:36px auto;color:#222;border:1px solid #ddd;padding:28px">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #e04b2b;padding-bottom:16px;margin-bottom:18px">
          <div><h1 style="margin:0;font-size:22px;color:#e04b2b">EstatePro ERP</h1><p style="margin:4px 0 0;color:#666">Official Salary Payslip</p></div>
          <div style="text-align:right"><strong>${esc(record.month)}</strong><div style="font-size:12px;color:#666">Status: ${esc(record.status)}</div></div>
        </div>
        <p><strong>Employee:</strong> ${esc(record.employee)} (${esc(record.employeeCode || employee?.employeeCode || "—")})<br>
        <strong>Department / Designation:</strong> ${esc(employee?.department || "—")} · ${esc(employee?.designation || "—")}<br>
        <strong>Bank Account:</strong> ${esc(employee?.bankAccount || "On file")}</p>
        <table style="width:100%;border-collapse:collapse;margin-top:14px"><tbody>
          ${[
            ["Basic Salary", record.basic],
            ["Allowances", record.allowances || 0],
            ["Overtime Pay", record.overtimePay || 0],
            ["Deductions", -Number(record.deductions || 0)]
          ].map(([lbl, amt]) => `<tr><td style="padding:10px;border-bottom:1px solid #eee">${lbl}</td><td style="padding:10px;border-bottom:1px solid #eee;text-align:right">${money(amt)}</td></tr>`).join("")}
          <tr><th style="padding:12px 10px;text-align:left;background:#f8f8f8">Net Payable</th><th style="padding:12px 10px;text-align:right;background:#f8f8f8">${money(record.net)}</th></tr>
        </tbody></table>
        <p style="margin-top:22px;font-size:11px;color:#777">Generated from EstatePro Employee Self Service on ${new Date().toLocaleDateString()}.</p>
      </body></html>`;
  }

  function openLeaveApplyModal(emp) {
    if (!canCreate) return;
    const policies = read("leave_policies");
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Apply for Leave — ${esc(emp.name)}</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-ess-leave-form><div class="erp-form-grid">
        <label class="erp-field"><span>Leave Type *</span><select name="leaveType" required>
          ${(policies.length ? policies : DEFAULT_LEAVE_POLICIES).map(p => `<option value="${esc(p.leaveType)}">${esc(p.leaveType)} (Remaining: ${leaveBalance(emp.name, p.leaveType)} / ${p.annualDays})</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Calculated Days</span><input type="text" readonly data-calc-days value="1 day(s)"></label>
        <label class="erp-field"><span>From Date *</span><input type="date" name="from" required value="${todayISO()}"></label>
        <label class="erp-field"><span>To Date *</span><input type="date" name="to" required value="${todayISO()}"></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Reason / Handover Details *</span><textarea name="reason" required placeholder="Explain leave reason and backup colleague..."></textarea></label>
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Submit Leave Request</button></div></form>
    </section>`;
    root.appendChild(modal);

    const form = modal.querySelector("[data-ess-leave-form]");
    const syncDays = () => {
      const f = form.querySelector('[name="from"]').value;
      const t = form.querySelector('[name="to"]').value;
      const d = inclusiveDays(f, t);
      form.querySelector("[data-calc-days]").value = d ? `${d} day(s)` : "Invalid range";
    };
    form.querySelector('[name="from"]').addEventListener("change", syncDays);
    form.querySelector('[name="to"]').addEventListener("change", syncDays);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));

    form.addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(form));
      const days = inclusiveDays(fd.from, fd.to);
      if (!days) { alert("Select a valid date range."); return; }
      const policy = read("leave_policies").find(p => p.leaveType === fd.leaveType);
      if (policy?.maxConsecutiveDays && days > Number(policy.maxConsecutiveDays)) {
        alert(`${fd.leaveType} leave is limited to ${policy.maxConsecutiveDays} consecutive days by policy.`);
        return;
      }
      if (fd.leaveType !== "Unpaid" && days > leaveBalance(emp.name, fd.leaveType)) {
        alert(`Insufficient balance: only ${leaveBalance(emp.name, fd.leaveType)} ${fd.leaveType} day(s) remaining.`);
        return;
      }

      const timestamp = new Date().toISOString();
      const essRows = read("ess_requests");
      const essEntry = {
        id: id(),
        employee: emp.name,
        employeeCode: emp.employeeCode || "",
        userId: user?.id || "",
        requestType: "Leave",
        details: `${fd.leaveType} leave (${fd.from} to ${fd.to}, ${days} days): ${fd.reason}`,
        status: "Submitted",
        createdAt: timestamp
      };
      essRows.unshift(essEntry);
      write("ess_requests", essRows);

      try {
        const workflow = assignedLeaveWorkflow();
        const leaveRows = read("leave_requests");
        const leaveRecord = {
          id: id(),
          employee: emp.name,
          leaveType: fd.leaveType,
          from: fd.from,
          to: fd.to,
          days,
          reason: fd.reason,
          status: "Pending Approval",
          workflowId: workflow.id,
          approvalLevel: 0,
          approvalHistory: [],
          sourceRequestId: essEntry.id,
          createdAt: timestamp
        };
        leaveRows.unshift(leaveRecord);
        write("leave_requests", leaveRows);
        notify({
          title: "Employee leave request submitted",
          message: `${emp.name} requested ${days} day(s) of ${fd.leaveType} leave (${formatDate(fd.from)} – ${formatDate(fd.to)}).`,
          role: workflow.levels?.[0]?.roleId || "hr",
          module: "leave",
          category: "approval"
        });
        audit("create", "leave_requests", leaveRecord, user, `ESS Leave request (${fd.leaveType}, ${days}d) submitted.`);
      } catch (err) {
        alert(err.message || "Could not submit leave request to approval workflow.");
        return;
      }
      modal.remove();
      activeTab = "leave";
      render();
    });
  }

  function openProfileUpdateModal(emp) {
    if (!canCreate) return;
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:640px">
      <div class="erp-modal-head"><h2>Update Personal Profile — ${esc(emp.name)}</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-ess-profile-form><div class="erp-form-grid">
        <label class="erp-field"><span>Phone *</span><input name="phone" required value="${esc(emp.phone || "")}"></label>
        <label class="erp-field"><span>Personal Email</span><input type="email" name="personalEmail" value="${esc(emp.personalEmail || emp.email || "")}"></label>
        <label class="erp-field"><span>Marital Status</span><select name="maritalStatus">${["", "Single", "Married", "Other"].map(m => `<option value="${m}" ${emp.maritalStatus === m ? "selected" : ""}>${m || "Select"}</option>`).join("")}</select></label>
        <label class="erp-field"><span>Blood Group</span><select name="bloodGroup">${["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map(b => `<option value="${b}" ${emp.bloodGroup === b ? "selected" : ""}>${b || "Select"}</option>`).join("")}</select></label>
        <label class="erp-field"><span>Emergency Contact Name</span><input name="emergencyContactName" value="${esc(emp.emergencyContactName || "")}"></label>
        <label class="erp-field"><span>Emergency Contact Phone</span><input name="emergencyContactPhone" value="${esc(emp.emergencyContactPhone || "")}"></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Present Address</span><textarea name="address" rows="2">${esc(emp.address || "")}</textarea></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Optional Request Note for HR (if role/bank/name needs HR edit)</span><textarea name="hrNote" rows="2" placeholder="Leave blank if updating personal contact fields only..."></textarea></label>
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Save Profile Update</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));

    modal.querySelector("[data-ess-profile-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      const allEmployees = read("employees");
      const target = allEmployees.find(e =>
        (emp.id && e.id === emp.id) ||
        (emp.employeeCode && e.employeeCode === emp.employeeCode) ||
        e.name === emp.name
      );
      if (target) {
        target.phone = fd.phone;
        target.personalEmail = fd.personalEmail;
        target.maritalStatus = fd.maritalStatus;
        target.bloodGroup = fd.bloodGroup;
        target.emergencyContactName = fd.emergencyContactName;
        target.emergencyContactPhone = fd.emergencyContactPhone;
        target.address = fd.address;
        target.updatedAt = new Date().toISOString();
        write("employees", allEmployees);
        audit("update", "employees", target, user, `Employee updated personal profile fields via ESS.`);
      }

      const essRows = read("ess_requests");
      essRows.unshift({
        id: id(),
        employee: emp.name,
        employeeCode: emp.employeeCode || "",
        userId: user?.id || "",
        requestType: "Profile Update",
        details: fd.hrNote
          ? `Personal info updated (${fd.phone}). HR note: ${fd.hrNote}`
          : `Updated phone (${fd.phone}), personal email, emergency contact & address.`,
        status: fd.hrNote ? "Submitted" : "Completed",
        createdAt: new Date().toISOString()
      });
      write("ess_requests", essRows);
      notify({
        title: "Employee profile updated via ESS",
        message: `${emp.name} updated their personal contact details${fd.hrNote ? ` (Note: ${fd.hrNote})` : ""}.`,
        role: "hr",
        module: "employee-self-service",
        category: "task"
      });
      modal.remove();
      activeTab = "profile";
      render();
    });
  }

  function openOtherRequestModal(emp) {
    if (!canCreate) return;
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Submit HR / Attendance Request</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-ess-other-form><div class="erp-form-grid">
        <label class="erp-field"><span>Request Type *</span><select name="requestType" required>
          <option value="Attendance Correction">Attendance Correction</option>
          <option value="Payslip Copy">Payslip Copy</option>
          <option value="Document">Document / NOC Letter</option>
          <option value="Profile Update">Official Profile / Bank Change</option>
        </select></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Request Details *</span><textarea name="details" required rows="3" placeholder="Provide date, reason, or required HR support..."></textarea></label>
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Submit Request</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-ess-other-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      const essRows = read("ess_requests");
      const rec = {
        id: id(),
        employee: emp.name,
        employeeCode: emp.employeeCode || "",
        userId: user?.id || "",
        requestType: fd.requestType,
        details: fd.details,
        status: "Submitted",
        createdAt: new Date().toISOString()
      };
      essRows.unshift(rec);
      write("ess_requests", essRows);
      notify({
        title: "Employee self-service request",
        message: `${emp.name} submitted a ${fd.requestType} request.`,
        role: "hr",
        module: "employee-self-service",
        category: "task"
      });
      audit("create", "ess_requests", rec, user);
      modal.remove();
      render();
    });
  }

  function handleClockAction(emp, type, coords = null) {
    const date = todayISO();
    const rows = read("attendance");
    let rec = rows.find(a => a.employee === emp.name && a.date === date);
    if (!rec) {
      rec = { id: id(), employee: emp.name, date, shift: "General", status: "In Progress", source: "Self Service" };
      rows.unshift(rec);
    }
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    if (type === "in") {
      if (rec.checkIn) { alert("Clock-in is already recorded for today."); return; }
      rec.checkIn = time;
    } else {
      if (!rec.checkIn) { alert("Clock in before clocking out."); return; }
      if (rec.checkOut) { alert("Clock-out is already recorded for today."); return; }
      rec.checkOut = time;
    }
    if (coords) rec.location = `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
    rec = calculateAttendance(rec);
    const idx = rows.findIndex(r => r.id === rec.id);
    rows[idx] = rec;
    write("attendance", rows);
    audit(type === "in" ? "clock_in" : "clock_out", "attendance", rec, user, `ESS clock-${type} by ${emp.name}.`);
    render();
  }

  function previewPayslipModal(payslip, emp) {
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:600px">
      <div class="erp-modal-head"><h2>Payslip Preview — ${esc(payslip.month)}</h2><button type="button" data-close aria-label="Close">×</button></div>
      <div class="hrms-profile-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:14px">
        <div class="hrms-profile-item"><span>Employee</span><strong>${esc(emp.name)} (${esc(emp.employeeCode || "—")})</strong></div>
        <div class="hrms-profile-item"><span>Status</span><strong><span class="erp-status">${esc(payslip.status)}</span></strong></div>
        <div class="hrms-profile-item"><span>Basic Salary</span><strong>${money(payslip.basic)}</strong></div>
        <div class="hrms-profile-item"><span>Allowances &amp; OT</span><strong>${money(Number(payslip.allowances || 0) + Number(payslip.overtimePay || 0))}</strong></div>
        <div class="hrms-profile-item"><span>Deductions</span><strong>-${money(payslip.deductions || 0)}</strong></div>
        <div class="hrms-profile-item"><span>Net Payable</span><strong>${money(payslip.net)}</strong></div>
      </div>
      <div class="erp-modal-actions">
        <button type="button" class="erp-btn erp-btn-secondary" data-close>Close</button>
        <button type="button" class="erp-btn erp-btn-primary" data-dl-preview>Download HTML Statement</button>
      </div>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-dl-preview]")?.addEventListener("click", () => {
      downloadFile(`payslip-${emp.employeeCode || "emp"}-${payslip.month}.html`, formatPayslipHTML(payslip, emp), "text/html");
    });
  }

  function render() {
    const emp = activeEmployee();
    if (!emp) {
      root.innerHTML = `<section class="erp-module"><div class="erp-card"><div class="erp-empty">No employees found in Employee Master.</div></div></section>`;
      return;
    }

    const allEmployees = read("employees");
    const policies = read("leave_policies").length ? read("leave_policies") : DEFAULT_LEAVE_POLICIES;
    const myLeaves = read("leave_requests").filter(l => l.employee === emp.name).sort((a, b) => String(b.from || "").localeCompare(String(a.from || "")));
    const myAttendance = read("attendance").filter(a => a.employee === emp.name).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const myPayslips = read("payroll").filter(p => p.employee === emp.name && ["Approved", "Paid"].includes(p.status)).sort((a, b) => String(b.month || "").localeCompare(String(a.month || "")));
    const myRequests = read("ess_requests").filter(r => r.employee === emp.name || (emp.employeeCode && r.employeeCode === emp.employeeCode));
    const docs = readRawVaultDocsForEmployee(emp);

    const annualRem = leaveBalance(emp.name, "Annual");
    const thisMonth = currentMonth();
    const presentCount = myAttendance.filter(a => String(a.date || "").startsWith(thisMonth) && ["Present", "Late", "Overtime"].includes(a.status)).length;
    const pendingLeaves = myLeaves.filter(l => /pending|draft/i.test(l.status || "")).length;
    const latestSlip = myPayslips[0] || null;
    const empInitials = String(emp.name || "E").split(/\s+/).filter(Boolean).map(p => p[0]).join("").slice(0, 2).toUpperCase();

    let tabBody = "";
    if (activeTab === "overview") {
      tabBody = `
        <div class="erp-stat-grid">
          <article class="erp-stat-card"><span>Annual Leave Balance</span><strong>${annualRem} day(s)</strong></article>
          <article class="erp-stat-card"><span>Present This Month</span><strong>${presentCount} day(s)</strong></article>
          <article class="erp-stat-card"><span>Pending Leave Requests</span><strong>${pendingLeaves}</strong></article>
          <article class="erp-stat-card"><span>Latest Net Salary</span><strong>${latestSlip ? money(latestSlip.net) : "—"}</strong>${latestSlip ? `<small>${esc(latestSlip.month)} · <button type="button" class="erp-btn erp-btn-small" data-dl-slip="${esc(latestSlip.id)}">Download Payslip</button></small>` : "<small>No approved payslip yet</small>"}</article>
        </div>
        <div class="hrms-ess-quick-grid">
          <button type="button" class="hrms-ess-quick-card" data-jump-tab="leave"><strong>Leave Requests</strong><small>Check balances &amp; apply for leave</small></button>
          <button type="button" class="hrms-ess-quick-card" data-jump-tab="attendance"><strong>My Attendance</strong><small>View your own check-in &amp; work hours</small></button>
          <button type="button" class="hrms-ess-quick-card" data-jump-tab="payslips"><strong>Payslip Download</strong><small>Preview &amp; download salary statements</small></button>
          <button type="button" class="hrms-ess-quick-card" data-jump-tab="profile"><strong>Update My Profile</strong><small>Edit personal info or request HR changes</small></button>
        </div>
        <div class="erp-card">
          <div class="erp-card-header">
            <div><h2>Recent Self-Service &amp; Leave Activity</h2><p>Your submitted leave, attendance and profile update requests.</p></div>
            ${canCreate ? '<button type="button" class="erp-btn erp-btn-secondary" data-ess-other>+ Submit HR Request</button>' : ""}
          </div>
          <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Type</th><th>Details</th><th>Submitted</th><th>Status</th>${isPrivilegedHR ? "<th>HR Action</th>" : ""}</tr></thead><tbody>
            ${myRequests.length ? myRequests.slice(0, 8).map(r => `<tr>
              <td><strong>${esc(r.requestType)}</strong></td>
              <td>${esc(r.details)}</td>
              <td>${formatDate(String(r.createdAt || "").slice(0, 10))}</td>
              <td><span class="erp-status">${esc(r.status)}</span></td>
              ${isPrivilegedHR ? `<td>${["Submitted", "In Review"].includes(r.status) ? `<button type="button" class="erp-btn erp-btn-small" data-complete-ess="${esc(r.id)}">Complete</button>` : "—"}</td>` : ""}
            </tr>`).join("") : `<tr><td colspan="${isPrivilegedHR ? 5 : 4}" class="erp-empty">No self-service requests recorded yet.</td></tr>`}
          </tbody></table></div>
        </div>`;
    } else if (activeTab === "leave") {
      const filteredLeaves = myLeaves.filter(l =>
        (leaveStatusFilter === "All" || l.status === leaveStatusFilter) &&
        `${l.leaveType} ${l.reason} ${l.status}`.toLowerCase().includes(leaveQuery.toLowerCase())
      );
      tabBody = `
        <div class="hrms-balance-grid">
          ${policies.map(p => {
            const rem = leaveBalance(emp.name, p.leaveType);
            const used = leaveUsed(emp.name, p.leaveType);
            return `<div class="hrms-balance-card">
              <span>${esc(p.leaveType)} Leave</span>
              <strong>${rem} / ${Number(p.annualDays) || 0}</strong>
              <small>Used this year: ${used} day(s)</small>
            </div>`;
          }).join("")}
        </div>
        <div class="erp-card">
          <div class="erp-card-header">
            <div><h2>My Leave History</h2><p>Track all submitted leave applications and approval status.</p></div>
            <div class="hrms-filter-bar">
              ${canCreate ? '<button type="button" class="erp-btn erp-btn-primary" data-apply-leave>+ Apply for Leave</button>' : ""}
              <select class="hrms-filter-select" data-ess-lstatus>
                ${["All", "Pending Approval", "Approved", "Rejected"].map(s => `<option value="${s}" ${leaveStatusFilter === s ? "selected" : ""}>${s}</option>`).join("")}
              </select>
              <input class="erp-search" data-ess-lquery placeholder="Search leave..." value="${esc(leaveQuery)}">
            </div>
          </div>
          <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Leave Type</th><th>From</th><th>To</th><th>Days</th><th>Reason</th><th>Status</th></tr></thead><tbody>
            ${filteredLeaves.length ? filteredLeaves.map(l => `<tr>
              <td><strong>${esc(l.leaveType)}</strong></td>
              <td>${formatDate(l.from)}</td>
              <td>${formatDate(l.to)}</td>
              <td>${esc(l.days)}</td>
              <td>${esc(l.reason)}</td>
              <td><span class="erp-status">${esc(l.status)}</span></td>
            </tr>`).join("") : '<tr><td colspan="6" class="erp-empty">No leave requests found.</td></tr>'}
          </tbody></table></div>
        </div>`;
    } else if (activeTab === "attendance") {
      const filteredAtt = myAttendance.filter(a => !attMonthFilter || String(a.date || "").startsWith(attMonthFilter));
      const totalHours = filteredAtt.reduce((sum, a) => sum + Number(a.hours || 0), 0);
      tabBody = `
        <div class="erp-stat-grid">
          <article class="erp-stat-card"><span>Total Records</span><strong>${filteredAtt.length}</strong></article>
          <article class="erp-stat-card"><span>Present / Overtime</span><strong>${filteredAtt.filter(a => ["Present", "Overtime"].includes(a.status)).length}</strong></article>
          <article class="erp-stat-card"><span>Late Arrivals</span><strong>${filteredAtt.filter(a => a.status === "Late").length}</strong></article>
          <article class="erp-stat-card"><span>Total Hours Logged</span><strong>${totalHours.toFixed(1)} hrs</strong></article>
        </div>
        <div class="erp-card">
          <div class="erp-card-header">
            <div><h2>My Attendance Register</h2><p>Showing personal attendance logs for ${esc(emp.name)} only.</p></div>
            <div class="hrms-filter-bar">
              ${canCreate ? '<button type="button" class="erp-btn erp-btn-secondary" data-ess-clock="in">Clock in</button><button type="button" class="erp-btn erp-btn-secondary" data-ess-geoclock>Geo clock in</button><button type="button" class="erp-btn erp-btn-secondary" data-ess-clock="out">Clock out</button>' : ""}
              <input type="month" class="hrms-filter-select" data-att-month value="${esc(attMonthFilter)}">
            </div>
          </div>
          <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Date</th><th>Shift</th><th>Check-in</th><th>Check-out</th><th>Worked Hours</th><th>Source</th><th>Status</th></tr></thead><tbody>
            ${filteredAtt.length ? filteredAtt.map(a => `<tr>
              <td><strong>${formatDate(a.date)}</strong></td>
              <td>${esc(a.shift || "General")}</td>
              <td>${esc(a.checkIn || "—")}</td>
              <td>${esc(a.checkOut || "—")}</td>
              <td>${Number(a.hours || 0).toFixed(2)}</td>
              <td>${esc(a.source || "Recorded")}</td>
              <td><span class="erp-status">${esc(a.status)}</span></td>
            </tr>`).join("") : '<tr><td colspan="7" class="erp-empty">No attendance entries found for this period.</td></tr>'}
          </tbody></table></div>
        </div>`;
    } else if (activeTab === "payslips") {
      tabBody = `<div class="erp-card">
        <div class="erp-card-header"><div><h2>My Payslips</h2><p>Approved and paid monthly salary statements for ${esc(emp.name)}.</p></div></div>
        <div class="hrms-payslip-list">
          ${myPayslips.length ? myPayslips.map(p => `
            <div class="hrms-payslip-card">
              <div>
                <h4>Salary Statement — ${esc(p.month)}</h4>
                <small>Basic: ${money(p.basic)} · Allowances: ${money(p.allowances || 0)} · Deductions: -${money(p.deductions || 0)} · Status: ${esc(p.status)}</small>
              </div>
              <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
                <span class="hrms-payslip-net">${money(p.net)}</span>
                <button type="button" class="erp-btn erp-btn-secondary" data-preview-slip="${esc(p.id)}">Preview</button>
                <button type="button" class="erp-btn erp-btn-primary" data-dl-slip="${esc(p.id)}">Download Payslip</button>
              </div>
            </div>
          `).join("") : '<div class="erp-empty">No approved payslips are available yet. Payslips appear once Payroll is approved or paid.</div>'}
        </div>
      </div>`;
    } else if (activeTab === "profile") {
      const netSalary = Math.max(0, Number(emp.salary || 0) + Number(emp.allowances || 0) - Number(emp.standardDeductions || 0));
      tabBody = `<div class="erp-card hrms-workspace-card">
          <div class="erp-card-header">
            <div><h2>Personal Contact Details</h2><p>You can update your contact numbers, personal email, address and emergency contact directly.</p></div>
            <div class="hrms-filter-bar">
              ${canCreate ? '<button type="button" class="erp-btn erp-btn-primary" data-update-profile>Edit Personal Info</button>' : ""}
              ${canCreate ? '<button type="button" class="erp-btn erp-btn-secondary" data-ess-other>Request HR Change</button>' : ""}
            </div>
          </div>
          <div class="hrms-profile-grid">
            <div class="hrms-profile-item"><span>Full Name</span><strong>${esc(emp.name)}</strong></div>
            <div class="hrms-profile-item"><span>Work Email</span><strong>${esc(emp.email || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Personal Email</span><strong>${esc(emp.personalEmail || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Phone</span><strong>${esc(emp.phone || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Marital Status</span><strong>${esc(emp.maritalStatus || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Blood Group</span><strong>${esc(emp.bloodGroup || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Emergency Contact</span><strong>${esc(emp.emergencyContactName || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Emergency Phone</span><strong>${esc(emp.emergencyContactPhone || "—")}</strong></div>
            <div class="hrms-profile-item hrms-profile-item-wide"><span>Present Address</span><strong>${esc(emp.address || "—")}</strong></div>
          </div>
        </div>
        <div class="erp-card hrms-workspace-card">
          <div class="erp-card-header"><div><h2>Employment &amp; Compensation (Read-Only)</h2><p>Managed by HR in Employee Master.</p></div></div>
          <div class="hrms-profile-grid">
            <div class="hrms-profile-item"><span>Employee ID</span><strong>${esc(emp.employeeCode || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Department</span><strong>${esc(emp.department || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Designation</span><strong>${esc(emp.designation || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Contract Type</span><strong>${esc(emp.contractType || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Reporting Manager</span><strong>${esc(emp.reportingManager || "—")}</strong></div>
            <div class="hrms-profile-item"><span>Estimated Net Pay</span><strong>${money(netSalary)}</strong></div>
          </div>
        </div>
        <div class="erp-card">
          <div class="erp-card-header"><div><h2>My Filed Documents (${docs.length})</h2><p>Documents uploaded to Document Vault for your employee profile.</p></div></div>
          <div class="hrms-doc-list">
            ${docs.length ? docs.map(d => `<div class="hrms-doc-row"><div class="hrms-doc-meta"><strong>${esc(d.name)}</strong><small>${esc(d.category || "Document")} · ${esc(d.fileName || "")}</small></div></div>`).join("") : '<div class="erp-empty">No documents uploaded for your profile yet.</div>'}
          </div>
        </div>`;
    }

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">PEOPLE &amp; WORKPLACE</span>
          <h1>Employee Self Service</h1>
          <p>Apply for leave, view your own attendance, download payslips and update your profile.</p>
        </div>
        <div class="erp-module-actions">
          ${isPrivilegedHR ? `<select class="hrms-filter-select" data-switch-emp aria-label="View as employee">${allEmployees.map(e => `<option value="${esc(e.employeeCode)}" ${emp.employeeCode === e.employeeCode ? "selected" : ""}>${esc(e.name)} (${esc(e.employeeCode)})</option>`).join("")}</select>` : ""}
          ${canCreate ? '<button type="button" class="erp-btn erp-btn-primary" data-apply-leave>+ Apply for Leave</button>' : ""}
          ${canCreate ? '<button type="button" class="erp-btn erp-btn-secondary" data-update-profile>Update Profile</button>' : ""}
        </div>
      </div>

      <div class="hrms-ess-hero">
        <div class="hrms-ess-identity">
          <div class="hrms-chat-avatar" style="width:46px;height:46px;font-size:15px">${esc(empInitials)}</div>
          <div>
            <h2>${esc(emp.name)} <span class="hrms-source-badge">${esc(emp.employeeCode || "ESS")}</span></h2>
            <p>${esc(emp.designation || "Employee")} · ${esc(emp.department || "General")} · ${esc(emp.email || emp.phone || "")}</p>
          </div>
        </div>
        <div class="hrms-filter-bar">
          ${canCreate ? '<button type="button" class="erp-btn erp-btn-secondary" data-ess-clock="in">Clock in</button><button type="button" class="erp-btn erp-btn-secondary" data-ess-clock="out">Clock out</button>' : ""}
        </div>
      </div>

      <nav class="hrms-detail-tabs" role="tablist">
        ${[
          ["overview", "Overview"],
          ["leave", `Leave Request (${myLeaves.length})`],
          ["attendance", `My Attendance (${myAttendance.length})`],
          ["payslips", `Payslip Download (${myPayslips.length})`],
          ["profile", "Profile Update"]
        ].map(([tid, label]) => `<button type="button" data-ess-tab="${tid}" class="${activeTab === tid ? "is-active" : ""}">${esc(label)}</button>`).join("")}
      </nav>

      ${tabBody}
    </section>`;

    root.querySelector("[data-switch-emp]")?.addEventListener("change", e => { selectedEmpKey = e.target.value; render(); });
    root.querySelectorAll("[data-ess-tab]").forEach(b => b.addEventListener("click", () => { activeTab = b.dataset.essTab; render(); }));
    root.querySelectorAll("[data-jump-tab]").forEach(b => b.addEventListener("click", () => { activeTab = b.dataset.jumpTab; render(); }));
    root.querySelectorAll("[data-apply-leave]").forEach(b => b.addEventListener("click", () => openLeaveApplyModal(emp)));
    root.querySelectorAll("[data-update-profile]").forEach(b => b.addEventListener("click", () => openProfileUpdateModal(emp)));
    root.querySelector("[data-ess-other]")?.addEventListener("click", () => openOtherRequestModal(emp));
    root.querySelectorAll("[data-ess-clock]").forEach(b => b.addEventListener("click", () => handleClockAction(emp, b.dataset.essClock)));
    root.querySelector("[data-ess-geoclock]")?.addEventListener("click", () => {
      if (!navigator.geolocation) { alert("Geolocation is unavailable."); return; }
      navigator.geolocation.getCurrentPosition(
        pos => handleClockAction(emp, "in", pos.coords),
        err => alert(`Location check failed: ${err.message}`),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
    root.querySelector("[data-att-month]")?.addEventListener("change", e => { attMonthFilter = e.target.value; render(); });
    root.querySelector("[data-ess-lstatus]")?.addEventListener("change", e => { leaveStatusFilter = e.target.value; render(); });
    root.querySelector("[data-ess-lquery]")?.addEventListener("input", e => {
      leaveQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = root.querySelector("[data-ess-lquery]");
      inp?.focus();
      inp?.setSelectionRange(pos, pos);
    });
    root.querySelectorAll("[data-dl-slip]").forEach(b => b.addEventListener("click", () => {
      const p = myPayslips.find(item => item.id === b.dataset.dlSlip);
      if (p) downloadFile(`payslip-${emp.employeeCode || "emp"}-${p.month}.html`, formatPayslipHTML(p, emp), "text/html");
    }));
    root.querySelectorAll("[data-preview-slip]").forEach(b => b.addEventListener("click", () => {
      const p = myPayslips.find(item => item.id === b.dataset.previewSlip);
      if (p) previewPayslipModal(p, emp);
    }));
    root.querySelectorAll("[data-complete-ess]").forEach(b => b.addEventListener("click", () => {
      const rows = read("ess_requests");
      const rec = rows.find(r => r.id === b.dataset.completeEss);
      if (!rec) return;
      rec.status = "Completed";
      rec.processedBy = user?.name || roleId;
      rec.processedAt = new Date().toISOString();
      write("ess_requests", rows);
      audit("complete", "ess_requests", rec, user);
      render();
    }));
  }

  function readRawVaultDocsForEmployee(emp) {
    try {
      const docs = JSON.parse(localStorage.getItem("vault_documents") || "[]");
      if (!Array.isArray(docs)) return [];
      return docs.filter(d => !d.is_deleted && (
        (emp.vaultDocumentIds && emp.vaultDocumentIds.includes(d.id)) ||
        (emp.employeeCode && String(d.project || "").includes(emp.employeeCode))
      ));
    } catch {
      return [];
    }
  }

  render();
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}
export const initPettyCashModule = (root, role, user) => initHRMSModule(root, role, user, "petty-cash");
export function initMeetingRoomsModule(root, roleId = "hr", user = {}) {
  seedDemoData();
  const canView = can(roleId, "meeting-rooms", "view");
  if (!canView) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Meeting Rooms.</p></div></section>`;
    return;
  }

  let modal = null;
  let searchQuery = "";
  let statusFilter = "";
  let dateFilter = "";
  let availDate = todayISO();
  let availStart = "10:00";
  let availEnd = "11:00";
  let availChecked = false;

  const DEFAULT_SPACES = [
    { id: "ROOM-001", name: "Board Room A", location: "Head Office - 5th Floor", capacity: 16, type: "Board Room", equipment: ["Projector", "Video Conference", "Whiteboard"], active: true },
    { id: "ROOM-002", name: "Conference Room B", location: "Head Office - 3rd Floor", capacity: 10, type: "Conference Room", equipment: ["Projector", "TV Display", "Whiteboard"], active: true },
    { id: "ROOM-003", name: "Meeting Room C", location: "Head Office - 2nd Floor", capacity: 6, type: "Meeting Room", equipment: ["TV Display", "Whiteboard"], active: true },
    { id: "ROOM-004", name: "Training Room D", location: "Head Office - 4th Floor", capacity: 30, type: "Training Room", equipment: ["Projector", "Sound System", "Whiteboard"], active: true }
  ];

  function getRooms() {
    let spaces = read("meeting_spaces");
    if (!spaces.length) {
      spaces = DEFAULT_SPACES;
      write("meeting_spaces", spaces);
    }
    return spaces;
  }

  function normalizeBooking(b, rooms) {
    const matchedRoom = rooms.find(r =>
      r.id === b.roomId ||
      String(r.name || "").toLowerCase().replace(/\s+/g, "") === String(b.room || "").toLowerCase().replace(/\s+/g, "")
    );
    return {
      ...b,
      title: b.title || b.purpose || "Meeting",
      roomId: matchedRoom?.id || b.roomId || "",
      room: matchedRoom?.name || b.room || "Meeting Room",
      bookedBy: b.bookedBy || b.organizer || "Staff",
      department: b.department || "General",
      attendees: Number(b.attendees || 4),
      date: b.date || todayISO(),
      start: b.start || b.startTime || "10:00",
      end: b.end || b.endTime || "11:00",
      agenda: b.agenda || b.purpose || "",
      notes: b.notes || "",
      status: b.status || "Pending"
    };
  }

  function formatTime12(value) {
    const [h, m] = String(value || "09:00").split(":").map(Number);
    if (!Number.isFinite(h)) return esc(value || "—");
    const suffix = h >= 12 ? "PM" : "AM";
    return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${suffix}`;
  }

  function hasConflict(roomId, roomName, date, start, end, excludeId = null) {
    const rooms = getRooms();
    return read("meeting_rooms").map(b => normalizeBooking(b, rooms)).some(b => {
      if (excludeId && b.id === excludeId) return false;
      if (b.date !== date || !["Pending", "Approved"].includes(b.status)) return false;
      const sameRoom = (roomId && b.roomId === roomId) ||
        (roomName && b.room.toLowerCase() === roomName.toLowerCase());
      if (!sameRoom) return false;
      return start < b.end && end > b.start;
    });
  }

  function validateBooking(data, excludeId = null) {
    if (!data.start || !data.end || data.start >= data.end) {
      return "End time must be later than start time.";
    }
    if (data.date < todayISO()) {
      return "You cannot book a room for a past date.";
    }
    const rooms = getRooms();
    const room = rooms.find(r => r.id === data.roomId);
    if (!room || !room.active) return "Please select an active meeting room.";
    if (Number(data.attendees) > Number(room.capacity)) {
      return `${room.name} supports up to ${room.capacity} attendees.`;
    }
    if (hasConflict(room.id, room.name, data.date, data.start, data.end, excludeId)) {
      return `${room.name} already has a Pending or Approved booking during this time slot.`;
    }
    return null;
  }

  function openBookModal(prefillRoomId = "", prefillDate = todayISO(), prefillStart = "10:00", prefillEnd = "11:00") {
    if (!can(roleId, "meeting-rooms", "create")) return;
    const rooms = getRooms().filter(r => r.active);
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:680px">
      <div class="erp-modal-head"><h2>Book a Meeting Room</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-book-form><div class="erp-form-grid">
        <label class="erp-field"><span>Meeting Title *</span><input name="title" required placeholder="e.g. Project Review Meeting"></label>
        <label class="erp-field"><span>Organizer *</span><input name="bookedBy" required value="${esc(user?.name || "HR Executive")}"></label>
        <label class="erp-field"><span>Department *</span><select name="department" required><option>HR</option><option>Sales</option><option>Accounts</option><option>Procurement</option><option>Legal</option><option>Projects</option><option>Administration</option><option>Management</option></select></label>
        <label class="erp-field"><span>Expected Attendees *</span><input type="number" min="1" name="attendees" required value="4"></label>
        <label class="erp-field"><span>Meeting Room *</span><select name="roomId" required>
          <option value="">Select room</option>
          ${rooms.map(r => `<option value="${esc(r.id)}" ${prefillRoomId === r.id ? "selected" : ""}>${esc(r.name)} (Cap: ${r.capacity})</option>`).join("")}
        </select></label>
        <label class="erp-field"><span>Meeting Date *</span><input type="date" name="date" required value="${esc(prefillDate)}"></label>
        <label class="erp-field"><span>Start Time *</span><input type="time" name="start" required value="${esc(prefillStart)}"></label>
        <label class="erp-field"><span>End Time *</span><input type="time" name="end" required value="${esc(prefillEnd)}"></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Meeting Agenda / Purpose *</span><textarea name="agenda" required placeholder="Describe meeting purpose and agenda..."></textarea></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Additional Notes</span><textarea name="notes" placeholder="Optional setup instructions or AV requirements..."></textarea></label>
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Submit Booking Request</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-book-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      const err = validateBooking(fd);
      if (err) { alert(err); return; }
      const room = rooms.find(r => r.id === fd.roomId);
      const rows = read("meeting_rooms");
      const booking = {
        id: `MRB-${Date.now().toString().slice(-6)}`,
        title: String(fd.title).trim(),
        purpose: String(fd.title).trim(),
        bookedBy: String(fd.bookedBy).trim(),
        department: fd.department,
        attendees: Number(fd.attendees || 1),
        roomId: room.id,
        room: room.name,
        date: fd.date,
        start: fd.start,
        end: fd.end,
        agenda: String(fd.agenda).trim(),
        notes: String(fd.notes || "").trim(),
        status: "Pending",
        createdAt: new Date().toISOString()
      };
      rows.unshift(booking);
      write("meeting_rooms", rows);
      audit("create", "meeting_rooms", booking, user, `Requested ${room.name} on ${fd.date} (${fd.start}–${fd.end}).`);
      notify({
        title: "Meeting room booking approval needed",
        message: `${booking.bookedBy} requested ${room.name} for "${booking.title}" on ${formatDate(booking.date)} (${formatTime12(booking.start)}–${formatTime12(booking.end)}).`,
        role: "hr",
        module: "meeting-rooms",
        category: "approval"
      });
      modal.remove();
      render();
    });
  }

  function openAddRoomModal() {
    if (!can(roleId, "meeting-rooms", "edit") && roleId !== "admin") return;
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true">
      <div class="erp-modal-head"><h2>Add Meeting Room</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-room-form><div class="erp-form-grid">
        <label class="erp-field"><span>Room Name *</span><input name="name" required placeholder="e.g. Conference Room C"></label>
        <label class="erp-field"><span>Location *</span><input name="location" required placeholder="e.g. Head Office - 3rd Floor"></label>
        <label class="erp-field"><span>Capacity *</span><input type="number" min="1" name="capacity" required value="10"></label>
        <label class="erp-field"><span>Room Type</span><select name="type"><option>Meeting Room</option><option>Conference Room</option><option>Training Room</option><option>Board Room</option></select></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Equipment (comma separated)</span><input name="equipment" placeholder="Projector, Whiteboard, Video Conference"></label>
      </div><div class="erp-modal-actions"><button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button><button type="submit" class="erp-btn erp-btn-primary">Save Room</button></div></form>
    </section>`;
    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-room-form]").addEventListener("submit", event => {
      event.preventDefault();
      const fd = Object.fromEntries(new FormData(event.currentTarget));
      const rooms = getRooms();
      const name = String(fd.name).trim();
      if (rooms.some(r => r.name.toLowerCase() === name.toLowerCase())) {
        alert("A room with this name already exists.");
        return;
      }
      const room = {
        id: `ROOM-${Date.now().toString().slice(-5)}`,
        name,
        location: String(fd.location).trim(),
        capacity: Number(fd.capacity || 6),
        type: fd.type,
        equipment: String(fd.equipment || "").split(",").map(s => s.trim()).filter(Boolean),
        active: true
      };
      rooms.push(room);
      write("meeting_spaces", rooms);
      audit("create", "meeting_spaces", room, user, `Added meeting room ${room.name}.`);
      modal.remove();
      render();
    });
  }

  function openBookingDetailModal(bookingId) {
    const rooms = getRooms();
    const rawRows = read("meeting_rooms");
    const raw = rawRows.find(b => b.id === bookingId);
    if (!raw) return;
    const b = normalizeBooking(raw, rooms);
    const room = rooms.find(r => r.id === b.roomId);
    const canApprove = can(roleId, "meeting-rooms", "approve") && b.status === "Pending";
    const canCancel = (can(roleId, "meeting-rooms", "edit") || String(b.bookedBy).toLowerCase() === String(user?.name || "").toLowerCase()) &&
      ["Pending", "Approved"].includes(b.status);

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:640px">
      <div class="erp-modal-head"><h2>Booking Details — ${esc(b.id)}</h2><button type="button" data-close aria-label="Close">×</button></div>
      <div class="hrms-profile-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">
        <div class="hrms-profile-item"><span>Meeting Title</span><strong>${esc(b.title)}</strong></div>
        <div class="hrms-profile-item"><span>Status</span><strong><span class="erp-status">${esc(b.status)}</span></strong></div>
        <div class="hrms-profile-item"><span>Room &amp; Location</span><strong>${esc(b.room)}${room?.location ? ` · ${esc(room.location)}` : ""}</strong></div>
        <div class="hrms-profile-item"><span>Organizer &amp; Dept</span><strong>${esc(b.bookedBy)} (${esc(b.department)})</strong></div>
        <div class="hrms-profile-item"><span>Date</span><strong>${formatDate(b.date)}</strong></div>
        <div class="hrms-profile-item"><span>Time &amp; Attendees</span><strong>${formatTime12(b.start)} – ${formatTime12(b.end)} · ${b.attendees} people</strong></div>
        <div class="hrms-profile-item hrms-profile-item-wide"><span>Agenda / Purpose</span><strong>${esc(b.agenda || "—")}</strong></div>
        <div class="hrms-profile-item hrms-profile-item-wide"><span>Additional Notes</span><strong>${esc(b.notes || "No additional notes.")}</strong></div>
        ${b.approval ? `<div class="hrms-profile-item hrms-profile-item-wide"><span>Review Info</span><strong>Reviewed by ${esc(b.approval.by)} on ${formatDate(b.approval.date)} · ${esc(b.approval.note || "")}</strong></div>` : ""}
        ${b.rejectionReason ? `<div class="hrms-profile-item hrms-profile-item-wide"><span>Rejection Reason</span><strong style="color:#b91c1c">${esc(b.rejectionReason)}</strong></div>` : ""}
      </div>
      <div class="erp-modal-actions" style="margin-top:16px">
        ${canApprove ? `<button type="button" class="erp-btn erp-btn-primary" data-b-approve>Approve Booking</button><button type="button" class="erp-btn erp-btn-secondary" data-b-reject>Reject Booking</button>` : ""}
        ${canCancel ? `<button type="button" class="erp-btn erp-btn-secondary" data-b-cancel>Cancel Booking</button>` : ""}
        <button type="button" class="erp-btn erp-btn-secondary" data-close>Close</button>
      </div>
    </section>`;
    root.appendChild(modal);

    modal.querySelectorAll("[data-close]").forEach(btn => btn.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-b-approve]")?.addEventListener("click", () => {
      const err = validateBooking(b, b.id);
      if (err) { alert(`Cannot approve booking: ${err}`); return; }
      raw.status = "Approved";
      raw.approval = { by: user?.name || roleId, date: todayISO(), note: "Approved" };
      write("meeting_rooms", rawRows);
      audit("approved", "meeting_rooms", raw, user, `Approved meeting booking ${b.title}.`);
      notify({
        title: "Meeting room booking approved",
        message: `${b.room} booked for "${b.title}" on ${formatDate(b.date)} has been approved.`,
        role: null,
        module: "meeting-rooms",
        category: "approval",
        type: "success"
      });
      modal.remove();
      render();
    });
    modal.querySelector("[data-b-reject]")?.addEventListener("click", () => {
      const reason = window.prompt("Enter rejection reason:", "Room reserved for management review");
      if (!reason) return;
      raw.status = "Rejected";
      raw.rejectionReason = reason;
      raw.approval = { by: user?.name || roleId, date: todayISO(), note: "Rejected" };
      write("meeting_rooms", rawRows);
      audit("rejected", "meeting_rooms", raw, user, `Rejected booking ${b.title}: ${reason}`);
      notify({
        title: "Meeting room booking rejected",
        message: `Booking "${b.title}" (${b.room}) was rejected: ${reason}`,
        role: null,
        module: "meeting-rooms",
        category: "approval",
        type: "warning"
      });
      modal.remove();
      render();
    });
    modal.querySelector("[data-b-cancel]")?.addEventListener("click", () => {
      if (!window.confirm("Cancel this meeting room booking?")) return;
      raw.status = "Cancelled";
      raw.cancelledAt = new Date().toISOString();
      write("meeting_rooms", rawRows);
      audit("cancelled", "meeting_rooms", raw, user, `Cancelled booking ${b.title}.`);
      modal.remove();
      render();
    });
  }

  function render() {
    const rooms = getRooms();
    const bookings = read("meeting_rooms").map(b => normalizeBooking(b, rooms));
    const today = todayISO();
    const activeRooms = rooms.filter(r => r.active);
    const todayCount = bookings.filter(b => b.date === today && ["Pending", "Approved"].includes(b.status)).length;
    const pendingCount = bookings.filter(b => b.status === "Pending").length;
    const upcomingCount = bookings.filter(b => b.status === "Approved" && b.date >= today).length;

    const availValid = availDate && availStart && availEnd && availStart < availEnd;
    const availableRooms = availChecked && availValid
      ? activeRooms.filter(r => !hasConflict(r.id, r.name, availDate, availStart, availEnd))
      : [];

    const filteredBookings = bookings.filter(b => {
      const hay = `${b.id} ${b.title} ${b.room} ${b.bookedBy} ${b.department}`.toLowerCase();
      return hay.includes(searchQuery.toLowerCase()) &&
        (!statusFilter || b.status === statusFilter) &&
        (!dateFilter || b.date === dateFilter);
    }).sort((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">PEOPLE &amp; WORKPLACE</span>
          <h1>Meeting Room Booking</h1>
          <p>Check room availability, prevent time conflicts, and manage booking approvals.</p>
        </div>
        <div class="erp-module-actions">
          ${can(roleId, "meeting-rooms", "create") ? '<button class="erp-btn erp-btn-primary" data-book-new>+ Book a Room</button>' : ""}
          ${can(roleId, "meeting-rooms", "export") ? '<button class="erp-btn erp-btn-secondary" data-export-mr>Export CSV</button>' : ""}
        </div>
      </div>

      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Total Rooms</span><strong>${activeRooms.length}</strong></article>
        <article class="erp-stat-card"><span>Today's Bookings</span><strong>${todayCount}</strong></article>
        <article class="erp-stat-card"><span>Pending Approval</span><strong>${pendingCount}</strong></article>
        <article class="erp-stat-card"><span>Upcoming Approved</span><strong>${upcomingCount}</strong></article>
      </div>

      <div class="erp-card hrms-workspace-card">
        <div class="erp-card-header"><div><h2>Check Room Availability</h2><p>Find conflict-free rooms for your meeting date and time slot.</p></div></div>
        <div class="hrms-avail-bar">
          <label class="erp-field"><span>Meeting Date</span><input type="date" data-avail-date value="${esc(availDate)}"></label>
          <label class="erp-field"><span>Start Time</span><input type="time" data-avail-start value="${esc(availStart)}"></label>
          <label class="erp-field"><span>End Time</span><input type="time" data-avail-end value="${esc(availEnd)}"></label>
          <button type="button" class="erp-btn erp-btn-primary" data-check-avail>Check Availability</button>
        </div>
        ${availChecked ? `<div style="margin-top:8px">
          ${!availValid ? '<p style="color:#b91c1c;font-size:12px">Select a valid date and ensure end time is after start time.</p>' : `
            <p style="font-size:12px;margin-bottom:8px"><strong>${availableRooms.length} room(s) available</strong> for ${formatDate(availDate)} (${formatTime12(availStart)} – ${formatTime12(availEnd)})</p>
            <div style="display:flex;gap:8px;flex-wrap:wrap">
              ${availableRooms.map(r => `<button type="button" class="erp-btn erp-btn-secondary" data-quick-book="${esc(r.id)}">${esc(r.name)} · ${r.capacity} seats</button>`).join("") || '<span style="font-size:12px;color:var(--muted)">No rooms free in this time range.</span>'}
            </div>
          `}
        </div>` : ""}
      </div>

      <div class="erp-card hrms-workspace-card">
        <div class="erp-card-header">
          <div><h2>Meeting Rooms</h2><p>Capacity, floor location, equipment and one-click booking.</p></div>
          ${(can(roleId, "meeting-rooms", "edit") || roleId === "admin") ? '<button type="button" class="erp-btn erp-btn-secondary" data-add-room>+ Add Room</button>' : ""}
        </div>
        <div class="hrms-room-grid">
          ${activeRooms.map(r => `<article class="hrms-room-card">
            <div class="hrms-room-top">
              <div>
                <h4>${esc(r.name)}</h4>
                <div class="hrms-room-meta">${esc(r.type)}<br>${esc(r.location)}<br>Capacity: ${r.capacity} people</div>
              </div>
              <span class="erp-status">Active</span>
            </div>
            <div class="hrms-room-tags">${(r.equipment || []).map(eq => `<span class="hrms-tag">${esc(eq)}</span>`).join("")}</div>
            <div class="hrms-room-footer">
              <span>${(r.equipment || []).length} equipment items</span>
              ${can(roleId, "meeting-rooms", "create") ? `<button type="button" class="erp-btn erp-btn-small" data-room-book="${esc(r.id)}">Book Room</button>` : ""}
            </div>
          </article>`).join("")}
        </div>
      </div>

      <div class="erp-card">
        <div class="erp-card-header">
          <div><h2>Booking Register</h2><p>Track meeting booking requests, time slots, and manager approvals.</p></div>
          <div class="hrms-filter-bar">
            <select class="hrms-filter-select" data-mr-status>
              <option value="">All Statuses</option>
              ${["Pending", "Approved", "Rejected", "Cancelled"].map(s => `<option value="${s}" ${statusFilter === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
            <input type="date" class="hrms-filter-select" data-mr-date value="${esc(dateFilter)}">
            <input class="erp-search" data-mr-search placeholder="Search booking, room or organizer..." value="${esc(searchQuery)}">
          </div>
        </div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>ID</th><th>Meeting</th><th>Room</th><th>Booked By</th><th>Date</th><th>Time</th><th>Status</th><th>Action</th></tr></thead><tbody>
          ${filteredBookings.length ? filteredBookings.map(b => `<tr>
            <td><strong>${esc(b.id)}</strong></td>
            <td><strong>${esc(b.title)}</strong><br><small style="color:var(--muted)">${esc(b.department)} · ${b.attendees} attendees</small></td>
            <td>${esc(b.room)}</td>
            <td>${esc(b.bookedBy)}</td>
            <td>${formatDate(b.date)}</td>
            <td>${formatTime12(b.start)} – ${formatTime12(b.end)}</td>
            <td><span class="erp-status">${esc(b.status)}</span></td>
            <td><button type="button" class="erp-btn erp-btn-small" data-view-booking="${esc(b.id)}">View / Action</button></td>
          </tr>`).join("") : '<tr><td colspan="8" class="erp-empty">No meeting room bookings match your filters.</td></tr>'}
        </tbody></table></div>
      </div>

      <div class="hrms-booking-rule">
        <strong>Booking rules:</strong> Pending and Approved bookings reserve their room/time slot. Rejected and Cancelled bookings release the slot automatically. The system validates capacity and prevents overlapping reservations on both submission and approval.
      </div>
    </section>`;

    root.querySelector("[data-book-new]")?.addEventListener("click", () => openBookModal());
    root.querySelector("[data-add-room]")?.addEventListener("click", () => openAddRoomModal());
    root.querySelector("[data-check-avail]")?.addEventListener("click", () => {
      availDate = root.querySelector("[data-avail-date]").value;
      availStart = root.querySelector("[data-avail-start]").value;
      availEnd = root.querySelector("[data-avail-end]").value;
      availChecked = true;
      render();
    });
    root.querySelectorAll("[data-room-book]").forEach(btn => btn.addEventListener("click", () => openBookModal(btn.dataset.roomBook)));
    root.querySelectorAll("[data-quick-book]").forEach(btn => btn.addEventListener("click", () => openBookModal(btn.dataset.quickBook, availDate, availStart, availEnd)));
    root.querySelectorAll("[data-view-booking]").forEach(btn => btn.addEventListener("click", () => openBookingDetailModal(btn.dataset.viewBooking)));
    root.querySelector("[data-mr-status]")?.addEventListener("change", e => { statusFilter = e.target.value; render(); });
    root.querySelector("[data-mr-date]")?.addEventListener("change", e => { dateFilter = e.target.value; render(); });
    root.querySelector("[data-mr-search]")?.addEventListener("input", e => {
      searchQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = root.querySelector("[data-mr-search]");
      inp?.focus();
      inp?.setSelectionRange(pos, pos);
    });
    root.querySelector("[data-export-mr]")?.addEventListener("click", () => {
      const headers = ["Booking ID", "Title", "Room", "Booked By", "Department", "Attendees", "Date", "Start", "End", "Status"];
      const csv = [
        headers.join(","),
        ...bookings.map(b => [b.id, b.title, b.room, b.bookedBy, b.department, b.attendees, b.date, b.start, b.end, b.status].map(csvEscape).join(","))
      ].join("\r\n");
      downloadFile("hrms-meeting-rooms.csv", csv, "text/csv");
    });
  }

  render();
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}

export function initInternalChatModule(root, roleId = "hr", user = {}) {
  seedDemoData();
  const canView = can(roleId, "internal-chat", "view");
  if (!canView) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view Internal Chat &amp; Notices.</p></div></section>`;
    return;
  }

  const currentActorId = user?.id || `USER-${roleId}`;
  const currentActorName = user?.name || roleId.toUpperCase();
  let activeTab = "chat"; // "chat" | "notices"
  let activeContactId = null;
  let contactQuery = "";
  let noticeQuery = "";
  let noticeCategory = "";
  let noticeStatus = "Published";
  let noticePriority = "";
  let modal = null;

  function initials(name = "") {
    return String(name).split(/\s+/).filter(Boolean).map(p => p[0]).join("").slice(0, 2).toUpperCase() || "U";
  }

  function timeLabel(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function getContacts() {
    const stored = read("chat_contacts");
    const employees = read("employees").filter(e => e.status !== "Resigned").map(e => ({
      id: e.employeeCode || e.id,
      name: e.name,
      department: e.department || "General",
      designation: e.designation || ""
    }));
    const defaults = [
      { id: "EMP-002", name: "Farzana Islam", department: "HR", designation: "HR Executive" },
      { id: "EMP-003", name: "Tanvir Ahmed", department: "Sales", designation: "Sales Executive" },
      { id: "EMP-005", name: "Imran Hossain", department: "Projects", designation: "Project Manager" }
    ];
    const map = new Map();
    [...defaults, ...employees, ...stored].forEach(c => {
      if (!c.name || c.name.toLowerCase() === String(currentActorName).toLowerCase()) return;
      map.set(c.id, c);
    });
    const list = [...map.values()];
    if (!stored.length) write("chat_contacts", list);
    return list;
  }

  function ensureMessages() {
    let messages = read("chat_messages");
    if (!messages.length) {
      const contacts = getContacts();
      const first = contacts[0];
      const second = contacts[1];
      const now = Date.now();
      messages = [];
      if (first) {
        messages.push(
          { id: id(), from: first.id, to: currentActorId, text: `Hi ${currentActorName}, the weekly workspace update is ready for review.`, createdAt: new Date(now - 3600000).toISOString(), read: false },
          { id: id(), from: currentActorId, to: first.id, text: "Thanks! I will check it shortly.", createdAt: new Date(now - 3200000).toISOString(), read: true }
        );
      }
      if (second) {
        messages.push({ id: id(), from: second.id, to: currentActorId, text: "Please check the latest notice regarding monthly schedules.", createdAt: new Date(now - 7200000).toISOString(), read: false });
      }
      write("chat_messages", messages);
    }
    return messages;
  }

  function normalizeNotice(n) {
    return {
      ...n,
      title: n.title || n.subject || "Untitled Notice",
      body: n.body || n.message || "",
      category: n.category || (n.type === "Circular" ? "General" : n.type === "Policy" ? "Policy" : "HR"),
      priority: n.priority || "Normal",
      audience: n.audience || (n.department && n.department !== "All departments" ? n.department : "All Employees"),
      publishDate: n.publishDate || n.publishedAt || todayISO(),
      expiryDate: n.expiryDate || "",
      pinned: Boolean(n.pinned),
      status: n.status || "Published"
    };
  }

  function openNoticeModal(notice = null) {
    if (!can(roleId, "internal-chat", notice ? "edit" : "create")) return;
    const norm = notice ? normalizeNotice(notice) : null;
    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<section class="erp-modal" role="dialog" aria-modal="true" style="max-width:640px">
      <div class="erp-modal-head"><h2>${norm ? "Edit Notice" : "Create Notice"}</h2><button type="button" data-close aria-label="Close">×</button></div>
      <form data-notice-form><div class="erp-form-grid">
        <label class="erp-field" style="grid-column:1/-1"><span>Notice Title *</span><input name="title" required maxlength="120" value="${esc(norm?.title || "")}" placeholder="Enter notice title"></label>
        <label class="erp-field"><span>Category *</span><select name="category" required>${["General", "HR", "Policy", "Circular", "Event", "Holiday", "Maintenance", "Emergency"].map(c => `<option ${norm?.category === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
        <label class="erp-field"><span>Priority *</span><select name="priority" required>${["Normal", "High", "Urgent"].map(p => `<option ${norm?.priority === p ? "selected" : ""}>${p}</option>`).join("")}</select></label>
        <label class="erp-field"><span>Audience *</span><select name="audience" required>${["All Employees", "HR", "Accounts", "Sales", "Projects", "Procurement", "Administration", "Management"].map(a => `<option ${norm?.audience === a ? "selected" : ""}>${a}</option>`).join("")}</select></label>
        <label class="erp-field"><span>Publish Date *</span><input type="date" name="publishDate" required value="${esc(norm?.publishDate || todayISO())}"></label>
        <label class="erp-field"><span>Expiry Date</span><input type="date" name="expiryDate" value="${esc(norm?.expiryDate || "")}"></label>
        <label class="erp-field"><span>Attachment (optional)</span><input type="file" name="attachmentFile"></label>
        <label class="erp-field" style="grid-column:1/-1"><span>Notice Details *</span><textarea name="body" required rows="4" placeholder="Write your announcement...">${esc(norm?.body || "")}</textarea></label>
        <label style="grid-column:1/-1;display:flex;align-items:center;gap:8px;font-size:13px"><input type="checkbox" name="pinned" ${norm?.pinned ? "checked" : ""}> Pin this notice to the top</label>
      </div>
      <div class="erp-modal-actions">
        <button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button>
        <button type="button" class="erp-btn erp-btn-secondary" data-save-draft>Save Draft</button>
        <button type="submit" class="erp-btn erp-btn-primary">Publish Notice</button>
      </div></form>
    </section>`;
    root.appendChild(modal);

    const form = modal.querySelector("[data-notice-form]");
    modal.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => modal.remove()));

    function submitWithStatus(targetStatus) {
      if (!form.reportValidity()) return;
      const fd = new FormData(form);
      const publishDate = String(fd.get("publishDate"));
      const expiryDate = String(fd.get("expiryDate") || "");
      if (expiryDate && expiryDate < publishDate) {
        alert("Expiry date cannot be before publish date.");
        return;
      }
      const file = fd.get("attachmentFile");
      const attachmentName = file instanceof File && file.size ? file.name : (norm?.attachment || "");
      const title = String(fd.get("title")).trim();
      const body = String(fd.get("body")).trim();
      const audience = String(fd.get("audience"));
      const rows = read("notices");
      const entry = {
        id: norm?.id || id(),
        type: fd.get("category") === "Policy" ? "Policy" : "Circular",
        subject: title,
        title,
        category: String(fd.get("category")),
        priority: String(fd.get("priority")),
        audience,
        department: audience === "All Employees" ? "All departments" : audience,
        publishDate,
        publishedAt: publishDate,
        expiryDate,
        attachment: attachmentName,
        pinned: fd.has("pinned"),
        message: body,
        body,
        status: targetStatus,
        createdBy: norm?.createdBy || currentActorName,
        createdAt: norm?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      const idx = rows.findIndex(r => r.id === entry.id);
      if (idx >= 0) rows[idx] = entry;
      else rows.unshift(entry);
      write("notices", rows);
      audit(norm ? "update" : "create", "notices", entry, user, `${targetStatus} notice "${entry.title}".`);
      if (targetStatus === "Published") {
        const audienceRole = ["HR", "Accounts", "Sales", "Procurement", "Management"].includes(audience)
          ? audience.toLowerCase()
          : null;
        notify({
          title: `Notice Published: ${entry.title}`,
          message: `${entry.priority} notice for ${audience}: ${body.slice(0, 90)}`,
          role: audienceRole,
          module: "internal-chat",
          category: "task",
          type: entry.priority === "Urgent" ? "warning" : "info"
        });
      }
      modal.remove();
      render();
    }

    form.addEventListener("submit", event => {
      event.preventDefault();
      submitWithStatus("Published");
    });
    modal.querySelector("[data-save-draft]")?.addEventListener("click", () => submitWithStatus("Draft"));
  }

  function render() {
    const contacts = getContacts();
    const messages = ensureMessages();
    if (!activeContactId && contacts.length) activeContactId = contacts[0].id;
    const activeContact = contacts.find(c => c.id === activeContactId) || null;

    const unreadTotal = messages.filter(m => m.to === currentActorId && !m.read).length;
    const visibleContacts = contacts.filter(c => `${c.name} ${c.department}`.toLowerCase().includes(contactQuery.toLowerCase()));
    const convo = activeContact
      ? messages.filter(m => (m.from === currentActorId && m.to === activeContact.id) || (m.from === activeContact.id && m.to === currentActorId))
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      : [];

    const allNotices = read("notices").map(normalizeNotice);
    const publishedCount = allNotices.filter(n => n.status === "Published").length;
    const userDept = employeeForUser(user)?.department || user?.department || "";
    const filteredNotices = allNotices.filter(n => {
      const visibleToRole = ["admin", "hr"].includes(roleId) ||
        (n.status === "Published" && (n.audience === "All Employees" || !n.audience || n.audience.toLowerCase() === userDept.toLowerCase() || n.audience.toLowerCase() === roleId));
      if (!visibleToRole) return false;
      const matchesText = `${n.title} ${n.body} ${n.category} ${n.audience}`.toLowerCase().includes(noticeQuery.toLowerCase());
      return matchesText &&
        (!noticeCategory || n.category === noticeCategory) &&
        (noticeStatus === "All" || n.status === noticeStatus) &&
        (!noticePriority || n.priority === noticePriority);
    }).sort((a, b) => (Number(b.pinned) - Number(a.pinned)) || new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const chatTabHTML = `<div class="hrms-chat-layout">
      <div class="hrms-contacts-panel">
        <div class="hrms-contacts-head">
          <strong>Messages</strong>
          <span class="hrms-unread-badge">${unreadTotal} unread</span>
        </div>
        <div class="hrms-contact-search">
          <input type="text" data-contact-search placeholder="Search colleagues..." value="${esc(contactQuery)}">
        </div>
        <div class="hrms-contact-list">
          ${visibleContacts.map(c => {
            const cMsgs = messages.filter(m => (m.from === currentActorId && m.to === c.id) || (m.from === c.id && m.to === currentActorId))
              .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            const last = cMsgs.slice(-1)[0];
            const unread = messages.filter(m => m.from === c.id && m.to === currentActorId && !m.read).length;
            return `<button type="button" class="hrms-contact-btn${activeContact?.id === c.id ? " is-active" : ""}" data-open-contact="${esc(c.id)}">
              <div class="hrms-chat-avatar">${esc(initials(c.name))}</div>
              <div class="hrms-contact-info">
                <strong>${esc(c.name)}</strong>
                <p>${esc(last ? last.text : `${c.department}${c.designation ? ` · ${c.designation}` : ""}`)}</p>
              </div>
              <div class="hrms-contact-meta">
                <small>${last ? timeLabel(last.createdAt) : ""}</small>
                ${unread ? `<span class="hrms-unread-badge">${unread}</span>` : ""}
              </div>
            </button>`;
          }).join("") || '<div class="erp-empty">No colleagues match search.</div>'}
        </div>
      </div>

      <div class="hrms-chat-window">
        ${activeContact ? `
          <div class="hrms-chat-header">
            <div class="hrms-chat-avatar">${esc(initials(activeContact.name))}</div>
            <div>
              <strong>${esc(activeContact.name)}</strong>
              <small>${esc(activeContact.department)} Department${activeContact.designation ? ` · ${esc(activeContact.designation)}` : ""}</small>
            </div>
          </div>
          <div class="hrms-chat-messages" id="hrmsChatScroll">
            ${convo.length ? convo.map(m => {
              const mine = m.from === currentActorId;
              return `<div class="hrms-msg${mine ? " is-mine" : ""}">
                <div class="hrms-msg-bubble">${esc(m.text).replace(/\n/g, "<br>")}</div>
                <div class="hrms-msg-time">${timeLabel(m.createdAt)}${mine ? " · You" : ""}</div>
              </div>`;
            }).join("") : '<div class="erp-empty">No messages yet. Send a message below to start the conversation.</div>'}
          </div>
          <form class="hrms-chat-compose" data-chat-send>
            <textarea name="message" rows="1" required placeholder="Type your message to ${esc(activeContact.name)}..."></textarea>
            <button type="submit" class="erp-btn erp-btn-primary">Send</button>
          </form>
        ` : '<div class="erp-empty">Select a colleague to start messaging.</div>'}
      </div>
    </div>`;

    const noticesTabHTML = `<div class="erp-card hrms-workspace-card">
        <div class="erp-card-header">
          <div><h2>Company Notices &amp; Announcements</h2><p>Department updates, HR circulars, pinned advisories and attachments.</p></div>
          ${can(roleId, "internal-chat", "create") ? '<button type="button" class="erp-btn erp-btn-primary" data-create-notice>+ Create Notice</button>' : ""}
        </div>
        <div class="hrms-filter-bar" style="margin-top:10px">
          <input class="erp-search" data-notice-search placeholder="Search notices..." value="${esc(noticeQuery)}" style="flex:1;min-width:180px">
          <select class="hrms-filter-select" data-notice-cat>
            <option value="">All Categories</option>
            ${["General", "HR", "Policy", "Circular", "Event", "Holiday", "Maintenance", "Emergency"].map(c => `<option ${noticeCategory === c ? "selected" : ""}>${c}</option>`).join("")}
          </select>
          <select class="hrms-filter-select" data-notice-status>
            <option value="Published" ${noticeStatus === "Published" ? "selected" : ""}>Published</option>
            <option value="All" ${noticeStatus === "All" ? "selected" : ""}>All Status</option>
            <option value="Draft" ${noticeStatus === "Draft" ? "selected" : ""}>Draft</option>
            <option value="Archived" ${noticeStatus === "Archived" ? "selected" : ""}>Archived</option>
          </select>
          <select class="hrms-filter-select" data-notice-prio>
            <option value="">All Priorities</option>
            ${["Urgent", "High", "Normal"].map(p => `<option ${noticePriority === p ? "selected" : ""}>${p}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="hrms-notice-grid">
        ${filteredNotices.length ? filteredNotices.map(n => `
          <article class="hrms-notice-card${n.pinned ? " is-pinned" : ""}">
            <div class="hrms-notice-top">
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <span class="hrms-pill">${esc(n.category)}</span>
                <span class="hrms-pill ${n.priority === "Urgent" ? "is-urgent" : n.priority === "High" ? "is-high" : ""}">${esc(n.priority)}</span>
                <span class="hrms-pill ${n.status === "Published" ? "is-published" : ""}">${esc(n.status)}</span>
              </div>
              ${n.pinned ? '<span class="hrms-pill is-urgent">Pinned</span>' : ""}
            </div>
            <h3>${esc(n.title)}</h3>
            <div class="hrms-notice-body">${esc(n.body)}</div>
            <div class="hrms-notice-meta">
              <span>Audience: ${esc(n.audience)}</span>
              <span>Published: ${formatDate(n.publishDate)}</span>
              ${n.expiryDate ? `<span>Expires: ${formatDate(n.expiryDate)}</span>` : ""}
              ${n.attachment ? `<span>Attachment: ${esc(n.attachment)}</span>` : ""}
            </div>
            ${can(roleId, "internal-chat", "edit") ? `<div class="erp-row-actions">
              <button type="button" class="erp-btn erp-btn-small" data-notice-edit="${esc(n.id)}">Edit</button>
              ${n.status === "Published" ? `<button type="button" class="erp-btn erp-btn-small" data-notice-status-change="${esc(n.id)}" data-next="Archived">Archive</button>` : `<button type="button" class="erp-btn erp-btn-small" data-notice-status-change="${esc(n.id)}" data-next="Published">${n.status === "Archived" ? "Restore" : "Publish"}</button>`}
              <button type="button" class="erp-btn erp-btn-small" data-notice-pin="${esc(n.id)}">${n.pinned ? "Unpin" : "Pin"}</button>
              <button type="button" class="erp-btn erp-btn-small" data-notice-del="${esc(n.id)}">Delete</button>
            </div>` : ""}
          </article>
        `).join("") : '<div class="erp-card" style="grid-column:1/-1"><div class="erp-empty">No notices match your filters.</div></div>'}
      </div>`;

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">PEOPLE &amp; WORKPLACE</span>
          <h1>Communication &amp; Notices</h1>
          <p>Direct colleague messaging and company-wide announcements.</p>
        </div>
      </div>

      <nav class="hrms-detail-tabs" role="tablist">
        <button type="button" data-comm-tab="chat" class="${activeTab === "chat" ? "is-active" : ""}">Internal Chat (${unreadTotal} unread)</button>
        <button type="button" data-comm-tab="notices" class="${activeTab === "notices" ? "is-active" : ""}">Notices &amp; Announcements (${publishedCount})</button>
      </nav>

      ${activeTab === "chat" ? chatTabHTML : noticesTabHTML}
    </section>`;

    const chatScroll = root.querySelector("#hrmsChatScroll");
    if (chatScroll) chatScroll.scrollTop = chatScroll.scrollHeight;

    root.querySelectorAll("[data-comm-tab]").forEach(btn => btn.addEventListener("click", () => {
      activeTab = btn.dataset.commTab;
      render();
    }));

    root.querySelector("[data-contact-search]")?.addEventListener("input", e => {
      contactQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = root.querySelector("[data-contact-search]");
      inp?.focus();
      inp?.setSelectionRange(pos, pos);
    });

    root.querySelectorAll("[data-open-contact]").forEach(btn => btn.addEventListener("click", () => {
      activeContactId = btn.dataset.openContact;
      const updated = ensureMessages().map(m =>
        (m.from === activeContactId && m.to === currentActorId) ? { ...m, read: true } : m
      );
      write("chat_messages", updated);
      render();
    }));

    const msgTextarea = root.querySelector("[data-chat-send] textarea");
    msgTextarea?.addEventListener("keydown", e => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        msgTextarea.closest("form")?.requestSubmit();
      }
    });
    root.querySelector("[data-chat-send]")?.addEventListener("submit", event => {
      event.preventDefault();
      if (!activeContact) return;
      const text = String(new FormData(event.currentTarget).get("message") || "").trim();
      if (!text) return;
      const list = ensureMessages();
      list.push({
        id: id(),
        from: currentActorId,
        fromName: currentActorName,
        to: activeContact.id,
        toName: activeContact.name,
        text,
        createdAt: new Date().toISOString(),
        read: true
      });
      write("chat_messages", list);
      audit("message", "chat_messages", { id: activeContact.id }, user, `Sent message to ${activeContact.name}.`);
      render();
    });

    root.querySelector("[data-create-notice]")?.addEventListener("click", () => openNoticeModal());
    root.querySelector("[data-notice-search]")?.addEventListener("input", e => {
      noticeQuery = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inp = root.querySelector("[data-notice-search]");
      inp?.focus();
      inp?.setSelectionRange(pos, pos);
    });
    root.querySelector("[data-notice-cat]")?.addEventListener("change", e => { noticeCategory = e.target.value; render(); });
    root.querySelector("[data-notice-status]")?.addEventListener("change", e => { noticeStatus = e.target.value; render(); });
    root.querySelector("[data-notice-prio]")?.addEventListener("change", e => { noticePriority = e.target.value; render(); });

    root.querySelectorAll("[data-notice-edit]").forEach(btn => btn.addEventListener("click", () => {
      const n = read("notices").find(item => item.id === btn.dataset.noticeEdit);
      if (n) openNoticeModal(n);
    }));
    root.querySelectorAll("[data-notice-status-change]").forEach(btn => btn.addEventListener("click", () => {
      const rows = read("notices");
      const n = rows.find(item => item.id === btn.dataset.noticeStatusChange);
      if (!n) return;
      n.status = btn.dataset.next;
      n.updatedAt = new Date().toISOString();
      write("notices", rows);
      audit("update", "notices", n, user, `Notice status changed to ${n.status}.`);
      render();
    }));
    root.querySelectorAll("[data-notice-pin]").forEach(btn => btn.addEventListener("click", () => {
      const rows = read("notices");
      const n = rows.find(item => item.id === btn.dataset.noticePin);
      if (!n) return;
      n.pinned = !n.pinned;
      write("notices", rows);
      render();
    }));
    root.querySelectorAll("[data-notice-del]").forEach(btn => btn.addEventListener("click", () => {
      if (!window.confirm("Delete this notice permanently?")) return;
      write("notices", read("notices").filter(item => item.id !== btn.dataset.noticeDel));
      render();
    }));
  }

  render();
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}

export function initEmployeeProfileModule(root, roleId = "hr", user = {}) {
  seedDemoData();
  const canView = can(roleId, "employees", "view") || can(roleId, "team", "view");
  const canEdit = can(roleId, "employees", "edit") || can(roleId, "team", "edit");

  if (!canView) {
    root.innerHTML = `<section class="erp-module"><div class="erp-card"><h2>Access Denied</h2><p>You do not have permission to view employee profiles.</p></div></section>`;
    return;
  }

  const lookupId = new URLSearchParams(window.location.search).get("id");
  let activeTab = "all";
  let modal = null;

  function findEmployee() {
    const employees = read("employees");
    if (!lookupId) return employees[0] || null;
    return employees.find(item => item.id === lookupId || item.employeeCode === lookupId) || null;
  }

  function getEmployeeDocuments(employee) {
    let vaultDocs = [];
    try {
      vaultDocs = storage.getAll("vault_documents");
    } catch {
      vaultDocs = [];
    }
    const linkedIds = new Set(employee.vaultDocumentIds || []);
    return vaultDocs.filter(doc =>
      !doc.is_deleted && (
        linkedIds.has(doc.id) ||
        doc.entityId === employee.id ||
        doc.entityId === employee.employeeCode ||
        doc.project === `HR record ${employee.employeeCode}`
      )
    );
  }

  function formatBytes(bytes) {
    const size = Number(bytes || 0);
    if (!size) return "—";
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / (1024 * 1024)).toFixed(2)} MB`;
  }

  function profileFieldCard(label, value, wide = false) {
    return `<div class="hrms-profile-item${wide ? " hrms-profile-item-wide" : ""}"><span>${esc(label)}</span><strong>${esc(value || "—")}</strong></div>`;
  }

  function openSectionEditModal(employee, section) {
    if (!canEdit) return;
    const fields = section === "personal"
      ? [["name", "Full name", "text", true], ...EMPLOYEE_PERSONAL_FIELDS]
      : EMPLOYEE_EMPLOYMENT_FIELDS.filter(([name]) => name !== "name");

    modal = document.createElement("div");
    modal.className = "erp-modal-backdrop";
    modal.innerHTML = `<div class="erp-modal erp-modal-wide">
      <div class="erp-modal-head">
        <h2>Edit ${section === "personal" ? "Personal Information" : "Employee Information"}</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </div>
      <form data-profile-form>
        <div class="erp-form-grid">
          ${fields.map(field => renderField(field, employee[field[0]] ?? "", "employees")).join("")}
        </div>
        <div class="erp-modal-actions">
          <button type="button" class="erp-btn erp-btn-secondary" data-close>Cancel</button>
          <button type="submit" class="erp-btn erp-btn-primary">Save Changes</button>
        </div>
      </form>
    </div>`;

    root.appendChild(modal);
    modal.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", () => modal.remove()));
    modal.querySelector("[data-profile-form]").addEventListener("submit", event => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      const updates = {};
      for (const [name, value] of formData.entries()) {
        const field = fields.find(item => item[0] === name);
        updates[name] = field?.[2] === "number" ? (value === "" ? 0 : Number(value)) : String(value).trim();
      }
      const employees = read("employees");
      const index = employees.findIndex(item => item.id === employee.id || item.employeeCode === employee.employeeCode);
      if (index < 0) return;
      employees[index] = {
        ...employees[index],
        ...updates,
        updatedAt: new Date().toISOString()
      };
      write("employees", employees);
      audit("update", "employees", employees[index], user, `Updated employee ${section} information.`);
      modal.remove();
      render();
    });
  }

  async function handleDocumentUpload(form, employee) {
    if (!canEdit && !can(roleId, "employees", "create")) return;
    const formData = new FormData(form);
    const title = String(formData.get("docTitle") || "").trim();
    const category = String(formData.get("docCategory") || "Other");
    const file = formData.get("docFile");
    if (!(file instanceof File) || !file.size) {
      alert("Select a file to upload.");
      return;
    }
    try {
      const docName = title ? `${title} (${file.name})` : `${employee.employeeCode} - ${file.name}`;
      const docId = await saveVaultAttachment(file, {
        name: docName,
        category,
        entityId: employee.employeeCode,
        roleId,
        user
      });
      const employees = read("employees");
      const index = employees.findIndex(item => item.id === employee.id || item.employeeCode === employee.employeeCode);
      if (index >= 0) {
        employees[index].vaultDocumentIds = [...new Set([...(employees[index].vaultDocumentIds || []), docId])];
        write("employees", employees);
      }
      audit("upload", "employees", employee, user, `Uploaded document "${docName}" for ${employee.employeeCode}.`);
      render();
    } catch (error) {
      alert(error.message || "Could not upload document.");
    }
  }

  async function openOrDownloadDocument(doc, download = false) {
    try {
      const blob = await getVaultFile(doc.fileId);
      if (!blob) {
        alert("Document file binary was not found in browser storage.");
        return;
      }
      const url = URL.createObjectURL(blob);
      if (download) {
        const link = document.createElement("a");
        link.href = url;
        link.download = doc.fileName || doc.name || "document";
        link.click();
      } else {
        window.open(url, "_blank", "noopener");
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      alert(error.message || "Could not open document.");
    }
  }

  async function removeEmployeeDocument(doc, employee) {
    if (!canEdit) return;
    if (!window.confirm(`Remove "${doc.name}" from this employee profile?`)) return;
    const employees = read("employees");
    const index = employees.findIndex(item => item.id === employee.id || item.employeeCode === employee.employeeCode);
    if (index >= 0) {
      employees[index].vaultDocumentIds = (employees[index].vaultDocumentIds || []).filter(idItem => idItem !== doc.id);
      write("employees", employees);
    }
    try {
      storage.update("vault_documents", doc.id, { is_deleted: true });
      if (doc.fileId) await deleteVaultFile(doc.fileId);
    } catch (error) {
      console.warn("Could not delete Vault document entry:", error);
    }
    audit("delete", "employees", employee, user, `Removed document "${doc.name}" from ${employee.employeeCode}.`);
    render();
  }

  function render() {
    const employee = findEmployee();
    if (!employee) {
      root.innerHTML = `<section class="erp-module">
        <div class="erp-card">
          <h1>Employee not found</h1>
          <p>The requested employee record could not be found in Employee Master.</p>
          <a class="erp-btn erp-btn-secondary" href="./employees.html">Back to Employee Master</a>
        </div>
      </section>`;
      return;
    }

    const docs = getEmployeeDocuments(employee);
    const netSalary = Math.max(0, Number(employee.salary || 0) + Number(employee.allowances || 0) - Number(employee.standardDeductions || 0));
    const leaveRows = read("leave_requests").filter(item => item.employee === employee.name);
    const attendanceRows = read("attendance").filter(item => item.employee === employee.name).sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))).slice(0, 10);
    const payrollRows = read("payroll").filter(item => item.employee === employee.name);
    const onboarding = read("onboarding").find(item => item.employeeCode === employee.employeeCode || item.employee === employee.name);

    const personalCard = `<article class="erp-card">
      <div class="erp-card-header">
        <div>
          <h2>Personal Information</h2>
          <p>Identity, contact details and emergency contact information.</p>
        </div>
        ${canEdit ? '<button type="button" class="erp-btn erp-btn-secondary" data-edit-section="personal">Edit Personal Info</button>' : ""}
      </div>
      <div class="hrms-profile-grid">
        ${profileFieldCard("Full Name", employee.name)}
        ${profileFieldCard("Date of Birth", employee.dob ? formatDate(employee.dob) : "—")}
        ${profileFieldCard("Gender", employee.gender)}
        ${profileFieldCard("Marital Status", employee.maritalStatus)}
        ${profileFieldCard("Blood Group", employee.bloodGroup)}
        ${profileFieldCard("National ID / Passport", employee.nid)}
        ${profileFieldCard("Nationality", employee.nationality)}
        ${profileFieldCard("Work Email", employee.email)}
        ${profileFieldCard("Personal Email", employee.personalEmail)}
        ${profileFieldCard("Phone", employee.phone)}
        ${profileFieldCard("Emergency Contact", employee.emergencyContactName)}
        ${profileFieldCard("Emergency Phone", employee.emergencyContactPhone)}
        ${profileFieldCard("Present Address", employee.address, true)}
      </div>
    </article>`;

    const employmentCard = `<article class="erp-card">
      <div class="erp-card-header">
        <div>
          <h2>Employee Information</h2>
          <p>Role, department, tenure, compensation and bank details.</p>
        </div>
        ${canEdit ? '<button type="button" class="erp-btn erp-btn-secondary" data-edit-section="employment">Edit Employee Info</button>' : ""}
      </div>
      <div class="hrms-profile-grid">
        ${profileFieldCard("Employee ID", employee.employeeCode)}
        ${profileFieldCard("Department", employee.department)}
        ${profileFieldCard("Designation", employee.designation)}
        ${profileFieldCard("Contract Type", employee.contractType)}
        ${profileFieldCard("Joining Date", formatDate(employee.joinDate))}
        ${profileFieldCard("Probation End", employee.probationEnd ? formatDate(employee.probationEnd) : "—")}
        ${profileFieldCard("Reporting Manager", employee.reportingManager)}
        ${profileFieldCard("Work Location", employee.workLocation)}
        ${profileFieldCard("Employment Status", employee.status)}
        ${profileFieldCard("Monthly Basic Salary", money(employee.salary))}
        ${profileFieldCard("Monthly Allowances", money(employee.allowances))}
        ${profileFieldCard("Standard Deductions", money(employee.standardDeductions))}
        ${profileFieldCard("Estimated Net Pay", money(netSalary))}
        ${profileFieldCard("Bank Account", employee.bankAccount)}
        ${profileFieldCard("Record Source", employee.source || "Direct Entry")}
      </div>
    </article>`;

    const documentsCard = `<article class="erp-card">
      <div class="erp-card-header">
        <div>
          <h2>Uploaded Documents (${docs.length})</h2>
          <p>NID, contracts, certificates and onboarding files stored in Document Vault.</p>
        </div>
        ${can(roleId, "documents", "view") ? `<a class="erp-btn erp-btn-secondary" href="${esc(routeUrl("documents"))}">Open Document Vault</a>` : ""}
      </div>
      ${canEdit || can(roleId, "employees", "create") ? `
        <form class="hrms-upload-bar" data-doc-upload>
          <label class="erp-field">
            <span>Document Title</span>
            <input type="text" name="docTitle" placeholder="e.g. National ID Card">
          </label>
          <label class="erp-field">
            <span>Category</span>
            <select name="docCategory">
              <option value="NID">NID</option>
              <option value="Contract">Contract</option>
              <option value="Deed">Deed</option>
              <option value="Invoice">Invoice</option>
              <option value="Other">Other</option>
            </select>
          </label>
          <label class="erp-field">
            <span>Select File (PDF, Image, Office)</span>
            <input type="file" name="docFile" required accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx">
          </label>
          <button type="submit" class="erp-btn erp-btn-primary">Upload Document</button>
        </form>
      ` : ""}
      <div class="hrms-doc-list">
        ${docs.length ? docs.map(doc => `
          <div class="hrms-doc-row">
            <div class="hrms-doc-meta">
              <strong>${esc(doc.name)}</strong>
              <small>${esc(doc.category || "Other")} · ${esc(doc.fileName || "file")} · ${formatBytes(doc.fileSize)} · Uploaded ${formatDate(String(doc.created_at || doc.createdAt || "").slice(0, 10))} by ${esc(doc.uploadedByName || "HR")}</small>
            </div>
            <div class="erp-row-actions">
              <button type="button" class="erp-btn erp-btn-small" data-doc-view="${esc(doc.id)}">View</button>
              <button type="button" class="erp-btn erp-btn-small" data-doc-download="${esc(doc.id)}">Download</button>
              ${canEdit ? `<button type="button" class="erp-btn erp-btn-small" data-doc-delete="${esc(doc.id)}">Remove</button>` : ""}
            </div>
          </div>
        `).join("") : '<div class="erp-empty">No uploaded documents linked to this employee yet.</div>'}
      </div>
    </article>`;

    const leaveAttendanceCard = `<article class="erp-card">
      <div class="erp-card-header"><div><h2>Leave &amp; Attendance</h2><p>Recent leave requests and attendance entries for ${esc(employee.name)}.</p></div></div>
      <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Leave Type</th><th>From</th><th>To</th><th>Days</th><th>Status</th></tr></thead><tbody>
        ${leaveRows.length ? leaveRows.map(item => `<tr><td>${esc(item.leaveType)}</td><td>${formatDate(item.from)}</td><td>${formatDate(item.to)}</td><td>${esc(item.days)}</td><td><span class="erp-status">${esc(item.status)}</span></td></tr>`).join("") : '<tr><td colspan="5" class="erp-empty">No leave requests recorded.</td></tr>'}
      </tbody></table></div>
      <div class="erp-table-wrap" style="margin-top:16px"><table class="erp-table"><thead><tr><th>Date</th><th>Shift</th><th>Check-in</th><th>Check-out</th><th>Hours</th><th>Status</th></tr></thead><tbody>
        ${attendanceRows.length ? attendanceRows.map(item => `<tr><td>${formatDate(item.date)}</td><td>${esc(item.shift)}</td><td>${esc(item.checkIn || "—")}</td><td>${esc(item.checkOut || "—")}</td><td>${esc(item.hours || 0)}</td><td><span class="erp-status">${esc(item.status)}</span></td></tr>`).join("") : '<tr><td colspan="6" class="erp-empty">No attendance records found.</td></tr>'}
      </tbody></table></div>
    </article>`;

    const onboardingPayrollCard = `<article class="erp-card">
      <div class="erp-card-header"><div><h2>Onboarding &amp; Payroll</h2><p>Checklist progress and payroll history.</p></div></div>
      ${onboarding ? `
        <div class="hrms-profile-grid" style="margin-bottom:16px">
          ${profileFieldCard("Onboarding Status", onboarding.status)}
          ${profileFieldCard("Start Date", formatDate(onboarding.startDate))}
          ${profileFieldCard("Probation End", formatDate(onboarding.probationEnd))}
          ${profileFieldCard("Training Plan", onboarding.training)}
          ${profileFieldCard("Checklist", onboarding.checklist, true)}
        </div>
      ` : '<p style="margin-bottom:14px">No onboarding checklist linked to this employee.</p>'}
      <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Month</th><th>Basic</th><th>Allowances</th><th>Deductions</th><th>Net Pay</th><th>Status</th></tr></thead><tbody>
        ${payrollRows.length ? payrollRows.map(item => `<tr><td>${esc(item.month)}</td><td>${money(item.basic)}</td><td>${money(item.allowances)}</td><td>${money(item.deductions)}</td><td>${money(item.net)}</td><td><span class="erp-status">${esc(item.status)}</span></td></tr>`).join("") : '<tr><td colspan="6" class="erp-empty">No payroll records generated yet.</td></tr>'}
      </tbody></table></div>
    </article>`;

    const historyEvents = [
      ...(Array.isArray(employee.employmentHistory) ? employee.employmentHistory : []),
      ...(employee.joinDate ? [{ title: "Joined Company", date: employee.joinDate, detail: `${employee.designation || "Role"} · ${employee.department || "Department"} (${employee.contractType || "Permanent"})` }] : []),
      ...(onboarding?.probationConfirmed ? [{ title: "Probation Confirmed", date: String(onboarding.probationConfirmedAt || "").slice(0, 10) || todayISO(), detail: "Transitioned to Permanent employment" }] : []),
      ...payrollRows.filter(p => ["Approved", "Paid"].includes(p.status)).slice(0, 3).map(p => ({
        title: `Payroll ${p.status} (${p.month})`,
        date: `${p.month}-28`,
        detail: `Net disbursed: ${money(p.net)}`
      }))
    ];

    const historyCard = `<article class="erp-card">
      <div class="erp-card-header"><div><h2>Employment History</h2><p>Career milestones, onboarding events, probation confirmations and payroll releases.</p></div></div>
      <div class="hrms-timeline">
        ${historyEvents.length ? historyEvents.map(item => `
          <div class="hrms-timeline-item">
            <strong>${esc(item.title)}</strong>
            <small>${item.date ? formatDate(String(item.date).slice(0, 10)) : "—"} · ${esc(item.detail || "")}</small>
          </div>
        `).join("") : '<div class="erp-empty">No employment milestones recorded yet.</div>'}
      </div>
    </article>`;

    const sectionsMarkup = activeTab === "personal"
      ? personalCard
      : activeTab === "employment"
        ? employmentCard
        : activeTab === "documents"
          ? documentsCard
          : activeTab === "leave-attendance"
            ? leaveAttendanceCard
            : activeTab === "onboarding-payroll"
              ? onboardingPayrollCard
              : activeTab === "history"
                ? historyCard
                : `${personalCard}${employmentCard}${documentsCard}${historyCard}`;

    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div>
          <span class="erp-section-eyebrow">EMPLOYEE PROFILE</span>
          <h1>${esc(employee.name)} ${employee.source ? `<span class="hrms-source-badge">${esc(employee.source)}</span>` : ""}</h1>
          <p>${esc(employee.employeeCode)} · ${esc(employee.designation)} · ${esc(employee.department)}</p>
        </div>
        <div class="erp-module-actions">
          <button type="button" class="erp-btn erp-btn-secondary" data-export-profile>Export CSV</button>
          <a class="erp-btn erp-btn-secondary" href="./employees.html">← Back to Employee Master</a>
        </div>
      </div>

      <article class="erp-card hrms-workspace-card">
        <div class="erp-stat-grid">
          <div class="erp-stat-card"><span>Designation</span><strong>${esc(employee.designation)}</strong></div>
          <div class="erp-stat-card"><span>Joining Date</span><strong>${formatDate(employee.joinDate)}</strong></div>
          <div class="erp-stat-card"><span>Net Monthly Pay</span><strong>${money(netSalary)}</strong></div>
          <div class="erp-stat-card"><span>Uploaded Documents</span><strong>${docs.length}</strong></div>
          <div class="erp-stat-card"><span>Status</span><strong>${esc(employee.status)}</strong></div>
        </div>
      </article>

      <nav class="hrms-detail-tabs" role="tablist">
        ${[
          ["all", "Full Profile"],
          ["personal", "Personal Information"],
          ["employment", "Employee Information"],
          ["documents", `Uploaded Documents (${docs.length})`],
          ["leave-attendance", "Leave & Attendance"],
          ["onboarding-payroll", "Onboarding & Payroll"],
          ["history", `Employment History (${historyEvents.length})`]
        ].map(([tabId, label]) => `
          <button type="button" data-profile-tab="${tabId}" class="${activeTab === tabId ? "is-active" : ""}">${esc(label)}</button>
        `).join("")}
      </nav>

      <div class="hrms-profile-sections">
        ${sectionsMarkup}
      </div>
    </section>`;

    root.querySelector("[data-export-profile]")?.addEventListener("click", () => {
      const exportFields = [...EMPLOYEE_EMPLOYMENT_FIELDS, ...EMPLOYEE_PERSONAL_FIELDS];
      const headers = [...exportFields.map(f => f[1]), "Uploaded Documents"];
      const row = [...exportFields.map(f => csvEscape(employee[f[0]] ?? "")), csvEscape(docs.map(d => d.name).join("; "))];
      const csv = [headers.map(csvEscape).join(","), row.join(",")].join("\r\n");
      downloadFile(`${employee.employeeCode || employee.name || "employee"}-profile.csv`, csv, "text/csv");
    });

    root.querySelectorAll("[data-profile-tab]").forEach(button => {
      button.addEventListener("click", () => {
        activeTab = button.dataset.profileTab;
        render();
      });
    });

    root.querySelectorAll("[data-edit-section]").forEach(button => {
      button.addEventListener("click", () => openSectionEditModal(employee, button.dataset.editSection));
    });

    root.querySelector("[data-doc-upload]")?.addEventListener("submit", event => {
      event.preventDefault();
      handleDocumentUpload(event.currentTarget, employee);
    });

    root.querySelectorAll("[data-doc-view]").forEach(button => {
      button.addEventListener("click", () => {
        const doc = docs.find(item => item.id === button.dataset.docView);
        if (doc) openOrDownloadDocument(doc, false);
      });
    });

    root.querySelectorAll("[data-doc-download]").forEach(button => {
      button.addEventListener("click", () => {
        const doc = docs.find(item => item.id === button.dataset.docDownload);
        if (doc) openOrDownloadDocument(doc, true);
      });
    });

    root.querySelectorAll("[data-doc-delete]").forEach(button => {
      button.addEventListener("click", () => {
        const doc = docs.find(item => item.id === button.dataset.docDelete);
        if (doc) removeEmployeeDocument(doc, employee);
      });
    });
  }

  render();
  return { destroy() { modal?.remove(); root.innerHTML = ""; }, refresh: render };
}
