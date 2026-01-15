const mongoose = require('mongoose');

/**
 * Account Schema
 * Stores user account information
 */
const accountSchema = new mongoose.Schema({
    accountName: {
        type: String,
        required: [true, 'Account name is required'],
        trim: true,
        index: true
    }
}, {
    timestamps: true,
    collection: 'accounts'
});

// Index for faster lookups
accountSchema.index({ accountName: 1 });

module.exports = mongoose.model('Account', accountSchema);
