const mongoose = require('mongoose');

/**
 * LOB (Line of Business) Schema
 * Stores policy category information
 */
const lobSchema = new mongoose.Schema({
    categoryName: {
        type: String,
        required: [true, 'Category name is required'],
        trim: true,
        index: true
    }
}, {
    timestamps: true,
    collection: 'lobs'
});

// Index for faster lookups
lobSchema.index({ categoryName: 1 });

module.exports = mongoose.model('LOB', lobSchema);
