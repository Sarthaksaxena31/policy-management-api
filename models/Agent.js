const mongoose = require('mongoose');

/**
 * Agent Schema
 * Stores insurance agent information
 */
const agentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Agent name is required'],
        trim: true,
        index: true
    }
}, {
    timestamps: true,
    collection: 'agents'
});

// Index for faster lookups
agentSchema.index({ name: 1 });

module.exports = mongoose.model('Agent', agentSchema);
