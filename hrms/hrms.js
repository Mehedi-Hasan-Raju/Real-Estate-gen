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
  isVaultFileTypeAllowed,
  saveVaultFile,
  VAULT_FILE_MAX_SIZE
} from "../assets/js/core/document-vault-files.js";
import { getActiveApprovalWorkflow } from "../administration/approvals.js";

const PREFIX = "erp-hrms-";
const AREAS = {
  employees: { title:"Employee Master", key:"employees", fields:[
    ["employeeCode","Employee ID","text",true],["name","Full name","text",true],
    ["email","Email","email",true],["phone","Phone","text",false],
    ["department","Department","text",true],["designation","Designation","text",true],
    ["salary","Monthly basic salary","number",true],["allowances","Monthly allowances","number",false],
    ["standardDeductions","Standard deductions","number",false],["bankAccount","Bank account","text",false],
    ["contractType","Contract type","select:Permanent|Contract|Probation|Intern",true],
    ["joinDate","Joining date","date",true],["status","Status","select:Active|On Leave|Resigned",true]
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
    ["stage","Pipeline stage","select:Applied|Shortlisted|Interview|Offer|Hired|Rejected",true],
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
    { employeeCode:"EMP-001",name:"Ayesha Rahman",email:"ayesha.rahman@estatepro.bd",phone:"+880 1700-000001",department:"Management",designation:"General Manager",salary:120000,allowances:18000,standardDeductions:6000,bankAccount:"AC-001-1200",contractType:"Full-Time",joinDate:"2020-01-15",status:"Active" },
    { employeeCode:"EMP-002",name:"Farzana Islam",email:"farzana.islam@estatepro.bd",phone:"+880 1700-000002",department:"HR",designation:"HR Executive",salary:65000,allowances:9000,standardDeductions:3000,bankAccount:"AC-002-1200",contractType:"Full-Time",joinDate:"2021-03-08",status:"Active" },
    { employeeCode:"EMP-003",name:"Tanvir Ahmed",email:"tanvir.ahmed@estatepro.bd",phone:"+880 1700-000003",department:"Sales",designation:"Sales Executive",salary:75000,allowances:12000,standardDeductions:4000,bankAccount:"AC-003-1200",contractType:"Full-Time",joinDate:"2022-06-20",status:"Active" },
    { employeeCode:"EMP-004",name:"Nusrat Jahan",email:"nusrat.jahan@estatepro.bd",phone:"+880 1700-000004",department:"Accounts",designation:"Accountant",salary:70000,allowances:10000,standardDeductions:3500,bankAccount:"AC-004-1200",contractType:"Full-Time",joinDate:"2023-02-12",status:"On Leave" },
    { employeeCode:"EMP-005",name:"Imran Hossain",email:"imran.hossain@estatepro.bd",phone:"+880 1700-000005",department:"Projects",designation:"Project Manager",salary:100000,allowances:15000,standardDeductions:5000,bankAccount:"AC-005-1200",contractType:"Full-Time",joinDate:"2024-09-01",status:"Active" },
    { employeeCode:"EMP-006",name:"Sadia Karim",email:"sadia.karim@estatepro.bd",phone:"+880 1700-000006",department:"Architecture",designation:"Architect",salary:90000,allowances:13000,standardDeductions:4500,bankAccount:"AC-006-1200",contractType:"Full-Time",joinDate:"2025-07-10",status:"Active" },
    { employeeCode:"EMP-007",name:"Demo Employee",email:"demo.employee@estatepro.bd",phone:"+880 1700-000007",department:"Procurement",designation:"Procurement Officer",salary:68000,allowances:8000,standardDeductions:3000,bankAccount:"AC-007-1200",contractType:"Permanent",joinDate:"2026-01-05",status:"Active" }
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

  if (localStorage.getItem(DEMO_UPGRADE_KEY)) return;
  DEMO_RECORDS.employees.forEach(seed => {
    const record = employees.find(item => item.employeeCode === seed.employeeCode);
    if (!record) return;
    ["allowances", "standardDeductions", "bankAccount"].forEach(key => {
      if (record[key] === undefined) record[key] = seed[key];
    });
  });
  write("employees", employees);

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

  const candidates = read("candidates");
  candidates.filter(item => String(item.id || "").startsWith("HR-recruitment-")).forEach(candidate => {
    const sample = DEMO_RECORDS.recruitment.find(item => item.email === candidate.email);
    if (sample) {
      if (!candidate.department) candidate.department = sample.department;
      if (!candidate.offerStatus) candidate.offerStatus = "Not Started";
    }
  });
  write("candidates", candidates);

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
  const hiredCandidates = read("candidates").filter(item => item.stage === "Hired" || item.offerStatus === "Joined");
  const hiredEmployees = read("employees");
  const onboardings = read("onboarding");
  hiredCandidates.forEach(candidate => {
    const employee = hiredEmployees.find(item =>
      item.id === candidate.employeeId ||
      item.email && item.email.toLowerCase() === String(candidate.email || "").toLowerCase()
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

function notify({ title, message, role, module }) {
  try {
    notifications.create({
      title,
      message,
      recipientRole: role || null,
      module,
      type: "info"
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
  let modal = null;
  const allowed = action =>
    can(roleId, activeArea, action) ||
    (activeArea === "employees" && can(roleId, "team", action));
  const all = () => read(AREAS[activeArea].key);
  const saveRows = rows => write(AREAS[activeArea].key, rows);
  const employeeNames = () => read("employees").map(employee => employee.name).filter(Boolean);

  function visibleRows() {
    const records = all();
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
    } else if (activeArea === "recruitment") {
      if (allowed("create")) {
        buttons.push('<button class="erp-btn erp-btn-secondary" data-action="add-job">+ Job post</button>');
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
      const jobs = read("job_posts");
      return `<div class="erp-card hrms-workspace-card"><div class="erp-card-header"><div><h2>Open job posts</h2><p>${jobs.filter(job => job.status === "Open").length} open roles · ${jobs.reduce((sum, job) => sum + Number(job.openings || 0), 0)} planned openings</p></div></div>
        <div class="hrms-job-grid">${jobs.map(job => `<article class="erp-stat-card"><span>${esc(job.department || "General")}</span><strong>${esc(job.title)}</strong><small>${Number(job.openings) || 1} opening(s) · closes ${formatDate(job.dueDate)}</small></article>`).join("") || "<p>No job posts yet.</p>"}</div>
      </div>`;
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

  function render() {
    const cfg = AREAS[activeArea];
    const rows = visibleRows().filter(record =>
      JSON.stringify(record).toLowerCase().includes(query.toLowerCase())
    );
    const tableFields = cfg.fields.filter(([name]) => !["status", "stage"].includes(name)).slice(0, 5);
    const emptyMessage = activeArea === "employee-self-service"
      ? "No self-service requests are linked to your account yet."
      : "No records yet. Add the first record to begin.";
    root.innerHTML = `<section class="erp-module">
      <div class="erp-module-heading">
        <div><span class="erp-section-eyebrow">PEOPLE & OPERATIONS</span><h1>${esc(cfg.title)}</h1><p>Connected HR workflows with approval, employee and finance records.</p></div>
        <div class="erp-module-actions${activeArea === "payroll" ? " hrms-payroll-actions" : ""}">${renderToolbar()}</div>
      </div>
      ${workspaceMarkup()}
      <div class="erp-stat-grid">
        <article class="erp-stat-card"><span>Total records</span><strong>${visibleRows().length}</strong></article>
        <article class="erp-stat-card"><span>Active / approved</span><strong>${visibleRows().filter(row => /active|approved|paid|completed|published|hired/i.test(row.status || row.stage || "")).length}</strong></article>
        <article class="erp-stat-card"><span>Pending review</span><strong>${visibleRows().filter(row => /pending|submitted|in review|draft|calculated/i.test(row.status || row.stage || "")).length}</strong></article>
      </div>
      <div class="erp-card">
        <div class="erp-card-header"><div><h2>${esc(cfg.title)} register</h2><p>Workflow actions are available according to your permissions.</p></div><input class="erp-search" data-search placeholder="Search records..." value="${esc(query)}"></div>
        <div class="erp-table-wrap"><table class="erp-table"><thead><tr>${tableFields.map(field => `<th>${esc(field[1])}</th>`).join("")}<th>Status</th><th>Actions</th></tr></thead><tbody>
          ${rows.length ? rows.map(record => {
            const status = activeArea === "recruitment" ? record.stage : record.status || record.stage || "Recorded";
            return `<tr>${tableFields.map(field => `<td>${esc(record[field[0]] || "—")}</td>`).join("")}<td><span class="erp-status" data-status="${esc(status)}">${esc(status)}</span></td><td class="erp-row-actions">${actionsFor(record)}</td></tr>`;
          }).join("") : `<tr><td colspan="${tableFields.length + 2}" class="erp-empty">${esc(emptyMessage)}</td></tr>`}
        </tbody></table></div>
      </div>
      ${activeArea === "recruitment" ? renderJobRegister() : ""}
    </section>`;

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

  function renderJobRegister() {
    const jobs = read("job_posts");
    return `<div class="erp-card hrms-workspace-card"><div class="erp-card-header"><div><h2>Job post register</h2><p>Manage openings used by the candidate pipeline.</p></div></div>
      <div class="erp-table-wrap"><table class="erp-table"><thead><tr><th>Position</th><th>Department</th><th>Openings</th><th>Closing date</th><th>Status</th></tr></thead><tbody>
        ${jobs.map(job => `<tr><td>${esc(job.title)}</td><td>${esc(job.department)}</td><td>${Number(job.openings) || 1}</td><td>${formatDate(job.dueDate)}</td><td>${esc(job.status)}</td></tr>`).join("") || '<tr><td colspan="5">No job posts.</td></tr>'}
      </tbody></table></div></div>`;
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
      name !== "status" &&
      !(activeArea === "recruitment" && ["stage", "interviewScore", "interviewFeedback", "offerStatus"].includes(name)) &&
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

  function candidateStage(recordId) {
    if (!can(roleId, "recruitment", "edit")) return;
    const candidates = read("candidates");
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
    write("candidates", candidates);
    audit("update", "candidates", candidate, user, `Candidate moved to ${candidate.stage}.`);
    render();
  }

  function updateCandidateOffer(recordId, action) {
    const candidates = read("candidates");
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
    write("candidates", candidates);
    audit(action, "candidates", candidate, user, `Offer status changed to ${next}.`);
    render();
  }

  function markCandidateJoined(recordId) {
    if (!can(roleId, "recruitment", "edit")) return;
    const candidates = read("candidates");
    const candidate = candidates.find(item => item.id === recordId);
    if (!candidate || candidate.offerStatus !== "Accepted") return;
    const employees = read("employees");
    let employee = employees.find(item => item.email && item.email.toLowerCase() === String(candidate.email || "").toLowerCase());
    const joinDate = candidate.joiningDate || todayISO();
    if (joinDate > todayISO()) {
      alert(`The candidate is scheduled to join on ${formatDate(joinDate)}. Mark joined on or after that date.`);
      return;
    }
    if (!employee) {
      employee = {
        id: id(),
        employeeCode: `EMP-${Date.now().toString().slice(-6)}`,
        name: candidate.candidate,
        email: candidate.email,
        phone: candidate.phone || "",
        department: candidate.department || candidate.position,
        designation: candidate.position,
        salary: Number(candidate.expectedSalary || 0),
        allowances: 0,
        standardDeductions: 0,
        bankAccount: "",
        contractType: "Probation",
        joinDate,
        status: "Active",
        sourceCandidateId: candidate.id,
        createdAt: new Date().toISOString()
      };
      employees.unshift(employee);
      write("employees", employees);
    }
    const onboardings = read("onboarding");
    const probationEnd = new Date(`${joinDate}T00:00:00`);
    probationEnd.setMonth(probationEnd.getMonth() + 6);
    const onboarding = onboardings.find(item =>
      item.sourceCandidateId === candidate.id || item.employee === employee.name
    );
    if (onboarding) {
      onboarding.employeeCode = employee.employeeCode;
      onboarding.sourceCandidateId = candidate.id;
      onboarding.startDate = joinDate;
      onboarding.probationEnd = localDateISO(probationEnd);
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
        probationEnd: localDateISO(probationEnd),
        status: joinDate > todayISO() ? "Not Started" : "In Progress",
        createdAt: new Date().toISOString()
      });
    }
    write("onboarding", onboardings);
    candidate.stage = "Hired";
    candidate.offerStatus = "Joined";
    candidate.joinedAt = new Date().toISOString();
    candidate.employeeId = employee.id;
    write("candidates", candidates);
    audit("hire", "candidates", candidate, user, `Candidate joined and employee ${employee.employeeCode} plus onboarding record created.`);
    render();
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
    if (action === "candidate-next") return candidateStage(recordId);
    if (action === "offer-approve") return updateCandidateOffer(recordId, "approve");
    if (action === "offer-send") return updateCandidateOffer(recordId, "send");
    if (action === "offer-accept") return updateCandidateOffer(recordId, "accept");
    if (action === "candidate-join") return markCandidateJoined(recordId);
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
export const initEmployeeSelfServiceModule = (root, role, user) => initHRMSModule(root, role, user, "employee-self-service");
export const initPettyCashModule = (root, role, user) => initHRMSModule(root, role, user, "petty-cash");
export const initMeetingRoomsModule = (root, role, user) => initHRMSModule(root, role, user, "meeting-rooms");
export const initInternalChatModule = (root, role, user) => initHRMSModule(root, role, user, "internal-chat");
