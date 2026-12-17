module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ state: "error", Message: "Gunakan metode GET." });
  }

  const apiKey = process.env.PDFCONVERSIONAPI_KEY;
  if (!apiKey) {
    return res.status(200).json({ state: "missing", Message: "PDFCONVERSIONAPI_KEY belum tersedia pada Environment Variables Vercel." });
  }

  try {
    // GET /v2/usage validates the key without spending a conversion credit.
    const upstream = await fetch("https://api.pdfconversionapi.com/v2/usage", {
      headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
      cache: "no-store"
    });
    if (upstream.status === 200) {
      return res.status(200).json({ state: "valid", Message: "API key terpasang dan berhasil diverifikasi." });
    }
    if (upstream.status === 401) {
      return res.status(200).json({ state: "invalid", Message: "PDFConversionAPI menolak API key (401)." });
    }
    if (upstream.status === 403) {
      return res.status(200).json({ state: "error", Message: "API key dikenali, tetapi akses akun ditolak oleh penyedia (403)." });
    }
    return res.status(200).json({ state: "error", Message: `Pemeriksaan penyedia API gagal (HTTP ${upstream.status}).` });
  } catch (error) {
    return res.status(200).json({ state: "error", Message: error?.name === "TimeoutError"
      ? "Waktu pemeriksaan API habis. Coba lagi."
      : "Backend tidak dapat menghubungi PDFConversionAPI." });
  }
};
