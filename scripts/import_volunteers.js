const fs = require('fs');
const csv = require('csv-parser');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env' }); // Adjust path if needed

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL || 'https://boltokgbszluoliaefpv.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Supabase credentials missing! Please check .env file.");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const CSV_FILE_PATH = 'Volunteers.csv'; // Expects file in current directory
const BATCH_SIZE = 100;

async function importVolunteers() {
    if (!fs.existsSync(CSV_FILE_PATH)) {
        console.error(`Error: CSV file not found at ${CSV_FILE_PATH}`);
        console.log("Please place the 'volunteers.csv' file in the backend directory.");
        return;
    }

    const results = [];
    const errors = [];
    let successCount = 0;
    let failureCount = 0;

    console.log("Starting CSV Import...");

    fs.createReadStream(CSV_FILE_PATH)
        .pipe(csv({ mapHeaders: ({ header }) => header.trim() }))
        .on('data', (data) => results.push(data))
        .on('end', async () => {
            console.log(`Parsed ${results.length} records. validating and importing...`);
            
            if (results.length !== 1648) {
                console.warn(`Warning: Expected 1648 records, found ${results.length}.`);
            }

            let batch = [];
            
            for (const row of results) {
                // 1. Data Cleaning & Validation
                try {
                    const volunteer = mapAndValidateRow(row);
                    if (volunteer) {
                        batch.push(volunteer);
                    } else {
                        throw new Error("Validation failed: Missing required fields or invalid format.");
                    }
                } catch (err) {
                    failureCount++;
                    await logError(row, err.message);
                }

                // 2. Batch Insert
                if (batch.length >= BATCH_SIZE) {
                    await processBatch(batch);
                    successCount += batch.length;
                    batch = [];
                    console.log(`Processed ${successCount} records...`);
                }
            }

            // Process remaining
            if (batch.length > 0) {
                await processBatch(batch);
                successCount += batch.length;
            }

            console.log("------------------------------------------------");
            console.log("Import Completed.");
            console.log(`Total Records: ${results.length}`);
            console.log(`Successful: ${successCount}`);
            console.log(`Failed: ${failureCount}`);
            console.log("------------------------------------------------");
        });
}

function mapAndValidateRow(row) {
    // CSV Headers: Sl. No, Email, Name, Mobile Number, Gender, DOB, Age, Exp, State, Possibility, Option-1, Option-2, Allotment District

    const id = parseInt(row['Sl. No']);
    const email = cleanString(row['Email']);
    const name = cleanString(row['Name']);
    // Clean mobile: remove non-digits, keep last 10 if > 10 (assuming +91)
    let mobile = cleanString(row['Mobile Number']);
    if (mobile) {
        mobile = mobile.replace(/\D/g, '');
        if (mobile.length > 10) mobile = mobile.slice(-10);
    }
    
    const gender = cleanString(row['Gender']);
    const dob = parseDate(row['DOB']);
    const age = parseInt(row['Age']);
    const exp = cleanString(row['Exp']);
    const state = cleanString(row['State']);
    const possibility = cleanString(row['Possibility']);
    const option1 = cleanString(row['Option-1']);
    const option2 = cleanString(row['Option-2']);
    const district = cleanString(row['Allotment District']);

    // Validation
    if (!name || !mobile || !email || !district) {
        throw new Error("Missing mandatory fields (Name, Mobile, Email, District)");
    }

    if (!dob) {
         // Warning only? Or fail? User said "standardize to YYYY-MM-DD". If parse fails, maybe keep null or fail.
         // Let's keep null if invalid but log warning? Or fail strictly. 
         // For now, strict on critical, loose on others.
    }

    return {
        volunteer_id: isNaN(id) ? undefined : id, // If ID is present
        full_name: name,
        mobile_number: mobile,
        email_id: email,
        gender: gender,
        dob: dob,
        age: isNaN(age) ? null : age,
        experience: exp,
        state: state,
        possibility: possibility,
        option_1: option1,
        option_2: option2,
        allocated_district: district,
        agreement_status: 'PENDING'
    };
}

function cleanString(str) {
    return str ? str.trim() : null;
}

function parseDate(dateStr) {
    if (!dateStr) return null;
    // Handle formats: DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD
    // Assuming CSV might have DD-MM-YYYY or DD/MM/YYYY commonly in India
    let date;
    const parts = dateStr.match(/(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (parts) {
        // DD-MM-YYYY
        date = new Date(`${parts[3]}-${parts[2]}-${parts[1]}`);
    } else {
        // Try standard
        date = new Date(dateStr);
    }
    
    if (isNaN(date.getTime())) return null;
    return date.toISOString().split('T')[0]; // YYYY-MM-DD
}

async function processBatch(batch) {
    // Using upsert to handle potential re-runs (idempotency)
    const { error } = await supabase
        .from('volunteers')
        .upsert(batch, { onConflict: 'volunteer_id' }); // Or mobile_number/email_id? 
        // User said "Sl. No" is PK. So volunteer_id.
        // But also Email/Mobile are unique.
        // If Sl. No changes but Email is same, it will fail on unique constraint of Email.
        // So we should handle that.
    
    if (error) {
        // Fallback: Try one by one to isolate error
        console.error("Batch failed, retrying individually...", error.message);
        for (const item of batch) {
            const { error: singleError } = await supabase
                .from('volunteers')
                .upsert(item);
            if (singleError) {
                await logError(item, singleError.message);
            }
        }
    }
}

async function logError(record, message) {
    try {
        await supabase
            .from('import_logs')
            .insert({
                record_data: record,
                error_message: message
            });
    } catch (e) {
        console.error("Failed to log error:", e.message);
    }
}

importVolunteers();
