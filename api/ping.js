module.exports = function (req, res) {
  res.status(200).json({ ok: true, hasKey: !!process.env.PI_API_KEY });
};
