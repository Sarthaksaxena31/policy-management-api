const ScheduledMessage = require('../models/ScheduledMessage');
const schedule = require('node-schedule');

/**
 * Message Controller
 * Handles scheduled message operations
 */

// Store active jobs in memory
const activeJobs = new Map();

/**
 * @desc    Schedule a message to be inserted at specific time
 * @route   POST /api/messages/schedule
 * @access  Public
 */
exports.scheduleMessage = async (req, res) => {
    try {
        const { message, day, time } = req.body;

        // Validation
        if (!message || !day || !time) {
            return res.status(400).json({
                success: false,
                message: 'Please provide message, day, and time'
            });
        }

        // Parse the date and time
        // Expected format: day = "2026-01-15", time = "14:30" (HH:mm)
        const scheduledDateTime = new Date(`${day}T${time}:00`);

        // Check if date is in the future
        if (scheduledDateTime <= new Date()) {
            return res.status(400).json({
                success: false,
                message: 'Scheduled time must be in the future'
            });
        }

        // Create scheduled message document
        const scheduledMessage = await ScheduledMessage.create({
            message,
            scheduledDate: scheduledDateTime,
            status: 'pending'
        });

        // Schedule the job
        const job = schedule.scheduleJob(scheduledDateTime, async function () {
            try {
                console.log(`⏰ Executing scheduled message: ${scheduledMessage._id}`);

                // Update the message status to completed
                await ScheduledMessage.findByIdAndUpdate(scheduledMessage._id, {
                    status: 'completed',
                    executedAt: new Date()
                });

                console.log(`✅ Message inserted: "${message}"`);

                // Remove from active jobs
                activeJobs.delete(scheduledMessage._id.toString());
            } catch (error) {
                console.error('❌ Error executing scheduled job:', error);

                // Update status to failed
                await ScheduledMessage.findByIdAndUpdate(scheduledMessage._id, {
                    status: 'failed',
                    error: error.message,
                    executedAt: new Date()
                });
            }
        });

        // Store job reference
        activeJobs.set(scheduledMessage._id.toString(), job);

        res.status(201).json({
            success: true,
            message: 'Message scheduled successfully',
            data: {
                id: scheduledMessage._id,
                message: scheduledMessage.message,
                scheduledFor: scheduledMessage.scheduledDate,
                status: scheduledMessage.status
            }
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * @desc    Get all scheduled messages
 * @route   GET /api/messages/scheduled
 * @access  Public
 */
exports.getScheduledMessages = async (req, res) => {
    try {
        const messages = await ScheduledMessage.find().sort({ scheduledDate: 1 });

        res.status(200).json({
            success: true,
            count: messages.length,
            data: messages
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * @desc    Cancel a scheduled message
 * @route   DELETE /api/messages/scheduled/:id
 * @access  Public
 */
exports.cancelScheduledMessage = async (req, res) => {
    try {
        const { id } = req.params;

        // Find the message
        const message = await ScheduledMessage.findById(id);

        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Scheduled message not found'
            });
        }

        if (message.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: 'Cannot cancel a message that is already completed or failed'
            });
        }

        // Cancel the scheduled job
        const job = activeJobs.get(id);
        if (job) {
            job.cancel();
            activeJobs.delete(id);
        }

        // Delete the message
        await ScheduledMessage.findByIdAndDelete(id);

        res.status(200).json({
            success: true,
            message: 'Scheduled message cancelled successfully'
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

/**
 * Initialize scheduled jobs on server startup
 * This restores any pending scheduled messages from the database
 */
exports.initializeScheduledJobs = async () => {
    try {
        const pendingMessages = await ScheduledMessage.find({
            status: 'pending',
            scheduledDate: { $gt: new Date() }
        });

        console.log(`📅 Initializing ${pendingMessages.length} pending scheduled messages...`);

        for (const message of pendingMessages) {
            const job = schedule.scheduleJob(message.scheduledDate, async function () {
                try {
                    console.log(`⏰ Executing scheduled message: ${message._id}`);

                    await ScheduledMessage.findByIdAndUpdate(message._id, {
                        status: 'completed',
                        executedAt: new Date()
                    });

                    console.log(`✅ Message inserted: "${message.message}"`);
                    activeJobs.delete(message._id.toString());
                } catch (error) {
                    console.error('❌ Error executing scheduled job:', error);

                    await ScheduledMessage.findByIdAndUpdate(message._id, {
                        status: 'failed',
                        error: error.message,
                        executedAt: new Date()
                    });
                }
            });

            activeJobs.set(message._id.toString(), job);
            console.log(`   ✓ Scheduled: ${message.message} at ${message.scheduledDate}`);
        }

    } catch (error) {
        console.error('❌ Error initializing scheduled jobs:', error);
    }
};

module.exports = exports;
