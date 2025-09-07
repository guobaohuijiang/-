// FIX: The 'Position' enum is used as a value in the `computeXY` function, so it must be imported without `type`.
import { Position } from '../types';
import type { WatermarkOptions, ProcessedImage } from '../types';

const loadImageFromBlob = (blob: Blob): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
};

const computeXY = (baseW: number, baseH: number, overlayW: number, overlayH: number, position: Position, margin: number) => {
  switch (position) {
    case Position.TopLeft: return { x: margin, y: margin };
    case Position.TopRight: return { x: Math.max(baseW - overlayW - margin, 0), y: margin };
    case Position.BottomLeft: return { x: margin, y: Math.max(baseH - overlayH - margin, 0) };
    case Position.Center: return { x: Math.max((baseW - overlayW) / 2, 0), y: Math.max((baseH - overlayH) / 2, 0) };
    case Position.BottomRight:
    default: return { x: Math.max(baseW - overlayW - margin, 0), y: Math.max(baseH - overlayH - margin, 0) };
  }
};

export const processImages = async (
  options: WatermarkOptions,
  onProgress: (state: { done: number; total: number; filename: string; state: 'done' | 'skip' }) => void
): Promise<Omit<ProcessedImage, 'url'>[]> => {
  const results: Omit<ProcessedImage, 'url'>[] = [];
  const files = options.files;
  const qrImage = options.qrBlob ? await loadImageFromBlob(options.qrBlob) : null;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    if (!file.type.startsWith('image/')) {
      onProgress({ done: i + 1, total: files.length, filename: file.name, state: 'skip' });
      continue;
    }
    const baseImg = await loadImageFromBlob(file);
    const canvas = document.createElement('canvas');
    canvas.width = baseImg.naturalWidth;
    canvas.height = baseImg.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.drawImage(baseImg, 0, 0);

    // Draw QR image
    if (qrImage) {
      const targetW = options.qrWidth > 0 ? options.qrWidth : Math.max(1, Math.round(canvas.width * options.qrScale));
      const ratio = qrImage.naturalHeight > 0 ? qrImage.naturalWidth / qrImage.naturalHeight : 1;
      const w = targetW;
      const h = Math.round(w / ratio);
      const pos = computeXY(canvas.width, canvas.height, w, h, options.qrPosition, options.qrMargin);
      ctx.globalAlpha = 1.0;
      ctx.drawImage(qrImage, pos.x, pos.y, w, h);
    }

    // Draw text watermark
    if (options.text && options.text.trim() !== '') {
      ctx.save();
      const fontSize = options.textSize > 0 ? options.textSize : Math.max(12, Math.round(canvas.width * options.textScale));
      const fontFamily = 'sans-serif';
      ctx.font = `${options.textBold ? 'bold ' : ''}${fontSize}px ${fontFamily}`;
      ctx.textBaseline = 'middle';
      const metrics = ctx.measureText(options.text);
      const padding = fontSize * 0.4;
      const textW = Math.ceil(metrics.width);
      const textH = Math.ceil(metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent);
      const bgW = textW + padding;
      const bgH = textH + padding;
      
      const pos = computeXY(canvas.width, canvas.height, bgW, bgH, options.textPosition, options.textMargin);
      
      // Draw background
      if (options.textBgOpacity > 0) {
        ctx.globalAlpha = options.textBgOpacity;
        ctx.fillStyle = options.textBgColor;
        ctx.fillRect(pos.x, pos.y, bgW, bgH);
      }

      // Draw text
      ctx.globalAlpha = options.textOpacity;
      ctx.fillStyle = options.textColor;
      if (options.textShadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
      }
      ctx.fillText(options.text, pos.x + padding / 2, pos.y + bgH / 2);
      ctx.restore();
    }

    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
    if (blob) {
      const outName = file.name.replace(/(\.[^.]+)$/i, `${options.suffix || '_wmqr'}$1`);
      results.push({ name: outName, blob });
    }
    onProgress({ done: i + 1, total: files.length, filename: file.name, state: 'done' });
  }
  return results;
};

export const exportAll = async (results: ProcessedImage[]): Promise<void> => {
  // @ts-ignore
  if ('showDirectoryPicker' in window) {
    try {
      // @ts-ignore
      const dir = await window.showDirectoryPicker();
      for (const item of results) {
        const fileHandle = await dir.getFileHandle(item.name, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(item.blob);
        await writable.close();
      }
      alert('所有文件已成功保存到您选择的目录中。');
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        console.error(err);
        alert('保存文件时发生错误。');
      }
    }
  } else {
    alert('您的浏览器不支持目录保存功能，请逐个下载文件。');
  }
};
