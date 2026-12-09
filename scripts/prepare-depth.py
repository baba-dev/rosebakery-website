"""Offline depth estimation. Source images and output textures stay local."""
import hashlib
import json
from pathlib import Path
import numpy as np
from PIL import Image
import torch
from transformers import AutoImageProcessor, AutoModelForDepthEstimation

MODEL = "depth-anything/Depth-Anything-V2-Small-hf"
REVISION = "b4769fd619394250528294b658587285526fab1c"
ROOT = Path(__file__).resolve().parents[1]
def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
    torch.set_num_threads(4)
    processor = AutoImageProcessor.from_pretrained(MODEL, revision=REVISION, trust_remote_code=False)
    model = AutoModelForDepthEstimation.from_pretrained(MODEL, revision=REVISION, trust_remote_code=False, use_safetensors=True).eval()
    manifest = json.loads((ROOT / "media/generated/manifest.json").read_text())
    output = {}
    for scene, entry in manifest.items():
        for variant in ("desktop", "mobile", "rtl"):
            if variant not in entry:
                continue
            source = entry[variant]
            input_path = ROOT / "public" / source["src"].lstrip("/")
            with Image.open(input_path) as opened:
                im = opened.convert("RGB")
            width = min(768, im.width)
            height = max(1, round(width * im.height / im.width))
            with torch.inference_mode():
                prediction = model(**processor(images=im, return_tensors="pt")).predicted_depth
                depth = torch.nn.functional.interpolate(prediction.unsqueeze(1), size=(height, width), mode="bicubic", align_corners=False)[0, 0].cpu().numpy()
            if not np.isfinite(depth).all():
                raise ValueError(f"Nonfinite depth: {scene}/{variant}")
            low, high = np.percentile(depth, [2, 98])
            if high - low < 1e-6:
                raise ValueError(f"Flat depth: {scene}/{variant}")
            pixels = np.rint(np.clip((depth - low) / (high - low), 0, 1) * 255).astype(np.uint8)
            if np.unique(pixels).size < 32:
                raise ValueError(f"Insufficient depth detail: {scene}/{variant}")
            path = ROOT / "public/media/depth" / scene / f"{variant}.png"
            path.parent.mkdir(parents=True, exist_ok=True)
            Image.fromarray(pixels, mode="L").save(path, optimize=True)
            if path.stat().st_size > 350000:
                raise ValueError(f"Depth texture budget exceeded: {path}")
            output[f"{scene}-{variant}"] = {
                "scene": scene, "variant": variant, "kind": "estimated-relative-inverse-depth",
                "model": MODEL, "revision": REVISION, "license": "Apache-2.0",
                "source": source["src"], "sourceSha256": sha(input_path),
                "src": "/" + path.relative_to(ROOT / "public").as_posix(),
                "width": width, "height": height, "bytes": path.stat().st_size, "sha256": sha(path),
                "encoding": "8-bit grayscale; white nearer, black farther; percentile-normalized per image",
                "levels": int(np.unique(pixels).size),
                "alignment": "same crop as source poster; top-left origin; no metric scale"
            }
            print(f"{scene}/{variant}: {width}x{height}, {path.stat().st_size} bytes", flush=True)
    (ROOT / "media/generated/depth.json").write_text(json.dumps(output, indent=2) + "\n")

if __name__ == "__main__":
    main()
