const mongoose = require('mongoose');

const CATEGORIES = ['Electronics', 'Books & Stationery', 'ID & Cards', 'Clothing', 'Accessories', 'Keys', 'Bags', 'Sports', 'Other'];
const STATUSES = ['open', 'claimed', 'closed'];

const itemSchema = new mongoose.Schema(
  {
    type: { type: String, enum: { values: ['lost', 'found'], message: 'Type must be lost or found' }, required: [true, 'Type is required'] },
    title: { type: String, required: [true, 'Item name is required'], trim: true, minlength: [3, 'Item name is too short'], maxlength: 80 },
    category: { type: String, enum: { values: CATEGORIES, message: 'Invalid category' }, required: [true, 'Category is required'] },
    description: { type: String, required: [true, 'Description is required'], trim: true, minlength: [10, 'Description must be at least 10 characters'], maxlength: 1000 },
    location: { type: String, required: [true, 'Location is required'], trim: true, maxlength: 100 },
    date: { type: Date, required: [true, 'Date is required'] },
    image: { type: String, default: '' },
    status: { type: String, enum: STATUSES, default: 'open' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

const Item = mongoose.model('Item', itemSchema);
Item.CATEGORIES = CATEGORIES;
Item.STATUSES = STATUSES;
module.exports = Item;
