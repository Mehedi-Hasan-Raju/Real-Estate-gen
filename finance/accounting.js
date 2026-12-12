import { permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";
import {
  deleteVaultFile,
<<<<<<< HEAD
=======
  getVaultFile,
>>>>>>> 7249f9c (create real-estate inventory)
  isVaultFileTypeAllowed,
  saveVaultFile,
  VAULT_FILE_MAX_SIZE
} from "../assets/js/core/document-vault-files.js";
<<<<<<< HEAD

const KEY = "estatepro_phase5_";
const FINANCE_DEMO_MARKER = "estatepro_accounting_demo_v1";
const FINANCE_APPROVAL_WORKFLOW_ID = "workflow_finance_posting";

const MODULES = {
  "journal-entries": {
    title: "Journal / Contra Entries",
=======
import { ensureProcurementApprovalWorkflows } from "../administration/approvals.js";

const KEY = "estatepro_phase5_";
const PROCUREMENT_KEY = "erp_proc_";
const FINANCE_DEMO_MARKER = "estatepro_accounting_demo_v1";
const FINANCE_APPROVAL_WORKFLOW_ID = "workflow_finance_posting";
const DEFAULT_LEDGER_ACCOUNTS = [
  "Cash on Hand",
  "Petty Cash",
  "Bank - Operating Account",
  "Bank - Project Account",
  "Construction Expense",
  "Site Expense",
  "Construction in Progress",
  "Inventory - Construction Materials",
  "Accounts Receivable",
  "Accounts Payable",
  "Customer Advances",
  "Deferred Revenue",
  "Input VAT",
  "VAT Payable",
  "Retained Earnings"
];

const MODULES = {
  "journal-entries": {
    title: "Journal & Contra Entries",
>>>>>>> 7249f9c (create real-estate inventory)
    group: "Accounting",
    collection: "journals",
    fields: [
      ["date", "Entry date", "date", true],
      ["reference", "Reference", "text", true],
      ["entryType", "Entry type", "select:Journal|Contra", true],
      ["description", "Description", "textarea", true],
      ["project", "Project", "text"],
      ["tower", "Tower", "text"],
      ["phase", "Project phase", "text"],
      ["unit", "Unit / parcel", "text"],
      ["customer", "Customer", "text"],
      ["vendor", "Vendor", "text"],
      ["budgetHead", "Budget head", "text"],
      ["attachmentRef", "Vault document ID", "text"]
    ]
  },

  "accounts-payable": {
    title: "Accounts Payable",
    group: "Accounting",
    collection: "ap",
<<<<<<< HEAD
    fields: [
      ["vendor", "Vendor", "text", true],
      ["invoiceNo", "Vendor invoice no.", "text", true],
      ["billDate", "Bill date", "date", true],
      ["dueDate", "Due date", "date", true],
      ["project", "Project", "text"],
      ["tower", "Tower", "text"],
      ["phase", "Project phase", "text"],
      ["budgetHead", "Budget head", "text"],
      ["amount", "Invoice amount", "number", true],
      ["attachmentRef", "Document Vault ID", "text"]
    ]
=======
    fields: []
>>>>>>> 7249f9c (create real-estate inventory)
  },

  "accounts-receivable": {
    title: "Accounts Receivable",
    group: "Accounting",
    collection: "ar",
    fields: [
      ["customer", "Customer", "text", true],
      ["installmentRef", "Installment reference", "text", true],
      ["bookingRef", "Booking / unit reference", "text", true],
      ["project", "Project", "text"],
      ["unit", "Unit / parcel", "text"],
      ["revenueEvent", "Revenue event", "select:Installment|Handover", true],
      ["dueDate", "Due date", "date", true],
      ["amount", "Due amount", "number", true],
      ["penalty", "Penalty", "number"],
      ["discount", "Discount", "number"],
      ["description", "Description", "text"]
    ]
  },

  "financial-log": {
    title: "Financial Log",
    group: "Accounting",
    collection: "financial_log",
    fields: []
  },

  "project-costing": {
    title: "Project Costing",
    group: "Finance",
    collection: "costs",
    fields: [
      ["project", "Project", "text", true],
      ["tower", "Tower", "text"],
      ["phase", "Project phase", "text"],
      ["budgetHead", "Budget head", "text", true],
      ["reference", "Source reference", "text"],
      ["amount", "Cost amount", "number", true],
      ["date", "Cost date", "date", true],
      ["vendor", "Vendor / payee", "text"],
      ["note", "Note", "textarea"]
    ]
  },

  "budgets": {
    title: "Budget vs Actual",
    group: "Finance",
    collection: "budgets",
    fields: [
      ["project", "Project", "text", true],
      ["tower", "Tower", "text"],
      ["budgetHead", "Budget head", "text", true],
      ["period", "Budget period", "text", true],
      ["budgetAmount", "Approved budget", "number", true]
    ]
  },

  "revenue-recognition": {
    title: "Revenue Recognition",
    group: "Finance",
    collection: "revenue_policies",
    fields: [
      ["name", "Policy name", "text", true],
      ["bookingPercent", "Booking recognition (%)", "number"],
      ["installmentPercent", "Installment recognition (%)", "number"],
      ["handoverPercent", "Handover recognition (%)", "number"],
      ["effectiveFrom", "Effective from", "date", true],
      ["status", "Status", "select:Active|Inactive", true],
      ["notes", "Policy notes", "textarea"]
    ]
  },

  "financial-statements": {
    title: "Financial Statements",
    group: "Finance",
    collection: "statements",
    fields: []
  }
};

const AREAS = Object.keys(MODULES);

const money = value =>
  Number(value || 0).toLocaleString("en-BD", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const num = value =>
  Number.isFinite(Number(value)) ? Number(value) : 0;

const createId = () =>
  crypto.randomUUID?.() ||
  `FIN-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const escapeHTML = value =>
  String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);

const read = collection => {
  const raw = localStorage.getItem(KEY + collection);
  if (!raw) return [];

  const value = JSON.parse(raw);
  if (!Array.isArray(value)) {
    throw new Error(`Accounting data for "${collection}" must be a list.`);
  }

  return value;
};

const write = (collection, rows) => {
  localStorage.setItem(KEY + collection, JSON.stringify(rows));
};

const timestamp = () => new Date().toISOString();

const today = () => new Date().toISOString().slice(0, 10);

/* -------------------------------------------------------
   AUDIT LOG
------------------------------------------------------- */

function audit(action, collection, record, description) {
  try {
    storage.logActivity(
      action,
      `phase5_${collection}`,
      record?.id || "",
      {
        user_id: window.__erpAccountingUser?.id || "prototype-user",
        description
      }
    );
  } catch (error) {
    console.warn("Accounting audit log unavailable:", error);
  }
}

/* -------------------------------------------------------
   STORAGE HELPERS
------------------------------------------------------- */

function createRecord(collection, data) {
  if (collection === "financial_log") {
    throw new Error("Financial log entries can only be written by the posting engine.");
  }

  const rows = read(collection);

  const record = {
    id: createId(),
    ...data,
    createdAt: timestamp(),
    createdBy: window.__erpAccountingUser?.name || "Accounts"
  };

  rows.unshift(record);
  write(collection, rows);

  audit(
    "CREATE",
    collection,
    record,
    `${collection} record created`
  );

  return record;
}

function updateRecord(collection, recordId, patch) {
  if (collection === "financial_log") {
    throw new Error("Financial log entries are immutable.");
  }

  const rows = read(collection);

  const index = rows.findIndex(item => item.id === recordId);

  if (index === -1) {
    return null;
  }
  if (collection === "journals" && rows[index].status === "Posted") {
    throw new Error("Posted journal entries are immutable; create a reversal instead.");
  }
<<<<<<< HEAD
=======
  if (collection === "contra_entries" && rows[index].status === "Posted") {
    throw new Error("Posted contra entries are immutable.");
  }
>>>>>>> 7249f9c (create real-estate inventory)

  rows[index] = {
    ...rows[index],
    ...patch,
    updatedAt: timestamp()
  };

  write(collection, rows);

  audit(
    "UPDATE",
    collection,
    rows[index],
    `${collection} record updated`
  );

  return rows[index];
}

function can(role, moduleId, action = "view") {
  return permissions.can(role, moduleId, action);
}

<<<<<<< HEAD
async function createFinanceVaultAttachment(file, data, user, role) {
=======
export async function createFinanceVaultAttachment(file, data, user, role) {
>>>>>>> 7249f9c (create real-estate inventory)
  if (file.size > VAULT_FILE_MAX_SIZE) {
    throw new Error("Finance attachments must be 10 MB or smaller.");
  }
  if (!isVaultFileTypeAllowed(file)) {
    throw new Error("This file type is not supported by Document Vault.");
  }

  const fileId = createId();
  await saveVaultFile(fileId, file);

  try {
    return storage.create("vault_documents", {
      name: `${data.reference} attachment`,
      category: "Finance",
      project: data.project || "",
      fileId,
      fileName: file.name,
      fileSize: file.size,
      mimeType: file.type,
      version: 1,
      versions: [],
      accessRoles: [...new Set(["admin", "accounts", role])],
      uploadedBy: user?.id || "prototype-user",
      uploadedByName: user?.name || "Accounts",
      is_deleted: false
    });
  } catch (error) {
    try {
      await deleteVaultFile(fileId);
    } catch (cleanupError) {
      console.error("Unable to clean up failed finance attachment:", cleanupError);
    }
    throw error;
  }
}

/* -------------------------------------------------------
   ACCOUNTING POSTING ENGINE

   All posted financial transactions:
   - Must contain at least two lines.
   - Must have equal debit and credit.
   - Are written to the Journal collection.
   - Are written to the immutable Financial Log.
   - Cannot be edited or deleted through this module.
------------------------------------------------------- */

function postTransaction({
  date = today(),
  reference,
  description,
  project = "",
  tower = "",
  phase = "",
  unit = "",
  customer = "",
  vendor = "",
  source = "Manual",
  entryType = "System",
  attachmentRef = "",
  workflowId = "",
  approvalHistory = [],
<<<<<<< HEAD
=======
  history = [],
>>>>>>> 7249f9c (create real-estate inventory)
  reversalOf = null,
  lines
}) {
  if (!Array.isArray(lines) || lines.length < 2) {
    throw new Error("At least two journal lines are required.");
  }
<<<<<<< HEAD
=======
  if (!Array.isArray(history)) {
    throw new Error("Journal history must be a list.");
  }
>>>>>>> 7249f9c (create real-estate inventory)

  const normalizedLines = lines.map(line => ({
    account: String(line.account || "").trim(),
    debit: num(line.debit),
    credit: num(line.credit),
    budgetHead: line.budgetHead || ""
  }));

  const invalidLine = normalizedLines.some(line =>
    !line.account ||
    line.debit < 0 ||
    line.credit < 0 ||
    line.debit + line.credit <= 0 ||
    (line.debit > 0 && line.credit > 0)
  );

  if (invalidLine) {
    throw new Error("Invalid journal line.");
  }

  const totalDebit = normalizedLines.reduce(
    (sum, line) => sum + line.debit,
    0
  );

  const totalCredit = normalizedLines.reduce(
    (sum, line) => sum + line.credit,
    0
  );

  if (
    totalDebit <= 0 ||
    Math.abs(totalDebit - totalCredit) > 0.005
  ) {
    throw new Error(
      "Journal is not balanced. Total debit and credit must match."
    );
  }

  const journalReference =
    String(reference || `JE-${Date.now()}`).trim();
<<<<<<< HEAD
=======
  const postingHistory = [
    ...history,
    {
      action: "Posted to General Ledger",
      actor: window.__erpAccountingUser?.name || "System",
      date: timestamp()
    }
  ];
>>>>>>> 7249f9c (create real-estate inventory)

  if (
    read("journals").some(
      item => item.reference === journalReference &&
      item.status === "Posted"
    )
  ) {
    throw new Error("This journal reference has already been posted.");
  }

  const journal = createRecord("journals", {
    date,
    reference: journalReference,
    entryType,
    description,
    project,
    tower,
    phase,
    unit,
    customer,
    vendor,
    source,
    attachmentRef,
    workflowId,
    approvalHistory,
<<<<<<< HEAD
=======
    history: postingHistory,
>>>>>>> 7249f9c (create real-estate inventory)
    reversalOf,
    lines: normalizedLines,
    totalDebit,
    totalCredit,
    status: "Posted",
    postedAt: timestamp(),
    immutable: true
  });

  const financialLog = read("financial_log");

  normalizedLines.forEach((line, index) => {
    financialLog.unshift({
      id: createId(),
      journalId: journal.id,
      date,
      reference: journal.reference,
      description,
      project,
      tower,
      phase,
      unit,
      customer,
      vendor,
      source,
      attachmentRef,
      account: line.account,
      budgetHead: line.budgetHead,
      debit: line.debit,
      credit: line.credit,
      createdAt: timestamp(),
      reversalOf,
      approvalHistory,
      immutable: true,
      lineNo: index + 1
    });
  });

  write("financial_log", financialLog);

  audit(
    "POST",
    "financial_log",
    journal,
    `Posted financial transaction ${journal.reference}`
  );

  /* Project cost collection */
  if (project) {
    normalizedLines.forEach(line => {
      const costAmount = line.debit - line.credit;

      if (
        costAmount !== 0 &&
        /expense|cost/i.test(line.account)
      ) {
        createRecord("costs", {
          project,
          tower,
          phase,
          budgetHead: line.budgetHead,
          reference: journal.reference,
          amount: costAmount,
          date,
          note: description,
          journalId: journal.id,
          sourceJournalId: journal.id,
          unit,
          vendor
        });
      }
    });
  }

  return journal;
}

/* -------------------------------------------------------
   JOURNAL REVERSAL

   Posted records are never edited or deleted.
   A correction creates a new opposite journal.
------------------------------------------------------- */

function reverseJournal(journalId, reason) {
  const original = read("journals").find(
    item => item.id === journalId
  );

  if (
    !original ||
    original.status !== "Posted" ||
    original.reversalOf
  ) {
    throw new Error("Only posted journal entries can be reversed.");
  }

  if (
    read("journals").some(
      item => item.reversalOf === journalId
    )
  ) {
    throw new Error("This journal has already been reversed.");
  }

  if (!String(reason || "").trim()) {
    throw new Error("A reversal reason is required.");
  }

  const reversal = postTransaction({
    date: today(),
    reference: `REV-${original.reference}`,
    description: `Reversal: ${reason}`,
    project: original.project,
    tower: original.tower,
    phase: original.phase,
    unit: original.unit,
    customer: original.customer,
    vendor: original.vendor,
    source: "Reversal",
    entryType: "Reversal",
    reversalOf: original.id,
    lines: original.lines.map(line => ({
      account: line.account,
      debit: line.credit,
      credit: line.debit,
      budgetHead: line.budgetHead
    }))
  });

  return reversal;
}

/* -------------------------------------------------------
   ACCOUNTS PAYABLE - VENDOR BILL
------------------------------------------------------- */

function postVendorBill(bill) {
  const amount = num(bill.netPayable ?? bill.amount);

  if (amount <= 0) {
    throw new Error("Vendor bill amount must be positive.");
  }

  const invoiceNo =
    bill.invoiceNo ||
    bill.reference ||
    `BILL-${Date.now()}`;

  const rows = read("ap");
  const sourceId = bill.id || bill.sourceId || null;
  const imported = sourceId
    ? rows.find(item => item.sourceId === sourceId)
    : null;

<<<<<<< HEAD
  if (imported) return imported;
=======
  if (imported) {
    if (
      imported.invoiceNo !== invoiceNo ||
      String(imported.vendor || "").toLowerCase() !==
        String(bill.vendor || "Unknown vendor").toLowerCase() ||
      Math.abs(num(imported.amount) - amount) > 0.005
    ) {
      throw new Error("This Procurement bill is already posted with different details.");
    }
    return imported;
  }
>>>>>>> 7249f9c (create real-estate inventory)

  const vendor = bill.vendor || "Unknown vendor";
  const duplicate = rows.find(item =>
    String(item.invoiceNo).toLowerCase() ===
      String(invoiceNo).toLowerCase() &&
    String(item.vendor).toLowerCase() === vendor.toLowerCase()
  );

  if (duplicate) {
    throw new Error("This vendor already has a bill with that invoice number.");
  }

  const subtotal = num(bill.subtotal);
  const hasTaxBreakdown = subtotal > 0;
  const vatAmount = num(
    bill.vatAmount ?? subtotal * num(bill.vatRate) / 100
  );
  const aitAmount = num(
    bill.aitAmount ?? subtotal * num(bill.aitRate) / 100
  );
  const tdsAmount = num(
    bill.tdsAmount ?? subtotal * num(bill.tdsRate) / 100
  );
  const otherDeduction = num(bill.otherDeduction);
  const budgetHead = bill.budgetHead || "";
  const lines = hasTaxBreakdown
    ? [
        {
          account: "Project / Expense",
          debit: subtotal,
          credit: 0,
          budgetHead
        },
        {
          account: "Input VAT",
          debit: vatAmount,
          credit: 0,
          budgetHead
        },
        {
          account: "Accounts Payable",
          debit: 0,
          credit: amount,
          budgetHead
        },
        {
          account: "AIT Payable",
          debit: 0,
          credit: aitAmount,
          budgetHead
        },
        {
          account: "TDS Payable",
          debit: 0,
          credit: tdsAmount,
          budgetHead
        },
        {
          account: "Other Deductions Payable",
          debit: 0,
          credit: otherDeduction,
          budgetHead
        }
      ].filter(line => num(line.debit) > 0 || num(line.credit) > 0)
    : [
        {
          account: "Project / Expense",
          debit: amount,
          credit: 0,
          budgetHead
        },
        {
          account: "Accounts Payable",
          debit: 0,
          credit: amount,
          budgetHead
        }
      ];

  if (
    hasTaxBreakdown &&
    Math.abs(
      subtotal + vatAmount -
      amount - aitAmount - tdsAmount - otherDeduction
    ) > 0.005
  ) {
    throw new Error("Vendor bill tax and deduction totals do not reconcile to the net payable.");
  }

<<<<<<< HEAD
  const journal = postTransaction({
=======
  const source = bill.source || "Procurement Bill";
  const existingJournal = read("journals").find(item =>
    item.reference === invoiceNo && item.status === "Posted"
  );
  let journal;
  if (existingJournal) {
    const postedPayable = (existingJournal.lines || [])
      .filter(line => line.account === "Accounts Payable")
      .reduce((sum, line) => sum + num(line.credit) - num(line.debit), 0);
    if (
      existingJournal.source !== source ||
      String(existingJournal.vendor || "").toLowerCase() !== vendor.toLowerCase() ||
      Math.abs(postedPayable - amount) > 0.005
    ) {
      throw new Error("This invoice journal already exists with different bill details.");
    }
    journal = existingJournal;
  } else {
    journal = postTransaction({
>>>>>>> 7249f9c (create real-estate inventory)
    date: bill.billDate || today(),
    reference: invoiceNo,
    description: `Vendor bill ${invoiceNo}`,
    project: bill.project || "",
    tower: bill.tower || "",
    phase: bill.phase || "",
    unit: bill.unit || "",
    vendor,
<<<<<<< HEAD
    source: bill.source || "Procurement Bill",
=======
    source,
>>>>>>> 7249f9c (create real-estate inventory)
    workflowId: bill.workflowId,
    approvalHistory: bill.approvalHistory || [],
    attachmentRef: bill.attachmentRef || "",
    lines
<<<<<<< HEAD
  });
=======
    });
  }
>>>>>>> 7249f9c (create real-estate inventory)

  return createRecord("ap", {
    vendor,
    invoiceNo,
    billDate: bill.billDate || today(),
    dueDate: bill.dueDate || bill.billDate || today(),
    project: bill.project || "",
    tower: bill.tower || "",
    phase: bill.phase || "",
    budgetHead: bill.budgetHead || "",
    amount,
    subtotal: hasTaxBreakdown ? subtotal : amount,
    vatAmount,
    aitAmount,
    tdsAmount,
    otherDeduction,
    paidAmount: 0,
    balance: amount,
    status: "Open",
<<<<<<< HEAD
    source: bill.source || "Procurement",
=======
    source,
>>>>>>> 7249f9c (create real-estate inventory)
    sourceId,
    journalId: journal.id,
    attachmentRef: bill.attachmentRef || "",
    approvalHistory: bill.approvalHistory || []
  });
}

function postVendorPayment(payment) {
  const reference = String(
    payment.reference ||
    payment.voucherNo ||
    `PV-${Date.now()}`
  ).trim();
  const existingJournal = read("journals").find(
    item => item.reference === reference && item.status === "Posted"
  );

<<<<<<< HEAD
  if (existingJournal) {
    if (existingJournal.entryType !== "Payment Voucher") {
      throw new Error("This payment reference is already used by another journal.");
    }
    return existingJournal;
=======
  if (
    existingJournal &&
    existingJournal.entryType !== "Payment Voucher"
  ) {
    throw new Error("This payment reference is already used by another journal.");
>>>>>>> 7249f9c (create real-estate inventory)
  }

  const target =
    read("ap").find(item => item.id === payment.apId) ||
    read("ap").find(item =>
      item.invoiceNo === payment.invoiceNo &&
      (!payment.vendor || item.vendor === payment.vendor)
    );

  if (!target) {
    throw new Error("The vendor bill for this payment could not be found.");
  }
<<<<<<< HEAD

  const amount = num(payment.amount);
  const balance = num(target.balance);
=======
  if (payment.cashAccount && !cashBankKind(payment.cashAccount)) {
    throw new Error("Vendor payments must use a Cash or Bank account.");
  }

  const amount = num(payment.amount);
  const balance = num(target.balance);
  const alreadyApplied = Boolean(existingJournal && (
    target.lastPaymentJournalId === existingJournal.id ||
    target.lastVoucher === reference
  ));
>>>>>>> 7249f9c (create real-estate inventory)

  if (amount <= 0) {
    throw new Error("Payment amount must be positive.");
  }

<<<<<<< HEAD
  if (amount > balance) {
    throw new Error("Payment exceeds the outstanding vendor balance.");
  }

  const journal = postTransaction({
    date: payment.date || today(),
    reference,
    description: `Payment voucher for ${target.invoiceNo}`,
=======
  if (existingJournal && Math.abs(num(existingJournal.totalDebit) - amount) > 0.005) {
    throw new Error("The posted payment amount does not match this voucher.");
  }
  if (existingJournal) {
    const postedAPDebit = (existingJournal.lines || [])
      .filter(line => line.account === "Accounts Payable")
      .reduce((sum, line) => sum + num(line.debit) - num(line.credit), 0);
    if (
      existingJournal.vendor !== target.vendor ||
      Math.abs(postedAPDebit - amount) > 0.005 ||
      !String(existingJournal.description || "").includes(target.invoiceNo)
    ) {
      throw new Error("This payment reference is already posted against a different payable.");
    }
  }

  if (!alreadyApplied && amount > balance) {
    throw new Error("Payment exceeds the outstanding vendor balance.");
  }

  const transactionReference = String(
    payment.transactionReference || payment.bankReference || ""
  ).trim();
  const journal = existingJournal || postTransaction({
    date: payment.date || today(),
    reference,
    description: transactionReference
      ? `Payment voucher for ${target.invoiceNo} · Transaction: ${transactionReference}`
      : `Payment voucher for ${target.invoiceNo}`,
>>>>>>> 7249f9c (create real-estate inventory)
    project: target.project,
    tower: target.tower,
    phase: target.phase,
    unit: target.unit,
    vendor: target.vendor,
    source: payment.source || "AP Payment Voucher",
    entryType: "Payment Voucher",
    workflowId: payment.workflowId,
    approvalHistory: payment.approvalHistory || [],
<<<<<<< HEAD
=======
    attachmentRef: payment.attachmentRef || "",
>>>>>>> 7249f9c (create real-estate inventory)
    lines: [
      {
        account: "Accounts Payable",
        debit: amount,
        credit: 0,
        budgetHead: target.budgetHead
      },
      {
        account: payment.cashAccount || "Cash / Bank",
        debit: 0,
        credit: amount,
        budgetHead: target.budgetHead
      }
    ]
  });

<<<<<<< HEAD
  const paidAmount = num(target.paidAmount) + amount;
  const nextBalance = Math.max(0, balance - amount);

  updateRecord("ap", target.id, {
    paidAmount,
    balance: nextBalance,
    status: nextBalance <= 0 ? "Paid" : "Partially Paid",
    lastVoucher: reference,
    lastPaidDate: payment.date || today(),
    lastPaymentJournalId: journal.id
  });
=======
  if (!alreadyApplied) {
    const paidAmount = num(target.paidAmount) + amount;
    const nextBalance = Math.max(0, balance - amount);

    updateRecord("ap", target.id, {
      paidAmount,
      balance: nextBalance,
      status: nextBalance <= 0 ? "Paid" : "Partially Paid",
      lastVoucher: reference,
      lastPaidDate: payment.date || today(),
      lastPaymentJournalId: journal.id
    });
  }
>>>>>>> 7249f9c (create real-estate inventory)

  const existingVoucher = read("payment_vouchers").find(
    item => item.voucherNo === reference
  );

  if (existingVoucher) {
    updateRecord("payment_vouchers", existingVoucher.id, {
      status: "Paid",
      journalId: journal.id,
<<<<<<< HEAD
      paidAt: timestamp()
=======
      paidAt: timestamp(),
      transactionReference,
      attachmentRef: payment.attachmentRef || existingVoucher.attachmentRef || ""
>>>>>>> 7249f9c (create real-estate inventory)
    });
  } else {
    createRecord("payment_vouchers", {
      voucherNo: reference,
      apId: target.id,
      invoiceNo: target.invoiceNo,
      vendor: target.vendor,
      amount,
      date: payment.date || today(),
      method: payment.method || "Bank Transfer",
<<<<<<< HEAD
=======
      cashAccount: payment.cashAccount || "Cash / Bank",
      transactionReference,
      attachmentRef: payment.attachmentRef || "",
>>>>>>> 7249f9c (create real-estate inventory)
      status: "Paid",
      source: payment.source || "AP Payment Voucher",
      sourceId: payment.sourceId || null,
      approvalHistory: payment.approvalHistory || [],
      journalId: journal.id,
      paidAt: timestamp()
    });
  }

  return journal;
}

function createReceivable(installment) {
  const reference = String(
    installment.installmentRef ||
    installment.reference ||
    `AR-${Date.now()}`
  ).trim();
  const sourceId = installment.sourceId || null;
  const amount = num(installment.amount);
  const penalty = num(installment.penalty);
  const discount = num(installment.discount);
  const totalDue = amount + penalty - discount;
  const existing = read("ar").find(item =>
    (sourceId && item.sourceId === sourceId) ||
    item.installmentRef === reference
  );

  if (amount <= 0 || totalDue <= 0) {
    throw new Error("Receivable amount after penalty and discount must be positive.");
  }

  if (existing) {
    const existingDue =
      num(existing.amount) +
      num(existing.penalty) -
      num(existing.discount);
    if (Math.abs(existingDue - totalDue) > 0.005) {
      throw new Error("This installment is already posted with a different amount.");
    }
    return existing;
  }

  const journalReference = `AR-${reference}`;
  if (read("journals").some(item => item.reference === journalReference)) {
    throw new Error("This installment journal already exists without its receivable record.");
  }

  const journal = postTransaction({
    date: installment.date || today(),
    reference: journalReference,
    description: installment.description ||
      `Customer installment due — ${installment.customer || "Customer"}`,
    project: installment.project || "",
    tower: installment.tower || "",
    phase: installment.phase || "",
    unit: installment.unit || "",
    customer: installment.customer || "Customer",
    source: installment.source || "AR Installment Due",
    lines: [
      {
        account: "Accounts Receivable",
        debit: totalDue,
        credit: 0
      },
      {
        account: "Deferred Revenue",
        debit: 0,
        credit: totalDue
      }
    ]
  });

  return createRecord("ar", {
    customer: installment.customer || "Customer",
    installmentRef: reference,
    bookingRef: installment.bookingRef || "",
    project: installment.project || "",
    tower: installment.tower || "",
    phase: installment.phase || "",
    unit: installment.unit || "",
    dueDate: installment.dueDate || installment.date || today(),
    amount,
    penalty,
    discount,
    receivedAmount: 0,
    balance: totalDue,
    status: "Open",
    description: installment.description || "",
    source: installment.source || "Manual",
    sourceId,
    journalId: journal.id
  });
}

/* -------------------------------------------------------
   ACCOUNTS RECEIVABLE - CUSTOMER RECEIPT
------------------------------------------------------- */

function postCustomerReceipt(receipt) {
  const amount = num(receipt.amount);
  const reference = String(
    receipt.reference || `RCPT-${Date.now()}`
  ).trim();

  if (amount <= 0) {
    throw new Error("Receipt amount must be positive.");
  }

  const target =
    read("ar").find(item => item.id === receipt.arId) ||
    read("ar").find(item =>
      item.bookingRef === receipt.bookingRef &&
      item.customer === receipt.customer &&
      num(item.balance) > 0
    );

  if (read("ar_receipts").some(item => item.reference === reference)) {
    throw new Error("This customer receipt has already been recorded.");
  }

  const outstanding = target
    ? num(
      target.balance ??
      (
        num(target.amount) +
        num(target.penalty) -
        num(target.discount) -
        num(target.receivedAmount)
      )
    )
    : Infinity;

  if (target && amount > outstanding) {
    throw new Error("Receipt exceeds the outstanding receivable.");
  }

  const customer =
    receipt.customer ||
    target?.customer ||
    "Customer";

  const project = receipt.project || target?.project || "";
  const unit = receipt.unit || target?.unit || "";
  const journal = postTransaction({
    date: receipt.date || today(),
    reference,
    description: `Customer receipt from ${customer}`,
    project,
    tower: receipt.tower || target?.tower || "",
    phase: receipt.phase || target?.phase || "",
    unit,
    customer,
    source: receipt.source || "Sales Receipt",
    lines: [
      {
        account: "Cash / Bank",
        debit: amount,
        credit: 0
      },
      {
        account: target ? "Accounts Receivable" : "Customer Advances",
        debit: 0,
        credit: amount
      }
    ]
  });

  const arReceipt = createRecord("ar_receipts", {
    reference,
    arId: target?.id || null,
    customer,
    bookingRef: receipt.bookingRef || target?.bookingRef || "",
    project,
    unit,
    date: receipt.date || today(),
    amount,
    mode: receipt.mode || "Bank Transfer",
    bankReference: receipt.bankReference || "",
    source: receipt.source || "Sales Receipt",
    journalId: journal.id
  });

  if (target) {
    const receivedAmount = num(target.receivedAmount) + amount;
    const nextBalance = Math.max(0, outstanding - amount);

    updateRecord("ar", target.id, {
      receivedAmount,
      balance: nextBalance,
      status: nextBalance <= 0 ? "Paid" : "Partially Paid"
    });
  }

  return arReceipt;
}

/* -------------------------------------------------------
   PETTY CASH POSTING API

   HRMS module can call this after voucher approval
   and disbursement.
------------------------------------------------------- */

function postPettyCash(voucher) {
  const amount = num(voucher.amount);
  const reference = String(
    voucher.voucherNo ||
    voucher.reference ||
    `PC-${Date.now()}`
  ).trim();

  if (amount <= 0) {
    throw new Error("Petty cash amount must be positive.");
  }

  const existing = read("journals").find(
    item => item.reference === reference && item.status === "Posted"
  );
  if (existing) {
    if (existing.source !== "Petty Cash") {
      throw new Error("This petty-cash reference is already used by another journal.");
    }
    return existing;
  }

  return postTransaction({
    date: voucher.date || today(),
    reference,
    description: voucher.description || "Petty cash expense",
    project: voucher.project || "",
    tower: voucher.tower || "",
    phase: voucher.phase || "",
    unit: voucher.unit || "",
    source: "Petty Cash",
    entryType: "Petty Cash",
    attachmentRef: voucher.attachmentRef || "",
    lines: [
      {
        account: voucher.expenseAccount || "Petty Cash Expense",
        debit: amount,
        credit: 0,
        budgetHead: voucher.budgetHead || ""
      },
      {
        account: "Cash / Bank",
        debit: 0,
        credit: amount
      }
    ]
  });
}

/* -------------------------------------------------------
   REVENUE RECOGNITION
------------------------------------------------------- */

function recognizeRevenue(event, amount, context = {}) {
  const eventDate = context.date || today();
  const policy = activeRevenuePolicy(eventDate);

  if (!policy) {
    throw new Error(
      "Create an Active revenue recognition policy first."
    );
  }

  const rate = revenueRecognitionRate(event, policy);
  if (rate === null) {
    throw new Error("Unsupported revenue event.");
  }

  if (num(amount) <= 0) {
    throw new Error("Revenue event amount must be positive.");
  }

  const recognizedAmount = num(amount) * rate / 100;
  const reference =
    context.reference || `REVREC-${Date.now()}`;

  if (recognizedAmount === 0) return null;

  const existing = read("journals").find(
    item => item.reference === reference && item.status === "Posted"
  );
  if (existing) {
    if (
      existing.source === `Revenue Recognition: ${event}` &&
      Math.abs(num(existing.totalDebit) - recognizedAmount) <= 0.005
    ) {
      return existing;
    }
    throw new Error("This revenue-recognition reference is already posted.");
  }

  return postTransaction({
    date: eventDate,
    reference,
    description: `Revenue recognition — ${event}`,
    project: context.project || "",
    tower: context.tower || "",
    phase: context.phase || "",
    unit: context.unit || "",
    customer: context.customer || "",
    source: `Revenue Recognition: ${event}`,
    lines: [
      {
        account: "Deferred Revenue",
        debit: recognizedAmount,
        credit: 0
      },
      {
        account: "Recognized Revenue",
        debit: 0,
        credit: recognizedAmount
      }
    ]
  });
}

function revenueRecognitionRate(event, policy) {
  const field = {
    Booking: "bookingPercent",
    Installment: "installmentPercent",
    Handover: "handoverPercent"
  }[event];
  if (!field) return null;
  const value = Number(policy[field]);
  return Number.isFinite(value) && value >= 0 && value <= 100
    ? value
    : null;
}

function activeRevenuePolicy(eventDate) {
  return read("revenue_policies")
    .filter(item =>
      item.status === "Active" &&
      String(item.effectiveFrom || "") <= eventDate
    )
    .sort((left, right) =>
      String(right.effectiveFrom || "").localeCompare(
        String(left.effectiveFrom || "")
      )
    )[0];
}

function createInstallmentReceivable(installment) {
  const event = installment.revenueEvent || "Installment";
  if (!["Installment", "Handover"].includes(event)) {
    throw new Error("Select an Installment or Handover revenue event.");
  }

  const eventDate = installment.dueDate || installment.date || today();
  const policy = activeRevenuePolicy(eventDate);
  if (!policy) {
    throw new Error("An Active revenue recognition policy is required for this due date.");
  }

  const rate = revenueRecognitionRate(event, policy);
  if (rate === null) {
    throw new Error("Unsupported revenue event.");
  }

  const reference = `REVREC-${installment.installmentRef}-${event.toUpperCase()}`;
  const existingJournal = read("journals").find(item =>
    item.reference === reference &&
    item.status === "Posted"
  );
  if (
    existingJournal &&
    existingJournal.source !== `Revenue Recognition: ${event}`
  ) {
    throw new Error("This revenue event reference is already used by another journal.");
  }

  const receivable = createReceivable({
    ...installment,
    date: eventDate
  });
  const journal = rate === 0
    ? null
    : existingJournal || recognizeRevenue(event, installment.amount, {
        reference,
        date: eventDate,
        project: installment.project,
        tower: installment.tower,
        phase: installment.phase,
        unit: installment.unit,
        customer: installment.customer
      });

  return { receivable, journal };
}

function createBooking(booking) {
  const amount = num(booking.price ?? booking.amount);
  const bookingRef = String(booking.bookingRef || booking.id || "").trim();
  const sourceId = `sales-booking:${booking.id || bookingRef}`;
  const date = booking.bookingDate || booking.date || today();

  if (!bookingRef || amount <= 0) {
    throw new Error("A booking reference and positive booking price are required.");
  }
  const bookingPolicy = activeRevenuePolicy(date);
  if (!bookingPolicy || revenueRecognitionRate("Booking", bookingPolicy) === null) {
    throw new Error("An Active revenue recognition policy is required for this booking date.");
  }

  const existing = read("ar").find(item => item.sourceId === sourceId);
  if (
    existing &&
    (
      Math.abs(num(existing.amount) - amount) > 0.005 ||
      existing.customer !== booking.customer ||
      existing.project !== booking.project ||
      existing.unit !== booking.unit
    )
  ) {
    throw new Error(
      "This booked sale already has finance entries. Reverse or correct those entries before changing its details."
    );
  }

  const revenueReference = `REVREC-${bookingRef}-BOOKING`;
  const existingRevenue = read("journals").find(item =>
    item.reference === revenueReference &&
    item.status === "Posted"
  );
  if (
    existingRevenue &&
    existingRevenue.source !== "Revenue Recognition: Booking"
  ) {
    throw new Error("This booking reference is already used by another journal.");
  }

  const receivable = createReceivable({
    customer: booking.customer,
    installmentRef: `${bookingRef}-BOOKING`,
    bookingRef,
    project: booking.project,
    unit: booking.unit,
    date,
    dueDate: date,
    amount,
    description: `Booked sale — ${bookingRef}`,
    source: "Sales Booking",
    sourceId
  });

  const journal = existingRevenue || recognizeRevenue("Booking", amount, {
    reference: revenueReference,
    date,
    project: booking.project,
    customer: booking.customer,
    unit: booking.unit
  });

  return { receivable, journal };
}

/* -------------------------------------------------------
   PUBLIC INTEGRATION API

   Other modules should call these functions.
------------------------------------------------------- */

window.estateAccounting = Object.freeze({
  postTransaction,
  postVendorBill,
  postVendorPayment,
<<<<<<< HEAD
=======
  getOpenVendorPayables,
  createVendorPaymentRequest,
  submitVendorPaymentRequest,
>>>>>>> 7249f9c (create real-estate inventory)
  createReceivable,
  createInstallmentReceivable,
  postCustomerReceipt,
  postPettyCash,
  createBooking,
  ensureFinanceDemoData,
  recognizeRevenue,
  reverseJournal,
  getSummary: () => summary()
});

/* -------------------------------------------------------
   SUMMARY DATA
------------------------------------------------------- */

function summary() {
  const financialLog = read("financial_log");

  const accountTotal = (account, side) =>
    financialLog
      .filter(item => item.account === account)
      .reduce((sum, item) => sum + num(item[side]), 0);

  const totalDebit = financialLog.reduce(
    (sum, item) => sum + num(item.debit),
    0
  );

  const totalCredit = financialLog.reduce(
    (sum, item) => sum + num(item.credit),
    0
  );

  const ap = read("ap");
  const ar = read("ar");
  const costs = read("costs");

  return {
    cash:
      accountTotal("Cash / Bank", "debit") -
      accountTotal("Cash / Bank", "credit"),

    payables: ap
      .filter(item => ["Open", "Partially Paid"].includes(item.status))
      .reduce(
        (sum, item) => sum + Math.max(0, num(item.balance)),
        0
      ),

    receivables: ar
      .filter(item => !["Rejected", "Pending Approval"].includes(item.status))
      .reduce(
      (sum, item) =>
        sum +
        Math.max(
          0,
          num(
            item.balance ??
            (
              num(item.amount) +
              num(item.penalty) -
              num(item.discount) -
              num(item.receivedAmount)
            )
          )
        ),
      0
      ),

    debit: totalDebit,
    credit: totalCredit,

    balanced:
      Math.abs(totalDebit - totalCredit) < 0.005,

    costs: costs.reduce(
      (sum, item) => sum + num(item.amount),
      0
    )
  };
}

function ensureFinanceDemoData() {
<<<<<<< HEAD
=======
  ensureContraDemoData();

>>>>>>> 7249f9c (create real-estate inventory)
  if (localStorage.getItem(FINANCE_DEMO_MARKER)) {
    ensureExistingSalesFinance();
    ensureFinanceCollectionMinimums();
    return;
  }

  ensureFinanceApprovalWorkflow();

  if (!read("revenue_policies").some(item => item.status === "Active")) {
    createRecord("revenue_policies", {
      name: "Standard Project 20-60-20",
      bookingPercent: 20,
      installmentPercent: 60,
      handoverPercent: 20,
      effectiveFrom: "2020-01-01",
      status: "Active",
      notes: "Default demonstration revenue-recognition policy."
    });
  }

  if (!read("budgets").length) {
    createRecord("budgets", {
      project: "Lakeview Residence",
      tower: "A",
      budgetHead: "Structure",
      period: today().slice(0, 4),
      budgetAmount: 18000000,
      actual: 0,
      source: "Demo Seed"
    });
  }

<<<<<<< HEAD
  let demoBill;
=======
>>>>>>> 7249f9c (create real-estate inventory)
  if (!read("ap").length) {
    const journals = read("journals");
    const projectDemoJournal = journals.find(item =>
      item.reference === "PROJECT-DEMO-COST-001" &&
      item.status === "Posted" &&
      !journals.some(reversal => reversal.reversalOf === item.id)
    );
    const projectDemoPayable = projectDemoJournal?.lines
      ?.filter(line => line.account === "Accounts Payable")
      .reduce((sum, line) => sum + num(line.credit) - num(line.debit), 0);

    if (projectDemoJournal && projectDemoPayable > 0) {
<<<<<<< HEAD
      demoBill = createRecord("ap", {
=======
      createRecord("ap", {
>>>>>>> 7249f9c (create real-estate inventory)
        vendor: projectDemoJournal.vendor || "Delta Builders",
        invoiceNo: projectDemoJournal.reference,
        billDate: projectDemoJournal.date,
        dueDate: projectDemoJournal.date,
        project: projectDemoJournal.project || "",
        tower: projectDemoJournal.tower || "",
        phase: projectDemoJournal.phase || "",
        budgetHead: projectDemoJournal.lines.find(
          line => line.account === "Accounts Payable"
        )?.budgetHead || "",
        amount: projectDemoPayable,
        paidAmount: 0,
        balance: projectDemoPayable,
        status: "Open",
        source: "Project Workflow Demo",
        sourceId: projectDemoJournal.id,
        journalId: projectDemoJournal.id
      });
    } else {
<<<<<<< HEAD
      demoBill = postVendorBill({
=======
      postVendorBill({
>>>>>>> 7249f9c (create real-estate inventory)
        id: "FIN-DEMO-BILL-001",
        invoiceNo: "DEMO-INV-001",
        vendor: "Delta Builders",
        billDate: today(),
        dueDate: today(),
        project: "Lakeview Residence",
        tower: "A",
        phase: "Structure",
        budgetHead: "Structure",
        amount: 1250000,
        source: "Demo Seed Vendor Bill"
      });
    }
  }

<<<<<<< HEAD
  if (demoBill) {
    createPaymentVoucher(
      demoBill,
      { amount: Math.min(250000, num(demoBill.balance)) },
      { name: "Demo Finance Seed" }
    );
  }

=======
>>>>>>> 7249f9c (create real-estate inventory)
  if (!read("journals").some(item => item.reference === "DEMO-JE-PENDING-001")) {
    submitJournalDraft({
      data: {
        date: today(),
        reference: "DEMO-JE-PENDING-001",
        description: "Demonstration site expense journal",
        project: "Lakeview Residence",
        budgetHead: "Site Operations"
      },
      lines: [
        {
          account: "Site Expense",
          debit: 12500,
          credit: 0,
          budgetHead: "Site Operations"
        },
        {
          account: "Cash / Bank",
          debit: 0,
          credit: 12500,
          budgetHead: "Site Operations"
        }
      ],
      user: { name: "Demo Finance Seed" },
      entryType: "Journal",
      source: "Demo Seed"
    });
  }

  if (!read("journals").some(item => item.reference === "DEMO-PC-001")) {
    postPettyCash({
      voucherNo: "DEMO-PC-001",
      date: today(),
      amount: 4200,
      description: "Demonstration site safety supplies",
      project: "Lakeview Residence",
      budgetHead: "Site Operations"
    });
  }

  localStorage.setItem(FINANCE_DEMO_MARKER, "seeded");
  ensureExistingSalesFinance();
  ensureFinanceCollectionMinimums();
}

<<<<<<< HEAD
=======
function ensureContraDemoData() {
  const examples = [
    {
      contraNo: "CE-DEMO-001",
      date: today(),
      transferType: "Cash to Bank",
      fromAccount: "Cash on Hand",
      toAccount: "Bank - Operating Account",
      amount: 250000,
      transactionReference: "DEP-LVR-001",
      description: "Deposit site collection into the Lakeview operating bank account."
    },
    {
      contraNo: "CE-DEMO-002",
      date: today(),
      transferType: "Bank to Bank",
      fromAccount: "Bank - Operating Account",
      toAccount: "Bank - Project Account",
      amount: 500000,
      transactionReference: "TRF-LVR-002",
      description: "Allocate approved project funds to the Lakeview project bank account."
    },
    {
      contraNo: "CE-DEMO-003",
      date: today(),
      transferType: "Bank to Cash",
      fromAccount: "Bank - Operating Account",
      toAccount: "Petty Cash",
      amount: 50000,
      transactionReference: "PC-LVR-003",
      description: "Withdraw operating funds for the site petty-cash float."
    }
  ];

  examples.forEach(example => {
    if (
      read("contra_entries").some(item => item.contraNo === example.contraNo) ||
      read("journals").some(item =>
        String(item.reference || "").toLowerCase() === example.contraNo.toLowerCase()
      )
    ) {
      return;
    }
    saveContraDraft(
      { ...example, attachmentRef: "" },
      { name: "Demo Finance Seed" }
    );
  });
}

>>>>>>> 7249f9c (create real-estate inventory)
function ensureFinanceCollectionMinimums(minimum = 7) {
  const topUp = (collection, create) => {
    let rows = read(collection);
    while (rows.length < minimum) {
      create(rows.length + 1);
      rows = read(collection);
    }
  };
  topUp("ap", index => createRecord("ap", {
    vendor: `Demo Finance Supplier ${index}`,
    invoiceNo: `FIN-DEMO-AP-${String(index).padStart(3, "0")}`,
    billDate: today(),
    dueDate: today(),
    project: "Lakeview Residence",
    tower: "A",
    phase: "Structure",
    budgetHead: "Demo Operations",
    amount: 1000 + index,
    paidAmount: 0,
    balance: 1000 + index,
    status: "Open",
    source: "Demo minimum dataset"
  }));
  topUp("ar", index => createRecord("ar", {
    customer: `Demo Finance Customer ${index}`,
    installmentRef: `FIN-DEMO-AR-${String(index).padStart(3, "0")}`,
    bookingRef: `UNIT-DEMO-${String(index).padStart(3, "0")}`,
    project: "Lakeview Residence",
    unit: `A-${String(1000 + index)}`,
    revenueEvent: "Installment",
    dueDate: today(),
    amount: 1000 + index,
    penalty: 0,
    discount: 0,
    description: "Prototype-only receivable sample"
  }));
  topUp("budgets", index => createRecord("budgets", {
    project: "Lakeview Residence",
    tower: "A",
    budgetHead: `Demo Budget Head ${index}`,
    period: String(new Date().getFullYear()),
    budgetAmount: 10000 * index,
    source: "Demo minimum dataset"
  }));
  topUp("costs", index => createRecord("costs", {
    project: "Lakeview Residence",
    tower: "A",
    phase: "Structure",
    budgetHead: "Demo Operations",
    reference: `FIN-DEMO-COST-${String(index).padStart(3, "0")}`,
    amount: 100 + index,
    date: today(),
    vendor: `Demo Contractor ${index}`,
    note: "Prototype-only cost sample"
  }));
  topUp("revenue_policies", index => createRecord("revenue_policies", {
    name: `Inactive Demo Revenue Policy ${index}`,
    bookingPercent: 20,
    installmentPercent: 60,
    handoverPercent: 20,
    effectiveFrom: today(),
    status: "Inactive",
    notes: "Prototype-only sample policy."
  }));

  let sequence = 1;
  while (read("journals").length < minimum || read("financial_log").length < minimum) {
    const reference = `FIN-DEMO-JE-${String(sequence).padStart(3, "0")}`;
    sequence += 1;
    if (read("journals").some(item => item.reference === reference)) continue;
    postTransaction({
      date: today(),
      reference,
      description: "Prototype-only balanced journal sample",
      project: "Lakeview Residence",
      source: "Demo minimum dataset",
      entryType: "Journal",
      lines: [
        { account: "Site Expense", debit: 1, credit: 0, budgetHead: "Demo Operations" },
        { account: "Cash / Bank", debit: 0, credit: 1, budgetHead: "Demo Operations" }
      ]
    });
  }
}

function ensureExistingSalesFinance() {
  const projectRaw = localStorage.getItem("estatepro_project_part_a_v1");
  if (projectRaw) {
    const projectState = JSON.parse(projectRaw);
    if (!projectState || !Array.isArray(projectState.parcels) ||
        !Array.isArray(projectState.projects)) {
      throw new Error("Saved project sale data is invalid.");
    }

    projectState.parcels
      .filter(parcel => ["Booking", "Sold"].includes(parcel.stage))
      .forEach(parcel => {
        const project = projectState.projects.find(
          item => item.id === parcel.projectId
        );
        const date = parcel.updatedAt || today();
        syncBookedSaleFinance({
          sourceId: `land-parcel:${parcel.id}`,
          bookingRef: parcel.id,
          customer: parcel.customer,
          project: project?.name || "",
          unit: parcel.parcel,
          date,
          amount: parcel.price,
          source: "Land Sale Booking",
          description: `Booked land parcel — ${parcel.parcel}`
        });

        if (parcel.stage === "Sold") {
          recognizeExistingHandover({
            reference: `REVREC-${parcel.id}-HANDOVER`,
            date,
            amount: parcel.price,
            project: project?.name || "",
            customer: parcel.customer,
            unit: parcel.parcel
          });
        }
      });
  }

  const bookingRaw = localStorage.getItem(
    "estatepro_workspace_sales-bookings"
  );
  if (bookingRaw) {
    const bookings = JSON.parse(bookingRaw);
    if (!Array.isArray(bookings)) {
      throw new Error("Saved sales booking data must be a list.");
    }
    bookings
      .filter(booking => ["Booked", "Confirmed"].includes(booking.status))
      .forEach(booking => {
        const date = booking.bookingDate || today();
        syncBookedSaleFinance({
          sourceId: `sales-booking:${booking.id || booking.bookingRef}`,
          bookingRef: booking.bookingRef || booking.id,
          customer: booking.customer,
          project: booking.project,
          unit: booking.unit,
          date,
          amount: booking.price,
          source: "Sales Booking",
          description: `Booked sale — ${booking.bookingRef}`
        });
      });
  }
}

function syncBookedSaleFinance(sale) {
  const installmentRef = `${sale.bookingRef}-BOOKING`;
  const existingReceivable = read("ar").some(item =>
    item.sourceId === sale.sourceId ||
    item.installmentRef === installmentRef
  );
  if (!existingReceivable) {
    createReceivable({
      customer: sale.customer,
      installmentRef,
      bookingRef: sale.bookingRef,
      project: sale.project,
      unit: sale.unit,
      date: sale.date,
      dueDate: sale.date,
      amount: sale.amount,
      description: sale.description,
      source: sale.source,
      sourceId: sale.sourceId
    });
  }

  const reference = `REVREC-${sale.bookingRef}-BOOKING`;
  if (
    !read("journals").some(item =>
      item.reference === reference &&
      item.status === "Posted"
    ) &&
    activeRevenuePolicy(sale.date)
  ) {
    recognizeRevenue("Booking", sale.amount, {
      reference,
      date: sale.date,
      project: sale.project,
      customer: sale.customer,
      unit: sale.unit
    });
  }
}

function recognizeExistingHandover(sale) {
  if (
    !read("journals").some(item =>
      item.reference === sale.reference &&
      item.status === "Posted"
    ) &&
    activeRevenuePolicy(sale.date)
  ) {
    recognizeRevenue("Handover", sale.amount, sale);
  }
}

/* -------------------------------------------------------
   ACCOUNTING DASHBOARD HELPER
------------------------------------------------------- */

function renderDashboard(root) {
  const data = summary();

  root.innerHTML = `
    <section class="erp-module fin-module">

      <header class="fin-heading">
        <div>
          <span class="erp-section-eyebrow">
            ACCOUNTING & FINANCIAL LOG
          </span>

          <h1>Accounting & Finance</h1>

          <p>
            Central posting engine for Procurement, Sales,
            HR and project financials.
          </p>
        </div>
      </header>

      <div class="fin-kpis">

        <article>
          <span>Cash / Bank Net</span>
          <b>${money(data.cash)}</b>
        </article>

        <article>
          <span>Accounts Payable</span>
          <b>${money(data.payables)}</b>
        </article>

        <article>
          <span>Accounts Receivable</span>
          <b>${money(data.receivables)}</b>
        </article>

        <article>
          <span>Project Cost Posted</span>
          <b>${money(data.costs)}</b>
        </article>

      </div>

      <div class="fin-panel">
        <h2>Posting control</h2>

        <p>
          Debits: <b>${money(data.debit)}</b>
          ·
          Credits: <b>${money(data.credit)}</b>
          ·
          ${
            data.balanced
              ? '<span class="fin-good">Balanced</span>'
              : '<span class="fin-bad">Out of balance</span>'
          }
        </p>

        <p class="fin-muted">
          Posted entries are immutable.
          Correct mistakes through reversal entries only.
        </p>
      </div>

      <div class="fin-shortcuts">
        ${AREAS.map(area => `
          <a href="${area}.html">
            <b>${escapeHTML(MODULES[area].title)}</b>
            <span>Open module →</span>
          </a>
        `).join("")}
      </div>

    </section>
  `;
}

/* -------------------------------------------------------
   JOURNAL APPROVAL

   Uses the configured approval workflow stored in
   saas-approval-workflows.
------------------------------------------------------- */

function getActiveFinanceWorkflow(workflowId = "") {
  const workflows = JSON.parse(
    localStorage.getItem("saas-approval-workflows") || "[]"
  );
  if (!Array.isArray(workflows)) {
    throw new Error("Approval workflow configuration must be a list.");
  }

  const workflow = workflowId
    ? workflows.find(item =>
        item.id === workflowId &&
        item.status === "Active"
      )
    : workflows.find(item =>
        item.transactionType === "Other" &&
        item.status === "Active"
      );

  if (!workflow || !Array.isArray(workflow.levels) || !workflow.levels.length) {
    throw new Error(
      "Create an Active approval workflow for Other finance transactions first."
    );
  }

  return workflow;
}

function ensureFinanceApprovalWorkflow() {
  const workflows = JSON.parse(
    localStorage.getItem("saas-approval-workflows") || "[]"
  );
  if (!Array.isArray(workflows)) {
    throw new Error("Approval workflow configuration must be a list.");
  }

  if (workflows.some(item =>
    item.transactionType === "Other" &&
    item.status === "Active" &&
    Array.isArray(item.levels) &&
    item.levels.length
  )) {
    return;
  }

  workflows.push({
    id: FINANCE_APPROVAL_WORKFLOW_ID,
    name: "Finance Posting Approval",
    transactionType: "Other",
    status: "Active",
    levels: [
      { id: "finance-accounts-review", name: "Accounts Review", roleId: "accounts" }
    ]
  });
  localStorage.setItem("saas-approval-workflows", JSON.stringify(workflows));
}

function approvalActions(entity, id, workflowId, levelIndex, role) {
  const workflow = getActiveFinanceWorkflow(workflowId);
  const level = workflow.levels[num(levelIndex)];
  if (!level) {
    throw new Error("Finance approval level configuration is invalid.");
  }
  if (role !== "admin" && role !== level.roleId) {
    return `Assigned to ${escapeHTML(permissions.getRoleLabel(level.roleId))}`;
  }

  return `
    <button class="fin-btn" ${entity === "journal"
      ? `data-journal-approve="${escapeHTML(id)}"`
      : `data-voucher-approve="${escapeHTML(id)}"`}>Approve</button>
    <button class="fin-btn" ${entity === "journal"
      ? `data-journal-reject="${escapeHTML(id)}"`
      : `data-voucher-reject="${escapeHTML(id)}"`}>Reject</button>
  `;
}

function submitJournalDraft({
  data,
  lines,
  user,
  entryType,
  source,
  pendingKind = "manual-journal",
<<<<<<< HEAD
  apRecordId = null
=======
  apRecordId = null,
  draftId = null
>>>>>>> 7249f9c (create real-estate inventory)
}) {
  const workflow = getActiveFinanceWorkflow();
  const reference = String(data.reference || "").trim();

  if (!reference) {
    throw new Error("A journal reference is required.");
  }
<<<<<<< HEAD
  if (read("journals").some(item =>
    item.reference.toLowerCase() === reference.toLowerCase() &&
=======
  const journals = read("journals");
  const draft = draftId
    ? journals.find(item => item.id === draftId)
    : null;
  if (draftId && (!draft || !["Draft", "Rejected"].includes(draft.status))) {
    throw new Error("Only a saved or rejected draft can be submitted.");
  }
  if (journals.some(item =>
    item.id !== draftId &&
    String(item.reference || "").toLowerCase() === reference.toLowerCase() &&
>>>>>>> 7249f9c (create real-estate inventory)
    item.status !== "Rejected"
  )) {
    throw new Error("This journal reference is already in use.");
  }

<<<<<<< HEAD
  const totalDebit = lines.reduce(
    (sum, line) => sum + num(line.debit),
    0
  );
  const totalCredit = lines.reduce(
=======
  const normalizedLines = normalizeJournalLines(lines);
  const totalDebit = normalizedLines.reduce(
    (sum, line) => sum + num(line.debit),
    0
  );
  const totalCredit = normalizedLines.reduce(
>>>>>>> 7249f9c (create real-estate inventory)
    (sum, line) => sum + num(line.credit),
    0
  );
  if (
    totalDebit <= 0 ||
    Math.abs(totalDebit - totalCredit) > 0.005
  ) {
    throw new Error("Journal must balance before submission.");
  }

<<<<<<< HEAD
  return createRecord("journals", {
    ...data,
    reference,
    lines,
=======
  const lineFingerprint = journalLineFingerprint(normalizedLines);
  const duplicateSource = journals.find(item =>
    item.id !== draftId &&
    item.status === "Posted" &&
    item.date === data.date &&
    String(item.description || "").trim().toLowerCase() ===
      String(data.description || "").trim().toLowerCase() &&
    journalLineFingerprint(item.lines || []) === lineFingerprint
  );
  if (duplicateSource) {
    throw new Error(
      "A matching transaction is already posted. Use its original expense or payment record instead of a duplicate manual journal."
    );
  }

  const history = [
    ...(draft?.history || []),
    {
      action: "Submitted for approval",
      actor: user?.name || "Accounts",
      date: timestamp()
    }
  ];
  const payload = {
    ...data,
    reference,
    lines: normalizedLines,
>>>>>>> 7249f9c (create real-estate inventory)
    totalDebit,
    totalCredit,
    entryType,
    source,
    pendingKind,
    apRecordId,
    status: "Pending Approval",
    workflowId: workflow.id,
    workflowName: workflow.name,
    approvalLevel: 0,
<<<<<<< HEAD
    approvalHistory: [],
    submittedAt: timestamp(),
    immutable: false,
    createdBy: user?.name || "Accounts"
  });
=======
    approvalHistory: draft?.approvalHistory || [],
    history,
    submittedAt: timestamp(),
    immutable: false,
    createdBy: draft?.createdBy || user?.name || "Accounts"
  };

  return draft
    ? updateRecord("journals", draft.id, payload)
    : createRecord("journals", payload);
}

function normalizeJournalLines(lines) {
  if (!Array.isArray(lines) || lines.length < 2) {
    throw new Error("At least two journal lines are required.");
  }

  const normalized = lines.map(line => ({
    account: String(line.account || "").trim(),
    debit: num(line.debit),
    credit: num(line.credit),
    budgetHead: String(line.budgetHead || "").trim()
  }));
  const invalid = normalized.some(line =>
    !line.account ||
    line.debit < 0 ||
    line.credit < 0 ||
    line.debit + line.credit <= 0 ||
    (line.debit > 0 && line.credit > 0)
  );
  if (invalid) {
    throw new Error("Each journal line needs an account and either a debit or credit amount.");
  }
  return normalized;
}

function journalLineFingerprint(lines) {
  return JSON.stringify(
    lines.map(line => [
      String(line.account || "").trim().toLowerCase(),
      Math.round(num(line.debit) * 100),
      Math.round(num(line.credit) * 100)
    ]).sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)))
  );
}

function saveManualJournalDraft(data, lines, user, draftId = null) {
  const reference = String(data.reference || `JE-${Date.now()}`).trim();
  const journals = read("journals");
  const draft = draftId
    ? journals.find(item => item.id === draftId)
    : null;
  if (draftId && (!draft || !["Draft", "Rejected"].includes(draft.status))) {
    throw new Error("Only a saved or rejected draft can be edited.");
  }
  if (journals.some(item =>
    item.id !== draftId &&
    String(item.reference || "").toLowerCase() === reference.toLowerCase() &&
    item.status !== "Rejected"
  )) {
    throw new Error("This journal reference is already in use.");
  }

  const normalizedLines = (Array.isArray(lines) ? lines : []).map(line => ({
    account: String(line.account || "").trim(),
    debit: num(line.debit),
    credit: num(line.credit),
    budgetHead: String(line.budgetHead || "").trim()
  }));
  if (normalizedLines.some(line =>
    line.debit < 0 ||
    line.credit < 0 ||
    (line.debit > 0 && line.credit > 0)
  )) {
    throw new Error("Draft lines cannot contain negative amounts or both debit and credit.");
  }

  const totalDebit = normalizedLines.reduce((sum, line) => sum + line.debit, 0);
  const totalCredit = normalizedLines.reduce((sum, line) => sum + line.credit, 0);
  const history = [
    ...(draft?.history || []),
    {
      action: draft ? "Draft updated" : "Draft saved",
      actor: user?.name || "Accounts",
      date: timestamp()
    }
  ];
  const payload = {
    ...data,
    reference,
    lines: normalizedLines,
    totalDebit,
    totalCredit,
    entryType: "Journal",
    source: "Manual Journal",
    pendingKind: "manual-journal",
    status: "Draft",
    approvalHistory: draft?.approvalHistory || [],
    history,
    immutable: false,
    createdBy: draft?.createdBy || user?.name || "Accounts"
  };
  return draft
    ? updateRecord("journals", draft.id, payload)
    : createRecord("journals", payload);
>>>>>>> 7249f9c (create real-estate inventory)
}

function approveJournal(journalId, role, user, decision) {
  const journal = read("journals").find(
    item => item.id === journalId
  );

  if (!journal || journal.status !== "Pending Approval") {
    return;
  }

  const workflow = getActiveFinanceWorkflow(journal.workflowId);

  const level = workflow.levels?.[num(journal.approvalLevel)];

  if (!level) {
    throw new Error("Approval level configuration is invalid.");
  }

  if (role !== "admin" && role !== level.roleId) {
    throw new Error(
      `This approval is assigned to ${level.roleId}.`
    );
  }

  const history = [
    ...(journal.approvalHistory || []),
    {
      level: level.name,
      roleId: level.roleId,
      actor: user?.name || role,
      decision,
      date: timestamp()
    }
  ];
<<<<<<< HEAD
=======
  const entryHistory = [
    ...(journal.history || []),
    {
      action: `${decision} · ${level.name}`,
      actor: user?.name || role,
      date: timestamp()
    }
  ];
>>>>>>> 7249f9c (create real-estate inventory)

  if (decision === "Rejected") {
    updateRecord("journals", journalId, {
      status: "Rejected",
<<<<<<< HEAD
      approvalHistory: history
=======
      approvalHistory: history,
      history: entryHistory
>>>>>>> 7249f9c (create real-estate inventory)
    });
    if (journal.apRecordId) {
      updateRecord("ap", journal.apRecordId, {
        status: "Rejected",
        approvalHistory: history
      });
    }

    return;
  }

  const nextLevel = num(journal.approvalLevel) + 1;

  if (nextLevel < workflow.levels.length) {
    updateRecord("journals", journalId, {
      approvalLevel: nextLevel,
<<<<<<< HEAD
      approvalHistory: history
=======
      approvalHistory: history,
      history: entryHistory
>>>>>>> 7249f9c (create real-estate inventory)
    });

    return;
  }

  const posted = postTransaction({
    date: journal.date,
    reference: journal.reference,
    description: journal.description,
    project: journal.project,
    tower: journal.tower,
    phase: journal.phase,
    unit: journal.unit,
    customer: journal.customer,
    vendor: journal.vendor,
    source: journal.source || "Approved Manual Journal",
    entryType: journal.entryType,
    attachmentRef: journal.attachmentRef,
    workflowId: journal.workflowId,
    approvalHistory: history,
<<<<<<< HEAD
=======
    history: entryHistory,
>>>>>>> 7249f9c (create real-estate inventory)
    lines: journal.lines
  });

  updateRecord("journals", journalId, {
    status: "Superseded",
    postedAs: posted.id,
<<<<<<< HEAD
    approvalHistory: history
=======
    approvalHistory: history,
    history: [
      ...entryHistory,
      {
        action: `Posted as ${posted.reference}`,
        actor: user?.name || role,
        date: timestamp()
      }
    ]
>>>>>>> 7249f9c (create real-estate inventory)
  });
  if (journal.apRecordId) {
    updateRecord("ap", journal.apRecordId, {
      status: "Open",
      journalId: posted.id,
      approvalHistory: history
    });
  }
}

<<<<<<< HEAD
function createPaymentVoucher(apRecord, data, user) {
  if (!["Open", "Partially Paid"].includes(apRecord.status)) {
    throw new Error("Only approved, unpaid vendor bills can have a payment voucher.");
  }

  const amount = num(data.amount);
  if (amount <= 0 || amount > num(apRecord.balance)) {
    throw new Error("Voucher amount must be positive and within the bill balance.");
  }

  const workflow = getActiveFinanceWorkflow();
  const voucherNo = `PV-${Date.now()}`;
  const voucher = createRecord("payment_vouchers", {
    voucherNo,
    apId: apRecord.id,
    invoiceNo: apRecord.invoiceNo,
    vendor: apRecord.vendor,
    project: apRecord.project,
    amount,
    date: data.date || today(),
    method: data.method || "Bank Transfer",
    bankReference: data.bankReference || "",
    status: "Pending Approval",
    workflowId: workflow.id,
    workflowName: workflow.name,
    approvalLevel: 0,
    approvalHistory: [],
    requestedBy: user?.name || "Accounts"
  });

  return voucher;
}

=======
>>>>>>> 7249f9c (create real-estate inventory)
function approvePaymentVoucher(voucherId, role, user, decision) {
  const voucher = read("payment_vouchers").find(
    item => item.id === voucherId
  );
  if (!voucher || voucher.status !== "Pending Approval") return;

  const workflow = getActiveFinanceWorkflow(voucher.workflowId);
  const level = workflow.levels[num(voucher.approvalLevel)];
  if (!level) {
    throw new Error("Payment voucher approval level is invalid.");
  }
  if (role !== "admin" && role !== level.roleId) {
    throw new Error(`This approval is assigned to ${level.roleId}.`);
  }

  const history = [
    ...(voucher.approvalHistory || []),
    {
      level: level.name,
      roleId: level.roleId,
      actor: user?.name || role,
      decision,
      date: timestamp()
    }
  ];

  if (decision === "Rejected") {
    updateRecord("payment_vouchers", voucherId, {
      status: "Rejected",
      approvalHistory: history
    });
    return;
  }

  const nextLevel = num(voucher.approvalLevel) + 1;
  updateRecord("payment_vouchers", voucherId, {
    status: nextLevel >= workflow.levels.length
      ? "Approved"
      : "Pending Approval",
    approvalLevel: nextLevel,
    approvalHistory: history,
    approvedBy: nextLevel >= workflow.levels.length
      ? user?.name || role
      : voucher.approvedBy,
    approvedAt: nextLevel >= workflow.levels.length
      ? timestamp()
      : voucher.approvedAt
  });
}

<<<<<<< HEAD
function settlePaymentVoucher(voucherId) {
  const voucher = read("payment_vouchers").find(
    item => item.id === voucherId
  );
  if (!voucher || voucher.status !== "Approved") {
    throw new Error("Only an approved payment voucher can be paid.");
  }

  return postVendorPayment({
=======
function ledgerAccounts() {
  const accounts = new Set(DEFAULT_LEDGER_ACCOUNTS);
  read("financial_log").forEach(line => {
    if (line.account) accounts.add(String(line.account).trim());
  });
  return [...accounts].filter(Boolean).sort((left, right) =>
    left.localeCompare(right)
  );
}

function cashBankKind(account) {
  if (/expense|income|revenue|cost|loan|payable|liabilit/i.test(account)) return "";
  const isCash = /cash/i.test(account);
  const isBank = /bank/i.test(account);
  if (isCash === isBank) return "";
  return isCash ? "Cash" : "Bank";
}

function cashBankAccounts(kind) {
  return ledgerAccounts().filter(account =>
    cashBankKind(account) === kind
  );
}

function ledgerAccountBalance(account) {
  return read("financial_log")
    .filter(line => line.account === account)
    .reduce((balance, line) =>
      balance + num(line.debit) - num(line.credit), 0
    );
}

function contraAccountKinds(transferType) {
  return {
    "Cash to Bank": ["Cash", "Bank"],
    "Bank to Cash": ["Bank", "Cash"],
    "Bank to Bank": ["Bank", "Bank"]
  }[transferType] || ["", ""];
}

function validateContra(data) {
  const [fromKind, toKind] = contraAccountKinds(data.transferType);
  const fromAccount = String(data.fromAccount || "").trim();
  const toAccount = String(data.toAccount || "").trim();
  const amount = num(data.amount);
  if (!fromKind || !toKind) {
    throw new Error("Select a valid contra transfer type.");
  }
  if (
    !fromAccount ||
    !toAccount ||
    fromAccount.toLowerCase() === toAccount.toLowerCase()
  ) {
    throw new Error("Select two different cash or bank accounts.");
  }
  if (
    cashBankKind(fromAccount) !== fromKind ||
    cashBankKind(toAccount) !== toKind
  ) {
    throw new Error("The selected accounts do not match the transfer type.");
  }
  if (amount <= 0) {
    throw new Error("Contra amount must be greater than zero.");
  }
  return { fromAccount, toAccount, amount };
}

function saveContraDraft(data, user, draftId = null) {
  const existing = draftId
    ? read("contra_entries").find(item => item.id === draftId)
    : null;
  if (draftId && (!existing || existing.status !== "Draft")) {
    throw new Error("Only a saved contra draft can be edited.");
  }

  const contraNo = String(
    data.contraNo || existing?.contraNo || `CE-${Date.now()}`
  ).trim();
  const duplicate = read("contra_entries").some(item =>
    item.id !== draftId &&
    String(item.contraNo || "").toLowerCase() === contraNo.toLowerCase()
  );
  if (duplicate) {
    throw new Error("This contra number is already in use.");
  }
  const referenceDuplicate = read("journals").some(item =>
    String(item.reference || "").toLowerCase() === contraNo.toLowerCase() &&
    item.status !== "Rejected"
  );
  if (referenceDuplicate) {
    throw new Error("This contra number is already used by another journal.");
  }

  const history = [
    ...(existing?.history || []),
    {
      action: existing ? "Draft updated" : "Draft saved",
      actor: user?.name || "Accounts",
      date: timestamp()
    }
  ];
  const payload = {
    ...data,
    contraNo,
    amount: num(data.amount),
    status: "Draft",
    history,
    createdBy: existing?.createdBy || user?.name || "Accounts"
  };
  return existing
    ? updateRecord("contra_entries", existing.id, payload)
    : createRecord("contra_entries", payload);
}

function postContraEntry(contraId, user) {
  const contra = read("contra_entries").find(item => item.id === contraId);
  if (!contra || contra.status !== "Draft") {
    throw new Error("Only a saved contra draft can be posted.");
  }
  const { fromAccount, toAccount, amount } = validateContra(contra);
  const availableBalance = ledgerAccountBalance(fromAccount);
  if (availableBalance + 0.005 < amount) {
    throw new Error(
      `Insufficient balance in ${fromAccount}. Available balance: ${money(availableBalance)}.`
    );
  }

  const history = [
    ...(contra.history || []),
    {
      action: "Posted to General Ledger",
      actor: user?.name || "Accounts",
      date: timestamp()
    }
  ];
  const existingJournal = read("journals").find(item =>
    item.reference === contra.contraNo && item.status === "Posted"
  );
  let journal;
  if (existingJournal) {
    if (
      existingJournal.entryType !== "Contra" ||
      existingJournal.source !== "Contra Transfer"
    ) {
      throw new Error("This contra number is already used by another posted journal.");
    }
    journal = existingJournal;
  } else {
    const transactionNote = String(contra.transactionReference || "").trim();
    journal = postTransaction({
      date: contra.date || today(),
      reference: contra.contraNo,
      description: transactionNote
        ? `${contra.description} · Transaction reference: ${transactionNote}`
        : contra.description,
      source: "Contra Transfer",
      entryType: "Contra",
      attachmentRef: contra.attachmentRef || "",
      history: contra.history || [],
      lines: [
        { account: toAccount, debit: amount, credit: 0 },
        { account: fromAccount, debit: 0, credit: amount }
      ]
    });
  }

  return updateRecord("contra_entries", contra.id, {
    status: "Posted",
    journalId: journal.id,
    postedAt: journal.postedAt || timestamp(),
    postedBy: user?.name || "Accounts",
    history
  });
}

function accountOptionsHTML(selectedAccount = "") {
  const accounts = ledgerAccounts();
  if (selectedAccount && !accounts.includes(selectedAccount)) {
    accounts.push(selectedAccount);
  }
  return `
    <option value="">Select account</option>
    ${accounts.sort((left, right) => left.localeCompare(right)).map(account => `
      <option value="${escapeHTML(account)}" ${account === selectedAccount ? "selected" : ""}>
        ${escapeHTML(account)}
      </option>
    `).join("")}
  `;
}

function journalLineHTML(line = {}) {
  return `
    <div class="fin-line" data-journal-line>
      <select name="lineAccount" aria-label="Account">
        ${accountOptionsHTML(line.account || "")}
      </select>
      <input name="lineDebit" type="number" min="0" step="0.01"
        placeholder="Debit" value="${line.debit ? num(line.debit) : ""}">
      <input name="lineCredit" type="number" min="0" step="0.01"
        placeholder="Credit" value="${line.credit ? num(line.credit) : ""}">
      <div class="fin-line-actions">
        <input name="lineBudgetHead" placeholder="Budget head"
          value="${escapeHTML(line.budgetHead || "")}">
        <button type="button" class="fin-btn fin-line-remove" data-remove-line
          aria-label="Remove journal line">Remove</button>
      </div>
    </div>
  `;
}

function rowActionMenu(actions) {
  if (!actions) return "—";
  return `
    <details class="fin-row-menu">
      <summary aria-label="More actions" title="More actions">⋮</summary>
      <div class="fin-row-menu-items">${actions}</div>
    </details>
  `;
}

function showEntryDetails(root, entry, type) {
  const modal = document.createElement("div");
  modal.className = "fin-modal-bg";
  const isContra = type === "contra";
  const lines = isContra
    ? [
        { account: entry.toAccount, debit: entry.amount, credit: 0 },
        { account: entry.fromAccount, debit: 0, credit: entry.amount }
      ]
    : entry.lines || [];
  const history = entry.history?.length
    ? entry.history
    : (entry.approvalHistory || []).map(item => ({
      action: `${item.decision} · ${item.level}`,
      actor: item.actor,
      date: item.date
    }));
  history.sort((left, right) =>
    String(left.date || "").localeCompare(String(right.date || ""))
  );
  const attachment = entry.attachmentRef
    ? `<p><b>Attachment:</b> ${escapeHTML(entry.attachmentRef)}</p>`
    : `<p><b>Attachment:</b> None</p>`;

  modal.innerHTML = `
    <section class="fin-modal fin-details-modal" role="dialog" aria-modal="true">
      <header>
        <h2>${isContra ? "Contra" : "Journal"} details · ${escapeHTML(isContra ? entry.contraNo : entry.reference)}</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </header>
      <div class="fin-detail-grid">
        <p><b>Date:</b> ${escapeHTML(entry.date || "—")}</p>
        <p><b>Status:</b> ${escapeHTML(entry.status || "—")}</p>
        <p><b>Description:</b> ${escapeHTML(entry.description || "—")}</p>
        ${isContra ? `
          <p><b>Transfer type:</b> ${escapeHTML(entry.transferType || "—")}</p>
          <p><b>From:</b> ${escapeHTML(entry.fromAccount || "—")}</p>
          <p><b>To:</b> ${escapeHTML(entry.toAccount || "—")}</p>
          <p><b>Transaction reference:</b> ${escapeHTML(entry.transactionReference || "—")}</p>
          <p><b>Amount:</b> ${money(entry.amount)}</p>
        ` : `
          <p><b>Total debit:</b> ${money(entry.totalDebit)}</p>
          <p><b>Total credit:</b> ${money(entry.totalCredit)}</p>
          <p><b>Source:</b> ${escapeHTML(entry.source || "Manual Journal")}</p>
        `}
      </div>
      ${attachment}
      <div class="fin-table-wrap">
        <table class="fin-table">
          <thead><tr><th>Account</th><th>Debit</th><th>Credit</th></tr></thead>
          <tbody>${lines.map(line => `
            <tr>
              <td>${escapeHTML(line.account || "—")}</td>
              <td>${money(line.debit)}</td>
              <td>${money(line.credit)}</td>
            </tr>
          `).join("") || '<tr><td colspan="3" class="fin-empty">No journal lines saved.</td></tr>'}</tbody>
        </table>
      </div>
      <section>
        <h3>History</h3>
        <div class="fin-table-wrap">
          <table class="fin-table">
            <thead><tr><th>When</th><th>Action</th><th>By</th></tr></thead>
            <tbody>${history.map(item => `
              <tr>
                <td>${escapeHTML(item.date || "—")}</td>
                <td>${escapeHTML(item.action || "—")}</td>
                <td>${escapeHTML(item.actor || "—")}</td>
              </tr>
            `).join("") || '<tr><td colspan="3" class="fin-empty">No history recorded.</td></tr>'}</tbody>
          </table>
        </div>
      </section>
    </section>
  `;
  root.append(modal);
  modal.querySelector("[data-close]").onclick = () => modal.remove();
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.remove();
  });
}

function renderJournalEntriesPage(root, role, user) {
  const tab = root.dataset.journalTab === "contra" ? "contra" : "journal";
  const canCreate = can(role, "journal-entries", "create");
  const canExport = can(role, "journal-entries", "export");
  const allJournals = read("journals");
  const journals = allJournals.filter(item =>
    item.entryType !== "Contra" && item.status !== "Superseded"
  );
  const registeredContra = read("contra_entries");
  const registeredJournalIds = new Set(
    registeredContra.map(item => item.journalId).filter(Boolean)
  );
  const legacyContra = allJournals
    .filter(item =>
      item.entryType === "Contra" &&
      item.status !== "Superseded" &&
      !registeredJournalIds.has(item.id)
    )
    .map(item => {
      const fromLine = (item.lines || []).find(line => num(line.credit) > 0);
      const toLine = (item.lines || []).find(line => num(line.debit) > 0);
      const fromKind = cashBankKind(fromLine?.account || "");
      const toKind = cashBankKind(toLine?.account || "");
      return {
        ...item,
        legacy: true,
        contraNo: item.reference,
        transferType: fromKind && toKind
          ? `${fromKind} to ${toKind}`
          : "Legacy Contra",
        fromAccount: fromLine?.account || "",
        toAccount: toLine?.account || "",
        amount: num(item.totalDebit),
        transactionReference: ""
      };
    });
  const contraEntries = [...registeredContra, ...legacyContra];
  const rows = tab === "journal" ? journals : contraEntries;
  const headers = tab === "journal"
    ? ["Journal Number", "Date", "Description", "Debit", "Credit", "Status", "Actions"]
    : ["Contra Number", "Date", "Transfer Type", "From Account", "To Account", "Amount", "Transaction Reference", "Status", "Actions"];

  const tableRows = rows.map(record => {
    if (tab === "contra") {
      const legacyApproval = record.legacy &&
        record.status === "Pending Approval" &&
        can(role, "journal-entries", "approve")
        ? approvalActions("journal", record.id, record.workflowId, record.approvalLevel, role)
        : "";
      const actions = [
        `<button class="fin-btn" data-contra-details="${escapeHTML(record.id)}">Details</button>`,
        record.status === "Draft" && canCreate
          ? `<button class="fin-btn" data-contra-edit="${escapeHTML(record.id)}">Edit</button><button class="fin-btn fin-primary" data-contra-post="${escapeHTML(record.id)}">Post</button>`
          : legacyApproval
      ].filter(Boolean).join(" ");
      return `<tr>
        <td>${escapeHTML(record.contraNo)}</td>
        <td>${escapeHTML(record.date)}</td>
        <td>${escapeHTML(record.transferType)}</td>
        <td>${escapeHTML(record.fromAccount)}</td>
        <td>${escapeHTML(record.toAccount)}</td>
        <td>${money(record.amount)}</td>
        <td>${escapeHTML(record.transactionReference || "—")}</td>
        <td>${escapeHTML(record.status)}</td>
        <td>${rowActionMenu(actions)}</td>
      </tr>`;
    }

    const reversedBy = journals.find(item => item.reversalOf === record.id);
    const actions = [
      `<button class="fin-btn" data-journal-details="${escapeHTML(record.id)}">Details</button>`,
      ["Draft", "Rejected"].includes(record.status) && canCreate
        ? `<button class="fin-btn" data-journal-edit="${escapeHTML(record.id)}">Edit</button><button class="fin-btn fin-primary" data-journal-submit="${escapeHTML(record.id)}">Submit</button>`
        : "",
      record.status === "Pending Approval" && can(role, "journal-entries", "approve")
        ? approvalActions("journal", record.id, record.workflowId, record.approvalLevel, role)
        : "",
      record.status === "Posted" &&
        !record.reversalOf &&
        !reversedBy &&
        (can(role, "journal-entries", "approve") || can(role, "journal-entries", "edit"))
        ? `<button class="fin-btn" data-journal-reverse="${escapeHTML(record.id)}">Reverse</button>`
        : ""
    ].filter(Boolean).join(" ");
    return `<tr>
      <td>${escapeHTML(record.reference)}</td>
      <td>${escapeHTML(record.date)}</td>
      <td>${escapeHTML(record.description)}</td>
      <td>${money(record.totalDebit)}</td>
      <td>${money(record.totalCredit)}</td>
      <td>${escapeHTML(record.status)}</td>
      <td>${rowActionMenu(actions)}</td>
    </tr>`;
  }).join("");

  root.innerHTML = `
    <section class="erp-module fin-module">
      <header class="fin-heading">
        <div>
          <span class="erp-section-eyebrow">ACCOUNTING</span>
          <h1>Journal &amp; Contra Entries</h1>
          <p>Create controlled manual journals and cash/bank transfers.</p>
        </div>
        <div class="fin-actions">
          ${canExport ? '<button class="fin-btn" data-export>Export CSV</button>' : ""}
          ${canCreate ? `<button class="fin-btn fin-primary" data-add-entry>${tab === "journal" ? "+ New Journal Entry" : "+ New Contra Entry"}</button>` : ""}
        </div>
      </header>
      <div class="fin-entry-tabs" role="tablist" aria-label="Entry type">
        <button type="button" role="tab" aria-selected="${tab === "journal"}" class="${tab === "journal" ? "active" : ""}" data-journal-tab="journal">Journal Entries</button>
        <button type="button" role="tab" aria-selected="${tab === "contra"}" class="${tab === "contra" ? "active" : ""}" data-journal-tab="contra">Contra Entries</button>
      </div>
      <div class="fin-panel">
        <div class="fin-panel-head">
          <h2>${tab === "journal" ? "Journal Entry Register" : "Contra Entry Register"}</h2>
          <input class="fin-search" data-entry-search placeholder="Search records...">
        </div>
        <div class="fin-table-wrap">
          <table class="fin-table">
            <thead><tr>${headers.map(header => `<th>${escapeHTML(header)}</th>`).join("")}</tr></thead>
            <tbody>${tableRows || `<tr><td colspan="${headers.length}" class="fin-empty">No ${tab === "journal" ? "journal" : "contra"} entries found.</td></tr>`}</tbody>
          </table>
        </div>
      </div>
      ${tab === "journal" ? `
        <p class="fin-muted">Submitted journals follow the Finance approval workflow. Approved entries post to the immutable General Ledger; posted entries can only be corrected by reversal.</p>
      ` : `
        <p class="fin-muted">Contra posting debits the destination account and credits the source account. Transfers cannot exceed the source account's posted balance.</p>
      `}
    </section>
  `;
  root.dataset.journalTab = tab;

  root.querySelectorAll("[data-journal-tab]").forEach(button => {
    button.onclick = () => {
      root.dataset.journalTab = button.dataset.journalTab;
      renderJournalEntriesPage(root, role, user);
    };
  });
  root.querySelector("[data-entry-search]")?.addEventListener("input", event => {
    const query = event.target.value.toLowerCase();
    root.querySelectorAll(".fin-table tbody tr").forEach(row => {
      row.hidden = !row.textContent.toLowerCase().includes(query);
    });
  });
  root.querySelector("[data-export]")?.addEventListener("click", () =>
    exportRows(rows, tab === "journal" ? "journal-entries" : "contra-entries")
  );
  root.querySelector("[data-add-entry]")?.addEventListener("click", () => {
    if (tab === "journal") openManualJournalForm(root, role, user);
    else openContraForm(root, role, user);
  });
  root.querySelectorAll("[data-journal-details]").forEach(button => {
    button.onclick = () => {
      const record = journals.find(item => item.id === button.dataset.journalDetails);
      if (record) showEntryDetails(root, record, "journal");
    };
  });
  root.querySelectorAll("[data-contra-details]").forEach(button => {
    button.onclick = () => {
      const record = contraEntries.find(item => item.id === button.dataset.contraDetails);
      if (record) showEntryDetails(root, record, "contra");
    };
  });
  root.querySelectorAll("[data-journal-edit]").forEach(button => {
    button.onclick = () => {
      const record = journals.find(item => item.id === button.dataset.journalEdit);
      if (record) openManualJournalForm(root, role, user, record);
    };
  });
  root.querySelectorAll("[data-journal-submit]").forEach(button => {
    button.onclick = () => {
      const record = journals.find(item => item.id === button.dataset.journalSubmit);
      if (record) openManualJournalForm(root, role, user, record, true);
    };
  });
  root.querySelectorAll("[data-journal-approve]").forEach(button => {
    button.onclick = () => {
      try {
        approveJournal(button.dataset.journalApprove, role, user, "Approved");
        renderJournalEntriesPage(root, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });
  root.querySelectorAll("[data-journal-reject]").forEach(button => {
    button.onclick = () => {
      try {
        approveJournal(button.dataset.journalReject, role, user, "Rejected");
        renderJournalEntriesPage(root, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });
  root.querySelectorAll("[data-journal-reverse]").forEach(button => {
    button.onclick = () => {
      const reason = prompt("Reason for reversal:");
      if (!reason) return;
      try {
        reverseJournal(button.dataset.journalReverse, reason);
        renderJournalEntriesPage(root, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });
  root.querySelectorAll("[data-contra-edit]").forEach(button => {
    button.onclick = () => {
      const record = contraEntries.find(item => item.id === button.dataset.contraEdit);
      if (record) openContraForm(root, role, user, record);
    };
  });
  root.querySelectorAll("[data-contra-post]").forEach(button => {
    button.onclick = () => {
      try {
        postContraEntry(button.dataset.contraPost, user);
        renderJournalEntriesPage(root, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });
}

function openManualJournalForm(root, role, user, record = null, submitOnly = false) {
  if (!can(role, "journal-entries", "create")) return;
  const modal = document.createElement("div");
  modal.className = "fin-modal-bg";
  const lines = record?.lines?.length
    ? record.lines
    : [{}, {}];
  const reference = record?.reference || `JE-${Date.now()}`;
  modal.innerHTML = `
    <form class="fin-modal fin-journal-form">
      <header>
        <h2>${submitOnly ? "Submit Journal" : record ? "Edit Journal Draft" : "New Journal Entry"}</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </header>
      <div class="fin-form-grid">
        <label>Journal Number
          <input name="reference" value="${escapeHTML(reference)}" required>
        </label>
        <label>Date
          <input name="date" type="date" value="${escapeHTML(record?.date || today())}" required>
        </label>
        <label class="fin-field-wide">Description
          <textarea name="description" required>${escapeHTML(record?.description || "")}</textarea>
        </label>
        <label>Project
          <input name="project" value="${escapeHTML(record?.project || "")}">
        </label>
        <label>Budget head
          <input name="budgetHead" value="${escapeHTML(record?.budgetHead || "")}">
        </label>
      </div>
      <label class="fin-attachment-field">
        Attachment
        <input name="attachmentFile" type="file"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp">
      </label>
      ${record?.attachmentRef ? `<p class="fin-muted">Current attachment: ${escapeHTML(record.attachmentRef)}</p>` : ""}
      <section class="fin-panel fin-journal-lines">
        <div class="fin-panel-head">
          <h2>Account lines</h2>
          <strong data-journal-totals>Debit ${money(record?.totalDebit)} · Credit ${money(record?.totalCredit)}</strong>
        </div>
        <div class="fin-line-header"><span>Account</span><span>Debit</span><span>Credit</span><span>Budget head / action</span></div>
        <div data-journal-lines>${lines.map(line => journalLineHTML(line)).join("")}</div>
        <button type="button" class="fin-btn" data-add-journal-line>+ Add account line</button>
      </section>
      <p class="fin-muted">Drafts can be saved before balancing. Submission requires equal debit and credit totals. Use the source transaction reference to avoid duplicating an expense or payment; duplicate references and matching posted transactions are blocked.</p>
      <footer>
        <button type="button" class="fin-btn" data-close>Cancel</button>
        ${submitOnly ? "" : '<button type="button" class="fin-btn" data-save-journal-draft>Save Draft</button>'}
        <button type="button" class="fin-btn fin-primary" data-submit-journal-form>${submitOnly ? "Submit for Approval" : "Submit for Approval"}</button>
      </footer>
    </form>
  `;
  root.append(modal);
  const form = modal.querySelector("form");
  const updateTotals = () => {
    const formLines = [...modal.querySelectorAll("[data-journal-line]")];
    const debit = formLines.reduce((sum, line) =>
      sum + num(line.querySelector('[name="lineDebit"]').value), 0
    );
    const credit = formLines.reduce((sum, line) =>
      sum + num(line.querySelector('[name="lineCredit"]').value), 0
    );
    const balanced = debit > 0 && Math.abs(debit - credit) <= 0.005;
    modal.querySelector("[data-journal-totals]").innerHTML =
      `Debit ${money(debit)} · Credit ${money(credit)} · <span class="${balanced ? "fin-good" : "fin-bad"}">${balanced ? "Balanced" : "Out of balance"}</span>`;
  };
  const collect = () => ({
    data: {
      date: form.elements.date.value,
      reference: form.elements.reference.value.trim(),
      description: form.elements.description.value.trim(),
      project: form.elements.project.value.trim(),
      budgetHead: form.elements.budgetHead.value.trim(),
      attachmentRef: record?.attachmentRef || ""
    },
    lines: [...modal.querySelectorAll("[data-journal-line]")].map(line => ({
      account: line.querySelector('[name="lineAccount"]').value,
      debit: num(line.querySelector('[name="lineDebit"]').value),
      credit: num(line.querySelector('[name="lineCredit"]').value),
      budgetHead: line.querySelector('[name="lineBudgetHead"]').value.trim()
    }))
  });
  const save = async (action, button) => {
    if (!form.reportValidity()) return;
    button.disabled = true;
    let uploadedAttachment = null;
    try {
      const { data, lines: formLines } = collect();
      const fileInput = form.querySelector('[name="attachmentFile"]');
      if (fileInput.files?.[0]) {
        uploadedAttachment = await createFinanceVaultAttachment(
          fileInput.files[0],
          data,
          user,
          role
        );
        data.attachmentRef = uploadedAttachment.id;
      }

      if (action === "draft") {
        saveManualJournalDraft(data, formLines, user, record?.id || null);
      } else {
        submitJournalDraft({
          data,
          lines: formLines,
          user,
          entryType: "Journal",
          source: "Manual Journal",
          pendingKind: "manual-journal",
          draftId: record?.id || null
        });
      }
      uploadedAttachment = null;
      modal.remove();
      renderJournalEntriesPage(root, role, user);
    } catch (error) {
      if (uploadedAttachment) {
        try {
          storage.remove("vault_documents", uploadedAttachment.id);
          await deleteVaultFile(uploadedAttachment.fileId);
        } catch (cleanupError) {
          console.error("Unable to clean up failed finance attachment:", cleanupError);
        }
      }
      button.disabled = false;
      alert(error.message || "Unable to save journal entry.");
    }
  };

  modal.querySelectorAll("[data-close]").forEach(button => {
    button.onclick = () => modal.remove();
  });
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.remove();
  });
  modal.querySelector("[data-add-journal-line]").onclick = () => {
    modal.querySelector("[data-journal-lines]").insertAdjacentHTML(
      "beforeend",
      journalLineHTML()
    );
  };
  modal.addEventListener("click", event => {
    const removeButton = event.target.closest("[data-remove-line]");
    if (removeButton) {
      removeButton.closest("[data-journal-line]").remove();
      updateTotals();
    }
  });
  modal.addEventListener("input", updateTotals);
  modal.addEventListener("change", updateTotals);
  modal.querySelector("[data-save-journal-draft]")?.addEventListener(
    "click",
    event => save("draft", event.currentTarget)
  );
  modal.querySelector("[data-submit-journal-form]").addEventListener(
    "click",
    event => save("submit", event.currentTarget)
  );
}

function openContraForm(root, role, user, record = null) {
  if (!can(role, "journal-entries", "create")) return;
  const modal = document.createElement("div");
  modal.className = "fin-modal-bg";
  const contraNo = record?.contraNo || `CE-${Date.now()}`;
  modal.innerHTML = `
    <form class="fin-modal fin-contra-form">
      <header>
        <h2>${record ? "Edit Contra Draft" : "New Contra Entry"}</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </header>
      <div class="fin-form-grid">
        <label>Contra Number
          <input name="contraNo" value="${escapeHTML(contraNo)}" readonly>
        </label>
        <label>Date
          <input name="date" type="date" value="${escapeHTML(record?.date || today())}" required>
        </label>
        <label>Transfer type
          <select name="transferType" required>
            ${["Cash to Bank", "Bank to Cash", "Bank to Bank"].map(type =>
              `<option value="${type}" ${record?.transferType === type ? "selected" : ""}>${type}</option>`
            ).join("")}
          </select>
        </label>
        <label>Amount
          <input name="amount" type="number" min="0.01" step="0.01" value="${record?.amount ? num(record.amount) : ""}" required>
        </label>
        <label>From account
          <select name="fromAccount" required></select>
        </label>
        <label>To account
          <select name="toAccount" required></select>
        </label>
        <label>Transaction reference
          <input name="transactionReference" value="${escapeHTML(record?.transactionReference || "")}">
        </label>
        <label class="fin-field-wide">Description
          <textarea name="description" required>${escapeHTML(record?.description || "")}</textarea>
        </label>
      </div>
      <p class="fin-muted" data-contra-balance></p>
      <label class="fin-attachment-field">
        Attachment
        <input name="attachmentFile" type="file"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp">
      </label>
      ${record?.attachmentRef ? `<p class="fin-muted">Current attachment: ${escapeHTML(record.attachmentRef)}</p>` : ""}
      <p class="fin-muted">Save as Draft, then post from the Contra Entries tab. Posting debits the destination and credits the source account.</p>
      <footer>
        <button type="button" class="fin-btn" data-close>Cancel</button>
        <button type="submit" class="fin-btn fin-primary">Save Draft</button>
      </footer>
    </form>
  `;
  root.append(modal);
  const form = modal.querySelector("form");
  const fromSelect = form.elements.fromAccount;
  const toSelect = form.elements.toAccount;
  const updateAccounts = () => {
    const [fromKind, toKind] = contraAccountKinds(form.elements.transferType.value);
    const previousFrom = fromSelect.value || record?.fromAccount || "";
    const previousTo = toSelect.value || record?.toAccount || "";
    const fromAccounts = cashBankAccounts(fromKind);
    const toAccounts = cashBankAccounts(toKind);
    fromSelect.innerHTML = fromAccounts.map(account =>
      `<option value="${escapeHTML(account)}">${escapeHTML(account)}</option>`
    ).join("");
    if (!fromAccounts.length) {
      fromSelect.innerHTML = '<option value="">No eligible accounts</option>';
    }
    if (fromAccounts.includes(previousFrom)) fromSelect.value = previousFrom;
    const filteredTo = toAccounts.filter(account =>
      account.toLowerCase() !== fromSelect.value.toLowerCase()
    );
    toSelect.innerHTML = filteredTo.map(account =>
      `<option value="${escapeHTML(account)}">${escapeHTML(account)}</option>`
    ).join("");
    if (!filteredTo.length) {
      toSelect.innerHTML = '<option value="">No different eligible account</option>';
    }
    if (filteredTo.includes(previousTo)) toSelect.value = previousTo;
    updateBalance();
  };
  const updateBalance = () => {
    const account = fromSelect.value;
    const balance = account ? ledgerAccountBalance(account) : 0;
    modal.querySelector("[data-contra-balance]").textContent = account
      ? `Current posted balance for ${account}: ${money(balance)}`
      : "Select an eligible source account.";
  };
  form.elements.transferType.addEventListener("change", updateAccounts);
  fromSelect.addEventListener("change", () => {
    updateAccounts();
  });
  updateAccounts();

  modal.querySelectorAll("[data-close]").forEach(button => {
    button.onclick = () => modal.remove();
  });
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.remove();
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    let uploadedAttachment = null;
    try {
      const data = Object.fromEntries(new FormData(form));
      delete data.attachmentFile;
      data.amount = num(data.amount);
      data.attachmentRef = record?.attachmentRef || "";
      const file = form.querySelector('[name="attachmentFile"]').files?.[0];
      if (file) {
        uploadedAttachment = await createFinanceVaultAttachment(
          file,
          { reference: data.contraNo, project: "" },
          user,
          role
        );
        data.attachmentRef = uploadedAttachment.id;
      }
      saveContraDraft(data, user, record?.id || null);
      uploadedAttachment = null;
      modal.remove();
      root.dataset.journalTab = "contra";
      renderJournalEntriesPage(root, role, user);
    } catch (error) {
      if (uploadedAttachment) {
        try {
          storage.remove("vault_documents", uploadedAttachment.id);
          await deleteVaultFile(uploadedAttachment.fileId);
        } catch (cleanupError) {
          console.error("Unable to clean up failed finance attachment:", cleanupError);
        }
      }
      submitButton.disabled = false;
      alert(error.message || "Unable to save contra entry.");
    }
  });
}

function readProcurementCollection(collection) {
  const raw = localStorage.getItem(PROCUREMENT_KEY + collection);
  if (!raw) return [];
  const records = JSON.parse(raw);
  if (!Array.isArray(records)) {
    throw new Error(`Procurement data for "${collection}" must be a list.`);
  }
  return records;
}

function writeProcurementCollection(collection, records) {
  localStorage.setItem(PROCUREMENT_KEY + collection, JSON.stringify(records));
}

function updateProcurementRecord(collection, recordId, patch) {
  const records = readProcurementCollection(collection);
  const index = records.findIndex(item => item.id === recordId);
  if (index < 0) return null;
  records[index] = { ...records[index], ...patch, updatedAt: timestamp() };
  writeProcurementCollection(collection, records);
  return records[index];
}

function procurementBillFinancials(bill) {
  const subtotal = num(bill.subtotal);
  const vatAmount = num(bill.vatAmount ?? subtotal * num(bill.vatRate) / 100);
  const aitAmount = num(bill.aitAmount ?? subtotal * num(bill.aitRate) / 100);
  const tdsAmount = num(bill.tdsAmount ?? subtotal * num(bill.tdsRate) / 100);
  const otherDeduction = num(bill.otherDeduction);
  const netPayable = num(
    bill.netPayable ?? subtotal + vatAmount - aitAmount - tdsAmount - otherDeduction
  );
  return { subtotal, vatAmount, aitAmount, tdsAmount, otherDeduction, netPayable };
}

function procurementBillMatch(bill) {
  const reasons = [];
  const orders = readProcurementCollection("purchase_orders");
  const grns = readProcurementCollection("grn").filter(item =>
    item.poNo === bill.poNo &&
    ["Accepted", "Partially Accepted"].includes(item.status)
  );
  const po = orders.find(item => item.poNo === bill.poNo);
  if (!bill.invoiceNo || !bill.vendor) reasons.push("Invoice number and vendor are required.");
  if (!po) reasons.push("Linked purchase order was not found.");
  if (po && po.vendor && String(po.vendor).trim().toLowerCase() !==
      String(bill.vendor || "").trim().toLowerCase()) {
    reasons.push("Invoice vendor does not match the PO vendor.");
  }
  if (!grns.length) reasons.push("No accepted GRN is linked to this PO.");

  const expectedSubtotal = grns.reduce(
    (sum, grn) => sum + num(grn.acceptedQty) * num(grn.unitRate),
    0
  );
  if (grns.length && Math.abs(expectedSubtotal - num(bill.subtotal)) > 1) {
    reasons.push("Invoice subtotal does not match the accepted GRN quantities and PO rates.");
  }

  const selectedQuote = po
    ? readProcurementCollection("rfqs").find(item =>
        item.prNo === po.prNo && item.selected === "Yes"
      )
    : null;
  if (selectedQuote && grns.some(item =>
    Math.abs(num(item.unitRate) - num(selectedQuote.rate)) > 0.01
  )) {
    reasons.push("GRN unit rate does not match the selected quotation.");
  }

  const amounts = procurementBillFinancials(bill);
  if (amounts.subtotal <= 0 || amounts.netPayable <= 0) {
    reasons.push("Invoice subtotal and net payable must be positive.");
  }
  return { matched: reasons.length === 0, reasons, po, grns, expectedSubtotal, amounts };
}

function findPayableForProcurementBill(bill) {
  return read("ap").find(item =>
    item.sourceId === bill.id ||
    (
      item.invoiceNo === bill.invoiceNo &&
      String(item.vendor || "").toLowerCase() ===
        String(bill.vendor || "").toLowerCase()
    )
  ) || null;
}

function displayedBillStatus(bill) {
  if (bill.status === "Posted" || findPayableForProcurementBill(bill)) return "Posted";
  if (bill.status === "Verified") return "Verified";
  if (["Pending Approval", "Approved", "Payment Requested", "Pending Verification"].includes(bill.status)) {
    return "Pending Verification";
  }
  return bill.status || "Draft";
}

function verifyProcurementBill(billId, role, user) {
  if (!can(role, "accounts-payable", "edit") &&
      !can(role, "accounts-payable", "approve")) {
    throw new Error("Accounts permission is required to verify vendor bills.");
  }
  const bill = readProcurementCollection("bills").find(item => item.id === billId);
  if (!bill || !["Pending Verification", "Pending Approval", "Approved", "Payment Requested"].includes(bill.status)) {
    throw new Error("Only a bill pending verification can be verified.");
  }
  const match = procurementBillMatch(bill);
  if (!match.matched) {
    throw new Error(`Bill verification failed: ${match.reasons.join(" ")}`);
  }
  const approvalHistory = [
    ...(bill.approvalHistory || []),
    {
      levelName: "Accounts Verification",
      roleId: role,
      actor: user?.name || role,
      decision: "Verified",
      reason: "PO, accepted GRN, vendor and invoice totals matched.",
      date: timestamp()
    }
  ];
  const verified = updateProcurementRecord("bills", bill.id, {
    status: "Verified",
    approvalHistory,
    verifiedBy: user?.name || role,
    verifiedAt: timestamp(),
    verificationNote: "PO, accepted GRN, vendor and invoice totals matched."
  });
  audit("VERIFY", "vendor_bills", verified, `Vendor bill ${bill.invoiceNo} verified`);
  return verified;
}

function rejectProcurementBill(billId, reason, role, user) {
  if (!can(role, "accounts-payable", "approve") &&
      !can(role, "accounts-payable", "edit")) {
    throw new Error("Accounts permission is required to reject vendor bills.");
  }
  const bill = readProcurementCollection("bills").find(item => item.id === billId);
  if (!bill || !["Pending Verification", "Pending Approval", "Approved", "Payment Requested"].includes(bill.status)) {
    throw new Error("Only a bill pending verification can be rejected.");
  }
  const note = String(reason || "").trim();
  if (!note) throw new Error("A rejection reason is required.");
  const approvalHistory = [
    ...(bill.approvalHistory || []),
    {
      levelName: "Accounts Verification",
      roleId: role,
      actor: user?.name || role,
      decision: "Rejected",
      reason: note,
      date: timestamp()
    }
  ];
  const rejected = updateProcurementRecord("bills", bill.id, {
    status: "Rejected",
    approvalHistory,
    rejectionReason: note,
    rejectedBy: user?.name || role,
    rejectedAt: timestamp()
  });
  audit("REJECT", "vendor_bills", rejected, `Vendor bill ${bill.invoiceNo} rejected: ${note}`);
  return rejected;
}

function postProcurementBill(billId, role, user) {
  if (!can(role, "accounts-payable", "edit") &&
      !can(role, "accounts-payable", "create")) {
    throw new Error("Accounts permission is required to post vendor bills.");
  }
  const bill = readProcurementCollection("bills").find(item => item.id === billId);
  if (!bill || !["Verified", "Approved"].includes(bill.status)) {
    throw new Error("Only a verified vendor bill can be posted.");
  }
  const match = procurementBillMatch(bill);
  if (!match.matched) {
    throw new Error(`Bill cannot be posted: ${match.reasons.join(" ")}`);
  }
  const amounts = match.amounts;
  const payable = postVendorBill({
    id: bill.id,
    invoiceNo: bill.invoiceNo,
    vendor: bill.vendor,
    billDate: bill.billDate,
    dueDate: bill.dueDate,
    project: bill.project,
    tower: bill.tower,
    phase: bill.phase,
    budgetHead: bill.budgetHead,
    subtotal: amounts.subtotal,
    vatRate: bill.vatRate,
    aitRate: bill.aitRate,
    tdsRate: bill.tdsRate,
    vatAmount: amounts.vatAmount,
    aitAmount: amounts.aitAmount,
    tdsAmount: amounts.tdsAmount,
    otherDeduction: amounts.otherDeduction,
    netPayable: amounts.netPayable,
    attachmentRef: bill.attachmentRef,
    approvalHistory: bill.approvalHistory || [],
    source: "Approved Procurement Bill"
  });
  const history = [
    ...(bill.approvalHistory || []),
    {
      levelName: "Accounts Payable",
      roleId: role,
      actor: user?.name || role,
      decision: "Posted",
      reason: "Bill posted to Accounts Payable and General Ledger.",
      date: timestamp()
    }
  ];
  const posted = updateProcurementRecord("bills", bill.id, {
    status: "Posted",
    approvalHistory: history,
    apId: payable.id,
    journalId: payable.journalId,
    postedBy: user?.name || role,
    postedAt: timestamp()
  });
  audit("POST", "vendor_bills", posted, `Vendor bill ${bill.invoiceNo} posted to AP and General Ledger`);
  return payable;
}

function matchingPhase0Workflow(transactionType, record) {
  const workflows = JSON.parse(localStorage.getItem("saas-approval-workflows") || "[]");
  if (!Array.isArray(workflows)) {
    throw new Error("Approval workflow configuration must be a list.");
  }
  const amount = num(record.amount);
  return workflows.find(workflow => {
    if (
      workflow.status !== "Active" ||
      workflow.transactionType !== transactionType ||
      !Array.isArray(workflow.levels) ||
      !workflow.levels.length
    ) return false;
    const min = workflow.minAmount === "" ? 0 : num(workflow.minAmount);
    const max = workflow.maxAmount === "" ? Infinity : num(workflow.maxAmount);
    if (amount < min || amount > max) return false;
    if (
      workflow.project &&
      workflow.project !== "All Projects" &&
      workflow.project !== (record.project || "All Projects")
    ) return false;
    if (
      workflow.budgetHead &&
      !["All Budget Heads", "Not Applicable"].includes(workflow.budgetHead) &&
      workflow.budgetHead !== (record.budgetHead || "All Budget Heads")
    ) return false;
    return true;
  }) || null;
}

function createPaymentRequestFromPayable(apRecord, data, role, user) {
  if (!can(role, "accounts-payable", "create") &&
      !can(role, "payment-requests", "create")) {
    throw new Error("Payment request creation permission is required.");
  }
  const amount = num(data.amount);
  if (amount <= 0 || amount > num(apRecord.balance)) {
    throw new Error("Payment request must be positive and cannot exceed the outstanding payable.");
  }
  const requests = readProcurementCollection("payment_requests");
  const activeRequest = requests.find(item =>
    String(item.invoiceNo || "").toLowerCase() ===
      String(apRecord.invoiceNo || "").toLowerCase() &&
    String(item.vendor || "").toLowerCase() ===
      String(apRecord.vendor || "").toLowerCase() &&
    !["Rejected", "Paid", "Partially Paid", "Cancelled"].includes(item.status)
  );
  if (activeRequest) {
    throw new Error(`An active payment request already exists for invoice ${apRecord.invoiceNo}.`);
  }
  const request = {
    id: createId(),
    requestNo: `PAY-${new Date().getFullYear()}-${String(requests.length + 1).padStart(4, "0")}`,
    apId: apRecord.id,
    billId: apRecord.sourceId || null,
    invoiceNo: apRecord.invoiceNo,
    vendor: apRecord.vendor,
    project: apRecord.project || "",
    budgetHead: apRecord.budgetHead || "",
    amount,
    dueDate: data.dueDate || apRecord.dueDate || "",
    method: data.method || "Bank Transfer",
    notes: String(data.notes || "").trim(),
    status: "Requested",
    approvalHistory: [],
    requestedBy: user?.name || role,
    createdAt: timestamp()
  };
  requests.unshift(request);
  writeProcurementCollection("payment_requests", requests);
  audit("CREATE", "payment_requests", request, `Payment request ${request.requestNo} created`);
  return request;
}

export function getOpenVendorPayables() {
  const procurementBillIds = new Set(
    readProcurementCollection("bills").map(item => item.id)
  );
  return read("ap")
    .filter(item =>
      procurementBillIds.has(item.sourceId) &&
      ["Open", "Partially Paid"].includes(item.status) &&
      num(item.balance) > 0
    )
    .map(item => ({
      id: item.id,
      invoiceNo: item.invoiceNo,
      vendor: item.vendor,
      project: item.project || "",
      budgetHead: item.budgetHead || "",
      dueDate: item.dueDate || "",
      amount: num(item.amount),
      balance: num(item.balance)
    }));
}

export function createVendorPaymentRequest(apId, data, role, user) {
  const payable = read("ap").find(item => item.id === apId);
  if (!payable || !["Open", "Partially Paid"].includes(payable.status)) {
    throw new Error("Select a posted vendor bill with an outstanding balance.");
  }
  return createPaymentRequestFromPayable(payable, data, role, user);
}

export function submitVendorPaymentRequest(requestId, role, user) {
  return submitPhase0PaymentRequest(requestId, role, user);
}

function submitPhase0PaymentRequest(requestId, role, user) {
  if (!can(role, "accounts-payable", "create") &&
      !can(role, "payment-requests", "create")) {
    throw new Error("Payment request submission permission is required.");
  }
  const request = readProcurementCollection("payment_requests").find(item => item.id === requestId);
  if (!request || !["Requested", "Rejected"].includes(request.status)) {
    throw new Error("Only a new or rejected payment request can be submitted.");
  }
  const payable = read("ap").find(item =>
    item.id === request.apId ||
    (
      String(item.invoiceNo || "").toLowerCase() ===
        String(request.invoiceNo || "").toLowerCase() &&
      String(item.vendor || "").toLowerCase() ===
        String(request.vendor || "").toLowerCase()
    )
  );
  if (!payable || num(request.amount) <= 0 || num(request.amount) > num(payable.balance)) {
    throw new Error("The request must reference a posted vendor bill and stay within its outstanding balance.");
  }
  const workflow = matchingPhase0Workflow("Payment Request", request);
  if (!workflow) {
    throw new Error("No matching active Phase 0 Payment Request workflow was found.");
  }
  const updated = updateProcurementRecord("payment_requests", requestId, {
    status: "Pending Approval",
    workflowId: workflow.id,
    workflowName: workflow.name,
    approvalLevel: 0,
    approvalHistory: request.approvalHistory || [],
    submittedBy: user?.name || role,
    submittedAt: timestamp(),
    rejectionReason: ""
  });
  audit("SUBMIT_FOR_APPROVAL", "payment_requests", updated,
    `${request.requestNo} submitted to ${workflow.name}`);
  return updated;
}

function decidePhase0PaymentRequest(requestId, decision, reason, role, user) {
  if (!can(role, "accounts-payable", "approve")) {
    throw new Error("Approval permission is required for payment requests.");
  }
  const request = readProcurementCollection("payment_requests").find(item => item.id === requestId);
  if (!request || request.status !== "Pending Approval") {
    throw new Error("This payment request is not pending approval.");
  }
  const workflows = JSON.parse(localStorage.getItem("saas-approval-workflows") || "[]");
  if (!Array.isArray(workflows)) {
    throw new Error("Approval workflow configuration must be a list.");
  }
  const workflow = workflows.find(item =>
    item.id === request.workflowId && item.status === "Active"
  );
  const level = workflow?.levels?.[num(request.approvalLevel)];
  if (!level) throw new Error("The current Phase 0 approval step is unavailable.");
  if (role !== "admin" && role !== level.roleId) {
    throw new Error(`This request is assigned to ${level.roleId}.`);
  }
  const history = [
    ...(request.approvalHistory || []),
    {
      level: num(request.approvalLevel) + 1,
      levelName: level.name,
      roleId: level.roleId,
      actor: user?.name || role,
      decision: decision === "Reject" ? "Rejected" : "Approved",
      reason: decision === "Reject" ? String(reason || "").trim() : "",
      date: timestamp()
    }
  ];
  if (decision === "Reject" && !String(reason || "").trim()) {
    throw new Error("A rejection reason is required.");
  }
  const nextLevel = num(request.approvalLevel) + 1;
  const finalLevel = nextLevel >= workflow.levels.length;
  const updated = updateProcurementRecord("payment_requests", requestId, {
    status: decision === "Reject"
      ? "Rejected"
      : finalLevel ? "Approved" : "Pending Approval",
    approvalHistory: history,
    approvalLevel: finalLevel ? nextLevel : decision === "Reject" ? request.approvalLevel : nextLevel,
    rejectionReason: decision === "Reject" ? String(reason || "").trim() : "",
    approvedBy: decision === "Approve" && finalLevel ? user?.name || role : request.approvedBy,
    approvedAt: decision === "Approve" && finalLevel ? timestamp() : request.approvedAt
  });
  audit(decision === "Reject" ? "REJECT" : "APPROVE", "payment_requests", updated,
    `${request.requestNo} ${decision === "Reject" ? "rejected" : "approval recorded"}`);
  return updated;
}

function createVoucherFromPaymentRequest(requestId, role, user) {
  if (!can(role, "accounts-payable", "create")) {
    throw new Error("Accounts permission is required to create payment vouchers.");
  }
  const request = readProcurementCollection("payment_requests").find(item => item.id === requestId);
  if (!request || request.status !== "Approved") {
    throw new Error("Only an approved payment request can create a voucher.");
  }
  const existing = read("payment_vouchers").find(item => item.requestId === request.id);
  if (existing) {
    updateProcurementRecord("payment_requests", request.id, {
      status: "Voucher Created",
      voucherId: existing.id,
      apId: existing.apId || request.apId,
      voucherCreatedAt: request.voucherCreatedAt || timestamp()
    });
    return existing;
  }
  const payable = read("ap").find(item =>
    item.id === request.apId ||
    (
      item.invoiceNo === request.invoiceNo &&
      String(item.vendor || "").toLowerCase() ===
        String(request.vendor || "").toLowerCase()
    )
  );
  if (!payable) {
    throw new Error("The approved request has no posted Accounts Payable record.");
  }
  if (num(request.amount) <= 0 || num(request.amount) > num(payable.balance)) {
    throw new Error("The approved request exceeds the current vendor outstanding.");
  }
  const vouchers = read("payment_vouchers");
  const voucher = createRecord("payment_vouchers", {
    voucherNo: `PV-${new Date().getFullYear()}-${String(vouchers.length + 1).padStart(4, "0")}`,
    requestId: request.id,
    requestNo: request.requestNo,
    apId: payable.id,
    invoiceNo: request.invoiceNo,
    vendor: request.vendor,
    amount: num(request.amount),
    date: today(),
    dueDate: request.dueDate || "",
    method: request.method || "Bank Transfer",
    cashAccount: "",
    transactionReference: "",
    attachmentRef: "",
    status: "Ready for Execution",
    approvalHistory: request.approvalHistory || [],
    source: "AP Payment Request",
    createdBy: user?.name || role,
    history: [{
      action: "Voucher created from approved payment request",
      actor: user?.name || role,
      date: timestamp()
    }]
  });
  updateProcurementRecord("payment_requests", request.id, {
    status: "Voucher Created",
    voucherId: voucher.id,
    apId: payable.id,
    voucherCreatedAt: timestamp()
  });
  return voucher;
}

function openAPDetails(root, title, entries, history = [], attachmentRef = "") {
  const modal = document.createElement("div");
  modal.className = "fin-modal-bg";
  modal.innerHTML = `
    <section class="fin-modal fin-details-modal" role="dialog" aria-modal="true">
      <header>
        <h2>${escapeHTML(title)}</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </header>
      <div class="fin-table-wrap">
        <table class="fin-table"><tbody>
          ${entries.map(([label, value]) => `
            <tr><th>${escapeHTML(label)}</th><td>${escapeHTML(value || "—")}</td></tr>
          `).join("")}
        </tbody></table>
      </div>
      ${attachmentRef
        ? `<button type="button" class="fin-btn" data-open-attachment="${escapeHTML(attachmentRef)}">View Attachment</button>`
        : '<p class="fin-muted">No attachment supplied.</p>'}
      <section>
        <h3>Approval / Action History</h3>
        <div class="fin-table-wrap">
          <table class="fin-table">
            <thead><tr><th>Date</th><th>Step / Action</th><th>Decision</th><th>Actor</th><th>Reason</th></tr></thead>
            <tbody>${history.map(item => `
              <tr>
                <td>${escapeHTML(item.date || "—")}</td>
                <td>${escapeHTML(item.levelName || item.level || item.action || "—")}</td>
                <td>${escapeHTML(item.decision || "—")}</td>
                <td>${escapeHTML(item.actor || "—")}</td>
                <td>${escapeHTML(item.reason || "—")}</td>
              </tr>
            `).join("") || '<tr><td colspan="5" class="fin-empty">No history recorded.</td></tr>'}</tbody>
          </table>
        </div>
      </section>
    </section>
  `;
  root.append(modal);
  modal.querySelector("[data-close]").onclick = () => modal.remove();
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.remove();
  });
  modal.querySelector("[data-open-attachment]")?.addEventListener("click", event =>
    openAccountingAttachment(event.currentTarget.dataset.openAttachment)
  );
}

function openProcurementBillDetails(root, bill) {
  const match = procurementBillMatch(bill);
  const amounts = match.amounts;
  openAPDetails(root, `Vendor Bill · ${bill.invoiceNo}`, [
    ["Status", displayedBillStatus(bill)],
    ["Vendor", bill.vendor],
    ["Invoice", bill.invoiceNo],
    ["Bill date", bill.billDate],
    ["Due date", bill.dueDate],
    ["PO", bill.poNo],
    ["Accepted GRNs", match.grns.map(item => item.grnNo).join(", ")],
    ["Project", bill.project],
    ["Subtotal", money(amounts.subtotal)],
    ["VAT", money(amounts.vatAmount)],
    ["AIT", money(amounts.aitAmount)],
    ["TDS", money(amounts.tdsAmount)],
    ["Other deduction", money(amounts.otherDeduction)],
    ["Net payable", money(amounts.netPayable)],
    ["3-way match", match.matched ? "Matched" : match.reasons.join(" ")],
    ["Verified by", bill.verifiedBy],
    ["Rejection reason", bill.rejectionReason],
    ["Posted at", bill.postedAt]
  ], bill.approvalHistory || [], bill.attachmentRef || "");
}

function openPaymentRequestForm(root, payable, role, user) {
  if (!can(role, "accounts-payable", "create")) return;
  const modal = document.createElement("div");
  modal.className = "fin-modal-bg";
  modal.innerHTML = `
    <form class="fin-modal">
      <header>
        <h2>Payment Request · ${escapeHTML(payable.invoiceNo)}</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </header>
      <p class="fin-muted">${escapeHTML(payable.vendor)} · Outstanding ${money(payable.balance)}</p>
      <div class="fin-form-grid">
        <label>Request amount
          <input name="amount" type="number" min="0.01" max="${num(payable.balance)}" step="0.01" value="${num(payable.balance)}" required>
        </label>
        <label>Due date
          <input name="dueDate" type="date" value="${escapeHTML(payable.dueDate || today())}" required>
        </label>
        <label>Preferred payment method
          <select name="method" required>
            ${["Bank Transfer", "Cheque", "Cash", "Other"].map(method => `<option>${method}</option>`).join("")}
          </select>
        </label>
      </div>
      <footer>
        <button type="button" class="fin-btn" data-close>Cancel</button>
        <button type="submit" class="fin-btn fin-primary">Create Request</button>
      </footer>
    </form>
  `;
  root.append(modal);
  modal.querySelectorAll("[data-close]").forEach(button => {
    button.onclick = () => modal.remove();
  });
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.remove();
  });
  modal.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    try {
      createPaymentRequestFromPayable(
        payable,
        Object.fromEntries(new FormData(form)),
        role,
        user
      );
      modal.remove();
      root.dataset.apTab = "approvals";
      renderAccountsPayablePage(root, role, user);
    } catch (error) {
      alert(error.message || "Unable to create payment request.");
    }
  });
}

function openPaymentVoucherExecutionForm(root, voucher, role, user) {
  if (!can(role, "accounts-payable", "create")) return;
  if (!["Ready for Execution", "Approved"].includes(voucher.status)) {
    throw new Error("This voucher is not ready for execution.");
  }
  const accounts = cashBankAccounts("Cash").concat(cashBankAccounts("Bank"));
  const modal = document.createElement("div");
  modal.className = "fin-modal-bg";
  modal.innerHTML = `
    <form class="fin-modal">
      <header>
        <h2>Execute Payment · ${escapeHTML(voucher.voucherNo)}</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </header>
      <p class="fin-muted">${escapeHTML(voucher.vendor)} · Invoice ${escapeHTML(voucher.invoiceNo)} · ${money(voucher.amount)}</p>
      <div class="fin-form-grid">
        <label>Payment date
          <input name="date" type="date" value="${today()}" required>
        </label>
        <label>Cash / Bank account
          <select name="cashAccount" required>
            <option value="">Select account</option>
            ${accounts.map(account => `<option value="${escapeHTML(account)}">${escapeHTML(account)}</option>`).join("")}
          </select>
        </label>
        <label>Payment method
          <select name="method" required>
            ${["Bank Transfer", "Cheque", "Cash", "Other"].map(method => `<option ${method === voucher.method ? "selected" : ""}>${method}</option>`).join("")}
          </select>
        </label>
        <label>Transaction ID / Cheque number
          <input name="transactionReference" required value="${escapeHTML(voucher.transactionReference || "")}">
        </label>
      </div>
      <label class="fin-attachment-field">Payment proof attachment
        <input name="attachmentFile" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp" ${voucher.attachmentRef ? "" : "required"}>
      </label>
      ${voucher.attachmentRef ? `<p class="fin-muted">Current proof: ${escapeHTML(voucher.attachmentRef)}</p>` : ""}
      <p class="fin-muted">Execution records payment details only. General Ledger and vendor balance update after Confirm &amp; Post.</p>
      <footer>
        <button type="button" class="fin-btn" data-close>Cancel</button>
        <button type="submit" class="fin-btn fin-primary">Save Executed Payment</button>
      </footer>
    </form>
  `;
  root.append(modal);
  modal.querySelectorAll("[data-close]").forEach(button => {
    button.onclick = () => modal.remove();
  });
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.remove();
  });
  modal.querySelector("form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = true;
    let uploadedAttachment = null;
    try {
      const data = Object.fromEntries(new FormData(form));
      delete data.attachmentFile;
      const file = form.querySelector('[name="attachmentFile"]').files?.[0];
      if (file) {
        uploadedAttachment = await createFinanceVaultAttachment(
          file,
          { reference: voucher.voucherNo, project: "" },
          user,
          role
        );
      }
      updateRecord("payment_vouchers", voucher.id, {
        ...data,
        attachmentRef: uploadedAttachment?.id || voucher.attachmentRef || "",
        status: "Executed",
        executedBy: user?.name || role,
        executedAt: timestamp(),
        history: [
          ...(voucher.history || []),
          {
            action: "Payment executed; awaiting confirmation",
            actor: user?.name || role,
            date: timestamp()
          }
        ]
      });
      uploadedAttachment = null;
      modal.remove();
      renderAccountsPayablePage(root, role, user);
    } catch (error) {
      if (uploadedAttachment) {
        try {
          storage.remove("vault_documents", uploadedAttachment.id);
          await deleteVaultFile(uploadedAttachment.fileId);
        } catch (cleanupError) {
          console.error("Unable to clean up failed payment proof:", cleanupError);
        }
      }
      submit.disabled = false;
      alert(error.message || "Unable to save payment execution.");
    }
  });
}

function confirmAndPostPaymentVoucher(voucherId, role) {
  if (!can(role, "accounts-payable", "approve") &&
      !can(role, "accounts-payable", "create")) {
    throw new Error("Accounts permission is required to confirm and post payments.");
  }
  const voucher = read("payment_vouchers").find(item => item.id === voucherId);
  if (!voucher || voucher.status !== "Executed") {
    throw new Error("Only an executed payment voucher can be confirmed and posted.");
  }
  if (!voucher.cashAccount || !voucher.transactionReference || !voucher.date || !voucher.attachmentRef) {
    throw new Error("Payment date, Cash / Bank account, transaction reference and payment proof are required.");
  }
  const request = voucher.requestId
    ? readProcurementCollection("payment_requests").find(item => item.id === voucher.requestId)
    : null;
  const journal = postVendorPayment({
>>>>>>> 7249f9c (create real-estate inventory)
    apId: voucher.apId,
    invoiceNo: voucher.invoiceNo,
    vendor: voucher.vendor,
    amount: voucher.amount,
    date: voucher.date,
    method: voucher.method,
<<<<<<< HEAD
    reference: voucher.voucherNo,
    source: "AP Payment Voucher",
    sourceId: voucher.id,
    approvalHistory: voucher.approvalHistory
  });
=======
    cashAccount: voucher.cashAccount,
    transactionReference: voucher.transactionReference,
    attachmentRef: voucher.attachmentRef,
    reference: voucher.voucherNo,
    source: "AP Payment Voucher",
    sourceId: voucher.id,
    workflowId: request?.workflowId || "",
    approvalHistory: request?.approvalHistory || voucher.approvalHistory || []
  });
  if (request) {
    const payable = read("ap").find(item => item.id === voucher.apId);
    updateProcurementRecord("payment_requests", request.id, {
      status: num(payable?.balance) <= 0 ? "Paid" : "Partially Paid",
      paidAt: timestamp(),
      journalId: journal.id
    });
  }
  return journal;
}

function phase0ApprovalStep(request, role) {
  if (request.status !== "Pending Approval") return "";
  const workflows = JSON.parse(localStorage.getItem("saas-approval-workflows") || "[]");
  if (!Array.isArray(workflows)) throw new Error("Approval workflow configuration must be a list.");
  const workflow = workflows.find(item => item.id === request.workflowId && item.status === "Active");
  const level = workflow?.levels?.[num(request.approvalLevel)];
  if (!level) return "Workflow unavailable";
  if (role !== "admin" && role !== level.roleId) {
    return `Waiting for ${permissions.getRoleLabel(level.roleId)}`;
  }
  return level.name;
}

function apAgingBucket(record) {
  const date = new Date(`${record.dueDate || today()}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid payable due date for invoice ${record.invoiceNo || "unknown"}.`);
  }
  const days = Math.max(0, Math.floor((Date.now() - date.getTime()) / 86400000));
  return days === 0 ? "Current"
    : days <= 30 ? "1–30 days"
    : days <= 60 ? "31–60 days"
    : days <= 90 ? "61–90 days"
    : "90+ days";
}

function renderAccountsPayablePage(root, role, user) {
  const tab = ["bills", "aging", "approvals", "vouchers"].includes(root.dataset.apTab)
    ? root.dataset.apTab
    : "bills";
  root.dataset.apTab = tab;
  const canCreate = can(role, "accounts-payable", "create");
  const canEdit = can(role, "accounts-payable", "edit");
  const canApprove = can(role, "accounts-payable", "approve");
  const canExport = can(role, "accounts-payable", "export");
  const bills = readProcurementCollection("bills");
  const payables = read("ap");
  const requests = readProcurementCollection("payment_requests");
  const vouchers = read("payment_vouchers");
  const openPayables = payables.filter(item =>
    ["Open", "Partially Paid"].includes(item.status) && num(item.balance) > 0
  );
  const agingTotals = {
    Current: 0,
    "1–30 days": 0,
    "31–60 days": 0,
    "61–90 days": 0,
    "90+ days": 0
  };
  openPayables.forEach(item => {
    agingTotals[apAgingBucket(item)] += num(item.balance);
  });

  let title = "Vendor Bills";
  let headers = [];
  let rows = "";
  if (tab === "bills") {
    headers = ["Invoice", "Vendor", "PO / GRN", "Bill Date", "Net Payable", "Match", "Status", "Actions"];
    rows = bills.map(bill => {
      const match = procurementBillMatch(bill);
      const payable = findPayableForProcurementBill(bill);
      const activePaymentRequest = requests.some(request =>
        String(request.invoiceNo || "").toLowerCase() ===
          String(bill.invoiceNo || "").toLowerCase() &&
        String(request.vendor || "").toLowerCase() ===
          String(bill.vendor || "").toLowerCase() &&
        !["Rejected", "Paid", "Partially Paid", "Cancelled"].includes(request.status)
      );
      const status = displayedBillStatus(bill);
      const actions = [
        `<button class="fin-btn" data-ap-bill-details="${escapeHTML(bill.id)}">View details</button>`,
        status === "Pending Verification" && (canEdit || canApprove)
          ? `<button class="fin-btn" data-ap-bill-verify="${escapeHTML(bill.id)}">Verify</button><button class="fin-btn" data-ap-bill-reject="${escapeHTML(bill.id)}">Reject</button>`
          : "",
        status === "Verified" && (canEdit || canCreate)
          ? `<button class="fin-btn fin-primary" data-ap-bill-post="${escapeHTML(bill.id)}">Post Bill</button>`
          : "",
        payable && num(payable.balance) > 0 && !activePaymentRequest && canCreate
          ? `<button class="fin-btn" data-ap-create-request="${escapeHTML(payable.id)}">Create Payment Request</button>`
          : ""
      ].filter(Boolean).join("");
      return `<tr>
        <td>${escapeHTML(bill.invoiceNo || "—")}</td>
        <td>${escapeHTML(bill.vendor || "—")}</td>
        <td>${escapeHTML([bill.poNo, ...match.grns.map(item => item.grnNo)].filter(Boolean).join(" / ") || "—")}</td>
        <td>${escapeHTML(bill.billDate || "—")}</td>
        <td>${money(match.amounts.netPayable)}</td>
        <td><span class="${match.matched ? "fin-good" : "fin-bad"}">${match.matched ? "Matched" : "Review"}</span></td>
        <td>${escapeHTML(status)}</td>
        <td>${rowActionMenu(actions || `<button class="fin-btn" data-ap-bill-details="${escapeHTML(bill.id)}">View details</button>`)}</td>
      </tr>`;
    }).join("");
  } else if (tab === "aging") {
    title = "Payable Aging";
    headers = ["Vendor", "Invoice", "Invoice Date", "Due Date", "Outstanding", "Aging", "Overdue Amount", "Action"];
    rows = openPayables.map(item => {
      const bucket = apAgingBucket(item);
      const dueDate = new Date(`${item.dueDate || today()}T00:00:00`);
      const overdue = dueDate.getTime() < new Date(`${today()}T00:00:00`).getTime()
        ? num(item.balance)
        : 0;
      const action = `<button class="fin-btn" data-ap-payable-details="${escapeHTML(item.id)}">View details</button>`;
      return `<tr>
        <td>${escapeHTML(item.vendor)}</td>
        <td>${escapeHTML(item.invoiceNo)}</td>
        <td>${escapeHTML(item.billDate || "—")}</td>
        <td>${escapeHTML(item.dueDate || "—")}</td>
        <td>${money(item.balance)}</td>
        <td>${escapeHTML(bucket)}</td>
        <td>${money(overdue)}</td>
        <td>${rowActionMenu(action)}</td>
      </tr>`;
    }).join("");
  } else if (tab === "approvals") {
    title = "Payment Request Approvals";
    headers = ["Request", "Vendor", "Invoice", "Amount", "Due Date", "Status", "Current Step", "Actions"];
    rows = requests.map(request => {
      const step = phase0ApprovalStep(request, role);
      const assigned = request.status === "Pending Approval" &&
        canApprove &&
        step &&
        !["Workflow unavailable"].includes(step) &&
        !step.startsWith("Waiting for ");
      const actions = [
        `<button class="fin-btn" data-ap-request-details="${escapeHTML(request.id)}">Details &amp; History</button>`,
        ["Requested", "Rejected"].includes(request.status) && canCreate
          ? `<button class="fin-btn fin-primary" data-ap-request-submit="${escapeHTML(request.id)}">Submit for Approval</button>`
          : "",
        assigned
          ? `<button class="fin-btn fin-primary" data-ap-request-approve="${escapeHTML(request.id)}">Approve</button><button class="fin-btn" data-ap-request-reject="${escapeHTML(request.id)}">Reject</button>`
          : "",
        request.status === "Approved" && canCreate
          ? `<button class="fin-btn fin-primary" data-ap-request-voucher="${escapeHTML(request.id)}">Create Voucher</button>`
          : ""
      ].filter(Boolean).join("");
      return `<tr>
        <td>${escapeHTML(request.requestNo || "—")}</td>
        <td>${escapeHTML(request.vendor || "—")}</td>
        <td>${escapeHTML(request.invoiceNo || "—")}</td>
        <td>${money(request.amount)}</td>
        <td>${escapeHTML(request.dueDate || "—")}</td>
        <td>${escapeHTML(request.status || "Requested")}</td>
        <td>${escapeHTML(step || "—")}</td>
        <td>${rowActionMenu(actions || `<button class="fin-btn" data-ap-request-details="${escapeHTML(request.id)}">Details &amp; History</button>`)}</td>
      </tr>`;
    }).join("");
  } else {
    title = "Payment Vouchers";
    headers = ["Voucher", "Request", "Vendor", "Invoice", "Amount", "Payment Date", "Method", "Status", "Actions"];
    rows = vouchers.map(voucher => {
      const actions = [
        `<button class="fin-btn" data-ap-voucher-details="${escapeHTML(voucher.id)}">Details &amp; History</button>`,
        ["Ready for Execution", "Approved"].includes(voucher.status) && canCreate
          ? `<button class="fin-btn" data-ap-voucher-execute="${escapeHTML(voucher.id)}">Execute Payment</button>`
          : "",
        voucher.status === "Executed" && (canApprove || canCreate)
          ? `<button class="fin-btn fin-primary" data-ap-voucher-post="${escapeHTML(voucher.id)}">Confirm &amp; Post</button>`
          : "",
        voucher.status === "Pending Approval" && canApprove
          ? approvalActions("voucher", voucher.id, voucher.workflowId, voucher.approvalLevel, role)
          : ""
      ].filter(Boolean).join("");
      return `<tr>
        <td>${escapeHTML(voucher.voucherNo || "—")}</td>
        <td>${escapeHTML(voucher.requestNo || "—")}</td>
        <td>${escapeHTML(voucher.vendor || "—")}</td>
        <td>${escapeHTML(voucher.invoiceNo || "—")}</td>
        <td>${money(voucher.amount)}</td>
        <td>${escapeHTML(voucher.date || "—")}</td>
        <td>${escapeHTML(voucher.method || "—")}</td>
        <td>${escapeHTML(voucher.status || "—")}</td>
        <td>${rowActionMenu(actions || `<button class="fin-btn" data-ap-voucher-details="${escapeHTML(voucher.id)}">Details &amp; History</button>`)}</td>
      </tr>`;
    }).join("");
  }

  root.innerHTML = `
    <section class="erp-module fin-module fin-ap-module">
      <header class="fin-heading">
        <div>
          <span class="erp-section-eyebrow">ACCOUNTING</span>
          <h1>Accounts Payable</h1>
          <p>Verify Procurement invoices, monitor outstanding balances, approve payment requests and post executed payments.</p>
        </div>
        <div class="fin-actions">
          ${canExport ? '<button class="fin-btn" data-ap-export>Export CSV</button>' : ""}
        </div>
      </header>
      <div class="fin-entry-tabs" role="tablist" aria-label="Accounts Payable sections">
        <button type="button" role="tab" aria-selected="${tab === "bills"}" class="${tab === "bills" ? "active" : ""}" data-ap-tab="bills">Vendor Bills</button>
        <button type="button" role="tab" aria-selected="${tab === "aging"}" class="${tab === "aging" ? "active" : ""}" data-ap-tab="aging">Payable Aging</button>
        <button type="button" role="tab" aria-selected="${tab === "approvals"}" class="${tab === "approvals" ? "active" : ""}" data-ap-tab="approvals">Approvals</button>
        <button type="button" role="tab" aria-selected="${tab === "vouchers"}" class="${tab === "vouchers" ? "active" : ""}" data-ap-tab="vouchers">Payment Vouchers</button>
      </div>
      ${tab === "aging" ? `
        <div class="fin-aging">
          ${Object.entries(agingTotals).map(([label, amount]) => `
            <div><span>${label}</span><b>${money(amount)}</b></div>
          `).join("")}
        </div>
      ` : ""}
      <div class="fin-panel">
        <div class="fin-panel-head">
          <h2>${escapeHTML(title)}</h2>
          <input class="fin-search" data-ap-search placeholder="Search records...">
        </div>
        <div class="fin-table-wrap">
          <table class="fin-table">
            <thead><tr>${headers.map(header => `<th>${escapeHTML(header)}</th>`).join("")}</tr></thead>
            <tbody>${rows || `<tr><td colspan="${headers.length}" class="fin-empty">No ${escapeHTML(title.toLowerCase())} found.</td></tr>`}</tbody>
          </table>
        </div>
      </div>
      ${tab === "bills" ? '<p class="fin-muted">Procurement owns bill creation. Accounts verifies the PO, accepted GRNs, invoice totals and attachment before posting the bill to Accounts Payable and the General Ledger.</p>' : ""}
      ${tab === "approvals" ? '<p class="fin-muted">Payment requests follow the configured Phase 0 Payment Request approval workflow. Rejected requests need a reason and may be corrected and resubmitted.</p>' : ""}
      ${tab === "vouchers" ? '<p class="fin-muted">Executing a voucher records the actual payment details. Only Confirm &amp; Post updates the vendor outstanding and General Ledger.</p>' : ""}
    </section>
  `;

  root.querySelectorAll("[data-ap-tab]").forEach(button => {
    button.onclick = () => {
      root.dataset.apTab = button.dataset.apTab;
      renderAccountsPayablePage(root, role, user);
    };
  });
  root.querySelector("[data-ap-search]")?.addEventListener("input", event => {
    const query = event.target.value.toLowerCase();
    root.querySelectorAll(".fin-table tbody tr").forEach(row => {
      row.hidden = !row.textContent.toLowerCase().includes(query);
    });
  });
  root.querySelector("[data-ap-export]")?.addEventListener("click", () => {
    const exportData = tab === "bills" ? bills
      : tab === "aging" ? openPayables
      : tab === "approvals" ? requests
      : vouchers;
    exportRows(exportData, `accounts-payable-${tab}`);
  });
  root.querySelectorAll("[data-ap-bill-details]").forEach(button => {
    button.onclick = () => {
      const bill = bills.find(item => item.id === button.dataset.apBillDetails);
      if (bill) openProcurementBillDetails(root, bill);
    };
  });
  root.querySelectorAll("[data-ap-bill-verify]").forEach(button => {
    button.onclick = () => {
      try {
        verifyProcurementBill(button.dataset.apBillVerify, role, user);
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to verify vendor bill.");
      }
    };
  });
  root.querySelectorAll("[data-ap-bill-reject]").forEach(button => {
    button.onclick = () => {
      const reason = prompt("Reason for rejecting this vendor bill:");
      if (!reason?.trim()) return;
      try {
        rejectProcurementBill(button.dataset.apBillReject, reason, role, user);
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to reject vendor bill.");
      }
    };
  });
  root.querySelectorAll("[data-ap-bill-post]").forEach(button => {
    button.onclick = () => {
      try {
        postProcurementBill(button.dataset.apBillPost, role, user);
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to post vendor bill.");
      }
    };
  });
  root.querySelectorAll("[data-ap-create-request]").forEach(button => {
    button.onclick = () => {
      const payable = payables.find(item => item.id === button.dataset.apCreateRequest);
      if (payable) openPaymentRequestForm(root, payable, role, user);
    };
  });
  root.querySelectorAll("[data-ap-payable-details]").forEach(button => {
    button.onclick = () => {
      const payable = payables.find(item => item.id === button.dataset.apPayableDetails);
      if (!payable) return;
      openAPDetails(root, `Payable · ${payable.invoiceNo}`, [
        ["Vendor", payable.vendor],
        ["Invoice", payable.invoiceNo],
        ["Status", payable.status],
        ["Invoice amount", money(payable.amount)],
        ["Paid", money(payable.paidAmount)],
        ["Outstanding", money(payable.balance)],
        ["Invoice date", payable.billDate],
        ["Due date", payable.dueDate],
        ["Project", payable.project],
        ["Source", payable.source]
      ], payable.approvalHistory || [], payable.attachmentRef || "");
    };
  });
  root.querySelectorAll("[data-ap-request-details]").forEach(button => {
    button.onclick = () => {
      const request = requests.find(item => item.id === button.dataset.apRequestDetails);
      if (!request) return;
      openAPDetails(root, `Payment Request · ${request.requestNo}`, [
        ["Status", request.status],
        ["Vendor", request.vendor],
        ["Invoice", request.invoiceNo],
        ["Amount", money(request.amount)],
        ["Due date", request.dueDate],
        ["Payment method", request.method],
        ["Request note", request.notes],
        ["Workflow", request.workflowName],
        ["Requested by", request.requestedBy],
        ["Rejection reason", request.rejectionReason],
        ["Voucher", request.voucherId]
      ], request.approvalHistory || []);
    };
  });
  root.querySelectorAll("[data-ap-request-submit]").forEach(button => {
    button.onclick = () => {
      try {
        submitPhase0PaymentRequest(button.dataset.apRequestSubmit, role, user);
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to submit payment request.");
      }
    };
  });
  root.querySelectorAll("[data-ap-request-approve]").forEach(button => {
    button.onclick = () => {
      try {
        decidePhase0PaymentRequest(button.dataset.apRequestApprove, "Approve", "", role, user);
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to approve payment request.");
      }
    };
  });
  root.querySelectorAll("[data-ap-request-reject]").forEach(button => {
    button.onclick = () => {
      const reason = prompt("Reason for rejecting this payment request:");
      if (!reason?.trim()) return;
      try {
        decidePhase0PaymentRequest(button.dataset.apRequestReject, "Reject", reason, role, user);
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to reject payment request.");
      }
    };
  });
  root.querySelectorAll("[data-ap-request-voucher]").forEach(button => {
    button.onclick = () => {
      try {
        createVoucherFromPaymentRequest(button.dataset.apRequestVoucher, role, user);
        root.dataset.apTab = "vouchers";
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to create payment voucher.");
      }
    };
  });
  root.querySelectorAll("[data-ap-voucher-details]").forEach(button => {
    button.onclick = () => {
      const voucher = vouchers.find(item => item.id === button.dataset.apVoucherDetails);
      if (!voucher) return;
      openAPDetails(root, `Payment Voucher · ${voucher.voucherNo}`, [
        ["Status", voucher.status],
        ["Vendor", voucher.vendor],
        ["Invoice", voucher.invoiceNo],
        ["Request", voucher.requestNo],
        ["Amount", money(voucher.amount)],
        ["Payment date", voucher.date],
        ["Method", voucher.method],
        ["Cash / Bank account", voucher.cashAccount],
        ["Transaction ID / Cheque number", voucher.transactionReference],
        ["Executed by", voucher.executedBy],
        ["Confirmed journal", voucher.journalId]
      ], voucher.history || voucher.approvalHistory || [], voucher.attachmentRef || "");
    };
  });
  root.querySelectorAll("[data-ap-voucher-execute]").forEach(button => {
    button.onclick = () => {
      const voucher = vouchers.find(item => item.id === button.dataset.apVoucherExecute);
      if (!voucher) return;
      try {
        openPaymentVoucherExecutionForm(root, voucher, role, user);
      } catch (error) {
        alert(error.message || "Unable to execute payment.");
      }
    };
  });
  root.querySelectorAll("[data-ap-voucher-post]").forEach(button => {
    button.onclick = () => {
      if (!confirm("Confirm this payment and post it to the General Ledger?")) return;
      try {
        confirmAndPostPaymentVoucher(button.dataset.apVoucherPost, role);
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to confirm and post payment.");
      }
    };
  });
  root.querySelectorAll("[data-voucher-approve]").forEach(button => {
    button.onclick = () => {
      try {
        approvePaymentVoucher(button.dataset.voucherApprove, role, user, "Approved");
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to approve voucher.");
      }
    };
  });
  root.querySelectorAll("[data-voucher-reject]").forEach(button => {
    button.onclick = () => {
      try {
        approvePaymentVoucher(button.dataset.voucherReject, role, user, "Rejected");
        renderAccountsPayablePage(root, role, user);
      } catch (error) {
        alert(error.message || "Unable to reject voucher.");
      }
    };
  });
}

async function openAccountingAttachment(reference) {
  const tab = window.open("about:blank", "_blank");
  if (!tab) {
    alert("Allow pop-ups to open this attachment.");
    return;
  }
  try {
    const metadata = storage.getCollection("vault_documents")
      .find(item => item.id === reference && !item.is_deleted);
    if (!metadata?.fileId) {
      throw new Error("The linked Document Vault file was not found.");
    }
    const file = await getVaultFile(metadata.fileId);
    if (!file) throw new Error("The attachment file is unavailable.");
    const url = URL.createObjectURL(file);
    tab.location.href = url;
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (error) {
    tab.close();
    alert(error.message || "Unable to open attachment.");
  }
>>>>>>> 7249f9c (create real-estate inventory)
}

/* -------------------------------------------------------
   MODULE RENDERER
------------------------------------------------------- */

function renderArea(root, area, role, user) {
<<<<<<< HEAD
=======
  if (area === "journal-entries") {
    renderJournalEntriesPage(root, role, user);
    return;
  }
  if (area === "accounts-payable") {
    renderAccountsPayablePage(root, role, user);
    return;
  }

>>>>>>> 7249f9c (create real-estate inventory)
  const config = MODULES[area];
  const collection = config.collection;
  const rows = read(collection);

  const canCreate = can(role, area, "create");
  const canExport = can(role, area, "export");

  const isLog = area === "financial-log";

  const headers =
    area === "journal-entries"
      ? [
          "Date",
          "Reference",
          "Description",
          "Debit",
          "Credit",
          "Status",
          "Reversal",
          "Action"
        ]
      : area === "accounts-payable"
      ? [
          "Vendor",
          "Invoice",
          "Due date",
          "Amount",
          "Paid",
          "Balance",
          "Status",
          "Voucher"
        ]
      : area === "accounts-receivable"
      ? [
          "Customer",
          "Booking / Unit",
          "Due date",
          "Due",
          "Received",
          "Balance",
          "Status",
          "Receipt"
        ]
      : area === "financial-log"
      ? [
          "Date",
          "Reference",
          "Project",
          "Tower",
          "Phase",
          "Unit",
          "Vendor / Customer",
          "Account",
          "Debit",
          "Credit",
          "Reversal of"
        ]
      : area === "project-costing"
      ? [
          "Project",
          "Tower",
          "Phase",
          "Budget Head",
          "Reference",
          "Amount",
          "Date"
        ]
      : area === "budgets"
      ? [
          "Project",
          "Tower",
          "Budget Head",
          "Period",
          "Budget",
          "Actual",
<<<<<<< HEAD
          "Variance",
          "Action"
=======
          "Variance"
>>>>>>> 7249f9c (create real-estate inventory)
        ]
      : area === "revenue-recognition"
      ? [
          "Policy",
          "Booking %",
          "Installment %",
          "Handover %",
          "Effective From",
          "Status"
        ]
      : config.fields.slice(0, 5).map(field => field[1]);

  const data = isLog
    ? read("financial_log")
    : rows;
<<<<<<< HEAD
  const paymentVouchers = area === "accounts-payable"
    ? read("payment_vouchers")
    : [];
=======
>>>>>>> 7249f9c (create real-estate inventory)
  const journalRows = area === "journal-entries"
    ? rows
    : [];

  const tableRows = data.map(record => {
    if (area === "journal-entries") {
      const reversedBy = journalRows.find(
        item => item.reversalOf === record.id
      );
      const actions =
        record.status === "Pending Approval" &&
        can(role, area, "approve")
          ? approvalActions(
              "journal",
              record.id,
              record.workflowId,
              record.approvalLevel,
              role
            )
          : record.status === "Posted" &&
            !record.reversalOf &&
            !reversedBy &&
            (
              can(role, area, "approve") ||
              can(role, area, "edit")
            )
          ? `
            <button
              class="fin-btn"
              data-journal-reverse="${escapeHTML(record.id)}"
            >
              Reverse
            </button>
          `
          : "—";

      return `
        <tr>
          <td>${escapeHTML(record.date)}</td>
          <td>${escapeHTML(record.reference)}</td>
          <td>${escapeHTML(record.description)}</td>
          <td>${money(record.totalDebit)}</td>
          <td>${money(record.totalCredit)}</td>
          <td>${escapeHTML(record.status)}</td>
          <td>${record.reversalOf
            ? `Reversal of ${escapeHTML(journalRows.find(item => item.id === record.reversalOf)?.reference || record.reversalOf)}`
            : reversedBy
              ? `Reversed by ${escapeHTML(reversedBy.reference)}`
              : "—"}</td>
          <td>${actions}</td>
        </tr>
      `;
    }

    if (isLog) {
      return `
        <tr>
          <td>${escapeHTML(record.date)}</td>
          <td>${escapeHTML(record.reference)}</td>
          <td>${escapeHTML(record.project)}</td>
          <td>${escapeHTML(record.tower)}</td>
          <td>${escapeHTML(record.phase)}</td>
          <td>${escapeHTML(record.unit)}</td>
          <td>${escapeHTML(record.vendor || record.customer)}</td>
          <td>${escapeHTML(record.account)}</td>
          <td>${money(record.debit)}</td>
          <td>${money(record.credit)}</td>
          <td>${escapeHTML(record.reversalOf || "—")}</td>
        </tr>
      `;
    }

<<<<<<< HEAD
    if (area === "accounts-payable") {
      const pendingJournal = record.approvalJournalId
        ? read("journals").find(item =>
            item.id === record.approvalJournalId &&
            item.status === "Pending Approval"
          )
        : null;
      const approvalAction =
        pendingJournal && can(role, area, "approve")
          ? approvalActions(
              "journal",
              pendingJournal.id,
              pendingJournal.workflowId,
              pendingJournal.approvalLevel,
              role
            )
          : "";
      const paymentAction =
        ["Open", "Partially Paid"].includes(record.status) &&
        num(record.balance) > 0 &&
        can(role, area, "create")
          ? `
            <button
              class="fin-btn"
              data-ap-pay="${escapeHTML(record.id)}"
            >
              Create voucher
            </button>
          `
          : "";

      return `
        <tr>
          <td>${escapeHTML(record.vendor)}</td>
          <td>${escapeHTML(record.invoiceNo)}</td>
          <td>${escapeHTML(record.dueDate)}</td>
          <td>${money(record.amount)}</td>
          <td>${money(record.paidAmount)}</td>
          <td>${money(record.balance)}</td>
          <td>${escapeHTML(record.status)}</td>
          <td>${approvalAction || paymentAction || "—"}</td>
        </tr>
      `;
    }

=======
>>>>>>> 7249f9c (create real-estate inventory)
    if (area === "accounts-receivable") {
      const balance = num(
        record.balance ??
        (
          num(record.amount) +
          num(record.penalty) -
          num(record.discount) -
          num(record.receivedAmount)
        )
      );

      const receiptAction = balance > 0 && can(role, area, "create")
        ? `
          <button
            class="fin-btn"
            data-ar-receipt="${escapeHTML(record.id)}"
          >
            Record receipt
          </button>
        `
        : "—";

      return `
        <tr>
          <td>${escapeHTML(record.customer)}</td>
          <td>${escapeHTML(record.bookingRef)}</td>
          <td>${escapeHTML(record.dueDate)}</td>
          <td>
            ${money(
              num(record.amount) +
              num(record.penalty) -
              num(record.discount)
            )}
          </td>
          <td>${money(record.receivedAmount)}</td>
          <td>${money(balance)}</td>
          <td>${escapeHTML(record.status || "Open")}</td>
          <td>${receiptAction}</td>
        </tr>
      `;
    }

    if (area === "project-costing") {
      return `
        <tr>
          <td>${escapeHTML(record.project)}</td>
          <td>${escapeHTML(record.tower)}</td>
          <td>${escapeHTML(record.phase)}</td>
          <td>${escapeHTML(record.budgetHead)}</td>
          <td>${escapeHTML(record.reference)}</td>
          <td>${money(record.amount)}</td>
          <td>${escapeHTML(record.date)}</td>
        </tr>
      `;
    }

    if (area === "budgets") {
      const actual = actualForBudget(
        record.project,
        record.budgetHead,
        record.tower,
        record.period
      );

      const variance = num(record.budgetAmount) - actual;

      return `
        <tr>
          <td>${escapeHTML(record.project)}</td>
          <td>${escapeHTML(record.tower)}</td>
          <td>${escapeHTML(record.budgetHead)}</td>
          <td>${escapeHTML(record.period)}</td>
          <td>${money(record.budgetAmount)}</td>
          <td>${money(actual)}</td>
          <td class="${variance < 0 ? "fin-bad" : "fin-good"}">
            ${money(variance)}
          </td>
<<<<<<< HEAD
          <td>${can(role, "budgets", "edit") ? `<button class="fin-btn" data-budget-edit="${escapeHTML(record.id)}">Edit</button>` : "—"}</td>
=======
>>>>>>> 7249f9c (create real-estate inventory)
        </tr>
      `;
    }

    if (area === "revenue-recognition") {
      return `
        <tr>
          <td>${escapeHTML(record.name)}</td>
          <td>${escapeHTML(record.bookingPercent)}%</td>
          <td>${escapeHTML(record.installmentPercent)}%</td>
          <td>${escapeHTML(record.handoverPercent)}%</td>
          <td>${escapeHTML(record.effectiveFrom)}</td>
          <td>${escapeHTML(record.status)}</td>
        </tr>
      `;
    }

    return `
      <tr>
        ${config.fields.slice(0, 5).map(field => `
          <td>${escapeHTML(record[field[0]])}</td>
        `).join("")}
      </tr>
    `;
  }).join("");

<<<<<<< HEAD
  const paymentVoucherRows = paymentVouchers.map(voucher => {
    const action = voucher.status === "Pending Approval" &&
      can(role, area, "approve")
      ? approvalActions(
          "voucher",
          voucher.id,
          voucher.workflowId,
          voucher.approvalLevel,
          role
        )
      : voucher.status === "Approved" &&
        can(role, area, "approve")
      ? `<button class="fin-btn" data-voucher-pay="${escapeHTML(voucher.id)}">Record payment</button>`
      : "—";

    return `
      <tr>
        <td>${escapeHTML(voucher.voucherNo)}</td>
        <td>${escapeHTML(voucher.invoiceNo)}</td>
        <td>${escapeHTML(voucher.vendor)}</td>
        <td>${money(voucher.amount)}</td>
        <td>${escapeHTML(voucher.date)}</td>
        <td>${escapeHTML(voucher.method)}</td>
        <td>${escapeHTML(voucher.status)}</td>
        <td>${action}</td>
      </tr>
    `;
  }).join("");

=======
>>>>>>> 7249f9c (create real-estate inventory)
  root.innerHTML = `
    <section class="erp-module fin-module">

      <header class="fin-heading">
        <div>
          <span class="erp-section-eyebrow">
            ${config.group.toUpperCase()}
          </span>

          <h1>${escapeHTML(config.title)}</h1>

          <p>
            ${
              isLog
                ? "Immutable, append-only financial event timeline."
                : "Manage and reconcile accounting records."
            }
          </p>
        </div>

        <div class="fin-actions">
          ${
            canExport
              ? '<button class="fin-btn" data-export>Export CSV</button>'
              : ""
          }

          ${
            canCreate && !isLog
              ? '<button class="fin-btn fin-primary" data-add>+ Add Record</button>'
              : ""
          }
        </div>
      </header>

      <div class="fin-panel">

        <div class="fin-panel-head">
          <h2>${escapeHTML(config.title)} Register</h2>

          <input
            class="fin-search"
            data-search
            placeholder="Search records..."
          >
        </div>

        <div class="fin-table-wrap">
          <table class="fin-table">
            <thead>
              <tr>
                ${headers.map(header => `
                  <th>${escapeHTML(header)}</th>
                `).join("")}
              </tr>
            </thead>

            <tbody>
              ${
                tableRows ||
                `
                  <tr>
                    <td
                      colspan="${headers.length}"
                      class="fin-empty"
                    >
                      No records found.
                    </td>
                  </tr>
                `
              }
            </tbody>
          </table>
        </div>

      </div>

      ${
        isLog
          ? `
            <p class="fin-muted">
              No edit or delete action is provided.
              Reverse the original journal from Journal / Contra Entries.
            </p>
          `
          : ""
      }

      ${
<<<<<<< HEAD
        area === "accounts-payable"
          ? `
            <div class="fin-panel">
              <h2>Payable aging</h2>
              ${agingTable(data.filter(item =>
                ["Open", "Partially Paid"].includes(item.status)
              ), "dueDate", "balance")}
            </div>

            <div class="fin-panel">
              <div class="fin-panel-head">
                <h2>Payment vouchers</h2>
                <p>Prepare, approve, and post vendor payments.</p>
              </div>
              <div class="fin-table-wrap">
                <table class="fin-table">
                  <thead><tr><th>Voucher</th><th>Invoice</th><th>Vendor</th><th>Amount</th><th>Date</th><th>Method</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>${paymentVoucherRows || `<tr><td colspan="8" class="fin-empty">No payment vouchers yet.</td></tr>`}</tbody>
                </table>
              </div>
            </div>
          `
          : ""
      }

      ${
=======
>>>>>>> 7249f9c (create real-estate inventory)
        area === "accounts-receivable"
          ? `
            <div class="fin-panel">
              <h2>Receivable aging</h2>
              ${agingTable(data, "dueDate", "balance")}
            </div>
          `
          : ""
      }

    </section>
  `;

  root.querySelector("[data-add]")?.addEventListener(
    "click",
    () => openForm(root, area, role, user)
  );

  root.querySelector("[data-export]")?.addEventListener(
    "click",
    () => exportRows(data, area)
  );

  root.querySelector("[data-search]")?.addEventListener(
    "input",
    event => {
      const query = event.target.value.toLowerCase();

      root.querySelectorAll("tbody tr").forEach(row => {
        row.hidden = !row.textContent.toLowerCase().includes(query);
      });
    }
  );

<<<<<<< HEAD
  /* AP payment voucher */
  root.querySelectorAll("[data-ap-pay]").forEach(button => {
    button.onclick = () => {
      const record = read("ap").find(
        item => item.id === button.dataset.apPay
      );

      if (record) openPaymentVoucherForm(root, record, role, user);
    };
  });

=======
>>>>>>> 7249f9c (create real-estate inventory)
  /* AR receipt */
  root.querySelectorAll("[data-ar-receipt]").forEach(button => {
    button.onclick = () => {
      const record = read("ar").find(
        item => item.id === button.dataset.arReceipt
      );

      if (!record) return;

      if (record) openReceiptForm(root, record, role, user);
    };
  });

  root.querySelectorAll("[data-voucher-approve]").forEach(button => {
    button.onclick = () => {
      try {
        approvePaymentVoucher(
          button.dataset.voucherApprove,
          role,
          user,
          "Approved"
        );
        renderArea(root, area, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });

  root.querySelectorAll("[data-voucher-reject]").forEach(button => {
    button.onclick = () => {
      try {
        approvePaymentVoucher(
          button.dataset.voucherReject,
          role,
          user,
          "Rejected"
        );
        renderArea(root, area, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });

<<<<<<< HEAD
  root.querySelectorAll("[data-voucher-pay]").forEach(button => {
    button.onclick = () => {
      try {
        settlePaymentVoucher(button.dataset.voucherPay);
        renderArea(root, area, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });

  /* Budget edit */
  root.querySelectorAll("[data-budget-edit]").forEach(button => {
    button.onclick = () => {
      const record = read("budgets").find(item => item.id === button.dataset.budgetEdit);
      if (record) openEditBudgetForm(root, record, role, user);
    };
  });

=======
>>>>>>> 7249f9c (create real-estate inventory)
  /* Journal approval */
  root.querySelectorAll("[data-journal-approve]").forEach(button => {
    button.onclick = () => {
      try {
        approveJournal(
          button.dataset.journalApprove,
          role,
          user,
          "Approved"
        );

        renderArea(root, area, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });

  /* Journal rejection */
  root.querySelectorAll("[data-journal-reject]").forEach(button => {
    button.onclick = () => {
      try {
        approveJournal(
          button.dataset.journalReject,
          role,
          user,
          "Rejected"
        );

        renderArea(root, area, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });

  /* Journal reversal */
  root.querySelectorAll("[data-journal-reverse]").forEach(button => {
    button.onclick = () => {
      const reason = prompt("Reason for reversal:");

      if (!reason) return;

      try {
        reverseJournal(
          button.dataset.journalReverse,
          reason
        );

        renderArea(root, area, role, user);
      } catch (error) {
        alert(error.message);
      }
    };
  });
}

/* -------------------------------------------------------
   AGING REPORT
------------------------------------------------------- */

function agingTable(rows, dateField, balanceField) {
  const buckets = {
    Current: 0,
    "1–30 days": 0,
    "31–60 days": 0,
    "61–90 days": 0,
    "90+ days": 0
  };

  rows.forEach(record => {
    const dueDate = new Date(
      record[dateField] || Date.now()
    );

    const days = Math.max(
      0,
      Math.floor(
        (Date.now() - dueDate.getTime()) / 86400000
      )
    );

    const bucket =
      days === 0
        ? "Current"
        : days <= 30
        ? "1–30 days"
        : days <= 60
        ? "31–60 days"
        : days <= 90
        ? "61–90 days"
        : "90+ days";

    buckets[bucket] += num(
      record[balanceField] ?? record.amount
    );
  });

  return `
    <div class="fin-aging">
      ${Object.entries(buckets).map(([label, amount]) => `
        <div>
          <span>${label}</span>
          <b>${money(amount)}</b>
        </div>
      `).join("")}
    </div>
  `;
}

<<<<<<< HEAD
function openPaymentVoucherForm(root, apRecord, role, user) {
  if (!can(role, "accounts-payable", "create")) return;

  const modal = document.createElement("div");
  modal.className = "fin-modal-bg";
  modal.innerHTML = `
    <form class="fin-modal" data-voucher-form>
      <header>
        <h2>Payment voucher · ${escapeHTML(apRecord.invoiceNo)}</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </header>
      <p class="fin-muted">${escapeHTML(apRecord.vendor)} · Outstanding ${money(apRecord.balance)}</p>
      <div class="fin-form-grid">
        <label>Payment amount
          <input name="amount" type="number" min="0.01" max="${num(apRecord.balance)}" step="0.01" required>
        </label>
        <label>Payment date
          <input name="date" type="date" value="${today()}" required>
        </label>
        <label>Payment method
          <select name="method" required>
            <option>Bank Transfer</option><option>Cheque</option><option>Cash</option><option>Other</option>
          </select>
        </label>
        <label>Bank / cheque reference
          <input name="bankReference">
        </label>
      </div>
      <p class="fin-muted">The voucher must be approved before it can be posted to the ledger.</p>
      <footer>
        <button type="button" class="fin-btn" data-close>Cancel</button>
        <button class="fin-btn fin-primary">Submit for approval</button>
      </footer>
    </form>
  `;
  root.append(modal);
  modal.querySelectorAll("[data-close]").forEach(button => {
    button.onclick = () => modal.remove();
  });
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.remove();
  });
  modal.querySelector("[data-voucher-form]").addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      createPaymentVoucher(apRecord, data, user);
      renderArea(root, "accounts-payable", role, user);
    } catch (error) {
      alert(error.message);
    }
  });
}

=======
>>>>>>> 7249f9c (create real-estate inventory)
function openReceiptForm(root, arRecord, role, user) {
  if (!can(role, "accounts-receivable", "create")) return;

  const balance = num(arRecord.balance);
  const modal = document.createElement("div");
  modal.className = "fin-modal-bg";
  modal.innerHTML = `
    <form class="fin-modal" data-receipt-form>
      <header>
        <h2>Record customer receipt</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </header>
      <p class="fin-muted">${escapeHTML(arRecord.customer)} · Outstanding ${money(balance)}</p>
      <div class="fin-form-grid">
        <label>Receipt amount
          <input name="amount" type="number" min="0.01" max="${balance}" step="0.01" required>
        </label>
        <label>Receipt date
          <input name="date" type="date" value="${today()}" required>
        </label>
        <label>Receipt method
          <select name="mode" required>
            <option>Bank Transfer</option><option>Cheque</option><option>Cash</option><option>Other</option>
          </select>
        </label>
        <label>Bank reference
          <input name="bankReference">
        </label>
      </div>
      <footer>
        <button type="button" class="fin-btn" data-close>Cancel</button>
        <button class="fin-btn fin-primary">Post receipt</button>
      </footer>
    </form>
  `;
  root.append(modal);
  modal.querySelectorAll("[data-close]").forEach(button => {
    button.onclick = () => modal.remove();
  });
  modal.addEventListener("click", event => {
    if (event.target === modal) modal.remove();
  });
  modal.querySelector("[data-receipt-form]").addEventListener("submit", event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try {
      postCustomerReceipt({
        ...data,
        arId: arRecord.id,
        bookingRef: arRecord.bookingRef,
        project: arRecord.project,
        unit: arRecord.unit,
        amount: num(data.amount),
        reference: `RCPT-${Date.now()}`
      });
      renderArea(root, "accounts-receivable", role, user);
    } catch (error) {
      alert(error.message);
    }
  });
}

/* -------------------------------------------------------
   CREATE FORM
------------------------------------------------------- */

function openForm(root, area, role, user) {
  const config = MODULES[area];

  if (!can(role, area, "create")) {
    return;
  }

  const modal = document.createElement("div");

  modal.className = "fin-modal-bg";

  modal.innerHTML = `
    <form class="fin-modal">

      <header>
        <h2>${escapeHTML(config.title)} · New</h2>
        <button type="button" data-close>×</button>
      </header>

      <div class="fin-form-grid">

        ${config.fields.map(([key, label, type, required]) => {
          if (type.startsWith("select:")) {
            return `
              <label>
                ${escapeHTML(label)}

                <select
                  name="${key}"
                  ${required ? "required" : ""}
                >
                  ${type.slice(7).split("|").map(value => `
                    <option value="${escapeHTML(value)}">
                      ${escapeHTML(value)}
                    </option>
                  `).join("")}
                </select>
              </label>
            `;
          }

          if (type === "textarea") {
            return `
              <label>
                ${escapeHTML(label)}

                <textarea
                  name="${key}"
                  ${required ? "required" : ""}
                ></textarea>
              </label>
            `;
          }

          return `
            <label>
              ${escapeHTML(label)}

              <input
                name="${key}"
                type="${type}"
                ${type === "number" ? 'min="0" step="0.01"' : ""}
                ${required ? "required" : ""}
              >
            </label>
          `;
        }).join("")}

      </div>

      ${
        area === "journal-entries"
          ? `
            <label class="fin-attachment-field">
              Upload attachment to Document Vault
              <input
                name="attachmentFile"
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.webp,.dwg,.dxf,.ifc,.rvt"
              >
            </label>
            <div class="fin-panel">
              <h3>Journal lines</h3>

              <div id="fin-lines">

                ${[1, 2].map(() => `
                  <div class="fin-line">
                    <input
                      name="account"
                      placeholder="Account"
                      required
                    >

                    <input
                      name="debit"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Debit"
                    >

                    <input
                      name="credit"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Credit"
                    >

                    <input
                      name="lineBudgetHead"
                      placeholder="Budget head"
                    >
                  </div>
                `).join("")}

              </div>

              <button
                type="button"
                class="fin-btn"
                data-add-line
              >
                + Add line
              </button>
            </div>
          `
          : ""
      }

      <footer>
        <button
          type="button"
          class="fin-btn"
          data-close
        >
          Cancel
        </button>

        <button type="submit" class="fin-btn fin-primary">
          Save
        </button>
      </footer>

    </form>
  `;

  root.append(modal);

  modal.querySelectorAll("[data-close]").forEach(button => {
    button.onclick = () => modal.remove();
  });

  modal.querySelector("[data-add-line]")?.addEventListener(
    "click",
    () => {
      const firstLine = modal.querySelector(".fin-line");
      const newLine = firstLine.cloneNode(true);

      newLine.querySelectorAll("input").forEach(input => {
        input.value = "";
      });

      modal.querySelector("#fin-lines").append(newLine);
    }
  );

  modal.querySelector("form").addEventListener(
    "submit",
    async event => {
      event.preventDefault();

      const form = event.currentTarget;
      const formData = new FormData(form);

      const data = Object.fromEntries(
        config.fields.map(field => [
          field[0],
          formData.get(field[0]) ?? ""
        ])
      );

      config.fields.forEach(field => {
        if (field[2] === "number") {
          data[field[0]] = num(data[field[0]]);
        }
      });

      const submitButton = form.querySelector('[type="submit"]');
      submitButton.disabled = true;
      let uploadedAttachment = null;

      try {
        /* MANUAL JOURNAL */
        if (area === "journal-entries") {
          const lineElements = [
            ...modal.querySelectorAll(".fin-line")
          ];

          const lines = lineElements.map(element => {
            const inputs = element.querySelectorAll("input");

            return {
              account: inputs[0].value,
              debit: num(inputs[1].value),
              credit: num(inputs[2].value),
              budgetHead: inputs[3].value
            };
          });

          const totalDebit = lines.reduce(
            (sum, line) => sum + line.debit,
            0
          );

          const totalCredit = lines.reduce(
            (sum, line) => sum + line.credit,
            0
          );

          if (
            totalDebit <= 0 ||
            Math.abs(totalDebit - totalCredit) > 0.005
          ) {
            throw new Error(
              "Journal must balance before submission."
            );
          }

          const file = modal.querySelector('[name="attachmentFile"]')?.files?.[0];
          if (file) {
            uploadedAttachment = await createFinanceVaultAttachment(
              file,
              data,
              user,
              role
            );
          }

          submitJournalDraft({
            data: {
              date: data.date || today(),
              reference: data.reference,
              description: data.description,
              project: data.project,
              tower: data.tower,
              phase: data.phase,
              unit: data.unit,
              customer: data.customer,
              vendor: data.vendor,
              budgetHead: data.budgetHead,
              attachmentRef: uploadedAttachment?.id || data.attachmentRef
            },
            lines,
            user,
            entryType: data.entryType,
            source: "Manual Journal"
          });
          uploadedAttachment = null;
        }

        /* MANUAL VENDOR BILL */
        else if (area === "accounts-payable") {
          if (data.amount <= 0) {
            throw new Error("Invoice amount must be greater than zero.");
          }

          const duplicate = read("ap").some(
            item =>
              String(item.invoiceNo).toLowerCase() ===
                String(data.invoiceNo).toLowerCase() &&
              String(item.vendor).toLowerCase() ===
                String(data.vendor).toLowerCase() &&
              item.status !== "Rejected"
          );

          if (duplicate) {
            throw new Error("This vendor already has a bill with that invoice number.");
          }

          const apId = createId();
          const pendingJournal = submitJournalDraft({
            data: {
              date: data.billDate || today(),
              reference: data.invoiceNo,
              description: `Manual vendor bill ${data.invoiceNo}`,
              project: data.project,
              tower: data.tower,
              phase: data.phase,
              vendor: data.vendor,
              attachmentRef: data.attachmentRef
            },
            lines: [
              {
                account: "Construction Expense",
                debit: data.amount,
                credit: 0,
                budgetHead: data.budgetHead
              },
              {
                account: "Accounts Payable",
                debit: 0,
                credit: data.amount,
                budgetHead: data.budgetHead
              }
            ],
            user,
            entryType: "Vendor Bill",
            source: "Approved Manual Vendor Bill",
            pendingKind: "manual-ap-bill",
            apRecordId: apId
          });

          createRecord("ap", {
            id: apId,
            ...data,
            source: "Manual",
            paidAmount: 0,
            balance: data.amount,
            status: "Pending Approval",
            approvalJournalId: pendingJournal.id
          });
        }

        /* CUSTOMER INSTALLMENT / RECEIVABLE */
        else if (area === "accounts-receivable") {
                createInstallmentReceivable({
            ...data,
            source: "Manual AR Installment",
            sourceId: `manual-ar:${data.installmentRef}`
          });
        }

        /* APPROVED PROJECT COST */
        else if (area === "project-costing") {
          if (data.amount <= 0) {
            throw new Error("Project cost amount must be greater than zero.");
          }

          submitJournalDraft({
            data: {
              date: data.date || today(),
              reference: data.reference || `COST-${Date.now()}`,
              description: data.note || `Project cost — ${data.budgetHead}`,
              project: data.project,
              tower: data.tower,
              phase: data.phase,
              vendor: data.vendor
            },
            lines: [
              {
                account: "Construction Expense",
                debit: data.amount,
                credit: 0,
                budgetHead: data.budgetHead
              },
              {
                account: "Cash / Bank",
                debit: 0,
                credit: data.amount,
                budgetHead: data.budgetHead
              }
            ],
            user,
            entryType: "Project Cost",
            source: "Manual Project Cost",
            pendingKind: "project-cost"
          });
        }

        /* BUDGET SETUP */
        else if (area === "budgets") {
          if (!/^\d{4}(?:-(0[1-9]|1[0-2]))?$/.test(String(data.period || ""))) {
            throw new Error("Budget period must use YYYY or YYYY-MM format.");
          }

<<<<<<< HEAD
          const existingRows = read("budgets");
          const existingSetup = String(data.budgetHead || "").trim().toLowerCase() === "project budget"
            ? existingRows.find(item =>
                String(item.budgetHead || "").trim().toLowerCase() === "project budget" &&
                String(item.project || "").trim().toLowerCase() === String(data.project || "").trim().toLowerCase()
              )
            : null;

          if (existingSetup) {
            const updatedBudget = updateRecord("budgets", existingSetup.id, {
              ...data,
              actual: actualForBudget(data.project, data.budgetHead, data.tower, data.period)
            });
            syncProjectSetupBudgetFromFinance(updatedBudget || { ...existingSetup, ...data });
          } else {
            const duplicate = existingRows.some(
              item =>
                item.project === data.project &&
                item.tower === data.tower &&
                item.budgetHead === data.budgetHead &&
                item.period === data.period
            );

            if (duplicate) {
              throw new Error(
                "A budget already exists for this project, tower, budget head and period."
              );
            }

            const created = createRecord("budgets", {
              ...data,
              actual: actualForBudget(
                data.project,
                data.budgetHead,
                data.tower,
                data.period
              )
            });
            syncProjectSetupBudgetFromFinance(created);
          }
=======
          const duplicate = read("budgets").some(
            item =>
              item.project === data.project &&
              item.tower === data.tower &&
              item.budgetHead === data.budgetHead &&
              item.period === data.period
          );

          if (duplicate) {
            throw new Error(
              "A budget already exists for this project, tower, budget head and period."
            );
          }

          createRecord("budgets", {
            ...data,
            actual: actualForBudget(
              data.project,
              data.budgetHead,
              data.tower,
              data.period
            )
          });
>>>>>>> 7249f9c (create real-estate inventory)
        }

        /* REVENUE RECOGNITION POLICY */
        else if (area === "revenue-recognition") {
          const percentages = [
            num(data.bookingPercent),
            num(data.installmentPercent),
            num(data.handoverPercent)
          ];
          const total =
            percentages.reduce((sum, value) => sum + value, 0);

          if (
            percentages.some(value => value < 0 || value > 100) ||
            Math.abs(total - 100) > 0.001
          ) {
            throw new Error(
              "Recognition percentages must each be between 0 and 100 and total exactly 100%."
            );
          }

          if (
            read("revenue_policies").some(
              item =>
                item.name.toLowerCase() ===
                String(data.name).toLowerCase()
            )
          ) {
            throw new Error("A policy with this name already exists.");
          }

          if (data.status === "Active") {
            read("revenue_policies")
              .filter(policy => policy.status === "Active")
              .forEach(policy => {
                updateRecord("revenue_policies", policy.id, {
                  status: "Inactive"
                });
              });
          }

          createRecord("revenue_policies", data);
        }

        /* OTHER RECORDS */
        else {
          createRecord(config.collection, data);
        }

        modal.remove();

        renderArea(root, area, role, user);
      } catch (error) {
        if (uploadedAttachment) {
          try {
            storage.remove("vault_documents", uploadedAttachment.id);
            await deleteVaultFile(uploadedAttachment.fileId);
          } catch (cleanupError) {
            console.error("Unable to clean up failed finance attachment:", cleanupError);
          }
        }
        submitButton.disabled = false;
        alert(error.message || "Unable to save record.");
      }
    }
  );
}

<<<<<<< HEAD
function syncProjectSetupBudgetFromFinance(budgetRecord) {
  if (!budgetRecord || String(budgetRecord.budgetHead || "").trim().toLowerCase() !== "project budget") {
    return;
  }
  try {
    const raw = localStorage.getItem("estatepro_project_part_a_v1");
    if (!raw) return;
    const state = JSON.parse(raw);
    if (!state || !Array.isArray(state.projects)) return;
    const project = state.projects.find(item =>
      (budgetRecord.projectId && item.id === budgetRecord.projectId) ||
      String(item.name || "").trim().toLowerCase() === String(budgetRecord.project || "").trim().toLowerCase()
    );
    if (project) {
      project.budget = num(budgetRecord.budgetAmount);
      localStorage.setItem("estatepro_project_part_a_v1", JSON.stringify(state));
    }
  } catch (error) {
    console.warn("Could not sync Project Budget back to Project Setup:", error);
  }
}

=======
>>>>>>> 7249f9c (create real-estate inventory)
/* -------------------------------------------------------
   BUDGET CALCULATION
------------------------------------------------------- */

<<<<<<< HEAD
function openEditBudgetForm(root, record, role, user) {
  if (!can(role, "budgets", "edit")) return;
  const modal = document.createElement("div");
  modal.className = "fin-modal-bg";
  modal.innerHTML = `
    <form class="fin-modal" data-budget-edit-form>
      <header>
        <h2>Edit Budget · ${escapeHTML(record.project)}</h2>
        <button type="button" data-close aria-label="Close">×</button>
      </header>
      <div class="fin-form-grid">
        <label>Project<input name="project" value="${escapeHTML(record.project)}" required></label>
        <label>Tower<input name="tower" value="${escapeHTML(record.tower || "")}"></label>
        <label>Budget Head<input name="budgetHead" value="${escapeHTML(record.budgetHead)}" required></label>
        <label>Period<input name="period" value="${escapeHTML(record.period)}" required></label>
        <label>Approved budget (৳)<input name="budgetAmount" type="number" min="0" step="0.01" value="${escapeHTML(record.budgetAmount)}" required></label>
      </div>
      <footer>
        <button type="button" class="fin-btn" data-close>Cancel</button>
        <button type="submit" class="fin-btn fin-primary">Save changes</button>
      </footer>
    </form>
  `;
  root.append(modal);
  modal.querySelectorAll("[data-close]").forEach(btn => { btn.onclick = () => modal.remove(); });
  modal.addEventListener("click", event => { if (event.target === modal) modal.remove(); });
  modal.querySelector("form").addEventListener("submit", event => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const updates = {
      project: String(formData.get("project") || "").trim(),
      tower: String(formData.get("tower") || "").trim(),
      budgetHead: String(formData.get("budgetHead") || "").trim(),
      period: String(formData.get("period") || "").trim(),
      budgetAmount: num(formData.get("budgetAmount"))
    };
    const updated = updateRecord("budgets", record.id, {
      ...updates,
      actual: actualForBudget(updates.project, updates.budgetHead, updates.tower, updates.period)
    });
    syncProjectSetupBudgetFromFinance(updated || { ...record, ...updates });
    modal.remove();
    renderArea(root, "budgets", role, user);
  });
}

=======
>>>>>>> 7249f9c (create real-estate inventory)
function actualForBudget(project, budgetHead, tower = "", period = "") {
  return read("costs")
    .filter(item => {
      if (item.project !== project || item.budgetHead !== budgetHead) return false;
      if (tower && item.tower !== tower) return false;
      if (/^\d{4}(?:-(0[1-9]|1[0-2]))?$/.test(String(period || "")) &&
          !String(item.date || "").startsWith(period)) return false;
      return true;
    })
    .reduce(
      (sum, item) => sum + num(item.amount),
      0
    );
}

/* -------------------------------------------------------
   FINANCIAL STATEMENTS
------------------------------------------------------- */

function classifyFinancialAccount(account) {
  if (/payable|deferred revenue|customer advances|loan|liabilit|tax payable/i.test(account)) return "liability";
  if (/revenue|income|sales/i.test(account)) return "income";
  if (/expense|cost|salary|wage|rent|depreciation/i.test(account)) return "expense";
  if (/cash|bank|receivable|inventory|equipment|fixed asset|property|construction in progress|prepaid|deposit|input vat|tax receivable/i.test(account)) return "asset";
  if (/equity|capital|retained earning|shareholder/i.test(account)) return "equity";
  return "unclassified";
}

function renderStatements(root) {
  const financialLog = read("financial_log");

  const accountTotals = {};

  financialLog.forEach(item => {
    accountTotals[item.account] ??= { debit: 0, credit: 0 };
    accountTotals[item.account].debit += num(item.debit);
    accountTotals[item.account].credit += num(item.credit);
  });

  const accountRows = Object.entries(accountTotals).map(([account, values]) => {
    const type = classifyFinancialAccount(account);
    const creditNormal = ["income", "liability", "equity"].includes(type);
    return {
      account,
      type,
      balance: creditNormal
        ? values.credit - values.debit
        : values.debit - values.credit
    };
  });
  const sumType = type => accountRows
    .filter(row => row.type === type)
    .reduce((sum, row) => sum + row.balance, 0);
  const income = sumType("income");
  const expenses = sumType("expense");
  const assets = sumType("asset");
  const liabilities = sumType("liability");
  const equityAccounts = sumType("equity");
  const currentResult = income - expenses;
  const equity = equityAccounts + currentResult;
  const balanceCheck = assets - liabilities - equity;
  const cash = accountRows
    .filter(row => /cash|bank/i.test(row.account))
    .reduce((sum, row) => sum + row.balance, 0);
  const cashFlow = { operating: 0, investing: 0, financing: 0 };
  const cashByJournal = new Map();
  financialLog.filter(item => /cash|bank/i.test(item.account)).forEach(item => {
    const entry = cashByJournal.get(item.journalId) || {
      amount: 0,
      source: item.source || ""
    };
    entry.amount += num(item.debit) - num(item.credit);
    cashByJournal.set(item.journalId, entry);
  });
  cashByJournal.forEach(({ amount, source }) => {
    const category = /asset purchase|equipment purchase|property purchase/i.test(source)
      ? "investing"
      : /capital|loan|financing/i.test(source)
      ? "financing"
      : "operating";
    cashFlow[category] += amount;
  });
  const unclassified = accountRows.filter(row => row.type === "unclassified");

  root.innerHTML = `
    <section class="erp-module fin-module">

      <header class="fin-heading">
        <div>
          <span class="erp-section-eyebrow">
            FINANCE
          </span>

          <h1>Financial Statements</h1>

          <p>
            Statement summaries from posted immutable journal lines.
          </p>
        </div>

        <button class="fin-btn" data-export>
          Export ledger CSV
        </button>
      </header>

      <div class="fin-kpis">

        <article>
          <span>Income (mapped accounts)</span>
          <b>${money(income)}</b>
        </article>

        <article>
          <span>Expenses (mapped accounts)</span>
          <b>${money(expenses)}</b>
        </article>

        <article>
          <span>Net result</span>
          <b>${money(income - expenses)}</b>
        </article>

        <article>
          <span>Balance sheet difference</span>
          <b>${money(balanceCheck)}</b>
        </article>

      </div>

      <div class="fin-panel">
        <h2>Profit & Loss</h2>
        ${statementTable(accountRows.filter(row => ["income", "expense"].includes(row.type)))}
        <p>Revenue: ${money(income)} · Expenses: ${money(expenses)} · Net: ${money(currentResult)}</p>
      </div>

      <div class="fin-panel">
        <h2>Balance Sheet</h2>
        ${statementTable(accountRows.filter(row => ["asset", "liability", "equity"].includes(row.type)))}
        <p>Assets: ${money(assets)} · Liabilities: ${money(liabilities)} · Equity including current result: ${money(equity)}</p>
        <p class="fin-muted">Account classification is inferred from account names. Review unmapped accounts and maintain opening balances for statutory reporting.</p>
        ${unclassified.length ? statementTable(unclassified, "Unclassified account") : ""}
      </div>

      <div class="fin-panel">
        <h2>Cash Flow</h2>
        <p>Operating: ${money(cashFlow.operating)} · Investing: ${money(cashFlow.investing)} · Financing: ${money(cashFlow.financing)} · Net cash / bank: ${money(cash)}</p>
      </div>

      <div class="fin-panel">
        <h2>Project-wise profitability</h2>

        ${projectProfitTable()}
      </div>

    </section>
  `;

  root.querySelector("[data-export]")?.addEventListener(
    "click",
    () => exportRows(financialLog, "financial-log")
  );
}

function statementTable(rows, label = "Account") {
  return `
    <div class="fin-table-wrap">
      <table class="fin-table">
        <thead><tr><th>${escapeHTML(label)}</th><th>Balance</th></tr></thead>
        <tbody>
          ${rows.map(row => `<tr><td>${escapeHTML(row.account)}</td><td>${money(row.balance)}</td></tr>`).join("") || '<tr><td colspan="2">No posted balances.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

/* -------------------------------------------------------
   PROJECT PROFIT TABLE
------------------------------------------------------- */

function projectProfitTable() {
  const groups = {};

  read("financial_log").forEach(item => {
    if (!item.project) return;

    groups[item.project] ??= { income: 0, costs: 0 };
    if (classifyFinancialAccount(item.account) === "income") {
      groups[item.project].income += num(item.credit) - num(item.debit);
    }
  });

  read("costs").forEach(item => {
    if (!item.project) return;
    groups[item.project] ??= { income: 0, costs: 0 };
    groups[item.project].costs += num(item.amount);
  });

  return `
    <div class="fin-table-wrap">
      <table class="fin-table">

        <thead>
          <tr>
            <th>Project</th>
            <th>Recognized revenue</th>
            <th>Project costs</th>
            <th>Profit / (loss)</th>
          </tr>
        </thead>

        <tbody>
          ${
            Object.entries(groups).map(([project, values]) => `
              <tr>
                <td>${escapeHTML(project)}</td>
                <td>${money(values.income)}</td>
                <td>${money(values.costs)}</td>
                <td>${money(values.income - values.costs)}</td>
              </tr>
            `).join("") ||
            `
              <tr>
                <td colspan="4">
                  No project postings.
                </td>
              </tr>
            `
          }
        </tbody>

      </table>
    </div>
  `;
}

/* -------------------------------------------------------
   CSV EXPORT
------------------------------------------------------- */

function exportRows(rows, name) {
  if (!rows.length) {
    alert("No records to export.");
    return;
  }

  const keys = [
    ...new Set(
      rows.flatMap(item => Object.keys(item))
    )
  ];

  const csv = [
    keys.join(","),

    ...rows.map(record =>
      keys.map(key => {
        const value =
          typeof record[key] === "object"
            ? JSON.stringify(record[key])
            : record[key] ?? "";

        return `"${String(value).replace(/"/g, '""')}"`;
      }).join(",")
    )
  ].join("\n");

  const blob = new Blob(
    ["\uFEFF" + csv],
    { type: "text/csv;charset=utf-8" }
  );

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `${name}.csv`;
  anchor.click();

  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------
   MODULE INITIALIZER
------------------------------------------------------- */

export function initAccountingModule(
  root,
  roleId,
  user,
  moduleId = "journal-entries"
) {
  window.__erpAccountingUser = user;

  const area = MODULES[moduleId]
    ? moduleId
    : "journal-entries";

  if (!can(roleId, area, "view")) {
    root.innerHTML = `
      <section class="erp-module">
        <h1>Access denied</h1>
        <p>
          You do not have permission to view this module.
        </p>
      </section>
    `;

    return;
  }

<<<<<<< HEAD
=======
  if (area === "accounts-payable") {
    ensureProcurementApprovalWorkflows();
  }
>>>>>>> 7249f9c (create real-estate inventory)
  ensureFinanceDemoData();

  if (area === "financial-statements") {
    renderStatements(root);
  } else {
    renderArea(root, area, roleId, user);
  }

  return {
    destroy() {
      if (window.__erpAccountingUser === user) {
        delete window.__erpAccountingUser;
      }
    }
  };
}

/* -------------------------------------------------------
   PAGE INITIALIZERS
------------------------------------------------------- */

export const initJournalEntries = (root, role, user) =>
  initAccountingModule(
    root,
    role,
    user,
    "journal-entries"
  );

export const initAccountsPayable = (root, role, user) =>
  initAccountingModule(
    root,
    role,
    user,
    "accounts-payable"
  );

export const initAccountsReceivable = (root, role, user) =>
  initAccountingModule(
    root,
    role,
    user,
    "accounts-receivable"
  );

export const initFinancialLog = (root, role, user) =>
  initAccountingModule(
    root,
    role,
    user,
    "financial-log"
  );

export const initProjectCosting = (root, role, user) =>
  initAccountingModule(
    root,
    role,
    user,
    "project-costing"
  );

export const initBudgets = (root, role, user) =>
  initAccountingModule(
    root,
    role,
    user,
    "budgets"
  );

export const initRevenueRecognition = (root, role, user) =>
  initAccountingModule(
    root,
    role,
    user,
    "revenue-recognition"
  );

export const initFinancialStatements = (root, role, user) =>
  initAccountingModule(
    root,
    role,
    user,
    "financial-statements"
  );

export {
  createBooking,
  createInstallmentReceivable,
  createReceivable,
  ensureFinanceDemoData,
  postCustomerReceipt,
  postPettyCash,
  postTransaction,
  postVendorBill,
  postVendorPayment,
  recognizeRevenue,
  reverseJournal
};