
const mongoose = require('mongoose');
const { Schema } = mongoose;

const PurchasedItemSchema = new Schema({
    id: { type: String, required: true },
    name: { type: String, required: true },
    code: { type: String },
    size: { type: String, required: true },
    quantity: { type: Number, required: true },
    value: { type: Number, required: true },
}, { _id: false });

const PurchaseSchema = new Schema({
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: Number, required: true },
    supplier: { type: String },
    items: [PurchasedItemSchema],
}, { timestamps: true });

module.exports = mongoose.model('Purchase', PurchaseSchema);
