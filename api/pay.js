const API = "https://api.minepi.com";
const TIERS = { vip_month: 1, vip_quarter: 5, vip_year: 12 };

async function pi(path, opts) {
  opts = opts || {};
  const r = await fetch(API + path, {
    method: opts.method || "GET",
    headers: {
      Authorization: "Key " + process.env.PI_API_KEY,
      "Content-Type": "application/json"
    },
    body: opts.body
  });
  const t = await r.text();
  let b = null;
  try { b = t ? JSON.parse(t) : null; } catch (e) { b = t; }
  if (!r.ok) {
    const err = new Error("pi " + r.status);
    err.status = r.status;
    throw err;
  }
  return b;
}

module.exports = async function (req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "method_not_allowed" });
  }
  const body = req.body || {};
  const action = body.action;
  try {
    if (action === "approve") {
      const p = await pi("/v2/payments/" + body.paymentId);
      if (!p || !p.metadata || p.metadata.product !== "vip360_membership") {
        return res.status(400).json({ error: "not_our_payment" });
      }
      await pi("/v2/payments/" + body.paymentId + "/approve", { method: "POST" });
      return res.json({ ok: true, approved: body.paymentId });
    }
    if (action === "complete") {
      await pi("/v2/payments/" + body.paymentId + "/complete", {
        method: "POST",
        body: JSON.stringify({ txid: body.txid })
      });
      return res.json({ ok: true, completed: body.paymentId });
    }
    if (action === "cancel") {
      await pi("/v2/payments/" + body.paymentId + "/cancel", { method: "POST" });
      return res.json({ ok: true, cancelled: body.paymentId });
    }
    if (action === "incomplete") {
      const p = body.payment || {};
      const txid = p.transaction && p.transaction.txid;
      if (txid) {
        await pi("/v2/payments/" + p.identifier + "/complete", {
          method: "POST",
          body: JSON.stringify({ txid: txid })
        });
      }
      return res.json({ ok: true });
    }
    return re
