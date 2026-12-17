const Busboy = require("busboy");
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ Message: "Gunakan metode POST." });
  }
  const apiKey = process.env.PDFCONVERSIONAPI_KEY;
  if (!apiKey) {
    return res.status(503).json({ Message: "API key belum dipasang. Tambahkan PDFCONVERSIONAPI_KEY di Vercel lalu redeploy." });
  }

  const url = new URL(req.url, `https://${req.headers.host || "localhost"}`);
  const from = (url.searchParams.get("from") || "").toLowerCase();
  const to = (url.searchParams.get("to") || "").toLowerCase();
  const validFormat = /^[a-z0-9-]{1,20}$/;
  if (!validFormat.test(from) || !validFormat.test(to)) {
    return res.status(400).json({ Message: "Format asal atau tujuan tidak valid." });
  }

  let parser;
  try {
    parser = Busboy({
      headers: req.headers,
      limits: { files: 1, fileSize: MAX_UPLOAD_BYTES, fields: 5, parts: 6 }
    });
  } catch {
    return res.status(400).json({ Message: "Request upload tidak valid. Gunakan multipart/form-data." });
  }

  try {
    const upload = await new Promise((resolve, reject) => {
      let buffer = null;
      let filename = "upload";
      let mimeType = "application/octet-stream";
      let tooLarge = false;
      let fileCount = 0;
      let wrongField = false;

      parser.on("file", (field, stream, info) => {
        fileCount++;
        if (field !== "File" || fileCount > 1) {
          wrongField = true;
          stream.resume();
          return;
        }
        filename = info.filename || filename;
        mimeType = info.mimeType || mimeType;
        const chunks = [];
        stream.on("data", chunk => chunks.push(chunk));
        stream.on("limit", () => { tooLarge = true; });
        stream.on("end", () => { buffer = Buffer.concat(chunks); });
      });
      parser.on("error", reject);
      parser.on("finish", () => {
        if (tooLarge) return reject(new Error("Ukuran file melebihi batas 4 MB pada deployment Vercel ini."));
        if (wrongField) return reject(new Error("File harus dikirim pada field bernama File."));
        if (!buffer || !buffer.length) return reject(new Error("File tidak ditemukan pada field bernama File."));
        resolve({ buffer, filename, mimeType });
      });
      req.pipe(parser);
    });

    const form = new FormData();
    form.append("File", new Blob([upload.buffer], { type: upload.mimeType }), upload.filename);
    // Store outputs and return short-lived URLs instead of large base64 responses.
    form.append("StoreFile", "true");

    const upstream = await fetch(`https://api.pdfconversionapi.com/v2/convert/${from}/to/${to}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body: form,
      signal: AbortSignal.timeout(130000)
    });
    const body = await upstream.text();
    let data;
    try { data = JSON.parse(body); }
    catch { data = { Message: body || "Respons penyedia API tidak dikenali." }; }
    return res.status(upstream.status).json(data);
  } catch (error) {
    const message = error?.message || "Terjadi kesalahan saat memproses file.";
    const status = message.includes("4 MB") ? 413 : 502;
    return res.status(status).json({ Message: message });
  }
};

// Disable Vercel's body parser so Busboy can read the multipart stream.
module.exports.config = { api: { bodyParser: false } };
