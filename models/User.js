const mongoose = require('mongoose');

/**
 * User Schema
 * Stores user personal information
 */
const userSchema = new mongoose.Schema({
    firstName: {
        type: String,
        required: [true, 'First name is required'],
        trim: true
    },
    dob: {
        type: Date,
        required: [true, 'Date of birth is required']
    },
    address: {
        type: String,
        required: [true, 'Address is required'],
        trim: true
    },
    phoneNumber: {
        type: String,
        required: [true, 'Phone number is required'],
        trim: true,
        index: true
    },
    state: {
        type: String,
        required: [true, 'State is required'],
        trim: true
    },
    zipCode: {
        type: String,
        required: [true, 'Zip code is required'],
        trim: true
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        trim: true,
        lowercase: true,
        index: true,
        match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
    },
    gender: {
        type: String,
        enum: ['Male', 'Female', 'Other'],
        required: [true, 'Gender is required']
    },
    userType: {
        type: String,
        required: [true, 'User type is required'],
        trim: true
    }
}, {
    timestamps: true,
    collection: 'users'
});

// Compound index for name-based searches
userSchema.index({ firstName: 'text' });
userSchema.index({ email: 1 }, { unique: true });

module.exports = mongoose.model('User', userSchema);
