import { z } from 'zod';

export function validate(schema) {
  return (req, res, next) => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (!(error instanceof z.ZodError)) {
        return next(error);
      }

      const errors = error.issues.map((err) => ({
        path: err.path.join('.'),
        message: err.message,
      }));
      return res.status(400).json({ error: 'Validation failed', code: 'VALIDATION_ERROR', errors });
    }
  };
}

export const schemas = {
  login: z.object({
    body: z.object({
      email: z.string().email('Invalid email address'),
      password: z.string().min(6, 'Password must be at least 6 characters'),
    }),
  }),

  category: z.object({
    body: z.object({
      name: z.string().min(1, 'Category name is required'),
      slug: z.string().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
      description: z.string().optional(),
      icon: z.string().optional(),
      color: z.string().optional(),
      sort_order: z.number().int().nonnegative().optional(),
      is_active: z.boolean().optional(),
    }),
  }),

  product: z.object({
    body: z.object({
      name: z.string().min(1, 'Product name is required'),
      slug: z.string().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
      category_id: z.number().int().positive('Valid category is required'),
      short_description: z.string().optional(),
      full_description: z.string().optional(),
      features: z.array(z.string()).optional(),
      specifications: z.array(z.any()).optional(),
      instructions: z.array(z.string()).optional(),
      precautions: z.array(z.string()).optional(),
      source_page: z.number().int().nonnegative().optional(),
      main_image: z.string().optional(),
      featured: z.boolean().optional(),
      sort_order: z.number().int().nonnegative().optional(),
      status: z.enum(['draft', 'published', 'archived']).optional(),
      seo_title: z.string().optional(),
      seo_description: z.string().optional(),
    }),
  }),

  certificate: z.object({
    body: z.object({
      name: z.string().min(1, 'Certificate name is required'),
      subtitle: z.string().nullish(),
      issuing_organization: z.string().min(1, 'Issuing organization is required'),
      certificate_number: z.string().min(1, 'Certificate number is required'),
      registration_date: z.string().nullish(),
      first_surveillance_date: z.string().nullish(),
      second_surveillance_date: z.string().nullish(),
      expiry_date: z.string().nullish(),
      scope: z.string().nullish(),
      scope_label: z.string().nullish(),
      display_status: z.boolean().optional(),
      verification_notes: z.string().nullish(),
      verified: z.boolean().optional(),
      certificate_pdf: z.string().nullish(),
      preview_image: z.string().nullish(),
    }),
  }),

  enquiry: z.object({
    body: z.object({
      customer_name: z.string().min(1, 'Customer name is required'),
      company_name: z.string().optional(),
      email: z.string().email('Invalid email address'),
      phone: z.string().min(1, 'Phone number is required'),
      interested_product: z.string().optional(),
      message: z.string().min(1, 'Message is required'),
      source: z.string().optional().default('website'),
    }),
  }),

  enquiryReply: z.object({
    body: z.object({
      subject: z.string().min(1, 'Subject is required'),
      body: z.string().min(1, 'Reply body is required'),
    }),
  }),

  settings: z.object({
    body: z.object({
      setting_key: z.string().min(1, 'Setting key is required'),
      setting_value: z.string().optional(),
      setting_type: z.string().optional().default('text'),
      group_name: z.string().optional().default('general'),
      description: z.string().optional(),
    }),
  }),
};

export default { validate, schemas };
