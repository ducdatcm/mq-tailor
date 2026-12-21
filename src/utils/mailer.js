const nodemailer = require('nodemailer');

let transporter = null;
// Outcome of the most recent send (enquiry or test), shown in Admin > Site Settings.
let lastResult = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null; // email relay is optional — enquiries are always saved to the DB regardless
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });
  return transporter;
}

/**
 * Notifies the house by email when a new enquiry comes in. Silently no-ops
 * if SMTP isn't configured yet — the enquiry is still saved in the admin
 * Enquiries inbox either way, so nothing is lost.
 */
async function sendEnquiryNotification(enquiry) {
  const t = getTransporter();
  if (!t) return { sent: false, reason: 'smtp-not-configured' };

  const to = process.env.ENQUIRY_NOTIFY_TO || process.env.SMTP_USER;
  if (!to) return { sent: false, reason: 'no-recipient' };

  try {
    await t.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      replyTo: enquiry.email || undefined,
      subject: `New enquiry from ${enquiry.name} - Minh Quang website`,
      text: [
        `Name: ${enquiry.name}`,
        `Phone: ${enquiry.phone || '-'}`,
        `Email: ${enquiry.email || '-'}`,
        `Preferred visit: ${enquiry.preferred_date ? `${enquiry.preferred_date} (${enquiry.preferred_time || 'any'})` : '-'}`,
        `Came from: ${enquiry.source || 'unknown'}${enquiry.landing_page ? ` (first page: ${enquiry.landing_page})` : ''}`,
        `Language: ${enquiry.locale}`,
        `Page: ${enquiry.source_page}`,
        '',
        enquiry.message || '',
      ].join('\n'),
    });
    lastResult = { at: new Date(), ok: true, detail: 'Enquiry notification sent to ' + to };
    return { sent: true };
  } catch (err) {
    console.error('[mailer] failed to send enquiry notification:', err.message);
    lastResult = { at: new Date(), ok: false, detail: explain(err) };
    return { sent: false, reason: 'send-failed' };
  }
}

/** Plain-language reason for a failed send, for the admin screen. */
function explain(err) {
  const code = err && (err.code || err.responseCode);
  const raw = (err && err.message) || String(err);
  if (code === 'EAUTH' || /535|Username and Password not accepted|Invalid login/i.test(raw)) {
    return 'The mail server refused the login. Check SMTP_USER and SMTP_PASSWORD (for Gmail this must be a 16-character App Password, not the normal Gmail password). (' + raw + ')';
  }
  if (['ECONNECTION', 'ETIMEDOUT', 'ESOCKET', 'ENOTFOUND', 'ECONNREFUSED'].includes(code)) {
    return 'Could not reach the mail server. Check SMTP_HOST and SMTP_PORT (Gmail: smtp.gmail.com with 587 or 465). (' + raw + ')';
  }
  if (code === 'EENVELOPE') {
    return 'The sender or recipient address was rejected. Check SMTP_FROM and ENQUIRY_NOTIFY_TO. (' + raw + ')';
  }
  return raw;
}

/** What is configured, for the admin screen. Never includes the password. */
function emailStatus() {
  return {
    configured: Boolean(process.env.SMTP_HOST),
    host: process.env.SMTP_HOST || null,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || null,
    hasPassword: Boolean(process.env.SMTP_PASSWORD),
    from: process.env.SMTP_FROM || process.env.SMTP_USER || null,
    to: process.env.ENQUIRY_NOTIFY_TO || process.env.SMTP_USER || null,
    last: lastResult,
  };
}

/** Sends a short test message; returns { sent, detail }. */
async function sendTestEmail() {
  const t = getTransporter();
  if (!t) return { sent: false, detail: 'Email is not set up: SMTP_HOST is empty on the server.' };
  const to = process.env.ENQUIRY_NOTIFY_TO || process.env.SMTP_USER;
  if (!to) return { sent: false, detail: 'No recipient: set ENQUIRY_NOTIFY_TO.' };
  try {
    await t.verify();
    await t.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject: 'Test email - Minh Quang website',
      text: 'This is a test from Admin > Site Settings. If you can read this, enquiry emails will arrive here too.',
    });
    lastResult = { at: new Date(), ok: true, detail: 'Test email sent to ' + to };
    return { sent: true, detail: lastResult.detail };
  } catch (err) {
    lastResult = { at: new Date(), ok: false, detail: explain(err) };
    return { sent: false, detail: lastResult.detail };
  }
}

module.exports = { sendEnquiryNotification, sendTestEmail, emailStatus };
