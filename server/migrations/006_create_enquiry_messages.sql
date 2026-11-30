-- Migration 006: Create enquiry_messages table
CREATE TABLE IF NOT EXISTS enquiry_messages (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  enquiry_id INTEGER NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
  direction VARCHAR(20) NOT NULL,
  subject VARCHAR(500),
  body TEXT NOT NULL,
  html_body TEXT,
  sent_at TIMESTAMP WITH TIME ZONE,
  delivery_status VARCHAR(50) DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_enquiry_messages_enquiry ON enquiry_messages(enquiry_id);
CREATE INDEX IF NOT EXISTS idx_enquiry_messages_direction ON enquiry_messages(direction);
