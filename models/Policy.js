const mongoose = require('mongoose');

/**
 * Policy Schema
 * Main policy document with references to all related collections
 */
const policySchema = new mongoose.Schema({
    policyNumber: {
        type: String,
        required: [true, 'Policy number is required'],
        unique: true,
        trim: true,
        index: true
    },
    policyStartDate: {
        type: Date,
        required: [true, 'Policy start date is required']
    },
    policyEndDate: {
        type: Date,
        required: [true, 'Policy end date is required']
    },
    // References to other collections (Normalization)
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'User ID is required'],
        index: true
    },
    agentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Agent',
        required: [true, 'Agent ID is required']
    },
    accountId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Account',
        required: [true, 'Account ID is required']
    },
    categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'LOB',
        required: [true, 'Category ID is required']
    },
    carrierId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Carrier',
        required: [true, 'Carrier ID is required']
    }
}, {
    timestamps: true,
    collection: 'policies'
});

// Compound indexes for efficient queries
policySchema.index({ userId: 1, policyStartDate: -1 });
policySchema.index({ policyNumber: 1 });

module.exports = mongoose.model('Policy', policySchema);
