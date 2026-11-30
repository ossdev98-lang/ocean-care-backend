import { query } from '../config/db.js';

export async function listProducts(req, res) {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      category,
      status,
      featured,
    } = req.query;

    let sql = `
      SELECT p.*, c.name AS category_name, c.slug AS category_slug
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE 1=1
    `;
    const params = [];
    let paramIndex = 1;

    if (search) {
      sql += ` AND (p.name ILIKE $${paramIndex} OR p.short_description ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (category) {
      sql += ` AND c.slug = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    if (status) {
      sql += ` AND p.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (featured !== undefined) {
      sql += ` AND p.featured = $${paramIndex}`;
      params.push(featured === 'true');
      paramIndex++;
    }

    sql += ` ORDER BY p.sort_order ASC, p.created_at DESC`;

    const countResult = await query(
      `SELECT COUNT(*) FROM (${sql}) AS sub`,
      params
    );
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    sql += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit, 10), offset);

    const result = await query(sql, params);

    res.json({
      products: result.rows,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        total,
        totalPages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    console.error('List products error:', error);
    res.status(500).json({ error: 'Failed to load products', code: 'LIST_PRODUCTS_ERROR' });
  }
}

export async function getProduct(req, res) {
  try {
    const { id } = req.params;
    const result = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found', code: 'PRODUCT_NOT_FOUND' });
    }

    const imagesResult = await query(
      'SELECT * FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC, id ASC',
      [id]
    );

    res.json({
      product: { ...result.rows[0], images: imagesResult.rows },
    });
  } catch (error) {
    console.error('Get product error:', error);
    res.status(500).json({ error: 'Failed to load product', code: 'GET_PRODUCT_ERROR' });
  }
}

export async function getProductBySlug(req, res) {
  try {
    const { slug } = req.params;
    const result = await query(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p
       LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.slug = $1 AND p.status = 'published'`,
      [slug]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found', code: 'PRODUCT_NOT_FOUND' });
    }

    const imagesResult = await query(
      'SELECT * FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC, id ASC',
      [result.rows[0].id]
    );

    res.json({
      product: { ...result.rows[0], images: imagesResult.rows },
    });
  } catch (error) {
    console.error('Get product by slug error:', error);
    res.status(500).json({ error: 'Failed to load product', code: 'GET_PRODUCT_ERROR' });
  }
}

export async function createProduct(req, res) {
  try {
    const {
      name, slug, category_id, short_description, full_description,
      features, specifications, instructions, precautions,
      source_page, main_image, featured, sort_order, status,
      seo_title, seo_description,
    } = req.body;

    const existing = await query('SELECT id FROM products WHERE slug = $1', [slug]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Slug already exists', code: 'DUPLICATE_SLUG' });
    }

    const result = await query(
      `INSERT INTO products (
        name, slug, category_id, short_description, full_description,
        features, specifications, instructions, precautions,
        source_page, main_image, featured, sort_order, status,
        seo_title, seo_description
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
      RETURNING *`,
      [
        name, slug, category_id, short_description, full_description,
        JSON.stringify(features || []), JSON.stringify(specifications || []),
        JSON.stringify(instructions || []), JSON.stringify(precautions || []),
        source_page || null, main_image || null,
        featured === true, sort_order || 0, status || 'draft',
        seo_title || null, seo_description || null,
      ]
    );

    res.status(201).json({ product: result.rows[0] });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Failed to create product', code: 'CREATE_PRODUCT_ERROR' });
  }
}

export async function updateProduct(req, res) {
  try {
    const { id } = req.params;
    const {
      name, slug, category_id, short_description, full_description,
      features, specifications, instructions, precautions,
      source_page, main_image, featured, sort_order, status,
      seo_title, seo_description,
    } = req.body;

    const existing = await query('SELECT id FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found', code: 'PRODUCT_NOT_FOUND' });
    }

    if (slug) {
      const slugCheck = await query('SELECT id FROM products WHERE slug = $1 AND id != $2', [slug, id]);
      if (slugCheck.rows.length > 0) {
        return res.status(409).json({ error: 'Slug already exists', code: 'DUPLICATE_SLUG' });
      }
    }

    const result = await query(
      `UPDATE products
       SET name = COALESCE($1, name),
           slug = COALESCE($2, slug),
           category_id = COALESCE($3, category_id),
           short_description = COALESCE($4, short_description),
           full_description = COALESCE($5, full_description),
           features = COALESCE($6, features),
           specifications = COALESCE($7, specifications),
           instructions = COALESCE($8, instructions),
           precautions = COALESCE($9, precautions),
           source_page = COALESCE($10, source_page),
           main_image = COALESCE($11, main_image),
           featured = COALESCE($12, featured),
           sort_order = COALESCE($13, sort_order),
           status = COALESCE($14, status),
           seo_title = COALESCE($15, seo_title),
           seo_description = COALESCE($16, seo_description),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $17
       RETURNING *`,
      [
        name, slug, category_id, short_description, full_description,
        features !== undefined ? JSON.stringify(features) : undefined,
        specifications !== undefined ? JSON.stringify(specifications) : undefined,
        instructions !== undefined ? JSON.stringify(instructions) : undefined,
        precautions !== undefined ? JSON.stringify(precautions) : undefined,
        source_page, main_image,
        featured, sort_order, status,
        seo_title, seo_description,
        id,
      ]
    );

    res.json({ product: result.rows[0] });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Failed to update product', code: 'UPDATE_PRODUCT_ERROR' });
  }
}

export async function deleteProduct(req, res) {
  try {
    const { id } = req.params;

    const existing = await query('SELECT id FROM products WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found', code: 'PRODUCT_NOT_FOUND' });
    }

    await query('UPDATE products SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', ['archived', id]);
    res.json({ message: 'Product archived successfully' });
  } catch (error) {
    console.error('Delete product error:', error);
    res.status(500).json({ error: 'Failed to delete product', code: 'DELETE_PRODUCT_ERROR' });
  }
}

export default { listProducts, getProduct, getProductBySlug, createProduct, updateProduct, deleteProduct };
