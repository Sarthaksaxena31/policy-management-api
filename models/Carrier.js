const mongoose = require('mongoose');

const carrierSchema = new mongoose.Schema({
    companyName: {
        type: String,
        required: [true, 'Company name is required'],
        trim: true,
        index: true
    }
}, {
    timestamps: true,
    collection: 'carriers'
});

// Index for faster lookups
carrierSchema.index({ companyName: 1 });

module.exports = mongoose.model('Carrier', carrierSchema);
