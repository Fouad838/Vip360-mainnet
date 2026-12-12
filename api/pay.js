// دالة واحدة لكل عمليات الدفع. بتشتغل على Vercel كـ /api/pay
// المفتاح بييجي من متغير البيئة PI_API_KEY — عمره ما يتحط في الريبو.

const API_BASE = "https://api.minepi.com";

const TIERS = {
  vip_month:   { pi: 1,  days: 30  },
  vip_quarter: { pi: 5,  days: 90  },
  vip_year:    { pi: 12, days: 365 }
};

function apiKey() {
  const key = process.env.PI_API_KEY;
  if (!key) throw new Error("PI_API_KEY is not set");
  return key;
}

async function piFetch(path, options = {}) {
  const res = await fetch(API_BASE + path, {
    ...options,
    headers: {
      Authorization: "Key " + apiKey(),
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch (e) { body = text; }
  if (!res.ok) {
    const err = new Error("Pi API " + res.status + " on " + path);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

function getPayment(paymentId) {
  return piFetch("/v2/payments/" + encodeURIComponent(paymentId));
}

function assertOurPayment(payment) {
  const md = payment && payment.metadata;
  if (!md || md.product !== "vip360_membership") {
    throw Object.assign(new Error("not our payment"), { status: 400 });
  }
  const tier = TIERS[md.tierId];
  if (!tier) throw Object.assign(new Error("unknown tier"), { status: 400 });
  if (Number(payment.amount) !== tier.pi) {
    throw Object.assign(new Error("amount mismatch"), { status: 400 });
  }
  return tier;
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") {
    try { return JSON.parse(req.body); } catch (e) { return {}; }
  }
  return {};
}

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "method_not_allowed" });
  }

  const body = readBody(req);
  const action = body.action;

  try {
    if (action === "approve") {
