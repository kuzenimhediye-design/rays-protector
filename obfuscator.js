// obfuscator.js — Lua script obfuscator (RAYS)
// Regex/heuristic based (no full Lua parser), good enough for typical exploit/GUI scripts.
// Every call is randomized: different XOR key + different stub variable names each time,
// so re-obfuscating the same input twice never produces the same output.

const crypto = require("crypto");

const LUA_KEYWORDS = new Set([
  "and","break","do","else","elseif","end","false","for","function","goto","if","in",
  "local","nil","not","or","repeat","return","then","true","until","while",
  "self","game","workspace","script","shared","_G","Instance","Vector3","Vector2",
  "CFrame","Color3","UDim2","UDim","Enum","wait","task","spawn","delay","tick",
  "pcall","pairs","ipairs","print","warn","error","type","typeof","tostring","tonumber",
  "string","table","math","os","coroutine","bit32","select","rawget","rawset","rawequal",
  "setmetatable","getmetatable","unpack","require","loadstring","getgenv","getrenv",
  "syn","Drawing","identifyexecutor","httprequest"
]);

function randHex(n = 4) {
  return crypto.randomBytes(n).toString("hex");
}

function randVarName() {
  return `_0x${randHex(3)}`;
}

// Best-effort comment strip: drops full-line "--" comments and "--[[ ... ]]" blocks.
// Does not try to be string-literal-aware beyond simple heuristics — fine for typical scripts,
// but hand-review anything with "--" sequences inside long strings.
function stripComments(src) {
  src = src.replace(/--\[(=*)\[[\s\S]*?\]\1\]/g, "");
  src = src
    .split("\n")
    .map((line) => {
      const idx = line.indexOf("--");
      if (idx === -1) return line;
      const before = line.slice(0, idx);
      const quotes = (before.match(/["']/g) || []).length;
      if (quotes % 2 !== 0) return line; // looks like -- is inside a string, leave it
      return before;
    })
    .join("\n");
  return src;
}

// Renames `local <name>` declarations (and their repeated use) to random identifiers.
// Skips keywords/known globals/API names so game references stay intact.
function renameLocals(src) {
  const declRe = /\blocal\s+((?:[A-Za-z_]\w*\s*,\s*)*[A-Za-z_]\w*)/g;
  const found = new Set();
  let m;
  while ((m = declRe.exec(src))) {
    m[1].split(",").forEach((n) => found.add(n.trim()));
  }

  const map = new Map();
  for (const name of found) {
    if (LUA_KEYWORDS.has(name) || name.length === 0) continue;
    map.set(name, randVarName());
  }

  let out = src;
  for (const [orig, fresh] of map.entries()) {
    const wordRe = new RegExp(`\\b${orig.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "g");
    out = out.replace(wordRe, fresh);
  }
  return { code: out, renamedCount: map.size };
}

// Turns a byte into its \ddd Lua string-escape form.
function byteToEscape(b) {
  return `\\${b}`;
}

function xorEncodeToLuaLiteral(str, key) {
  const buf = Buffer.from(str, "utf8");
  let escaped = "";
  for (let i = 0; i < buf.length; i++) {
    escaped += byteToEscape(buf[i] ^ key);
  }
  return escaped;
}

// Wraps the (already renamed) source in a randomized self-decoding loader.
function buildStub(originalSource) {
  const key = 1 + Math.floor(Math.random() * 254); // 1-254, avoid 0
  const literal = xorEncodeToLuaLiteral(originalSource, key);

  const vKey = randVarName();
  const vData = randVarName();
  const vBuf = randVarName();
  const vI = randVarName();
  const vExec = randVarName();

  // A little inert noise so every output also differs structurally, not just by key/names.
  const junkName = randVarName();
  const junkVal = Math.floor(Math.random() * 100000);

  return [
    `-- RAYS obfuscated script (regen each time: do not diff against previous versions)`,
    `local ${junkName} = ${junkVal}`,
    `local ${vKey} = ${key}`,
    `local ${vData} = "${literal}"`,
    `local ${vBuf} = {}`,
    `for ${vI} = 1, #${vData} do`,
    `    ${vBuf}[${vI}] = string.char(bit32.bxor(string.byte(${vData}, ${vI}), ${vKey}))`,
    `end`,
    `local ${vExec} = loadstring(table.concat(${vBuf}))`,
    `if ${vExec} then ${vExec}() end`
  ].join("\n");
}

/**
 * obfuscate(source) -> { output, stats }
 * source: raw Lua source as a string
 */
function obfuscate(source) {
  if (typeof source !== "string" || !source.trim()) {
    throw new Error("Boş kod obfuscate edilemez.");
  }
  const noComments = stripComments(source);
  const { code: renamed, renamedCount } = renameLocals(noComments);
  const output = buildStub(renamed);
  return {
    output,
    stats: {
      originalBytes: Buffer.byteLength(source, "utf8"),
      outputBytes: Buffer.byteLength(output, "utf8"),
      renamedLocals: renamedCount
    }
  };
}

module.exports = { obfuscate };
