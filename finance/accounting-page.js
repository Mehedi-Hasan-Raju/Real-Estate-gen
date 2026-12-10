import { bootPage } from "../assets/js/shell.js";
import {
    initAccountsPayable,
    initAccountsReceivable,
    initBudgets,
    initFinancialLog,
    initFinancialStatements,
    initProjectCosting,
    initRevenueRecognition
} from "./accounting.js";

const initializers = {
    "accounts-payable": initAccountsPayable,
    "accounts-receivable": initAccountsReceivable,
    "financial-log": initFinancialLog,
    "project-costing": initProjectCosting,
    budgets: initBudgets,
    "revenue-recognition": initRevenueRecognition,
    "financial-statements": initFinancialStatements
};

const moduleId = document.body.dataset.module;
const initializer = initializers[moduleId];

if (!initializer) {
    throw new Error(`Unknown accounting module: ${moduleId || "(missing)"}`);
}

bootPage(moduleId, initializer);
