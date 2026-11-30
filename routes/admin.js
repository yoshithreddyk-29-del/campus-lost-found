const express = require('express');
const User = require('../models/User');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();
router.use(protect, adminOnly);

const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));
const countBy = (Model, field) => Model.aggregate([{ $group: { _id: '$' + field, count: { $sum: 1 } } }]);

// GET /api/admin/stats - dashboard statistics (used for the charts)
router.get('/stats', async (req, res, next) => {
  try {
    const [users, items, claims, byType, byStatus, byCategory, claimsByStatus] = await Promise.all([
      User.countDocuments(), Item.countDocuments(), Claim.countDocuments(),
      countBy(Item, 'type'), countBy(Item, 'status'), countBy(Item, 'category'), countBy(Claim, 'status'),
    ]);
    res.json({
      totals: { users, items, claims },
      itemsByType: toMap(byType),
      itemsByStatus: toMap(byStatus),
      itemsByCategory: toMap(byCategory),
      claimsByStatus: toMap(claimsByStatus),
    });
  } catch (err) { next(err); }
});

router.get('/items', async (req, res, next) => {
  try {
    const items = await Item.find().sort({ createdAt: -1 }).populate('owner', 'name email');
    res.json({ items });
  } catch (err) { next(err); }
});

router.get('/claims', async (req, res, next) => {
  try {
    const claims = await Claim.find().sort({ createdAt: -1 }).populate('item', 'title type').populate('claimant', 'name email');
    res.json({ claims });
  } catch (err) { next(err); }
});

router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) { next(err); }
});

// PATCH /api/admin/items/:id/status  { status }
router.patch('/items/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!Item.STATUSES.includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const item = await Item.findByIdAndUpdate(req.params.id, { status }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json({ item });
  } catch (err) { next(err); }
});

module.exports = router;
