
export enum Position {
  TopLeft = 'top-left',
  TopRight = 'top-right',
  BottomLeft = 'bottom-left',
  BottomRight = 'bottom-right',
  Center = 'center',
}

export interface WatermarkOptions {
  files: File[];
  qrBlob: File | null;
  qrWidth: number;
  qrScale: number;
  qrPosition: Position;
  qrMargin: number;
  text: string;
  textSize: number;
  textScale: number;
  textOpacity: number;
  textColor: string;
  textBold: boolean;
  textShadow: boolean;
  textPosition: Position;
  textMargin: number;
  textBgColor: string;
  textBgOpacity: number;
  suffix: string;
}

export interface ProcessedImage {
  name: string;
  blob: Blob;
  url: string;
}

export interface ProcessingState {
  done: number;
  total: number;
  filename: string;
  status: 'idle' | 'processing' | 'done' | 'error';
  error?: string;
}
