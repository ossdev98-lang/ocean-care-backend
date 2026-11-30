-- Migration 007: Create certificates table
CREATE TABLE IF NOT EXISTS certificates (
  id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  subtitle VARCHAR(255),
  issuing_organization VARCHAR(255) NOT NULL,
  certificate_number VARCHAR(255) NOT NULL,
  registration_date DATE,
  first_surveillance_date DATE,
  second_surveillance_date DATE,
  expiry_date DATE,
  scope TEXT,
  certificate_pdf VARCHAR(500),
  preview_image VARCHAR(500),
  scope_label VARCHAR(100),
  display_status BOOLEAN NOT NULL DEFAULT true,
  verification_notes TEXT,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_certificates_number ON certificates(certificate_number);
CREATE INDEX IF NOT EXISTS idx_certificates_display ON certificates(display_status);
