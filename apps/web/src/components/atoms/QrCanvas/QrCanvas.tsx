import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface Props {
  payload: string;
  size?: number;
  label?: string;
}

export function QrCanvas({ payload, size = 188, label = 'Código QR CoDi' }: Props) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setError(null);
    QRCode.toDataURL(payload, {
      width: size * 2,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#111111', light: '#ffffff' }
    })
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setError('No fue posible renderizar el QR.');
      });
    return () => {
      active = false;
    };
  }, [payload, size]);

  return (
    <div className="qr-canvas-box" style={{ width: size, height: size }}>
      {dataUrl ? (
        <img src={dataUrl} alt={label} width={size} height={size} />
      ) : (
        <span className="qr-canvas-fallback">{error ?? 'Generando QR…'}</span>
      )}
    </div>
  );
}
