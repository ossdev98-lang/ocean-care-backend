import { query } from '../config/db.js';
import { sendEmail, isSmtpConfigured, getMissingSmtpSettings } from '../services/email.js';

const DEFAULT_CONTACT_EMAIL = 'aandhmedicare@gmail.com';
const OCEAN_CARE_LOGO_URL = 'https://oceancare.co.in/assets/logo/logo.png';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEnquiryEmailContent(enquiry) {
  const name = enquiry.customer_name || 'Customer';
  const company = enquiry.company_name || 'Not provided';
  const interestedProduct = enquiry.interested_product || 'Not specified';
  const message = enquiry.message || '';
  const messageHtml = escapeHtml(message).replace(/\r?\n/g, '<br>');
  const messageText = message || 'No message provided';

  return {
    notification: {
      subject: `New website enquiry #${enquiry.id}`,
      html: `
        <!doctype html>
        <html lang="en">
          <body style="margin:0;padding:0;background-color:#f1f6f3;font-family:Arial,Helvetica,sans-serif;color:#18323a">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background-color:#f1f6f3">
              <tr>
                <td align="center" style="padding:32px 14px">
                  <table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;border-collapse:separate;border-spacing:0;background-color:#ffffff;border:1px solid #e1eae5;border-radius:12px;overflow:hidden">
                    <tr>
                      <td style="padding:24px 30px;background-color:#173d46">
                        <img src="${OCEAN_CARE_LOGO_URL}" alt="Ocean Care" width="142" style="display:block;width:142px;max-width:100%;height:auto;border:0">
                        <p style="margin:12px 0 0;color:#d5e4df;font-size:10px;font-weight:bold;letter-spacing:2px">A &amp; H MEDICARE <span style="color:#a7c92b">|</span> ENQUIRY ALERT</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:30px">
                        <p style="display:inline-block;margin:0 0 14px;padding:8px 12px;border-radius:20px;background-color:#eff6df;color:#597119;font-size:10px;font-weight:bold;letter-spacing:1px">NEW WEBSITE ENQUIRY</p>
                        <h1 style="margin:0 0 8px;color:#173d46;font-size:25px;line-height:1.3">A new enquiry has arrived</h1>
                        <p style="margin:0 0 24px;color:#718180;font-size:13px;line-height:1.6">Enquiry #${escapeHtml(enquiry.id)} · Received via the Ocean Care website</p>
                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #e5ece8">
                          <tr>
                            <td colspan="2" style="padding:13px 16px;background-color:#f6f9f7;color:#173d46;font-size:11px;font-weight:bold;letter-spacing:1px">CUSTOMER DETAILS</td>
                          </tr>
                          <tr><td width="150" style="width:150px;padding:12px 16px;border-top:1px solid #e5ece8;color:#718180;font-size:12px">Name</td><td style="padding:12px 16px;border-top:1px solid #e5ece8;color:#18323a;font-size:13px;font-weight:bold">${escapeHtml(name)}</td></tr>
                          <tr><td width="150" style="width:150px;padding:12px 16px;border-top:1px solid #e5ece8;color:#718180;font-size:12px">Company</td><td style="padding:12px 16px;border-top:1px solid #e5ece8;color:#18323a;font-size:13px">${escapeHtml(company)}</td></tr>
                          <tr><td width="150" style="width:150px;padding:12px 16px;border-top:1px solid #e5ece8;color:#718180;font-size:12px">Email</td><td style="padding:12px 16px;border-top:1px solid #e5ece8;font-size:13px;word-break:break-word"><a href="mailto:${escapeHtml(enquiry.email)}" style="color:#168fc6;text-decoration:none">${escapeHtml(enquiry.email)}</a></td></tr>
                          <tr><td width="150" style="width:150px;padding:12px 16px;border-top:1px solid #e5ece8;color:#718180;font-size:12px">Phone</td><td style="padding:12px 16px;border-top:1px solid #e5ece8;color:#18323a;font-size:13px">${escapeHtml(enquiry.phone || 'Not provided')}</td></tr>
                          <tr><td width="150" style="width:150px;padding:12px 16px;border-top:1px solid #e5ece8;color:#718180;font-size:12px">Interested in</td><td style="padding:12px 16px;border-top:1px solid #e5ece8;color:#18323a;font-size:13px">${escapeHtml(interestedProduct)}</td></tr>
                          <tr><td width="150" style="width:150px;padding:12px 16px;border-top:1px solid #e5ece8;color:#718180;font-size:12px">Source</td><td style="padding:12px 16px;border-top:1px solid #e5ece8;color:#18323a;font-size:13px">${escapeHtml(enquiry.source || 'Website')}</td></tr>
                        </table>
                        <h2 style="margin:25px 0 10px;color:#173d46;font-size:15px">Message</h2>
                        <div style="padding:17px 18px;border-left:4px solid #a7c92b;background-color:#f6f9f7;color:#43595a;font-size:14px;line-height:1.7;white-space:pre-wrap">${messageHtml || 'No message provided'}</div>
                        <p style="margin:22px 0 0;color:#718180;font-size:12px;line-height:1.6">Reply directly to this email to respond to the customer.</p>
                      </td>
                    </tr>
                    <tr>
                      <td align="center" style="padding:15px 24px;background-color:#f6f9f7;border-top:1px solid #e7eeea;color:#718180;font-size:11px">A &amp; H MEDICARE · Ocean Care</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `,
      text: [
        `New website enquiry #${enquiry.id}`,
        `Name: ${name}`,
        `Company: ${company}`,
        `Email: ${enquiry.email}`,
        `Phone: ${enquiry.phone || 'Not provided'}`,
        `Interested product: ${interestedProduct}`,
        '',
        'Message:',
        messageText,
      ].join('\n'),
    },
    acknowledgement: {
      subject: 'Thank you for your enquiry - A & H MEDICARE',
      html: `
        <!doctype html>
        <html lang="en">
          <body style="margin:0;padding:0;background-color:#f1f6f3;font-family:Arial,Helvetica,sans-serif;color:#18323a">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background-color:#f1f6f3">
              <tr>
                <td align="center" style="padding:32px 14px">
                  <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;border-collapse:separate;border-spacing:0;background-color:#ffffff;border:1px solid #e1eae5;border-radius:12px;overflow:hidden">
                    <tr>
                      <td align="center" style="padding:28px 24px;background-color:#173d46">
                        <img src="${OCEAN_CARE_LOGO_URL}" alt="Ocean Care" width="160" style="display:block;width:160px;max-width:100%;height:auto;border:0">
                        <p style="margin:14px 0 0;color:#d5e4df;font-size:11px;font-weight:bold;letter-spacing:2px">A &amp; H MEDICARE <span style="color:#a7c92b">|</span> OCEAN CARE</p>
                      </td>
                    </tr>
                    <tr>
                      <td style="padding:36px 34px 30px">
                        <p style="display:inline-block;margin:0 0 18px;padding:8px 12px;border-radius:20px;background-color:#eff6df;color:#597119;font-size:11px;font-weight:bold;letter-spacing:1px">ENQUIRY RECEIVED</p>
                        <h1 style="margin:0 0 16px;color:#173d46;font-size:26px;line-height:1.3">Thanks ${escapeHtml(name)} for reaching out.</h1>
                        <p style="margin:0 0 22px;color:#586b6b;font-size:15px;line-height:1.7">We have received your enquiry and appreciate your interest in Ocean Care. Our team will review your message and get back to you soon.</p>
                        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;border-collapse:collapse;background-color:#f6f9f7">
                          <tr>
                            <td style="padding:18px 20px;border-left:4px solid #a7c92b">
                              <p style="margin:0 0 7px;color:#173d46;font-size:12px;font-weight:bold;letter-spacing:1px">WHAT HAPPENS NEXT</p>
                              <p style="margin:0;color:#586b6b;font-size:14px;line-height:1.6">A member of our team will review your requirements and contact you with the relevant information.</p>
                            </td>
                          </tr>
                        </table>
                        <p style="margin:0;color:#586b6b;font-size:14px;line-height:1.7">Thank you for choosing Ocean Care for your healthcare product needs.</p>
                        <p style="margin:26px 0 0;color:#586b6b;font-size:14px;line-height:1.7">Warm regards,<br><strong style="color:#173d46">Ocean Care Team</strong><br>A &amp; H MEDICARE</p>
                      </td>
                    </tr>
                    <tr>
                      <td align="center" style="padding:16px 24px;background-color:#f6f9f7;border-top:1px solid #e7eeea;color:#718180;font-size:11px;line-height:1.6">A &amp; H MEDICARE · Indore, India<br>This is an acknowledgement of your website enquiry.</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `,
      text: `Dear ${name},\n\nThank you for reaching out to Ocean Care. We have received your enquiry #${enquiry.id} and appreciate your interest in our products. Our team will review your message and get back to you soon.\n\nWarm regards,\nOcean Care Team\nA & H MEDICARE`,
    },
  };
}

export async function submitEnquiry(req, res) {
  try {
    const { customer_name, company_name, email, phone, interested_product, message, source } = req.body;

    const contactEmailResult = await query(
      `SELECT setting_value
       FROM site_settings
       WHERE group_name = $1 AND setting_key = $2
       LIMIT 1`,
      ['contact', 'email']
    );
    const contactEmail = contactEmailResult.rows[0]?.setting_value?.trim() || DEFAULT_CONTACT_EMAIL;

    const result = await query(
      `INSERT INTO enquiries (customer_name, company_name, email, phone, interested_product, message, source, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'NEW')
       RETURNING *`,
      [customer_name, company_name || null, email, phone, interested_product || null, message, source || 'website']
    );

    const enquiry = result.rows[0];
    const emailContent = getEnquiryEmailContent(enquiry);
    const emailDelivery = {
      contactNotificationSent: false,
      acknowledgementSent: false,
    };

    if (isSmtpConfigured()) {
      const [contactNotification, acknowledgement] = await Promise.allSettled([
        sendEmail({
          to: contactEmail,
          replyTo: enquiry.email,
          ...emailContent.notification,
        }),
        sendEmail({
          to: enquiry.email,
          ...emailContent.acknowledgement,
        }),
      ]);

      emailDelivery.contactNotificationSent = contactNotification.status === 'fulfilled';
      emailDelivery.acknowledgementSent = acknowledgement.status === 'fulfilled';

      if (contactNotification.status === 'rejected') {
        console.error(`Contact notification email failed for enquiry #${enquiry.id}:`, contactNotification.reason);
      }
      if (acknowledgement.status === 'rejected') {
        console.error(`Acknowledgement email failed for enquiry #${enquiry.id}:`, acknowledgement.reason);
      }
    } else {
      const missingSettings = getMissingSmtpSettings();
      console.error(
        `SMTP is not configured; emails were not sent for enquiry #${enquiry.id}. Missing: ${missingSettings.join(', ')}.`
      );
    }

    const allEmailsSent = emailDelivery.contactNotificationSent && emailDelivery.acknowledgementSent;

    res.status(201).json({
      message: allEmailsSent
        ? 'Enquiry submitted and email notifications sent.'
        : 'Enquiry submitted, but one or more email notifications could not be sent.',
      emailDelivery,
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
