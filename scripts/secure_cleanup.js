const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

const dbPath = path.resolve(__dirname, '../tgaite2026.db');
const db = new sqlite3.Database(dbPath);

const LOG_FILE = path.resolve(__dirname, '../cleanup_audit.log');

function log(message) {
    const timestamp = new Date().toISOString();
    const logMsg = `[${timestamp}] ${message}\n`;
    console.log(message);
    fs.appendFileSync(LOG_FILE, logMsg);
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${hash}`;
}

const NEW_ADMIN_PASS = "TGAITE_Secured_2026!";

log("STARTING SECURITY CLEANUP & DATABASE WIPE");

db.serialize(() => {
    // 1. Wipe Data
    db.run("BEGIN TRANSACTION");
    
    db.run("DELETE FROM agreements", function(err) {
        if (err) {
            log("Error clearing agreements: " + err.message);
            db.run("ROLLBACK");
            return;
        }
        log(`Deleted ${this.changes} records from 'agreements' table.`);
        
        db.run("DELETE FROM volunteers", function(err) {
            if (err) {
                log("Error clearing volunteers: " + err.message);
                db.run("ROLLBACK");
                return;
            }
            log(`Deleted ${this.changes} records from 'volunteers' table.`);
            
            // 2. Clear Uploads
            const uploadsDir = path.resolve(__dirname, '../uploads');
            if (fs.existsSync(uploadsDir)) {
                const files = fs.readdirSync(uploadsDir);
                let deletedCount = 0;
                files.forEach(file => {
                    if (file !== '.gitkeep') { // Preserve gitkeep if exists
                        fs.unlinkSync(path.join(uploadsDir, file));
                        deletedCount++;
                    }
                });
                log(`Deleted ${deletedCount} files from 'uploads' directory.`);
            }

            db.run("COMMIT", () => {
                log("Database wipe completed successfully.");
                
                // 3. Generate New Admin Hash
                const hashed = hashPassword(NEW_ADMIN_PASS);
                log("Generated new admin credential hash.");
                log(`New Admin Password: ${NEW_ADMIN_PASS}`);
                log(`New Hash (Salt:Hash): ${hashed}`);
                
                // We will output this so we can grab it for server.js
                console.log("___HASH_START___");
                console.log(hashed);
                console.log("___HASH_END___");
                
                db.close();
            });
        });
    });
});
