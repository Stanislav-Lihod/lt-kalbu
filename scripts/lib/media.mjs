import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

export const SETTINGS = {
  audioBitrate: 65536,

  maxEdge: 1200,

  quality: 82,
  alphaQuality: 90,

  losslessMaxPixels: 2_000_000,

  losslessMaxRatio: 2.5,
};

const AUDIO_EXT = new Set([".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg"]);
const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg"]);

const stats = {
  enabled: false,
  encoded: 0,
  skipped: 0,
  failed: 0,
  sourceBytes: 0,
  outputBytes: 0,
  byKind: {
    audio: { count: 0, sourceBytes: 0, outputBytes: 0 },
    image: { count: 0, sourceBytes: 0, outputBytes: 0 },
  },
};

export function getStats() {
  return stats;
}

let tools = null;

function available(command, args) {
  const result = spawnSync(command, args, { stdio: "ignore" });
  return !result.error || result.error.code !== "ENOENT";
}

function checkTools(warn) {
  if (tools) return tools;
  tools = {
    afconvert: available("afconvert", ["-h"]),
    cwebp: available("cwebp", ["-version"]),
  };
  if (!tools.afconvert) warn?.("afconvert introuvable : audio laissé en MP3");
  if (!tools.cwebp)
    warn?.(
      "cwebp introuvable : images laissées telles quelles (brew install webp)",
    );
  stats.enabled = tools.afconvert || tools.cwebp;
  return tools;
}

function pngSize(buf) {
  if (buf.length < 24 || buf.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function jpegSize(absPath) {
  try {
    const out = execFileSync(
      "sips",
      ["-g", "pixelWidth", "-g", "pixelHeight", absPath],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
      },
    );
    const width = Number(/pixelWidth:\s*(\d+)/.exec(out)?.[1] ?? 0);
    const height = Number(/pixelHeight:\s*(\d+)/.exec(out)?.[1] ?? 0);
    return width && height ? { width, height } : null;
  } catch {
    return null;
  }
}

function run(command, args) {
  execFileSync(command, args, { stdio: "ignore" });
}

export function optimizeMedia({ hash, absPath, ext, cacheDir, buf, warn }) {
  const kind = AUDIO_EXT.has(ext)
    ? "audio"
    : IMAGE_EXT.has(ext)
      ? "image"
      : null;
  if (!kind) return null;

  const available = checkTools(warn ?? ((msg) => console.warn("! " + msg)));
  if (kind === "audio" && !available.afconvert) return null;
  if (kind === "image" && !available.cwebp) return null;

  const outExt = kind === "audio" ? ".m4a" : ".webp";
  fs.mkdirSync(cacheDir, { recursive: true });
  const cached = path.join(cacheDir, hash + outExt);
  const source = buf ?? fs.readFileSync(absPath);

  let output;
  if (fs.existsSync(cached)) {
    output = fs.readFileSync(cached);
  } else {
    const tmp = path.join(cacheDir, `${hash}.${process.pid}.tmp${outExt}`);
    try {
      if (kind === "audio") {
        run("afconvert", [
          "-f",
          "m4af",
          "-d",
          "aac",
          "-b",
          String(SETTINGS.audioBitrate),
          "-q",
          "127",
          absPath,
          tmp,
        ]);
      } else {
        encodeImage({ input: absPath, output: tmp, ext, source });
      }
      output = fs.readFileSync(tmp);
    } catch {
      stats.failed++;
      fs.rmSync(tmp, { force: true });
      stats.sourceBytes += source.length;
      stats.outputBytes += source.length;
      return null;
    }
    fs.rmSync(tmp, { force: true });
    fs.writeFileSync(cached, output);
  }

  // Filet de sécurité : jamais plus lourd que l'original.
  if (!output.length || output.length >= source.length) {
    stats.skipped++;
    stats.sourceBytes += source.length;
    stats.outputBytes += source.length;
    return null;
  }

  stats.encoded++;
  stats.sourceBytes += source.length;
  stats.outputBytes += output.length;
  stats.byKind[kind].count++;
  stats.byKind[kind].sourceBytes += source.length;
  stats.byKind[kind].outputBytes += output.length;

  return { buf: output, ext: outExt };
}

/**
 * Deux candidats pour les PNG : lossless (texte net) et lossy. Le lossless est
 * retenu quand il n'est pas beaucoup plus lourd — en pratique pour les bandes
 * de texte, alors que les photos tombent sur le lossy. Pas besoin de deviner
 * le type d'image.
 */
function encodeImage({ input, output, ext, source }) {
  const size = ext === ".png" ? pngSize(source) : jpegSize(input);
  const base = ["-quiet", "-m", "6", "-metadata", "none"];
  if (size && size.width > SETTINGS.maxEdge) {
    base.push("-resize", String(SETTINGS.maxEdge), "0");
  }
  const lossy = [
    ...base,
    "-q",
    String(SETTINGS.quality),
    "-alpha_q",
    String(SETTINGS.alphaQuality),
  ];

  const pixels = size ? size.width * size.height : 0;
  const tryLossless =
    ext === ".png" && pixels > 0 && pixels <= SETTINGS.losslessMaxPixels;
  if (tryLossless) {
    const losslessOut = output + ".lossless";
    try {
      run("cwebp", [...base, "-lossless", "-z", "9", input, "-o", losslessOut]);
      run("cwebp", [...lossy, input, "-o", output]);
      const losslessSize = fs.statSync(losslessOut).size;
      const lossySize = fs.statSync(output).size;
      if (losslessSize <= lossySize * SETTINGS.losslessMaxRatio) {
        fs.renameSync(losslessOut, output);
      }
      fs.rmSync(losslessOut, { force: true });
      return;
    } catch {
      fs.rmSync(losslessOut, { force: true });
    }
  }

  run("cwebp", [...lossy, input, "-o", output]);
}
