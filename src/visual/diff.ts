import fs from "node:fs";
import path from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import type { VisualDiffResult } from "../types.js";

export interface DiffRegion {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function compareScreenshots(
  key: string,
  baselinePath: string,
  actualPath: string,
  diffPath: string,
  threshold = 0.12,
  maxDiffRatio = 0.01,
  region?: DiffRegion
): VisualDiffResult {
  if (!fs.existsSync(baselinePath)) {
    return {
      key,
      baselinePath,
      actualPath,
      diffPixels: 0,
      totalPixels: 0,
      diffRatio: 0,
      passed: true,
      missingBaseline: true,
    };
  }

  const baseImg = PNG.sync.read(fs.readFileSync(baselinePath));
  const actImg = PNG.sync.read(fs.readFileSync(actualPath));

  if (baseImg.width !== actImg.width || baseImg.height !== actImg.height) {
    const total = Math.max(baseImg.width * baseImg.height, actImg.width * actImg.height);
    return {
      key,
      baselinePath,
      actualPath,
      diffPixels: total,
      totalPixels: total,
      diffRatio: 1,
      passed: false,
    };
  }

  const width = region ? Math.min(region.width, baseImg.width - region.x) : baseImg.width;
  const height = region ? Math.min(region.height, baseImg.height - region.y) : baseImg.height;
  const diffImg = new PNG({ width, height });

  let baseData = baseImg.data;
  let actData = actImg.data;

  if (region) {
    const cropA = new PNG({ width, height });
    const cropB = new PNG({ width, height });
    PNG.bitblt(baseImg, cropA, region.x, region.y, width, height, 0, 0);
    PNG.bitblt(actImg, cropB, region.x, region.y, width, height, 0, 0);
    baseData = cropA.data;
    actData = cropB.data;
  }

  const diffPixels = pixelmatch(baseData, actData, diffImg.data, width, height, {
    threshold,
    includeAA: false,
  });

  const totalPixels = width * height;
  const diffRatio = totalPixels > 0 ? diffPixels / totalPixels : 0;

  if (diffPixels > 0) {
    fs.mkdirSync(path.dirname(diffPath), { recursive: true });
    fs.writeFileSync(diffPath, PNG.sync.write(diffImg));
  }

  return {
    key,
    baselinePath,
    actualPath,
    diffPath: diffPixels > 0 ? diffPath : undefined,
    diffPixels,
    totalPixels,
    diffRatio,
    passed: diffRatio <= maxDiffRatio,
  };
}

export function updateBaselineFromActual(actualPath: string, baselinePath: string): void {
  fs.mkdirSync(path.dirname(baselinePath), { recursive: true });
  fs.copyFileSync(actualPath, baselinePath);
}
