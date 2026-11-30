import { query } from '../config/db.js';

export async function listCategories(req, res) {
  try {
    const { is_active } = req.query;
    let sql = `
      SELECT c.*, COUNT(p.id)::int AS product_count
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id
    `;
    const params = [];

    if (is_active !== undefined) {
      sql += ' WHERE c.is_active = $1';
      params.push(is_active === 'true');
    }

    sql += ' GROUP BY c.id ORDER BY c.sort_order ASC, c.name ASC';

    const result = await query(sql, params);
    res.json({ categories: result.rows });
  } catch (error) {
    console.error('List categories error:', error);
    res.status(500).json({ error: 'Failed to load categories', code: 'LIST_CATEGORIES_ERROR' });
  }
}

export async function getCategory(req, res) {
  try {
    const { id } = req.params;
    const result = await query('SELECT * FROM categories WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found', code: 'CATEGORY_NOT_FOUND' });
    }

    res.json({ category: result.rows[0] });
  } catch (error) {
    console.error('Get category error:', error);
    res.status(500).json({ error: 'Failed to load category', code: 'GET_CATEGORY_ERROR' });
  }
}

export async function createCategory(req, res) {
  try {
    const { name, slug, description, icon, color, sort_order, is_active } = req.body;

    const existing = await query('SELECT id FROM categories WHERE slug = $1', [slug]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: 'Slug already exists', code: 'DUPLICATE_SLUG' });
    }

    const result = await query(
      `INSERT INTO categories (name, slug, description, icon, color, sort_order, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [name, slug, description || null, icon || null, color || null, sort_order || 0, is_active !== false]
    );

    res.status(201).json({ category: result.rows[0] });
  } catch (error) {
    console.error('Create category error:', error);
    res.status(500).json({ error: 'Failed to create category', code: 'CREATE_CATEGORY_ERROR' });
  }
}

export async function updateCategory(req, res) {
  try {
    const { id } = req.params;
    const { name, slug, description, icon, color, sort_order, is_active } = req.body;

    const existing = await query('SELECT id FROM categories WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found', code: 'CATEGORY_NOT_FOUND' });
    }

    if (slug) {
      const slugCheck = await query('SELECT id FROM categories WHERE slug = $1 AND id != $2', [slug, id]);
      if (slugCheck.rows.length > 0) {
        return res.status(409).json({ error: 'Slug already exists', code: 'DUPLICATE_SLUG' });
      }
    }

    const result = await query(
      `UPDATE categories
       SET name = COALESCE($1, name),
           slug = COALESCE($2, slug),
           description = COALESCE($3, description),
           icon = COALESCE($4, icon),
           color = COALESCE($5, color),
           sort_order = COALESCE($6, sort_order),
           is_active = COALESCE($7, is_active),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING *`,
      [name, slug, description, icon, color, sort_order, is_active, id]
    );

    res.json({ category: result.rows[0] });
  } catch (error) {
    console.error('Update category error:', error);
    res.status(500).json({ error: 'Failed to update category', code: 'UPDATE_CATEGORY_ERROR' });
  }
}

export async function deleteCategory(req, res) {
  try {
    const { id } = req.params;

    const existing = await query('SELECT id FROM categories WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Category not found', code: 'CATEGORY_NOT_FOUND' });
    }

    const productCount = await query('SELECT COUNT(*) as cnt FROM products WHERE category_id = $1', [id]);
    if (parseInt(productCount.rows[0].cnt, 10) > 0) {
      return res.status(409).json({
        error: 'Cannot delete category with products',
        code: 'CATEGORY_HAS_PRODUCTS',
        productCount: parseInt(productCount.rows[0].cnt, 10),
      });
    }

    await query('DELETE FROM categories WHERE id = $1', [id]);
    res.json({ message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Delete category error:', error);
    res.status(500).json({ error: 'Failed to delete category', code: 'DELETE_CATEGORY_ERROR' });
  }
}

export default { listCategories, getCategory, createCategory, updateCategory, deleteCategory };
