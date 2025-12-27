const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'tgaite2026.db');
const db = new sqlite3.Database(dbPath);

const volunteer = {
    full_name: "Demo Volunteer 2",
    mobile_number: "8888888888",
    email_id: "demo2@example.com",
    allocated_district: "Warangal"
};

db.serialize(() => {
    const stmt = db.prepare("INSERT INTO volunteers (full_name, mobile_number, email_id, allocated_district) VALUES (?, ?, ?, ?)");
    stmt.run(volunteer.full_name, volunteer.mobile_number, volunteer.email_id, volunteer.allocated_district, function(err) {
        if (err) {
            console.error("Error adding demo volunteer:", err.message);
        } else {
            console.log(`Added demo volunteer with ID: ${this.lastID}`);
            console.log(`Name: ${volunteer.full_name}`);
            console.log(`Mobile: ${volunteer.mobile_number}`);
        }
    });
    stmt.finalize();
});

db.close();
