
/* =========================================================
   ESTATEPRO - CENTRAL STORAGE ENGINE
   File: assets/js/core/storage.js

   FRONTEND PROTOTYPE ONLY
   LocalStorage Persistence
========================================================= */


/* =========================================================
   01. STORAGE CONFIGURATION
========================================================= */

const STORAGE_CONFIG = {

    prefix: "estatepro_",

    version: "1.0.0",

    defaultCompany: "default-company",

    defaultBranch: "default-branch",

    maxAuditRecords: 5000

};


/* =========================================================
   02. FINANCIAL COLLECTIONS
   Financial records must not be hard-deleted.
========================================================= */

const FINANCIAL_COLLECTIONS = [

    "accounts",
    "journal_entries",
    "transactions",
    "payments",
    "receipts",
    "invoices",
    "vendor_bills",
    "customer_receipts",
    "installments",
    "ledger_entries",
    "purchase_orders"

];


/* =========================================================
   03. ID GENERATOR
========================================================= */

const IDGenerator = {

    generate() {

        if (
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
        ) {

            return crypto.randomUUID();

        }

        return (
            "EP-" +
            Date.now().toString(36) +
            "-" +
            Math.random().toString(36).substring(2, 10)
        ).toUpperCase();

    }

};


/* =========================================================
   04. DATA VALIDATOR
========================================================= */

const DataValidator = {

    validateCollection(name) {

        if (
            typeof name !== "string" ||
            !/^[a-zA-Z0-9_-]+$/.test(name)
        ) {

            throw new Error("Invalid collection name.");

        }

        return true;

    },


    validateRecord(record) {

        if (
            !record ||
            typeof record !== "object" ||
            Array.isArray(record)
        ) {

            throw new Error("Invalid data record.");

        }

        return true;

    },


    validateContext(context) {

        if (
            !context ||
            !context.company_id ||
            !context.branch_id
        ) {

            throw new Error(
                "Company ID and Branch ID are required."
            );

        }

        return true;

    }

};


/* =========================================================
   05. CENTRAL STORAGE ENGINE
========================================================= */

class EstateStorage {

    constructor() {

        this.context = {

            company_id: STORAGE_CONFIG.defaultCompany,

            branch_id: STORAGE_CONFIG.defaultBranch

        };

        this.initialized = false;

    }


    /* ================================================
       INITIALIZATION
    ================================================ */

    init() {

        if (this.initialized) return;

        this.initialized = true;

        this.initializeSystem();

        console.log(
            "[EstatePro Storage] Initialized."
        );

    }


    initializeSystem() {

        const existingVersion = this.getSystemData(
            "version"
        );

        if (!existingVersion) {

            this.setSystemData(
                "version",
                STORAGE_CONFIG.version
            );

        }

    }


    /* ================================================
       COMPANY & BRANCH CONTEXT
    ================================================ */

    setContext(companyId, branchId) {

        const newContext = {

            company_id: companyId,

            branch_id: branchId

        };

        DataValidator.validateContext(newContext);

        this.context = newContext;

        return { ...this.context };

    }


    getContext() {

        return { ...this.context };

    }


    /* ================================================
       STORAGE KEY GENERATOR
    ================================================ */

    getCollectionKey(collection) {

        DataValidator.validateCollection(collection);

        const company = this.context.company_id;

        const branch = this.context.branch_id;

        return (
            STORAGE_CONFIG.prefix +
            "data_" +
            company +
            "_" +
            branch +
            "_" +
            collection
        );

    }


    getSystemKey(name) {

        return STORAGE_CONFIG.prefix + "system_" + name;

    }


    /* ================================================
       LOW LEVEL STORAGE METHODS
    ================================================ */

    read(key, fallback = null) {

        try {

            const data = localStorage.getItem(key);

            if (data === null) return fallback;

            return JSON.parse(data);

        } catch (error) {

            console.error(
                "[Storage Read Error]",
                error
            );

            return fallback;

        }

    }


    write(key, value) {

        try {

            localStorage.setItem(
                key,
                JSON.stringify(value)
            );

            return true;

        } catch (error) {

            console.error(
                "[Storage Write Error]",
                error
            );

            return false;

        }

    }


    removeKey(key) {

        localStorage.removeItem(key);

    }


    getSystemData(name, fallback = null) {

        return this.read(
            this.getSystemKey(name),
            fallback
        );

    }


    setSystemData(name, value) {

        return this.write(
            this.getSystemKey(name),
            value
        );

    }


    /* ================================================
       GET COLLECTION
    ================================================ */

    getCollection(collection) {

        const key = this.getCollectionKey(collection);

        const records = this.read(key, []);

        return Array.isArray(records) ? records : [];

    }


    saveCollection(collection, records) {

        if (!Array.isArray(records)) {

            throw new Error(
                "Collection must be an array."
            );

        }

        return this.write(
            this.getCollectionKey(collection),
            records
        );

    }


    /* ================================================
       AUDIT TRAIL
    ================================================ */

    logActivity(action, collection, recordId, details = {}) {

        const auditKey =
            this.getCollectionKey("audit_logs");

        let logs = this.read(auditKey, []);

        if (!Array.isArray(logs)) {
            logs = [];
        }

        const auditRecord = {

            id: IDGenerator.generate(),

            company_id: this.context.company_id,

            branch_id: this.context.branch_id,

            user_id: details.user_id || "prototype-user",

            action,

            collection,

            record_id: recordId,

            description: details.description || "",

            changes: details.changes || null,

            created_at: new Date().toISOString()

        };

        logs.unshift(auditRecord);

        logs = logs.slice(
            0,
            STORAGE_CONFIG.maxAuditRecords
        );

        const saved = this.write(auditKey, logs);

        if (!saved) {

            console.warn(
                "Audit log could not be saved."
            );

        }

        return auditRecord;

    }


    getAuditLogs(limit = 100) {

        return this.getCollection("audit_logs")
            .slice(0, limit);

    }


    /* ================================================
       CREATE RECORD
    ================================================ */

    create(collection, data) {

        DataValidator.validateCollection(collection);

        DataValidator.validateRecord(data);

        const records = this.getCollection(collection);

        const now = new Date().toISOString();

        const record = {

            ...data,

            id: data.id || IDGenerator.generate(),

            company_id: this.context.company_id,

            branch_id: this.context.branch_id,

            created_at: now,

            updated_at: now,

            deleted_at: null,

            is_deleted: false

        };


        const duplicate = records.some(
            item => item.id === record.id
        );

        if (duplicate) {

            throw new Error(
                "Duplicate record ID."
            );

        }


        records.push(record);

        if (!this.saveCollection(collection, records)) {

            throw new Error(
                "Unable to save record."
            );

        }


        this.logActivity(
            "CREATE",
            collection,
            record.id,
            {
                description: "New record created."
            }
        );

        return record;

    }


    /* ================================================
       GET ALL RECORDS
    ================================================ */

    getAll(collection, options = {}) {

        const {

            includeDeleted = false,

            sortBy = "created_at",

            sortOrder = "desc",

            limit = 0

        } = options;


        let records = this.getCollection(collection);


        records = records.filter(record => {

            return (

                record.company_id === this.context.company_id &&

                record.branch_id === this.context.branch_id

            );

        });


        if (!includeDeleted) {

            records = records.filter(
                record => !record.is_deleted
            );

        }


        records.sort((a, b) => {

            const first = a[sortBy] || "";

            const second = b[sortBy] || "";

            const result = String(first).localeCompare(
                String(second)
            );

            return sortOrder === "asc"
                ? result
                : -result;

        });


        if (limit > 0) {

            records = records.slice(0, limit);

        }

        return records;

    }


    /* ================================================
       GET RECORD BY ID
    ================================================ */

    getById(collection, id, options = {}) {

        const records = this.getCollection(collection);

        const record = records.find(item => {

            return (

                item.id === id &&

                item.company_id === this.context.company_id &&

                item.branch_id === this.context.branch_id

            );

        });


        if (!record) return null;


        if (record.is_deleted && !options.includeDeleted) {

            return null;

        }

        return record;

    }


    /* ================================================
       UPDATE RECORD
    ================================================ */

    update(collection, id, updates) {

        DataValidator.validateRecord(updates);

        const records = this.getCollection(collection);

        const index = records.findIndex(item => {

            return (

                item.id === id &&

                item.company_id === this.context.company_id &&

                item.branch_id === this.context.branch_id &&

                !item.is_deleted

            );

        });


        if (index === -1) {

            throw new Error(
                "Record not found."
            );

        }


        const previous = { ...records[index] };


        const protectedFields = [

            "id",

            "company_id",

            "branch_id",

            "created_at",

            "deleted_at",

            "is_deleted"

        ];


        protectedFields.forEach(field => {

            delete updates[field];

        });


        records[index] = {

            ...records[index],

            ...updates,

            updated_at: new Date().toISOString()

        };


        if (!this.saveCollection(collection, records)) {

            throw new Error(
                "Unable to update record."
            );

        }


        this.logActivity(
            "UPDATE",
            collection,
            id,
            {
                description: "Record updated.",

                changes: {

                    before: previous,

                    after: records[index]

                }

            }
        );


        return records[index];

    }


    /* ================================================
       SOFT DELETE
    ================================================ */

    remove(collection, id) {

        const records = this.getCollection(collection);

        const index = records.findIndex(item => {

            return (

                item.id === id &&

                item.company_id === this.context.company_id &&

                item.branch_id === this.context.branch_id &&

                !item.is_deleted

            );

        });


        if (index === -1) {

            throw new Error(
                "Record not found."
            );

        }


        const isFinancial =

            FINANCIAL_COLLECTIONS.includes(collection);


        records[index] = {

            ...records[index],

            is_deleted: true,

            deleted_at: new Date().toISOString(),

            updated_at: new Date().toISOString()

        };


        if (!this.saveCollection(collection, records)) {

            throw new Error(
                "Unable to remove record."
            );

        }


        this.logActivity(

            isFinancial
                ? "FINANCIAL_RECORD_ARCHIVED"
                : "SOFT_DELETE",

            collection,

            id,

            {

                description: isFinancial

                    ? "Financial record archived. Original record retained."

                    : "Record soft deleted."

            }

        );


        return {

            success: true,

            type: "soft-delete",

            financial_record: isFinancial

        };

    }


    /* ================================================
       RESTORE DELETED RECORD
    ================================================ */

    restore(collection, id) {

        const records = this.getCollection(collection);

        const index = records.findIndex(item => {

            return (

                item.id === id &&

                item.company_id === this.context.company_id &&

                item.branch_id === this.context.branch_id &&

                item.is_deleted

            );

        });


        if (index === -1) {

            throw new Error(
                "Deleted record not found."
            );

        }


        records[index] = {

            ...records[index],

            is_deleted: false,

            deleted_at: null,

            updated_at: new Date().toISOString()

        };


        this.saveCollection(collection, records);


        this.logActivity(
            "RESTORE",
            collection,
            id,
            {
                description: "Record restored."
            }
        );


        return records[index];

    }


    /* ================================================
       SEARCH RECORDS
    ================================================ */

    search(collection, query, fields = []) {

        const keyword = String(query)
            .toLowerCase()
            .trim();


        if (!keyword) {

            return this.getAll(collection);

        }


        return this.getAll(collection).filter(record => {

            return fields.some(field => {

                const value = record[field];

                return value !== undefined &&
                    String(value)
                        .toLowerCase()
                        .includes(keyword);

            });

        });

    }


    /* ================================================
       COLLECTION COUNT
    ================================================ */

    count(collection) {

        return this.getAll(collection).length;

    }


    /* ================================================
       EXPORT BACKUP
    ================================================ */

    exportBackup() {

        const allKeys = Object.keys(localStorage);

        const prefix =

            this.getCollectionKey("");

        const backup = {

            application: "EstatePro",

            version: STORAGE_CONFIG.version,

            company_id: this.context.company_id,

            branch_id: this.context.branch_id,

            exported_at: new Date().toISOString(),

            collections: {}

        };


        allKeys.forEach(key => {

            const base =

                STORAGE_CONFIG.prefix +

                "data_" +

                this.context.company_id +

                "_" +

                this.context.branch_id +

                "_";


            if (key.startsWith(base)) {

                const collection = key.substring(
                    base.length
                );

                backup.collections[collection] =
                    this.read(key, []);

            }

        });


        return backup;

    }


    /* ================================================
       IMPORT BACKUP
    ================================================ */

    importBackup(backup) {

        if (
            !backup ||
            backup.application !== "EstatePro" ||
            !backup.collections ||
            typeof backup.collections !== "object"
        ) {

            throw new Error(
                "Invalid backup file."
            );

        }


        if (
            backup.company_id !== this.context.company_id ||
            backup.branch_id !== this.context.branch_id
        ) {

            throw new Error(
                "Backup company or branch does not match current context."
            );

        }


        const entries = Object.entries(
            backup.collections
        );


        entries.forEach(([collection, records]) => {

            DataValidator.validateCollection(collection);

            if (!Array.isArray(records)) {

                throw new Error(
                    "Invalid collection data: " + collection
                );

            }


            records.forEach(record => {

                DataValidator.validateRecord(record);

                if (
                    record.company_id !== this.context.company_id ||
                    record.branch_id !== this.context.branch_id
                ) {

                    throw new Error(
                        "Invalid company or branch record."
                    );

                }

            });

        });


        entries.forEach(([collection, records]) => {

            this.saveCollection(collection, records);

        });


        this.logActivity(
            "BACKUP_IMPORT",
            "system",
            "backup",
            {
                description: "Backup imported."
            }
        );


        return true;

    }


    /* ================================================
       DOWNLOAD BACKUP FILE
    ================================================ */

    downloadBackup() {

        const backup = this.exportBackup();

        const blob = new Blob(

            [JSON.stringify(backup, null, 4)],

            {
                type: "application/json"
            }

        );


        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download =

            "estatepro-backup-" +

            Date.now() +

            ".json";


        link.click();

        URL.revokeObjectURL(url);

    }


}


/* =========================================================
   06. CREATE GLOBAL STORAGE INSTANCE
========================================================= */

export const storage = new EstateStorage();


/* =========================================================
   07. INITIALIZE STORAGE
========================================================= */

storage.init();


/* =========================================================
   08. EXPORT STORAGE UTILITIES
========================================================= */

export {

    EstateStorage,

    IDGenerator,

    DataValidator,

    FINANCIAL_COLLECTIONS,

    STORAGE_CONFIG

};


/* =========================================================
   END OF CENTRAL STORAGE ENGINE
========================================================= */
