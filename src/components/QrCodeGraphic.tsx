import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';
import { withBase } from '../utils/format.ts';

interface QrCodeGraphicProps {
  value: string;
  size?: number;
  alt?: string;
  downloadName?: string;
  className?: string;
}

export function QrCodeGraphic({
  value,
  size = 128,
  alt = 'QR code',
  downloadName,
  className = '',
}: QrCodeGraphicProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  const fullValue =
    value.startsWith('/') && typeof window !== 'undefined'
      ? `${window.location.origin}${withBase(value)}`
      : value;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(fullValue, {
      width: Math.max(size * 2, 240),
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#292525',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [fullValue, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-lg bg-[#FAF7F2] border border-[#292525]/10 animate-pulse ${className}`}
      />
    );
  }

  return (
    <div className={`inline-flex flex-col items-center gap-1.5 ${className}`}>
      <img
        src={dataUrl}
        alt={alt}
        width={size}
        height={size}
        className="rounded-lg border border-[#292525]/10 bg-white p-1"
      />
      {downloadName && (
        <a
          href={dataUrl}
          download={`${downloadName}.png`}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#641C32] hover:underline print:hidden"
        >
          <Download className="w-3 h-3" />
          Download PNG
        </a>
      )}
    </div>
  );
}
