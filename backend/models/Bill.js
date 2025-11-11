
const mongoose = require('mongoose');
const { Schema } = mongoose;

const ItemSchema = new Schema({
    id: { type: String, required: true },
    code: { type: String },
    name: { type: String, required: true },
    size: { type: String, required: true },
    mrp: { type: Number, required: true },
    quantity: { type: Number, required: true },
    discountPercentage: { type: Number, required: true },
    netValue: { type: Number, required: true },
}, { _id: false });

const BillSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    customerName: { type: String, required: true },
    mobileNumber: { type: String, required: true },
    items: [ItemSchema],
    date: { type: Number, required: true },
    showroomBrand: { type: String, required: true },
    paymentMethod: { type: String, required: true },
    address: { type: String },
    gstNumber: { type: String },
    transactionType: { type: String, required: true },
    originalBillId: { type: String },
    creditApplied: { type: Number, default: 0 },
    creditGenerated: { type: Number, default: 0 },
    customInvoiceNumber: { type: String },
}, { timestamps: true });

module.exports = mongoose.model('Bill', BillSchema);
