
const mongoose = require('mongoose');
const { Schema } = mongoose;

const UserSchema = new Schema({
    googleId: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    picture: { type: String },
    companyName: { type: String },
    gstNumber: { type: String },
    lastCustomInvNo: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
