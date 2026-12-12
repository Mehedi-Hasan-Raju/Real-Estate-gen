import { permissions } from "../assets/js/core/permissions.js";
import { storage } from "../assets/js/core/storage.js";
import {
  deleteVaultFile,
  isVaultFileTypeAllowed,
  saveVaultFile,
  VAULT_FILE_MAX_SIZE
} from "../assets/js/core/document-vault-files.js";

const KEY = "estatepro_phase5_";
const FINANCE_DEMO_MARKER = "estatepro_accounting_demo_v1";
const FINANCE_APPROVAL_WORKFLOW_ID = "workflow_finance_posting";

const MODULES = {
  "journal-entries": {
    title: "Journal / Contra Entries",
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

async function createFinanceVaultAttachment(file, data, user, role) {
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
  reversalOf = null,
  lines
}) {
  if (!Array.isArray(lines) || lines.length < 2) {
    throw new Error("At least two journal lines are required.");
  }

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

  if (imported) return imported;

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

  const journal = postTransaction({
    date: bill.billDate || today(),
    reference: invoiceNo,
    description: `Vendor bill ${invoiceNo}`,
    project: bill.project || "",
    tower: bill.tower || "",
    phase: bill.phase || "",
    unit: bill.unit || "",
    vendor,
    source: bill.source || "Procurement Bill",
    workflowId: bill.workflowId,
    approvalHistory: bill.approvalHistory || [],
    attachmentRef: bill.attachmentRef || "",
    lines
  });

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
    source: bill.source || "Procurement",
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

  if (existingJournal) {
    if (existingJournal.entryType !== "Payment Voucher") {
      throw new Error("This payment reference is already used by another journal.");
    }
    return existingJournal;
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

  const amount = num(payment.amount);
  const balance = num(target.balance);

  if (amount <= 0) {
    throw new Error("Payment amount must be positive.");
  }

  if (amount > balance) {
    throw new Error("Payment exceeds the outstanding vendor balance.");
  }

  const journal = postTransaction({
    date: payment.date || today(),
    reference,
    description: `Payment voucher for ${target.invoiceNo}`,
    project: target.project,
    tower: target.tower,
    phase: target.phase,
    unit: target.unit,
    vendor: target.vendor,
    source: payment.source || "AP Payment Voucher",
    entryType: "Payment Voucher",
    workflowId: payment.workflowId,
    approvalHistory: payment.approvalHistory || [],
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

  const existingVoucher = read("payment_vouchers").find(
    item => item.voucherNo === reference
  );

  if (existingVoucher) {
    updateRecord("payment_vouchers", existingVoucher.id, {
      status: "Paid",
      journalId: journal.id,
      paidAt: timestamp()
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

  let demoBill;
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
      demoBill = createRecord("ap", {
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
      demoBill = postVendorBill({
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

  if (demoBill) {
    createPaymentVoucher(
      demoBill,
      { amount: Math.min(250000, num(demoBill.balance)) },
      { name: "Demo Finance Seed" }
    );
  }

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
  apRecordId = null
}) {
  const workflow = getActiveFinanceWorkflow();
  const reference = String(data.reference || "").trim();

  if (!reference) {
    throw new Error("A journal reference is required.");
  }
  if (read("journals").some(item =>
    item.reference.toLowerCase() === reference.toLowerCase() &&
    item.status !== "Rejected"
  )) {
    throw new Error("This journal reference is already in use.");
  }

  const totalDebit = lines.reduce(
    (sum, line) => sum + num(line.debit),
    0
  );
  const totalCredit = lines.reduce(
    (sum, line) => sum + num(line.credit),
    0
  );
  if (
    totalDebit <= 0 ||
    Math.abs(totalDebit - totalCredit) > 0.005
  ) {
    throw new Error("Journal must balance before submission.");
  }

  return createRecord("journals", {
    ...data,
    reference,
    lines,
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
    approvalHistory: [],
    submittedAt: timestamp(),
    immutable: false,
    createdBy: user?.name || "Accounts"
  });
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

  if (decision === "Rejected") {
    updateRecord("journals", journalId, {
      status: "Rejected",
      approvalHistory: history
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
      approvalHistory: history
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
    lines: journal.lines
  });

  updateRecord("journals", journalId, {
    status: "Superseded",
    postedAs: posted.id,
    approvalHistory: history
  });
  if (journal.apRecordId) {
    updateRecord("ap", journal.apRecordId, {
      status: "Open",
      journalId: posted.id,
      approvalHistory: history
    });
  }
}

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

function settlePaymentVoucher(voucherId) {
  const voucher = read("payment_vouchers").find(
    item => item.id === voucherId
  );
  if (!voucher || voucher.status !== "Approved") {
    throw new Error("Only an approved payment voucher can be paid.");
  }

  return postVendorPayment({
    apId: voucher.apId,
    invoiceNo: voucher.invoiceNo,
    vendor: voucher.vendor,
    amount: voucher.amount,
    date: voucher.date,
    method: voucher.method,
    reference: voucher.voucherNo,
    source: "AP Payment Voucher",
    sourceId: voucher.id,
    approvalHistory: voucher.approvalHistory
  });
}

/* -------------------------------------------------------
   MODULE RENDERER
------------------------------------------------------- */

function renderArea(root, area, role, user) {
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
          "Variance",
          "Action"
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
  const paymentVouchers = area === "accounts-payable"
    ? read("payment_vouchers")
    : [];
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
          <td>${can(role, "budgets", "edit") ? `<button class="fin-btn" data-budget-edit="${escapeHTML(record.id)}">Edit</button>` : "—"}</td>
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

  /* AP payment voucher */
  root.querySelectorAll("[data-ap-pay]").forEach(button => {
    button.onclick = () => {
      const record = read("ap").find(
        item => item.id === button.dataset.apPay
      );

      if (record) openPaymentVoucherForm(root, record, role, user);
    };
  });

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

/* -------------------------------------------------------
   BUDGET CALCULATION
------------------------------------------------------- */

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