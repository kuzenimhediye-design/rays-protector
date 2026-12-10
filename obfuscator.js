const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);
const PROMETHEUS_DIR = process.env.PROMETHEUS_DIR || '/opt/Prometheus';
const LUA_BIN = process.env.LUA_BIN || 'lua5.1';
const MJOLNIR_PY = process.env.MJOLNIR_PY || 'python3';
const PRESETS = new Set(['Medium', 'Strong']);
const ENGINES = new Set(['prometheus', 'mjolnir']);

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

async function runPrometheus(source, preset, workDir) {
  const cliPath = path.join(PROMETHEUS_DIR, 'cli.lua');
  if (!fs.existsSync(cliPath)) throw new Error('Prometheus motoru bulunamadı.');
  const inputPath = path.join(workDir, 'input.lua');
  const outputPath = path.join(workDir, 'output.lua');
  fs.writeFileSync(inputPath, source, 'utf8');
  await execFileAsync(LUA_BIN, [cliPath, '--preset', preset, '--LuaU', '--out', outputPath, inputPath], {
    cwd: PROMETHEUS_DIR, timeout: 45000, maxBuffer: 2 * 1024 * 1024, windowsHide: true
  });
  if (!fs.existsSync(outputPath)) throw new Error('Prometheus çıktı dosyası oluşturamadı.');
  return fs.readFileSync(outputPath, 'utf8');
}

async function runMjolnir(source, workDir) {
  const inputPath = path.join(workDir, 'input.luau');
  const outputPath = path.join(workDir, 'output.lua');
  fs.writeFileSync(inputPath, source, 'utf8');
  await execFileAsync(MJOLNIR_PY, ['-m', 'mjolnir', 'build', inputPath, '-o', outputPath, '--mode', 'luau'], {
    cwd: workDir, timeout: 90000, maxBuffer: 4 * 1024 * 1024, windowsHide: true
  });
  if (!fs.existsSync(outputPath)) throw new Error('Mjolnir çıktı dosyası oluşturamadı.');
  return fs.readFileSync(outputPath, 'utf8');
}

async function obfuscate(source, requestedPreset = 'Medium', requestedEngine = 'prometheus') {
  if (typeof source !== 'string' || !source.trim()) throw new Error('Luau kaynak kodu boş olamaz.');
  if (Buffer.byteLength(source, 'utf8') > 1024 * 1024) throw new Error('Dosya 1 MB sınırını aşıyor.');

  const engine = ENGINES.has(String(requestedEngine).toLowerCase()) ? String(requestedEngine).toLowerCase() : 'prometheus';
  const preset = PRESETS.has(requestedPreset) ? requestedPreset : 'Medium';
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rays-obf-'));
  try {
    let transformed;
    if (engine === 'mjolnir') transformed = await runMjolnir(source, workDir);
    else transformed = await runPrometheus(source, preset, workDir);
    if (!transformed.trim()) throw new Error('Obfuscator boş çıktı döndürdü.');
    const output = `${RAYS_CREDIT}\n\n${transformed}`;
    return {
      output,
      stats: {
        originalBytes: Buffer.byteLength(source, 'utf8'),
        outputBytes: Buffer.byteLength(output, 'utf8'),
        engine: engine === 'mjolnir' ? 'Mjolnir (experimental)' : 'Prometheus',
        preset: engine === 'mjolnir' ? 'Mjolnir default pipeline' : preset
      }
    };
  } catch (error) {
    const detail = String(error.stderr || error.message || 'Bilinmeyen motor hatası')
      .replace(/\u001b\[[0-9;]*m/g, '').slice(0, 900);
    throw new Error(`${engine === 'mjolnir' ? 'Mjolnir' : 'Prometheus'} işlemi başarısız: ${detail}`);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
}

module.exports = { obfuscate };
        
