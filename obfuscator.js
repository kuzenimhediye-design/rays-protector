const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);
const PROMETHEUS_DIR = process.env.PROMETHEUS_DIR || '/opt/Prometheus';
const LUA_BIN = process.env.LUA_BIN || 'lua5.1';
const PRESETS = new Set(['Medium', 'Strong']);

const RAYS_CREDIT = String.raw`--[[
██████╗  █████╗ ██╗   ██╗███████╗
██╔══██╗██╔══██╗╚██╗ ██╔╝██╔════╝
██████╔╝███████║ ╚████╔╝ ███████╗
██╔══██╗██╔══██║  ╚██╔╝  ╚════██║
██║  ██║██║  ██║   ██║   ███████║
╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝   ╚══════╝

             OBFUSCATED BY
             RAYS PROTECTOR
]]`;

async function obfuscate(source, requestedPreset = 'Medium') {
  if (typeof source !== 'string' || !source.trim()) {
    throw new Error('LuaU kaynak kodu boş olamaz.');
  }
  if (Buffer.byteLength(source, 'utf8') > 1024 * 1024) {
    throw new Error('Dosya 1 MB sınırını aşıyor.');
  }

  const preset = PRESETS.has(requestedPreset) ? requestedPreset : 'Medium';
  const cliPath = path.join(PROMETHEUS_DIR, 'cli.lua');
  if (!fs.existsSync(cliPath)) {
    throw new Error('Prometheus motoru bulunamadı. Railway yeniden dağıtımını kontrol et.');
  }

  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rays-obf-'));
  const inputPath = path.join(workDir, 'input.lua');
  const outputPath = path.join(workDir, 'output.lua');

  try {
    fs.writeFileSync(inputPath, source, 'utf8');
    await execFileAsync(LUA_BIN, [
      cliPath,
      '--preset', preset,
      '--LuaU',
      '--out', outputPath,
      inputPath
    ], {
      cwd: PROMETHEUS_DIR,
      timeout: 45000,
      maxBuffer: 2 * 1024 * 1024,
      windowsHide: true
    });

    if (!fs.existsSync(outputPath)) {
      throw new Error('Prometheus çıktı dosyası oluşturamadı.');
    }
    const transformed = fs.readFileSync(outputPath, 'utf8');
    if (!transformed.trim()) throw new Error('Obfuscate çıktısı boş döndü.');

    const output = `${RAYS_CREDIT}\n\n${transformed}`;
    return {
      output,
      stats: {
        originalBytes: Buffer.byteLength(source, 'utf8'),
        outputBytes: Buffer.byteLength(output, 'utf8'),
        engine: 'Prometheus',
        preset
      }
    };
  } catch (error) {
    const detail = String(error.stderr || error.message || 'Bilinmeyen motor hatası')
      .replace(/\u001b\[[0-9;]*m/g, '')
      .slice(0, 900);
    throw new Error(`Prometheus işlemi başarısız: ${detail}`);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

module.exports = { obfuscate };
                                           
