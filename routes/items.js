const express = require('express');
const fs = require('fs');
const path = require('path');
const Item = require('../models/Item');
const Claim = require('../models/Claim');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function removeImage(img) {
  if (!img) return;
  fs.unlink(path.join(__dirname, '..', img), () => {});
}

const populateOwner = { path: 'owner', select: 'name email' };

// ---------- GET /api/items  (public) search + filters + sorting + pagination ----------
router.get('/', async (req, res, next) => {
  try {
    const { search, category, location, type, status = 'open', sort = 'newest' } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);

    const q = {};
    if (type) q.type = type;
    if (category) q.category = category;
    if (status !== 'all') q.status = status;
    if (location) q.location = new RegExp(escapeRegex(location), 'i');
    if (search) {
      const r = new RegExp(escapeRegex(search), 'i');
      q.$or = [{ title: r }, { description: r }, { location: r }];
    }

    // Custom feature: date sorting
    const sortMap = { newest: { date: -1, createdAt: -1 }, oldest: { date: 1, createdAt: 1 }, title: { title: 1 } };
    const sortBy = sortMap[sort] || sortMap.newest;

    const [items, total] = await Promise.all([
      Item.find(q).sort(sortBy).skip((page - 1) * limit).limit(limit).populate(populateOwner),
      Item.countDocuments(q),
    ]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (err) { next(err); }
});

// ---------- GET /api/items/meta  (public) categories list ----------
router.get('/meta', (req, res) => res.json({ categories: Item.CATEGORIES, statuses: Item.STATUSES }));

// ---------- GET /api/items/mine  (protected) ----------
router.get('/mine', protect, async (req, res, next) => {
  try {
    const items = await Item.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ items });
  } catch (err) { next(err); }
});

// ---------- GET /api/items/duplicates  (protected) CUSTOM FEATURE: duplicate-item alerts ----------
// Looks for open items of the opposite type (possible match) and the same type (possible duplicate)
// in the same category whose title shares a keyword with the one being reported.
router.get('/duplicates', protect, async (req, res, next) => {
  try {
    const { title = '', category, type } = req.query;
    const words = title.toLowerCase().split(/\W+/).filter((w) => w.length > 2).slice(0, 6);
    if (!words.length) return res.json({ matches: [] });

    const q = {
      status: 'open',
      $or: words.map((w) => ({ title: new RegExp(escapeRegex(w), 'i') })),
    };
    if (category) q.category = category;
    if (req.query.exclude) q._id = { $ne: req.query.exclude };

    const found = await Item.find(q).sort({ createdAt: -1 }).limit(5).populate(populateOwner);
    const matches = found.map((i) => ({
      _id: i._id, title: i.title, type: i.type, location: i.location, date: i.date,
      relation: i.type === type ? 'possible duplicate' : 'possible match',
    }));
    res.json({ matches });
  } catch (err) { next(err); }
});

// ---------- GET /api/items/:id  (public) ----------
router.get('/:id', async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate(populateOwner);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    res.json({ item });
  } catch (err) { next(err); }
});

// ---------- POST /api/items  (protected, multipart/form-data) ----------
router.post('/', protect, upload.single('image'), async (req, res, next) => {
  try {
    const { type, title, category, description, location, date } = req.body;
    const parsed = new Date(date);
    if (date && parsed > new Date()) {
      removeImage(req.file && '/uploads/' + req.file.filename);
      return res.status(400).json({ message: 'Date cannot be in the future' });
    }
    const item = await Item.create({
      type, title, category, description, location, date,
      image: req.file ? '/uploads/' + req.file.filename : '',
      owner: req.user._id,
    });
    res.status(201).json({ item });
  } catch (err) {
    removeImage(req.file && '/uploads/' + req.file.filename);
    next(err);
  }
});

// ---------- PUT /api/items/:id  (owner or admin) ----------
router.put('/:id', protect, upload.single('image'), async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    const isAdmin = req.user.role === 'admin';
    if (!item.owner.equals(req.user._id) && !isAdmin) return res.status(403).json({ message: 'You can only edit your own listings' });

    ['type', 'title', 'category', 'description', 'location', 'date'].forEach((f) => {
      if (req.body[f] !== undefined) item[f] = req.body[f];
    });
    if (req.body.status) {
      const allowed = isAdmin ? Item.STATUSES : ['open', 'closed'];
      if (!allowed.includes(req.body.status)) return res.status(400).json({ message: 'Invalid status' });
      item.status = req.body.status;
    }
    if (req.file) {
      removeImage(item.image);
      item.image = '/uploads/' + req.file.filename;
    }
    await item.save();
    res.json({ item });
  } catch (err) {
    removeImage(req.file && '/uploads/' + req.file.filename);
    next(err);
  }
});

// ---------- DELETE /api/items/:id  (owner or admin) ----------
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    if (!item.owner.equals(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'You can only delete your own listings' });

    removeImage(item.image);
    await Claim.deleteMany({ item: item._id });
    await item.deleteOne();
    res.json({ message: 'Item deleted' });
  } catch (err) { next(err); }
});

// ---------- GET /api/items/:id/claims  (owner or admin) claims on an item ----------
router.get('/:id/claims', protect, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    if (!item.owner.equals(req.user._id) && req.user.role !== 'admin') return res.status(403).json({ message: 'Not allowed' });
    const claims = await Claim.find({ item: item._id }).sort({ createdAt: -1 }).populate('claimant', 'name email');
    res.json({ claims });
  } catch (err) { next(err); }
});

module.exports = router;
