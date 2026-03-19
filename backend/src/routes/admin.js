const express = require('express');
const jwt = require('jsonwebtoken');
const AdminUser = require('../models/AdminUser');
const { requireEnv } = require('../config/env');
const { requireAdmin } = require('../middleware/auth');
const Property = require('../models/Property');
const { imagesMulterMiddleware, cloudinaryUploadImages } = require('../middleware/uploadImages');
const { validateOrThrow } = require('../validation/validate');
const {
  adminLoginSchema,
  createPropertySchema,
  updatePropertySchema,
  markSoldSchema,
} = require('../validation/propertySchemas');

const router = express.Router();

function safeJsonParse(value) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') return value;

  const trimmed = value.trim();
  if (!trimmed) return undefined;

  const looksLikeJson =
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'));
  if (!looksLikeJson) return undefined;

  try {
    return JSON.parse(trimmed);
  } catch (_e) {
    return undefined;
  }
}

function parseStringArray(value) {
  if (value === undefined || value === null || value === '') return [];
  if (Array.isArray(value)) return value.map(String).map((s) => s.trim()).filter(Boolean);
  return String(value)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function optionalNumber(raw) {
  if (raw === undefined || raw === null) return undefined;
  const s = String(raw).trim();
  if (!s) return undefined;
  const n = Number(s);
  if (Number.isNaN(n)) return undefined;
  return n;
}

// Admin login (public to allow obtaining JWT)
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    const validated = validateOrThrow(adminLoginSchema, { email, password });
    const normalizedEmail = validated.email.toLowerCase();
    const JWT_SECRET = requireEnv('JWT_SECRET');

    const admin = await AdminUser.findOne({ email: normalizedEmail }).exec();
    if (!admin) {
      return res.status(401).json({ error: { message: 'Invalid credentials' } });
    }

    const ok = await admin.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ error: { message: 'Invalid credentials' } });
    }

    const token = jwt.sign(
      {
        adminId: admin._id.toString(),
        role: admin.role,
      },
      JWT_SECRET,
      { expiresIn: '7d' },
    );

    return res.json({
      token,
      admin: {
        id: admin._id.toString(),
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ error: { message: err.message || 'Failed to login', details: err.details } });
  }
});

router.use(requireAdmin);

// Create new property (always created as `buy` listing)
router.post(
  '/properties',
  imagesMulterMiddleware({ fieldName: 'images', maxCount: 20 }),
  cloudinaryUploadImages,
  async (req, res) => {
    try {
      const body = req.body || {};

      const title = String(body.title || '').trim();

      const location =
        safeJsonParse(body.location) || {
          address: String(body.address || ''),
          city: String(body.city || ''),
          state: String(body.state || ''),
          pincode: String(body.pincode || ''),
          landmarks: parseStringArray(body.landmarks),
        };

      const contact =
        safeJsonParse(body.contact) || {
          phone: String(body.phone || body.contactPhone || ''),
          email: String(body.email || body.contactEmail || ''),
          whatsappUrl: String(body.whatsappUrl || body.contactWhatsAppUrl || ''),
          name: String(body.name || body.contactName || ''),
        };

      const listingDetails =
        safeJsonParse(body.listingDetails) || {
          price: optionalNumber(body.price),
          areaSqft: optionalNumber(body.areaSqft),
          bedrooms: optionalNumber(body.bedrooms),
          bathrooms: optionalNumber(body.bathrooms),
          highlights: parseStringArray(body.highlights),
        };

      // Important: creation is for "buy" listings only.
      const property = await Property.create(
        validateOrThrow(createPropertySchema, {
          status: 'buy',
          title,
          description: String(body.description || ''),
          location,
          contact,
          listingDetails,
          images: req.cloudinaryImages || [],
        }),
      );

      return res.status(201).json({ data: property });
    } catch (err) {
      const status = err.statusCode || 500;
      return res.status(status).json({ error: { message: err.message || 'Failed to create property', details: err.details } });
    }
  },
);

// Update property details (keeps status as `buy`; use mark-sold to move it to `sold`)
router.patch(
  '/properties/:id',
  imagesMulterMiddleware({ fieldName: 'images', maxCount: 20 }),
  cloudinaryUploadImages,
  async (req, res) => {
    try {
      const { id } = req.params;
      const body = req.body || {};

      if (body.status && body.status !== 'buy') {
        return res.status(400).json({ error: { message: 'Use POST /mark-sold to change status to sold' } });
      }

      const update = {};
      if (body.title !== undefined) update.title = String(body.title).trim();
      if (body.description !== undefined) update.description = String(body.description);

      const location = safeJsonParse(body.location);
      if (location !== undefined) update.location = location;

      const contact = safeJsonParse(body.contact);
      if (contact !== undefined) update.contact = contact;

      const listingDetails = safeJsonParse(body.listingDetails);
      if (listingDetails !== undefined) update.listingDetails = listingDetails;

      if (req.cloudinaryImages && req.cloudinaryImages.length) {
        // Replace images when admin re-uploads.
        update.images = req.cloudinaryImages;
      }

      const validatedUpdate = validateOrThrow(updatePropertySchema, update);

      const updated = await Property.findByIdAndUpdate(id, validatedUpdate, { new: true }).exec();
      if (!updated) return res.status(404).json({ error: { message: 'Property not found' } });

      return res.json({ data: updated });
    } catch (err) {
      const status = err.statusCode || 400;
      return res.status(status).json({ error: { message: err.message || 'Failed to update property', details: err.details } });
    }
  },
);

router.delete('/properties/:id', async (req, res) => {
  try {
    const deleted = await Property.findByIdAndDelete(req.params.id).exec();
    if (!deleted) return res.status(404).json({ error: { message: 'Property not found' } });
    return res.json({ data: { id: deleted._id.toString() } });
  } catch (err) {
    return res.status(400).json({ error: { message: err.message || 'Failed to delete property' } });
  }
});

// Mark as sold (moves it into `sold` section)
router.post('/properties/:id/mark-sold', async (req, res) => {
  try {
    const body = req.body || {};
    const { id } = req.params;

    const buyerContact =
      safeJsonParse(body.buyerContact) ||
      ({
        name: String(body.buyerName || ''),
        phone: String(body.buyerPhone || ''),
        email: String(body.buyerEmail || ''),
        whatsappUrl: String(body.buyerWhatsAppUrl || ''),
      });

    const hasAnyBuyerField = Boolean(
      buyerContact.name || buyerContact.phone || buyerContact.email || buyerContact.whatsappUrl,
    );
    if (!hasAnyBuyerField) {
      return res.status(400).json({ error: { message: 'buyerContact is required' } });
    }

    const validated = validateOrThrow(markSoldSchema, {
      buyerContact,
      soldNote: String(body.soldNote || body.note || ''),
    });

    const updated = await Property.findById(id).exec();
    if (!updated) return res.status(404).json({ error: { message: 'Property not found' } });

    updated.status = 'sold';
    updated.soldAt = new Date();
    updated.soldByAdminId = req.admin.adminId;
    updated.buyerContact = validated.buyerContact;
    updated.soldNote = validated.soldNote;

    await updated.save();

    return res.json({ data: updated });
  } catch (err) {
    const status = err.statusCode || 400;
    return res.status(status).json({ error: { message: err.message || 'Failed to mark property as sold', details: err.details } });
  }
});

module.exports = router;

