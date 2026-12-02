// A screenshot inside a simple phone, tablet or laptop outline. The screen keeps the
// screenshot's own shape and shows it from the top, like a page that has just opened.
const FRAMES = {
  phone: { frame: 'rounded-[2.75rem] p-2.5', screen: 'aspect-[390/844] rounded-[2.25rem]' },
  tablet: { frame: 'rounded-[2rem] p-3', screen: 'aspect-[1536/1080] rounded-[1.25rem]' },
  laptop: { frame: 'rounded-t-[1.5rem] p-3 pb-4', screen: 'aspect-[1920/1290] rounded-[0.6rem]' },
};

export default function DeviceFrame({ kind = 'phone', src, alt, isEager = false, className = '' }) {
  const { frame, screen } = FRAMES[kind];

  return (
    <figure className={className}>
      <div className={`bg-night shadow-device ring-1 ring-white/10 ${frame}`}>
        <img
          src={src}
          alt={alt}
          loading={isEager ? 'eager' : 'lazy'}
          fetchPriority={isEager ? 'high' : 'auto'}
          decoding="async"
          className={`block w-full bg-night-soft object-cover object-top ${screen}`}
        />
      </div>
      {kind === 'laptop' && (
        <div
          aria-hidden="true"
          className="relative left-1/2 h-3.5 w-[112%] -translate-x-1/2 rounded-b-2xl bg-night-soft"
        />
      )}
    </figure>
  );
}
