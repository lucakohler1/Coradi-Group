const RECIPIENT_ADDRESS = 'contact@coradigroup.com';
const SENDER_ADDRESS = 'website@coradigroup.com';
const SITE_NAME = 'Coradi Group';

const FIELDS = [
  ['name', 'Full name', 'Nom complet'],
  ['email', 'Email', 'E-mail'],
  ['telephone', 'Telephone', 'Téléphone'],
  ['country', 'Country of residence', 'Pays de résidence'],
  ['interest', 'Area of interest', 'Domaine d’intérêt'],
  ['language', 'Preferred language', 'Langue de préférence'],
  ['message', 'Message', 'Message'],
];

const MAX = { name: 200, email: 254, telephone: 50, country: 100, interest: 120, language: 5, message: 5000 };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// anything that ends up in a header
const oneLine = (s) => s.replace(/[\r\n]+/g, ' ').trim();

async function readBody(request) {
  let type = request.headers.get('content-type') || '';
  if (type.includes('application/json')) return request.json();

  let form = await request.formData();
  let out = {};
  for (let [key, value] of form) if (typeof value === 'string') out[key] = value;
  return out;
}

// fails open: no secret set, or Turnstile down -> let it through
async function turnstileOk(env, token, ip) {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;

  try {
    let res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token, remoteip: ip || '' }),
    });
    if (!res.ok) return true;
    let data = await res.json();
    return data.success === true;
  } catch (err) {
    console.error('turnstile unreachable', err);
    return true;
  }
}

export async function onRequestPost({ request, env }) {
  let data;
  try {
    data = await readBody(request);
  } catch (err) {
    return json({ ok: false, error: 'bad_request' }, 400);
  }

  // honeypot: pretend it worked
  if (data.website) return json({ ok: true });

  let values = {};
  for (let [key] of FIELDS) values[key] = String(data[key] || '').trim().slice(0, MAX[key]);

  let locale = data.locale === 'fr' ? 'fr' : 'en';

  if (!values.name || !values.message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
    return json({ ok: false, error: 'invalid' }, 422);
  }

  let ip = request.headers.get('cf-connecting-ip');
  if (!(await turnstileOk(env, data['cf-turnstile-response'], ip))) {
    return json({ ok: false, error: 'captcha' }, 403);
  }

  if (!env.CF_ACCOUNT_ID || !env.CF_EMAIL_TOKEN) {
    console.error('missing CF_ACCOUNT_ID or CF_EMAIL_TOKEN');
    return json({ ok: false, error: 'server' }, 500);
  }

  let label = (row) => (locale === 'fr' ? row[2] : row[1]);
  let filled = FIELDS.filter(([key]) => values[key]);

  let subject = oneLine(
    `${locale === 'fr' ? 'Nouvelle demande' : 'New enquiry'}: ${values.name}${values.interest ? ` – ${values.interest}` : ''}`
  );

  let text = filled.map((row) => `${label(row)}: ${values[row[0]]}`).join('\n\n');

  let rows = filled
    .map(
      (row) =>
        `<tr><td style="padding:8px 16px 8px 0;vertical-align:top;color:#555;white-space:nowrap">${escapeHtml(label(row))}</td>` +
        `<td style="padding:8px 0;vertical-align:top">${escapeHtml(values[row[0]]).replace(/\n/g, '<br>')}</td></tr>`
    )
    .join('');
  let html = `<table style="font:15px/1.5 Arial,sans-serif;color:#09292b;border-collapse:collapse">${rows}</table>`;

  let res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/email/sending/send`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.CF_EMAIL_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      to: RECIPIENT_ADDRESS,
      from: { address: SENDER_ADDRESS, name: `${SITE_NAME} website` },
      reply_to: oneLine(values.email), // snake_case, replyTo is ignored
      subject,
      text,
      html,
    }),
  });

  if (!res.ok) {
    console.error('email send failed', res.status, await res.text());
    return json({ ok: false, error: 'server' }, 502);
  }

  return json({ ok: true });
}
