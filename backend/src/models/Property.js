const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    format: { type: String },
    width: { type: Number },
    height: { type: Number },
  },
  { _id: false },
);

const locationSchema = new mongoose.Schema(
  {
    address: { type: String, default: '', trim: true },
    city: { type: String, default: '', trim: true },
    state: { type: String, default: '', trim: true },
    pincode: { type: String, default: '', trim: true },
    landmarks: { type: [String], default: [] },
  },
  { _id: false },
);

const contactSchema = new mongoose.Schema(
  {
    phone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    whatsappUrl: { type: String, default: '', trim: true },
    name: { type: String, default: '', trim: true },
  },
  { _id: false },
);

const listingDetailsSchema = new mongoose.Schema(
  {
    price: { type: Number, min: 0 },
    areaSqft: { type: Number, min: 0 },
    bedrooms: { type: Number, min: 0 },
    bathrooms: { type: Number, min: 0 },
    highlights: { type: [String], default: [] },
  },
  { _id: false },
);

const buyerContactSchema = new mongoose.Schema(
  {
    name: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    whatsappUrl: { type: String, default: '', trim: true },
  },
  { _id: false },
);

const propertySchema = new mongoose.Schema(
  {
    status: { type: String, enum: ['buy', 'sold'], default: 'buy', index: true },

    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    description: { type: String, default: '', maxlength: 2000 },

    location: { type: locationSchema, default: () => ({}) },
    contact: { type: contactSchema, default: () => ({}) },

    listingDetails: { type: listingDetailsSchema, default: () => ({}) },
    images: { type: [imageSchema], default: [] },

    soldAt: { type: Date },
    soldByAdminId: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
    buyerContact: { type: buyerContactSchema, default: () => ({}) },
    soldNote: { type: String, default: '', maxlength: 1000 },
  },
  { timestamps: true },
);

propertySchema.index({ status: 1, createdAt: -1 });

const Property = mongoose.model('Property', propertySchema);

module.exports = Property;

