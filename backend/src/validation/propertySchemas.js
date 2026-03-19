const { z } = require('zod');

const optionalString = z
  .string()
  .transform((s) => s.trim())
  .optional()
  .refine((v) => v === undefined || v.length >= 0, { message: 'Invalid string' });

const optionalEmail = z.preprocess(
  (val) => {
    if (val === '' || val === null || val === undefined) return undefined;
    return val;
  },
  z.string().email().optional(),
);

const imageMetaSchema = z
  .object({
    url: z.string().url(),
    publicId: z.string().min(1),
    format: optionalString,
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
  })
  .strict();

const locationSchema = z
  .object({
    address: optionalString,
    city: optionalString,
    state: optionalString,
    pincode: optionalString,
    landmarks: z.array(z.string().transform((s) => s.trim())).optional().default([]),
  })
  .strict()
  .superRefine((val, ctx) => {
    const hasAny =
      (val.address && val.address.trim()) ||
      (val.city && val.city.trim()) ||
      (val.state && val.state.trim()) ||
      (val.pincode && val.pincode.trim()) ||
      (val.landmarks && val.landmarks.length > 0);

    if (!hasAny) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'At least one location field is required',
        path: [],
      });
    }
  });

const contactSchema = z
  .object({
    phone: optionalString,
    email: optionalEmail,
    whatsappUrl: optionalString,
    name: optionalString,
  })
  .strict()
  .superRefine((val, ctx) => {
    const hasAny =
      (val.phone && val.phone.trim()) ||
      (val.email && val.email.trim()) ||
      (val.whatsappUrl && val.whatsappUrl.trim());

    if (!hasAny) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Provide at least phone, email, or whatsappUrl',
        path: [],
      });
    }
  });

const listingDetailsSchema = z
  .object({
    price: z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().optional()),
    areaSqft: z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().optional()),
    bedrooms: z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().optional()),
    bathrooms: z.preprocess((v) => (v === '' ? undefined : v), z.coerce.number().optional()),
    highlights: z.array(z.string().transform((s) => s.trim())).optional().default([]),
  })
  .strict()
  .partial();

const buyerContactSchema = z
  .object({
    name: optionalString,
    phone: optionalString,
    email: optionalEmail,
    whatsappUrl: optionalString,
  })
  .strict()
  .superRefine((val, ctx) => {
    const hasAny =
      (val.phone && val.phone.trim()) ||
      (val.email && val.email.trim()) ||
      (val.whatsappUrl && val.whatsappUrl.trim()) ||
      (val.name && val.name.trim());

    if (!hasAny) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'buyerContact is required',
        path: [],
      });
    }
  });

const createPropertySchema = z
  .object({
    status: z.literal('buy').default('buy'),
    title: z.string().trim().min(2).max(200),
    description: z.string().optional().default(''),
    location: locationSchema,
    contact: contactSchema,
    listingDetails: listingDetailsSchema.optional().default({}),
    images: z.array(imageMetaSchema).optional().default([]),
  })
  .strict();

const updatePropertySchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),
    description: z.string().max(2000).optional(),
    location: locationSchema.optional(),
    contact: contactSchema.optional(),
    listingDetails: listingDetailsSchema.optional(),
    images: z.array(imageMetaSchema).optional(),
  })
  .strict()
  .partial();

const adminLoginSchema = z
  .object({
    email: z.string().trim().email(),
    password: z.string().min(6),
  })
  .strict();

const markSoldSchema = z
  .object({
    buyerContact: buyerContactSchema,
    soldNote: z.string().max(1000).optional().default(''),
  })
  .strict();

module.exports = {
  adminLoginSchema,
  createPropertySchema,
  updatePropertySchema,
  markSoldSchema,
};

