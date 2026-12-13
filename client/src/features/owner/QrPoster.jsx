import { LoaderCircle, Printer } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import Card from '../../components/ui/Card.jsx';
import LinkButton from '../../components/ui/LinkButton.jsx';
import { useAuth } from '../../hooks/useAuth.js';
import { markSetup } from '../../lib/setupStorage.js';

const STEPS = [
  'Scan with your phone camera',
  'Order from your phone',
  'Pay after eating: UPI or cash',
];

const SETUP_STEPS = [
  'Print it on A4 paper, in colour if you can.',
  'Put it where customers wait: the menu board, the counter or the tables.',
  'Scan it once with your own phone to check that your menu opens.',
];

// Printable poster for the menu board. The QR is drawn as an image (data: URL), which the
// Content-Security-Policy allows and which needs no innerHTML.
export default function QrPoster() {
  const { restaurant } = useAuth();
  const menuUrl = `${window.location.origin}/m/${restaurant.slug}`;
  const [qr, setQr] = useState({ status: 'loading', dataUrl: '' });

  // First-day checklist: the owner has seen the poster.
  useEffect(() => markSetup(restaurant.id, { qr: true }), [restaurant.id]);

  useEffect(() => {
    let isCurrent = true;
    QRCode.toDataURL(menuUrl, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 720,
      color: { dark: '#1C1917', light: '#FFFFFF' },
    })
      .then((dataUrl) => isCurrent && setQr({ status: 'ready', dataUrl }))
      .catch(() => isCurrent && setQr({ status: 'error', dataUrl: '' }));
    return () => {
      isCurrent = false;
    };
  }, [menuUrl]);

  return (
    <>
      <div className="flex flex-col gap-1 print:hidden">
        <p className="hidden text-eyebrow font-semibold text-text-muted uppercase lg:block">
          {restaurant.name}
        </p>
        <h1 className="text-h1">QR poster</h1>
        <p className="text-text-muted">
          Print it and put it on your menu board or tables. The QR keeps working even if you change
          the menu or the café name.
        </p>
      </div>

      {/* From 1024px the poster sits on the left and the steps and buttons beside it. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] print:block">
        <article className="mx-auto flex w-full max-w-[480px] flex-col items-center gap-5 overflow-hidden rounded-card border border-border bg-surface pb-6 text-center [print-color-adjust:exact] print:max-w-none print:border-0">
          <div className="flex w-full flex-col items-center gap-3 bg-night px-6 py-7 text-white">
            {restaurant.logoUrl && (
              <img
                src={restaurant.logoUrl}
                alt=""
                className="size-20 rounded-full border-4 border-white bg-white object-cover"
              />
            )}
            <h2 className="w-full text-h1 break-words print:text-display">{restaurant.name}</h2>
            {restaurant.tagline && (
              <p className="w-full break-words text-white/85">{restaurant.tagline}</p>
            )}
          </div>
          <p className="px-6 font-serif text-h2">Scan to see the menu and order</p>
          {qr.status === 'loading' && (
            <div className="flex aspect-square w-full max-w-[320px] items-center justify-center">
              <LoaderCircle size={24} className="animate-spin text-primary" aria-hidden="true" />
              <span className="sr-only">Making your QR code…</span>
            </div>
          )}
          {qr.status === 'error' && (
            <Alert>Could not make the QR code. Please reload the page.</Alert>
          )}
          {qr.status === 'ready' && (
            // Padding sits on the wrapper: on the image itself it squeezes the QR out of square.
            <div className="w-full max-w-[328px] px-6 print:max-w-[calc(110mm+3rem)]">
              <img
                src={qr.dataUrl}
                alt={`QR code that opens ${menuUrl}`}
                className="aspect-square w-full"
              />
            </div>
          )}
          <ol className="flex flex-col gap-1 px-6 text-left">
            {STEPS.map((step, index) => (
              <li key={step} className="flex gap-2">
                <span className="font-bold text-accent tabular-nums">{index + 1}.</span>
                {step}
              </li>
            ))}
          </ol>
          <p className="px-6 text-sm break-all text-text-muted">{menuUrl}</p>
        </article>

        <Card className="flex flex-col gap-5 print:hidden">
          <h2 className="text-h2">Put it up in three steps</h2>
          <ol className="flex flex-col gap-3">
            {SETUP_STEPS.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent tabular-nums">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
          <div className="flex flex-col gap-2">
            <Button onClick={() => window.print()} disabled={qr.status !== 'ready'}>
              <Printer size={24} aria-hidden="true" />
              Print poster
            </Button>
            <LinkButton href={`/m/${restaurant.slug}`} isExternal>
              Open menu link
            </LinkButton>
          </div>
        </Card>
      </div>
    </>
  );
}
