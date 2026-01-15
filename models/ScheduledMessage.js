const mongoose = require('mongoose');

/**
 * Scheduled Message Schema
 * Stores messages to be inserted at specific times
 */
const scheduledMessageSchema = new mongoose.Schema({
    message: {
        type: String,
        required: [true, 'Message is required'],
        trim: true
    },
    scheduledDate: {
        type: Date,
        required: [true, 'Scheduled date is required'],
        index: true
    },
    status: {
        type: String,
        enum: ['pending', 'completed', 'failed'],
        default: 'pending'
    },
    executedAt: {
        type: Date
    },
    error: {
        type: String
    }
}, {
    timestamps: true,
    collection: 'scheduled_messages'
});

// Index for efficient scheduling queries
scheduledMessageSchema.index({ scheduledDate: 1, status: 1 });

module.exports = mongoose.model('ScheduledMessage', scheduledMessageSchema);
