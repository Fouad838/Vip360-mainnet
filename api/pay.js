pay.js

const API = "https://api.minepi.com/v2/payments/";

async function pi(path, body) {
  const r = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Key " + process.env.PI_API_KEY,
      "Content-Type": "application/json"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const t = await r.text();
  if (!r.ok) throw new Error("pi " + r.status + " " + t);
  return t ? JSON.parse(t) : {};
}

module.exports = async function (req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "post_only" });
  }
  const b = req.body || {};
  try {
    if (b.action === "approve") {
      const p = await pi(b.paymentId);
      if (!p.metadata || p.metadata.product !== "vip360_membership") {
        return res.status(400).json({ error: "not_our_payment" });
      }
      await pi(b.paymentId + "/approve", {});
    } else if (b.action === "complete") {
      await pi(b.paymentId + "/complete", { txid: b.txid });
    } else if (b.action === "cancel") {
      await pi(b.paymentId + "/cancel", {});
    } else if (b.action === "incomplete") {
      const txid = b.payment && b.payment.transaction && b.payment.transaction.txid;
      if (txid) await pi(b.payment.identifier + "/complete", { txid: txid });
    } else {
      return res.status(400).json({ error: "bad_action" });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: "failed", message: String(e.message || e) });
  }
};
