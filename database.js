const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = path.resolve(__dirname, 'tgaite2026.db');
const db = new sqlite3.Database(dbPath);

const initDb = () => {
    db.serialize(() => {
        // Volunteers Table
        db.run(`CREATE TABLE IF NOT EXISTS volunteers (
            volunteer_id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            mobile_number TEXT UNIQUE NOT NULL,
            email_id TEXT UNIQUE NOT NULL,
            allocated_district TEXT NOT NULL,
            agreement_status TEXT DEFAULT 'PENDING',
            agreement_signed_at DATETIME,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

        // Agreements Table
        db.run(`CREATE TABLE IF NOT EXISTS agreements (
            agreement_id INTEGER PRIMARY KEY AUTOINCREMENT,
            volunteer_id INTEGER NOT NULL,
            agreement_pdf_path TEXT,
            signature_image_path TEXT,
            signature_hash TEXT,
            ip_address TEXT,
            submitted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(volunteer_id) REFERENCES volunteers(volunteer_id)
        )`);

        // Seed Data (if empty) - DISABLED FOR PRODUCTION/SECURE MODE
        /*
        db.get("SELECT count(*) as count FROM volunteers", (err, row) => {
            if (row.count === 0) {
                console.log("Seeding initial data...");
                const stmt = db.prepare("INSERT INTO volunteers (full_name, mobile_number, email_id, allocated_district) VALUES (?, ?, ?, ?)");
                stmt.run("Ravi Kumar", "9876543210", "ravi@example.com", "Adilabad");
                stmt.run("Suresh Reddy", "9123456789", "suresh@example.com", "Nizamabad");
                stmt.run("Priya Singh", "9988776655", "priya@example.com", "Hyderabad");
                stmt.finalize();
            }
        });
        */
    });
};

module.exports = { db, initDb };
