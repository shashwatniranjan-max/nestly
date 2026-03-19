const express = require('express');
const Property = require('../models/Property');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// GET /api/properties?status=buy|sold
// Defaults to `buy`
router.get('/properties', async (req, res) => {
  try {
    const status = req.query.status === 'sold' ? 'sold' : 'buy';
    const properties = await Property.find({ status })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    res.json({ data: properties });
  } catch (err) {
    res.status(500).json({ error: { message: err.message || 'Failed to load properties' } });
  }
});

router.get('/properties/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).lean().exec();
    if (!property) return res.status(404).json({ error: { message: 'Property not found' } });
    return res.json({ data: property });
  } catch (err) {
    return res.status(400).json({ error: { message: 'Invalid property id' } });
  }
});

module.exports = router;

