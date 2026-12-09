const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const { obfuscate } = require("./obfuscator");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || "/data";
const FILE_DIR = path.join(DATA_DIR, "scripts");
const MAX_BYTES = 1024 * 1024; // 1 MB per script

fs.mkdirSync(FILE_DIR, { recursive: true });

app.set("trust proxy", 1); // Railway/behind-proxy: needed for accurate req.ip in rate limiting
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ---------- rate limiting ----------
// Generic API limiter: slows down scripted dumping / scraping attempts.
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false
});
// Tighter limiter specifically on raw script reads.
const rawLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => `${req.ip}:${req.query.id || ""}`
});
app.use("/api/", apiLimiter);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, FILE_DIR),
  filename: (_req, _file, cb) => cb(null, `${crypto.randomBytes(12).toString("hex")}.lua`)
});
const upload = multer({
  storage,
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    if (ext !== ".lua" && ext !== ".txt") return cb(new Error("Yalnızca .lua veya .txt dosyası yükleyebilirsin."));
    cb(null, true);
  }
});

function makeId() {
  return crypto.randomBytes(9).toString("hex");
}
function saveSource(source) {
  const id = makeId();
  fs.writeFileSync(path.join(FILE_DIR, `${id}.lua`), source, { encoding: "utf8", flag: "wx" });
  return id;
}
function validSource(value) {
  return typeof value === "string" && value.trim().length > 0 && Buffer.byteLength(value, "utf8") <= MAX_BYTES;
}

app.post("/api/upload", upload.single("scriptFile"), (req, res) => {
  try {
    let source = "";
    if (req.file) source = fs.readFileSync(req.file.path, "utf8");
    else if (typeof req.body.source === "string") {
      if (!validSource(req.body.source)) return res.status(400).json({ error: "Kod boş olamaz ve 1 MB sınırını aşamaz." });
      source = req.body.source;
    } else {
      return res.status(400).json({ error: "Bir .lua/.txt dosyası seç veya kodu kutuya yapıştır." });
    }

    if (!source.trim()) return res.status(400).json({ error: "Dosya boş görünüyor." });

    // Uploaded file is first staged by Multer; move it to a fresh, unguessable ID.
    let id;
    if (req.file) {
      id = makeId();
      const finalPath = path.join(FILE_DIR, `${id}.lua`);
      fs.renameSync(req.file.path, finalPath);
    } else {
      id = saveSource(source);
    }

    const baseUrl = `${req.protocol}://${req.get("host")}`;
    res.json({
      id,
      rawUrl: `${baseUrl}/api/raw?id=${encodeURIComponent(id)}`,
      loadstring: `loadstring(game:HttpGet("${baseUrl}/api/raw?id=${encodeURIComponent(id)}"))()`
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Dosya kaydedilemedi." });
  }
});

// ---------- obfuscate ----------
app.post("/api/obfuscate", (req, res) => {
  try {
    const source = req.body && req.body.source;
    if (!validSource(source)) {
      return res.status(400).json({ error: "Kod boş olamaz ve 1 MB sınırını aşamaz." });
    }
    const { output, stats } = obfuscate(source);
    res.json({ output, stats });
  } catch (err) {
    res.status(400).json({ error: err.message || "Obfuscate hatası." });
  }
});

// ---------- raw / loadstring target ----------
// Hardening notes (read this, it's the honest version):
// - A browser UA check below blocks casual "paste the link in Chrome" dumping. It does NOT
//   stop someone who deliberately spoofs the Roblox HttpGet user-agent string — that is not
//   something a server can detect, because the request is indistinguishable from a real game.
// - Rate limiting slows automated/bulk scraping of many ids, it does not stop a single manual dump.
// - no-store headers stop proxies/CDNs/browsers from caching a copy.
// - The real mitigation is obfuscating what you host in the first place (see /api/obfuscate) —
//   that way even a successful dump just hands over the loader stub, not the readable source.
app.get("/api/raw", rawLimiter, (req, res) => {
  const id = String(req.query.id || "");
  if (!/^[a-f0-9]{18}$/.test(id)) return res.status(400).send("Geçersiz ID");

  const ua = String(req.get("user-agent") || "");
  const looksLikeRoblox = /Roblox/i.test(ua);
  if (!looksLikeRoblox) {
    // Not a hard wall (easily spoofed) — but kills casual browser/curl dumping with default UA.
    return res.status(403).send("Bu endpoint yalnızca Roblox istemcisinden erişilebilir.");
  }

  const filePath = path.join(FILE_DIR, `${id}.lua`);
  if (!fs.existsSync(filePath)) return res.status(404).send("Dosya bulunamadı");

  res.type("text/plain; charset=utf-8");
  res.set("X-Content-Type-Options", "nosniff");
  res.set("Cache-Control", "no-store, no-cache, must-revalidate");
  res.sendFile(filePath);
});

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ error: "Dosya 1 MB sınırını aşıyor." });
  }
  res.status(400).json({ error: err.message || "Yükleme hatası." });
});

app.listen(PORT, "0.0.0.0", () => console.log(`RAYS PROTECTOR listening on ${PORT}`));
