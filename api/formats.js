module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=86400");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ Message: "Gunakan metode GET." });
  }

  try {
    const upstream = await fetch("https://api.pdfconversionapi.com/v2/info", {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(15000)
    });
    if (!upstream.ok) {
      return res.status(502).json({ Message: `Penyedia format mengembalikan HTTP ${upstream.status}.` });
    }

    const raw = await upstream.json();
    if (!Array.isArray(raw)) {
      return res.status(502).json({ Message: "Format daftar dari penyedia API tidak dikenali." });
    }

    // Only expose one-file file-to-file conversions. Tool actions such as
    // compress/protect/merge are deliberately excluded from this format picker.
    const toolTargets = new Set([
      "merge", "split", "compress", "rotate", "protect", "unprotect", "ocr",
      "crop", "flatten", "repair", "delete-pages", "extract", "extract-images",
      "extract-attachments", "meta", "rasterize", "resize", "text-watermark",
      "image-watermark", "pdf-watermark", "qrdata", "qrcode", "barcode", "data", "validate", "metadata", "list"
    ]);
    const formats = raw
      .filter(item => item && item.Inputs === "one" &&
        typeof item.From === "string" && typeof item.To === "string" &&
        /^[a-z0-9-]{1,20}$/i.test(item.From) && /^[a-z0-9-]{1,20}$/i.test(item.To) &&
        !toolTargets.has(item.To.toLowerCase()) && item.From.toLowerCase() !== "data" &&
        item.From.toLowerCase() !== "file" && item.From.toLowerCase() !== "office" &&
        item.From.toLowerCase() !== "barcode" && item.From.toLowerCase() !== "qrcode")
      .map(item => ({
        From: item.From.toLowerCase(),
        To: item.To.toLowerCase(),
        Category: typeof item.Category === "string" ? item.Category : "Other"
      }));

    return res.status(200).json({ Formats: formats, Count: formats.length });
  } catch (error) {
    return res.status(502).json({ Message: error?.name === "TimeoutError"
      ? "Waktu mengambil daftar format habis. Coba muat ulang."
      : "Tidak dapat mengambil daftar format dari penyedia API." });
  }
};
