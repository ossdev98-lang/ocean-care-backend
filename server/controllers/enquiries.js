import { query } from '../config/db.js';
import { sendEmail, isSmtpConfigured } from '../services/email.js';

export async function submitEnquiry(req, res) {
  try {
    const { customer_name, company_name, email, phone, interested_product, message, source } = req.body;

    const result = await query(
      `INSERT INTO enquiries (customer_name, company_name, email, phone, interested_product, message, source, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'NEW')
       RETURNING *`,
      [customer_name, company_name || null, email, phone, interested_product || null, message, source || 'website']
    );

    const enquiry = result.rows[0];

    res.status(201).json({
      message: 'Enquiry submitted successfully',
      enquiry: {
        id: enquiry.id,
        status: enquiry.status,
        created_at: enquiry.created_at,
      },
    });
  } catch (error) {
    console.error('Submit enquiry error:', error);
    res.status(500).json({ error: 'Failed to submit enquiry', code: 'SUBMIT_ENQUIRY_ERROR' });
  }
}

export async function listEnquiries(req, res) {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      date_from,
      date_to,
    } = req.query;

    let sql = 'SELECT * FROM enquiries WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    if (search) {
      sql += ` AND (customer_name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR company_name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (status) {
      sql += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (date_from) {
      sql += ` AND created_at >= $${paramIndex}`;
      params.push(date_from);
      paramIndex++;
    }

    if (date_to) {
      sql += ` AND created_at < ($${paramIndex}::date + INTERVAL '1 day')`;
      params.push(date_to);
      paramIndex++;
    }

    sql += ' ORDER BY created_at DESC';

    const countResult = await query(`SELECT COUNT(*) FROM (${sql}) AS sub`, params);
    const total = parseInt(countResult.rows[0].count, 10);

    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    sql += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(parseInt(limit, 10), offset);

    const result = await query(sql, params);

    res.json({
      enquiries: result.rows,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        total,
        totalPages: Math.ceil(total / parseInt(limit, 10)),
      },
    });
  } catch (error) {
    console.error('List enquiries error:', error);
    res.status(500).json({ error: 'Failed to load enquiries', code: 'LIST_ENQUIRIES_ERROR' });
  }
}

export async function getEnquiry(req, res) {
  try {
    const { id } = req.params;

    const enquiryResult = await query('SELECT * FROM enquiries WHERE id = $1', [id]);
    if (enquiryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Enquiry not found', code: 'ENQUIRY_NOT_FOUND' });
    }

    const messagesResult = await query(
      'SELECT * FROM enquiry_messages WHERE enquiry_id = $1 ORDER BY created_at ASC',
      [id]
    );

    res.json({
      enquiry: enquiryResult.rows[0],
      messages: messagesResult.rows,
    });
  } catch (error) {
    console.error('Get enquiry error:', error);
    res.status(500).json({ error: 'Failed to load enquiry', code: 'GET_ENQUIRY_ERROR' });
  }
}

export async function updateEnquiryStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['NEW', 'IN_PROGRESS', 'REPLIED', 'CLOSED'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status', code: 'INVALID_STATUS' });
    }

    const result = await query(
      'UPDATE enquiries SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Enquiry not found', code: 'ENQUIRY_NOT_FOUND' });
    }

    res.json({ enquiry: result.rows[0] });
  } catch (error) {
    console.error('Update enquiry status error:', error);
    res.status(500).json({ error: 'Failed to update enquiry status', code: 'UPDATE_ENQUIRY_STATUS_ERROR' });
  }
}

export async function replyToEnquiry(req, res) {
  try {
    const { id } = req.params;
    const { subject, body } = req.body;

    const enquiryResult = await query('SELECT * FROM enquiries WHERE id = $1', [id]);
    if (enquiryResult.rows.length === 0) {
      return res.status(404).json({ error: 'Enquiry not found', code: 'ENQUIRY_NOT_FOUND' });
    }

    const enquiry = enquiryResult.rows[0];

    // Save outgoing message first
    const messageResult = await query(
      `INSERT INTO enquiry_messages (enquiry_id, direction, subject, body, delivery_status, created_at)
       VALUES ($1, 'outbound', $2, $3, 'pending', CURRENT_TIMESTAMP)
       RETURNING *`,
      [id, subject, body]
    );

    let outboundMessage = messageResult.rows[0];

    // Send email
    let emailSent = false;
    let errorMessage = null;

    if (isSmtpConfigured()) {
      try {
        const htmlBody = `
          <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f5fafc;">
            <div style="background-color: #102a43; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px;">A &amp; H MEDICARE</h1>
              <p style="color: #21b6d7; margin: 5px 0 0; font-size: 14px;">Ocean Care - Premium Healthcare Products</p>
            </div>
            <div style="background-color: #ffffff; padding: 30px; border-radius: 0 0 12px 12px; border: 1px solid #eaf4f8;">
              <h2 style="color: #243b53; margin-top: 0; font-size: 20px;">Re: ${subject}</h2>
              <div style="color: #627d98; margin-bottom: 20px;">
                <p>Dear ${enquiry.customer_name},</p>
                <p>Thank you for your enquiry with A &amp; H MEDICARE. Below is our response:</p>
              </div>
              <div style="background-color: #f5fafc; padding: 20px; border-radius: 8px; border-left: 4px solid #21b6d7; margin-bottom: 20px;">
                ${body.replace(/\n/g, '<br>')}
              </div>
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eaf4f8; color: #627d98; font-size: 14px;">
                <p><strong>A &amp; H MEDICARE</strong><br>
                Plot No 75/2, First Floor SK Compound, Lasudia Mori, Dewas Naka,<br>
                Indore - 452010, Madhya Pradesh, India.<br>
                Email: aandhmedicare@gmail.com | Phone: +91 9111221331<br>
                WhatsApp: +91 9111221331</p>
              </div>
            </div>
          </div>
        `;

        const textBody = `
A & H MEDICARE - Ocean Care

Re: ${subject}

Dear ${enquiry.customer_name},

Thank you for your enquiry with A & H MEDICARE. Below is our response:

${body}

---
A & H MEDICARE
Plot No 75/2, First Floor SK Compound, Lasudia Mori, Dewas Naka,
Indore - 452010, Madhya Pradesh, India.
Email: aandhmedicare@gmail.com | Phone: +91 9111221331
WhatsApp: +91 9111221331
        `;

        await sendEmail({
          to: enquiry.email,
          subject: `Re: ${subject} - A & H MEDICARE`,
          html: htmlBody,
          text: textBody,
        });

        emailSent = true;
        const sentMessageResult = await query(
          'UPDATE enquiry_messages SET delivery_status = $1, sent_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
          ['sent', outboundMessage.id]
        );
        outboundMessage = sentMessageResult.rows[0];

        await query(
          'UPDATE enquiries SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          ['REPLIED', id]
        );
      } catch (emailError) {
        console.error('Email send error:', emailError);
        errorMessage = emailError.message;
        const failedMessageResult = await query(
          'UPDATE enquiry_messages SET delivery_status = $1, error_message = $2 WHERE id = $3 RETURNING *',
          ['failed', errorMessage, outboundMessage.id]
        );
        outboundMessage = failedMessageResult.rows[0];
      }
    } else {
      errorMessage = 'SMTP not configured';
      const failedMessageResult = await query(
        'UPDATE enquiry_messages SET delivery_status = $1, error_message = $2 WHERE id = $3 RETURNING *',
        ['failed', errorMessage, outboundMessage.id]
      );
      outboundMessage = failedMessageResult.rows[0];
    }

    res.json({
      message: emailSent ? 'Reply sent successfully' : 'Reply saved but email not sent',
      outboundMessage,
      emailSent,
      error: errorMessage,
    });
  } catch (error) {
    console.error('Reply to enquiry error:', error);
    res.status(500).json({ error: 'Failed to send reply', code: 'REPLY_ERROR' });
  }
}

export async function getDashboardStats(req, res) {
  try {
    const [
      totalProducts,
      publishedProducts,
      draftProducts,
      totalCategories,
      totalEnquiries,
      newEnquiries,
      inProgressEnquiries,
      repliedEnquiries,
      closedEnquiries,
      recentEnquiries,
      monthlyEnquiries,
      statusChart,
      featuredProducts,
      recentProducts,
    ] = await Promise.all([
      query('SELECT COUNT(*) as cnt FROM products'),
      query("SELECT COUNT(*) as cnt FROM products WHERE status = 'published'"),
      query("SELECT COUNT(*) as cnt FROM products WHERE status = 'draft'"),
      query('SELECT COUNT(*) as cnt FROM categories'),
      query('SELECT COUNT(*) as cnt FROM enquiries'),
      query("SELECT COUNT(*) as cnt FROM enquiries WHERE status = 'NEW'"),
      query("SELECT COUNT(*) as cnt FROM enquiries WHERE status = 'IN_PROGRESS'"),
      query("SELECT COUNT(*) as cnt FROM enquiries WHERE status = 'REPLIED'"),
      query("SELECT COUNT(*) as cnt FROM enquiries WHERE status = 'CLOSED'"),
      query('SELECT * FROM enquiries ORDER BY created_at DESC LIMIT 10'),
      query(`
        SELECT created_at::date AS date, COUNT(*) AS count
        FROM enquiries
        WHERE created_at >= CURRENT_DATE - INTERVAL '29 days'
        GROUP BY created_at::date
        ORDER BY date ASC
      `),
      query(`
        SELECT status, COUNT(*) as count
        FROM enquiries
        GROUP BY status
      `),
      query(`
        SELECT p.id, p.name, p.slug, p.main_image, p.featured, c.name AS category_name
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        WHERE p.status = 'published' AND p.featured = true
        ORDER BY p.sort_order ASC, p.updated_at DESC
        LIMIT 5
      `),
      query(`
        SELECT p.id, p.name, p.slug, p.main_image, p.status, p.created_at, c.name AS category_name
        FROM products p
        LEFT JOIN categories c ON c.id = p.category_id
        ORDER BY p.created_at DESC
        LIMIT 5
      `),
    ]);

    res.json({
      stats: {
        totalProducts: parseInt(totalProducts.rows[0].cnt, 10),
        publishedProducts: parseInt(publishedProducts.rows[0].cnt, 10),
        draftProducts: parseInt(draftProducts.rows[0].cnt, 10),
        totalCategories: parseInt(totalCategories.rows[0].cnt, 10),
        totalEnquiries: parseInt(totalEnquiries.rows[0].cnt, 10),
        newEnquiries: parseInt(newEnquiries.rows[0].cnt, 10),
        inProgressEnquiries: parseInt(inProgressEnquiries.rows[0].cnt, 10),
        repliedEnquiries: parseInt(repliedEnquiries.rows[0].cnt, 10),
        closedEnquiries: parseInt(closedEnquiries.rows[0].cnt, 10),
      },
      recentEnquiries: recentEnquiries.rows,
      dailyEnquiries: monthlyEnquiries.rows,
      monthlyEnquiries: monthlyEnquiries.rows,
      statusChart: statusChart.rows,
      featuredProducts: featuredProducts.rows,
      recentProducts: recentProducts.rows,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to load dashboard stats', code: 'DASHBOARD_ERROR' });
  }
}

export default { submitEnquiry, listEnquiries, getEnquiry, updateEnquiryStatus, replyToEnquiry, getDashboardStats };
