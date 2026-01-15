const { Worker } = require('worker_threads');
const path = require('path');
const Policy = require('../models/Policy');
const User = require('../models/User');

/**
 * Policy Controller
 * Handles all policy-related operations
 */

/**
 * @desc    Upload CSV/XLSX file and process with worker thread
 * @route   POST /api/policies/upload
 * @access  Public
 */
exports.uploadPolicyData = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Please upload a CSV or XLSX file'
            });
        }

        const filePath = req.file.path;
        const fileType = path.extname(req.file.originalname).toLowerCase().substring(1);

        console.log(`📁 File uploaded: ${req.file.originalname}`);
        console.log(`🔄 Starting worker thread to process ${fileType.toUpperCase()} file...`);

        // Create worker thread
        const worker = new Worker(path.join(__dirname, '../workers/csvProcessor.worker.js'), {
            workerData: {
                filePath,
                mongoUri: process.env.MONGODB_URI,
                fileType: fileType === 'xls' ? 'xlsx' : fileType
            }
        });

        // Send immediate response
        res.status(202).json({
            success: true,
            message: 'File upload started. Processing in background.',
            file: req.file.originalname,
            note: 'The data will be processed asynchronously. Check server logs for progress.'
        });

        // Handle worker messages
        worker.on('message', (message) => {
            if (message.type === 'progress') {
                console.log(`📊 Progress: ${message.processed}/${message.total} rows processed`);
            } else if (message.type === 'complete') {
                console.log('✅ File processing completed!');
                console.log(`   Total: ${message.results.total}`);
                console.log(`   Success: ${message.results.success}`);
                console.log(`   Failed: ${message.results.failed}`);
                if (message.results.errors.length > 0) {
                    console.log('   Errors:', message.results.errors.slice(0, 5));
                }
            } else if (message.type === 'error') {
                console.error('❌ Worker error:', message.error);
            }
        });

        worker.on('error', (error) => {
            console.error('❌ Worker thread error:', error);
        });

        worker.on('exit', (code) => {
            if (code !== 0) {
                console.error(`❌ Worker stopped with exit code ${code}`);
            }
        });

    } catch (error) {
        console.error('❌ Upload error:', error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * @desc    Search policies by username
 * @route   GET /api/policies/search?username=John
 * @access  Public
 */
exports.searchPoliciesByUsername = async (req, res) => {
    try {
        const { username } = req.query;

        if (!username) {
            return res.status(400).json({
                success: false,
                message: 'Please provide username parameter'
            });
        }

        // Search users by first name (text search)
        const users = await User.find({
            $text: { $search: username }
        }).select('_id firstName email');

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No users found with that name'
            });
        }

        // Get user IDs
        const userIds = users.map(u => u._id);

        // Find policies for these users with populated data
        const policies = await Policy.find({
            userId: { $in: userIds }
        })
            .populate('userId', 'firstName email phoneNumber')
            .populate('agentId', 'name')
            .populate('accountId', 'accountName')
            .populate('categoryId', 'categoryName')
            .populate('carrierId', 'companyName')
            .sort({ policyStartDate: -1 });

        res.status(200).json({
            success: true,
            count: policies.length,
            data: policies
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * @desc    Get aggregated policies by each user
 * @route   GET /api/policies/aggregate
 * @access  Public
 */
exports.getAggregatedPolicies = async (req, res) => {
    try {
        const aggregatedData = await Policy.aggregate([
            // Group by user
            {
                $group: {
                    _id: '$userId',
                    totalPolicies: { $sum: 1 },
                    policies: { $push: '$$ROOT' },
                    earliestPolicy: { $min: '$policyStartDate' },
                    latestPolicy: { $max: '$policyEndDate' }
                }
            },
            // Lookup user details
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'userDetails'
                }
            },
            // Unwind user details
            {
                $unwind: '$userDetails'
            },
            // Lookup and count by category
            {
                $lookup: {
                    from: 'lobs',
                    localField: 'policies.categoryId',
                    foreignField: '_id',
                    as: 'categoryDetails'
                }
            },
            // Project final structure
            {
                $project: {
                    _id: 0,
                    userId: '$_id',
                    userName: '$userDetails.firstName',
                    email: '$userDetails.email',
                    phone: '$userDetails.phoneNumber',
                    totalPolicies: 1,
                    earliestPolicyDate: '$earliestPolicy',
                    latestPolicyDate: '$latestPolicy',
                    policies: {
                        $map: {
                            input: '$policies',
                            as: 'policy',
                            in: {
                                policyNumber: '$$policy.policyNumber',
                                startDate: '$$policy.policyStartDate',
                                endDate: '$$policy.policyEndDate'
                            }
                        }
                    }
                }
            },
            // Sort by total policies
            {
                $sort: { totalPolicies: -1 }
            }
        ]);

        res.status(200).json({
            success: true,
            count: aggregatedData.length,
            data: aggregatedData
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
