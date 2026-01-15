const express = require('express');
const router = express.Router();
const {
    scheduleMessage,
    getScheduledMessages,
    cancelScheduledMessage
} = require('../controllers/messageController');

/**
 * Message Routes
 */

// @route   POST /api/messages/schedule
// @desc    Schedule a message to be inserted at specific time
// @access  Public
router.post('/schedule', scheduleMessage);

// @route   GET /api/messages/scheduled
// @desc    Get all scheduled messages
// @access  Public
router.get('/scheduled', getScheduledMessages);

// @route   DELETE /api/messages/scheduled/:id
// @desc    Cancel a scheduled message
// @access  Public
router.delete('/scheduled/:id', cancelScheduledMessage);

module.exports = router;
