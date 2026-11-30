import { pool } from '../config/db.js';
import { products, featuredProductIds } from '../../../ocean-care-website/src/data/products.js';
import { categories } from '../../../ocean-care-website/src/data/categories.js';

function slugify(value) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function seedCatalogue() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const categoryIds = new Map();
    for (const [index, category] of categories.entries()) {
      const result = await client.query(
        `INSERT INTO categories (name, slug, description, icon, color, sort_order, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, true)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           description = EXCLUDED.description,
           icon = EXCLUDED.icon,
           color = EXCLUDED.color,
           sort_order = EXCLUDED.sort_order,
           is_active = true,
           updated_at = CURRENT_TIMESTAMP
         RETURNING id`,
        [category.name, category.id, category.description, category.icon, category.color, index]
      );
      categoryIds.set(category.id, result.rows[0].id);
    }

    let inserted = 0;
    let updated = 0;

    for (const [index, product] of products.entries()) {
      const categoryId = categoryIds.get(product.category);
      if (!categoryId) {
        throw new Error(`Unknown category "${product.category}" for product "${product.name}"`);
      }

      const slug = slugify(product.id);
      const existing = await client.query('SELECT id FROM products WHERE slug = $1', [slug]);
      const isFeatured = featuredProductIds.includes(product.id);

      const result = await client.query(
        `INSERT INTO products (
           name, slug, category_id, short_description, full_description,
           features, specifications, instructions, precautions,
           source_page, main_image, featured, sort_order, status,
           seo_title, seo_description
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'published', $14, $15)
         ON CONFLICT (slug) DO UPDATE SET
           name = EXCLUDED.name,
           category_id = EXCLUDED.category_id,
           short_description = EXCLUDED.short_description,
           full_description = EXCLUDED.full_description,
           features = EXCLUDED.features,
           specifications = EXCLUDED.specifications,
           instructions = EXCLUDED.instructions,
           precautions = EXCLUDED.precautions,
           source_page = EXCLUDED.source_page,
           main_image = EXCLUDED.main_image,
           featured = EXCLUDED.featured,
           sort_order = EXCLUDED.sort_order,
           status = EXCLUDED.status,
           seo_title = EXCLUDED.seo_title,
           seo_description = EXCLUDED.seo_description,
           updated_at = CURRENT_TIMESTAMP
         RETURNING id`,
        [
          product.name,
          slug,
          categoryId,
          product.shortDescription,
          product.description,
          JSON.stringify(product.features || []),
          JSON.stringify(product.specifications || []),
          JSON.stringify(product.instructions || []),
          JSON.stringify(product.precautions || []),
          product.sourcePage || product.page || null,
          product.image,
          isFeatured,
          index,
          product.name,
          product.shortDescription || product.description || '',
        ]
      );

      const productId = result.rows[0].id;
      if (existing.rows.length === 0) inserted++;
      else updated++;

      const existingImage = await client.query(
        'SELECT id FROM product_images WHERE product_id = $1 AND image_url = $2',
        [productId, product.image]
      );

      let imageId;
      if (existingImage.rows.length === 0) {
        const insertedImage = await client.query(
          `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_main)
           VALUES ($1, $2, $3, 0, true)
           RETURNING id`,
          [productId, product.image, product.name]
        );
        imageId = insertedImage.rows[0].id;
      } else {
        await client.query(
          `UPDATE product_images SET alt_text = $1, sort_order = 0, is_main = true
           WHERE id = $2`,
          [product.name, existingImage.rows[0].id]
        );
        imageId = existingImage.rows[0].id;
      }

      await client.query(
        `UPDATE product_images SET is_main = false
         WHERE product_id = $1 AND id != $2`,
        [productId, imageId]
      );
    }

    await client.query('COMMIT');
    console.log(`Catalogue seeded successfully: ${inserted} inserted, ${updated} updated, ${products.length} total.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

seedCatalogue()
  .then(() => pool.end())
  .catch(async (error) => {
    console.error('Catalogue seeding failed:', error);
    await pool.end();
    process.exit(1);
  });
