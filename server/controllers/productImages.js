import { query } from '../config/db.js';

export async function addProductImage(req, res) {
  try {
    const productId = req.params.id;
    const { alt_text, is_main } = req.body;
    const files = req.files || (req.file ? [req.file] : []);

    if (files.length === 0) {
      return res.status(400).json({ error: 'No image file provided', code: 'NO_FILE' });
    }

    const productResult = await query('SELECT main_image FROM products WHERE id = $1', [productId]);
    if (productResult.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found', code: 'PRODUCT_NOT_FOUND' });
    }

    const makeFirstMain = is_main === true || is_main === 'true';
    const currentMainImage = productResult.rows[0].main_image;
    const shouldSetMain = makeFirstMain || !currentMainImage;

    if (shouldSetMain) {
      await query('UPDATE product_images SET is_main = false WHERE product_id = $1', [productId]);
    }

    const orderResult = await query(
      'SELECT COALESCE(MAX(sort_order), -1) AS max_order FROM product_images WHERE product_id = $1',
      [productId]
    );
    const firstSortOrder = Number(orderResult.rows[0].max_order) + 1;
    const images = [];
    for (const [index, file] of files.entries()) {
      const imageUrl = `/uploads/products/${file.filename}`;
      const isMainImage = shouldSetMain && index === 0;
      const result = await query(
        `INSERT INTO product_images (product_id, image_url, alt_text, sort_order, is_main)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [productId, imageUrl, alt_text || file.originalname || null, firstSortOrder + index, isMainImage]
      );
      images.push(result.rows[0]);

      if (isMainImage) {
        await query('UPDATE products SET main_image = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [imageUrl, productId]);
      }
    }

    res.status(201).json({ image: images[0], images });
  } catch (error) {
    console.error('Add product image error:', error);
    res.status(500).json({ error: 'Failed to add image', code: 'ADD_IMAGE_ERROR' });
  }
}

export async function removeProductImage(req, res) {
  try {
    const { id } = req.params;

    const existing = await query('SELECT * FROM product_images WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Image not found', code: 'IMAGE_NOT_FOUND' });
    }

    await query('DELETE FROM product_images WHERE id = $1', [id]);
    if (existing.rows[0].is_main) {
      const nextMain = await query(
        'SELECT image_url FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC, id ASC LIMIT 1',
        [existing.rows[0].product_id]
      );
      const mainImage = nextMain.rows[0]?.image_url || null;
      await query('UPDATE products SET main_image = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2', [
        mainImage,
        existing.rows[0].product_id,
      ]);
      if (nextMain.rows[0]) {
        await query('UPDATE product_images SET is_main = true WHERE product_id = $1 AND image_url = $2', [
          existing.rows[0].product_id,
          mainImage,
        ]);
      }
    }
    res.json({ message: 'Image removed successfully' });
  } catch (error) {
    console.error('Remove product image error:', error);
    res.status(500).json({ error: 'Failed to remove image', code: 'REMOVE_IMAGE_ERROR' });
  }
}

export async function reorderProductImages(req, res) {
  try {
    const productId = req.params.id;
    const { image_ids } = req.body;

    if (!Array.isArray(image_ids)) {
      return res.status(400).json({ error: 'image_ids must be an array', code: 'INVALID_IMAGE_IDS' });
    }

    for (let i = 0; i < image_ids.length; i++) {
      await query(
        'UPDATE product_images SET sort_order = $1 WHERE id = $2 AND product_id = $3',
        [i, image_ids[i], productId]
      );
    }

    res.json({ message: 'Images reordered successfully' });
  } catch (error) {
    console.error('Reorder images error:', error);
    res.status(500).json({ error: 'Failed to reorder images', code: 'REORDER_IMAGES_ERROR' });
  }
}

export default { addProductImage, removeProductImage, reorderProductImages };
