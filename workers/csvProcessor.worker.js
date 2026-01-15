const { parentPort, workerData } = require('worker_threads');
const mongoose = require('mongoose');
const fs = require('fs');
const csvParser = require('csv-parser');
const XLSX = require('xlsx');

/**
 * Worker Thread for Processing CSV/XLSX Files
 * This runs in a separate thread to avoid blocking the main event loop
 */

// Import models (will connect to same DB)
const Agent = require('../models/Agent');
const User = require('../models/User');
const Account = require('../models/Account');
const LOB = require('../models/LOB');
const Carrier = require('../models/Carrier');
const Policy = require('../models/Policy');

/**
 * Helper function to get or create a document
 * Prevents duplicate entries
 */
async function getOrCreate(Model, query, data) {
    try {
        let doc = await Model.findOne(query);
        if (!doc) {
            doc = await Model.create(data);
        }
        return doc._id;
    } catch (error) {
        throw new Error(`Error in getOrCreate for ${Model.modelName}: ${error.message}`);
    }
}

/**
 * Process a single row of data
 */
async function processRow(row, rowIndex = 0) {
    try {
        // 1. Get or Create Agent
        // Handle multiple possible column names and provide default value if empty
        const agentName = row.agent_name || row.agentName || row['Agent Name'] || row.agent || 'Unknown Agent';
        const agentId = await getOrCreate(
            Agent,
            { name: agentName },
            { name: agentName }
        );

        // 2. Get or Create Account
        const accountName = row.account_name || row.accountName || row['Account Name'] || row.account || 'Unknown Account';
        const accountId = await getOrCreate(
            Account,
            { accountName: accountName },
            { accountName: accountName }
        );

        // 3. Get or Create LOB (Category)
        const categoryName = row.category_name || row.categoryName || row['Category Name'] || row.lob || row.LOB || 'Unknown Category';
        const categoryId = await getOrCreate(
            LOB,
            { categoryName: categoryName },
            { categoryName: categoryName }
        );

        // 4. Get or Create Carrier
        const companyName = row.company_name || row.companyName || row['Company Name'] || row.carrier || row.Carrier || 'Unknown Carrier';
        const carrierId = await getOrCreate(
            Carrier,
            { companyName: companyName },
            { companyName: companyName }
        );

        // 5. Get or Create User
        const userEmail = row.email || row.userEmail || row['Email'] || row.EMAIL || `unknown_${rowIndex}@example.com`;
        const firstName = row.first_name || row.firstName || row['First Name'] || row.firstname || 'Unknown';
        const userId = await getOrCreate(
            User,
            { email: userEmail },
            {
                firstName: firstName,
                dob: row.dob || row.dateOfBirth || row['DOB'] || row.DOB ? new Date(row.dob || row.dateOfBirth || row['DOB'] || row.DOB) : new Date('1990-01-01'),
                address: row.address || row['Address'] || row.ADDRESS || 'Unknown',
                phoneNumber: row.phone_number || row.phoneNumber || row['Phone Number'] || row.phone || '0000000000',
                state: row.state || row['State'] || row.STATE || 'Unknown',
                zipCode: row.zip_code || row.zipCode || row['Zip Code'] || row.zip || '000000',
                email: userEmail,
                gender: row.gender || row['Gender'] || row.GENDER || 'Other',
                userType: row.user_type || row.userType || row['User Type'] || row.usertype || 'Customer'
            }
        );

        // 6. Create Policy (always create new policy, as policy numbers are unique)
        const policyNumber = row.policy_number || row.policyNumber || row['Policy Number'] || row.policy || `POL-${Date.now()}-${rowIndex}`;
        const policyStartDate = row.policy_start_date || row.policyStartDate || row['Policy Start Date'] || row.start_date;
        const policyEndDate = row.policy_end_date || row.policyEndDate || row['Policy End Date'] || row.end_date;

        // Check if policy already exists
        const existingPolicy = await Policy.findOne({ policyNumber });
        if (!existingPolicy) {
            await Policy.create({
                policyNumber,
                policyStartDate: policyStartDate ? new Date(policyStartDate) : new Date(),
                policyEndDate: policyEndDate ? new Date(policyEndDate) : new Date(new Date().setFullYear(new Date().getFullYear() + 1)),
                userId,
                agentId,
                accountId,
                categoryId,
                carrierId
            });
        }

        return { success: true };
    } catch (error) {
        return { success: false, error: error.message, row };
    }
}

/**
 * Main worker function
 */
async function processFile() {
    const { filePath, mongoUri, fileType } = workerData;

    try {
        // Connect to MongoDB in worker thread
        await mongoose.connect(mongoUri, {
            serverSelectionTimeoutMS: 5000
        });

        console.log('✅ Worker: Connected to MongoDB');

        const results = {
            total: 0,
            success: 0,
            failed: 0,
            errors: []
        };

        if (fileType === 'csv') {
            // Process CSV file
            const rows = [];

            await new Promise((resolve, reject) => {
                fs.createReadStream(filePath)
                    .pipe(csvParser())
                    .on('data', (row) => rows.push(row))
                    .on('end', resolve)
                    .on('error', reject);
            });

            results.total = rows.length;

            // Log first row to help debug column names
            if (rows.length > 0) {
                console.log('📋 First CSV row columns:', Object.keys(rows[0]));
                console.log('📋 First row sample data:', JSON.stringify(rows[0], null, 2));
            }

            // Process each row
            for (let i = 0; i < rows.length; i++) {
                const result = await processRow(rows[i], i);
                if (result.success) {
                    results.success++;
                } else {
                    results.failed++;
                    results.errors.push(result.error);
                }

                // Send progress update
                parentPort.postMessage({
                    type: 'progress',
                    processed: results.success + results.failed,
                    total: results.total
                });
            }

        } else if (fileType === 'xlsx') {
            // Process XLSX file
            const workbook = XLSX.readFile(filePath);
            const sheetName = workbook.SheetNames[0];
            const rows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);

            results.total = rows.length;

            // Log first row to help debug column names
            if (rows.length > 0) {
                console.log('📋 First XLSX row columns:', Object.keys(rows[0]));
                console.log('📋 First row sample data:', JSON.stringify(rows[0], null, 2));
            }

            // Process each row
            for (let i = 0; i < rows.length; i++) {
                const result = await processRow(rows[i], i);
                if (result.success) {
                    results.success++;
                } else {
                    results.failed++;
                    results.errors.push(result.error);
                }

                // Send progress update
                parentPort.postMessage({
                    type: 'progress',
                    processed: results.success + results.failed,
                    total: results.total
                });
            }
        }

        // Cleanup: Delete uploaded file
        fs.unlinkSync(filePath);

        // Close MongoDB connection
        await mongoose.connection.close();

        // Send final result
        parentPort.postMessage({
            type: 'complete',
            results
        });

    } catch (error) {
        parentPort.postMessage({
            type: 'error',
            error: error.message
        });
    }
}

// Start processing
processFile();
