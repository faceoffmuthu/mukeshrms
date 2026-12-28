import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
const python =
  process.env.FACE_PYTHON ||
  fileURLToPath(
    new URL(
      process.platform === "win32" ? "./.venv/Scripts/python.exe" : "./.venv/bin/python",
      import.meta.url,
    ),
  );
const worker = fileURLToPath(new URL("./face.py", import.meta.url));
let running = 0;
export async function compareFaces(reference, capture) {
  if (!reference) return "reference";
  if (running >= 2) return "unavailable";
  running++;
  try {
    const image = await sharp(reference, { limitInputPixels: 40000000 })
      .rotate()
      .resize(960, 960, { fit: "inside", withoutEnlargement: true })
      .jpeg()
      .toBuffer();
    return await new Promise((resolve) => {
      const proc = execFile(
        python,
        ["-I", worker],
        { windowsHide: true, timeout: 15000, maxBuffer: 8192 },
        (error, out) => resolve(error ? "unavailable" : out.trim()),
      );
      proc.stdin.on("error", () => resolve("unavailable"));
      for (const frame of [image, capture]) {
        const size = Buffer.alloc(4);
        size.writeUInt32BE(frame.length);
        proc.stdin.write(size);
        proc.stdin.write(frame);
      }
      proc.stdin.end();
    });
  } catch {
    return "unavailable";
  } finally {
    running--;
  }
}
