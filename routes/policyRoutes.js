const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const {
    uploadPolicyData,
    searchPoliciesByUsername,
    getAggregatedPolicies
} = require('../controllers/policyController');

/**
 * Policy Routes
 */

// @route   POST /api/policies/upload
// @desc    Upload and process CSV/XLSX file
// @access  Public
router.post('/upload', upload.single('file'), uploadPolicyData);

// @route   GET /api/policies/search?username=John
// @desc    Search policies by username
// @access  Public
router.get('/search', searchPoliciesByUsername);

// @route   GET /api/policies/aggregate
// @desc    Get aggregated policies grouped by user
// @access  Public
router.get('/aggregate', getAggregatedPolicies);

module.exports = router;
