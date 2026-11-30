const express = require('express');
const Claim = require('../models/Claim');
const Item = require('../models/Item');
const { protect } = require('../middleware/auth');

const router = express.Router();
router.use(protect);

// POST /api/claims  { itemId, message }  - submit a claim
router.post('/', async (req, res, next) => {
  try {
    const { itemId, message } = req.body;
    if (!itemId) return res.status(400).json({ message: 'itemId is required' });
    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    if (item.status !== 'open') return res.status(400).json({ message: 'This item is no longer open for claims' });
    if (item.owner.equals(req.user._id)) return res.status(400).json({ message: 'You cannot claim your own listing' });

    const claim = await Claim.create({ item: item._id, claimant: req.user._id, message });
    res.status(201).json({ claim });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'You have already submitted a claim for this item' });
    next(err);
  }
});

// GET /api/claims/mine - claims I submitted
router.get('/mine', async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimant: req.user._id }).sort({ createdAt: -1 }).populate('item', 'title type status image');
    res.json({ claims });
  } catch (err) { next(err); }
});

// GET /api/claims/received - claims made on items I posted
router.get('/received', async (req, res, next) => {
  try {
    const myItems = await Item.find({ owner: req.user._id }).select('_id');
    const claims = await Claim.find({ item: { $in: myItems.map((i) => i._id) } })
      .sort({ createdAt: -1 })
      .populate('item', 'title type status')
      .populate('claimant', 'name email');
    res.json({ claims });
  } catch (err) { next(err); }
});

// PATCH /api/claims/:id/status  { status: 'approved' | 'rejected' }  - item owner or admin
router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ message: 'Status must be approved or rejected' });

    const claim = await Claim.findById(req.params.id).populate('item');
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    if (!claim.item.owner.equals(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'Only the item owner or an admin can review this claim' });
    if (claim.status !== 'pending') return res.status(400).json({ message: `Claim is already ${claim.status}` });

    claim.status = status;
    await claim.save();

    if (status === 'approved') {
      claim.item.status = 'claimed';
      await claim.item.save();
      // other pending claims on this item are automatically rejected
      await Claim.updateMany({ item: claim.item._id, _id: { $ne: claim._id }, status: 'pending' }, { status: 'rejected' });
    }
    res.json({ claim });
  } catch (err) { next(err); }
});

// DELETE /api/claims/:id - claimant withdraws a pending claim
router.delete('/:id', async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found' });
    if (!claim.claimant.equals(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'Not allowed' });
    if (claim.status !== 'pending' && req.user.role !== 'admin') return res.status(400).json({ message: 'Only pending claims can be withdrawn' });
    await claim.deleteOne();
    res.json({ message: 'Claim withdrawn' });
  } catch (err) { next(err); }
});

module.exports = router;
