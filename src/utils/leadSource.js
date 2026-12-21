/**
 * Turns what the browser remembered about the start of a visit (UTM tags on
 * the landing link, or the site that sent the visitor) into one readable
 * channel name for Admin > Enquiries.
 *
 * UTM tags win when present, because we set them ourselves on every link we
 * control (see the marketing plan's tagging table); the referring site is
 * the fallback for links we don't control (a Google search result, a share).
 */

const CAMPAIGN_LABELS = {
  gbp_listing: 'Google Maps listing',
  gbp_booking: 'Google Maps listing (booking button)',
  gbp_post: 'Google Maps post',
};

const SOURCE_LABELS = {
  google: 'Google',
  instagram: 'Instagram',
  facebook: 'Facebook',
  zalo: 'Zalo',
  qr: 'QR card',
  email: 'Email',
};

function clean(value, max) {
  return String(value || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
}

/** Parses "utm_source=x&utm_medium=y&utm_campaign=z" into an object. */
function parseUtm(raw) {
  const out = {};
  clean(raw, 400).split('&').forEach((pair) => {
    const [k, v] = pair.split('=');
    if (!k || !/^utm_(source|medium|campaign|content|term)$/.test(k)) return;
    try {
      out[k] = decodeURIComponent((v || '').replace(/\+/g, ' ')).toLowerCase().slice(0, 80);
    } catch (e) {
      out[k] = (v || '').toLowerCase().slice(0, 80);
    }
  });
  return out;
}

function labelFromReferrer(host) {
  const h = host.toLowerCase().replace(/^www\./, '');
  if (!h) return 'Direct (typed, bookmark or app)';
  if (/^maps\.google\./.test(h) || h === 'maps.app.goo.gl' || h === 'goo.gl') return 'Google Maps';
  if (/(^|\.)google\.[a-z.]+$/.test(h)) return 'Google search';
  if (/(^|\.)bing\.com$/.test(h)) return 'Bing search';
  if (/(^|\.)coccoc\.com$/.test(h)) return 'Cốc Cốc search';
  if (/(^|\.)instagram\.com$/.test(h)) return 'Instagram';
  if (/(^|\.)facebook\.com$/.test(h) || h === 'fb.com' || h === 'm.me') return 'Facebook';
  if (/(^|\.)zalo\.me$/.test(h) || /(^|\.)zaloapp\.com$/.test(h)) return 'Zalo';
  if (/(^|\.)tripadvisor\./.test(h)) return 'Tripadvisor';
  return `Other website: ${h}`;
}

/**
 * @param {object} input  { utm, ref, landing } as sent by the form's hidden fields
 * @returns {{ source: string|null, source_detail: string|null, landing_page: string|null }}
 */
function classifyLeadSource(input) {
  const utm = parseUtm(input && input.utm);
  const ref = clean(input && input.ref, 120).toLowerCase();
  const landing = clean(input && input.landing, 255) || null;
  const known = input && (input.utm !== undefined || input.ref !== undefined);
  if (!known) return { source: null, source_detail: null, landing_page: landing };

  if (utm.utm_source) {
    const campaign = utm.utm_campaign || '';
    const base = CAMPAIGN_LABELS[campaign] ||
      SOURCE_LABELS[utm.utm_source] ||
      utm.utm_source.charAt(0).toUpperCase() + utm.utm_source.slice(1);
    const paid = /^(paid|cpc|ppc|ads?)$/.test(utm.utm_medium || '') ? ' (paid)' : '';
    const detail = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content']
      .filter((k) => utm[k]).map((k) => `${k.slice(4)}=${utm[k]}`).join(', ');
    return { source: (base + paid).slice(0, 60), source_detail: detail.slice(0, 255), landing_page: landing };
  }

  return {
    source: labelFromReferrer(ref).slice(0, 60),
    source_detail: ref ? `referrer=${ref}` : null,
    landing_page: landing,
  };
}

module.exports = { classifyLeadSource };
