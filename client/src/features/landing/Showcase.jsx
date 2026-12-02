import { Check } from 'lucide-react';
import { SHOWCASE } from './content.js';
import DeviceFrame from './DeviceFrame.jsx';
import SectionHeading from './SectionHeading.jsx';

const FRAME_WIDTH = {
  phone: 'w-full max-w-[18rem]',
  tablet: 'w-full max-w-[36rem]',
  laptop: 'w-[88%] max-w-[36rem]',
};

// One row per screen of the app: the real screenshot in its device, and what it does for
// customers, the kitchen and the owner. Rows alternate sides on wide screens.
export default function Showcase() {
  return (
    <section
      id="features"
      aria-labelledby="features-title"
      className="scroll-mt-18 bg-surface-warm"
    >
      <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-8 lg:py-28">
        <SectionHeading
          id="features-title"
          eyebrow="Features"
          title="Everything a small café needs. Nothing it doesn't."
          text="Shaped by a real café in Durgapur, for owners who cook, take orders and keep the accounts at the same time."
        />
        <div className="mt-16 flex flex-col gap-20 lg:gap-28">
          {SHOWCASE.map((item, index) => (
            <article key={item.title} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className={`flex justify-center ${index % 2 === 1 ? 'lg:order-2' : ''}`}>
                <DeviceFrame
                  kind={item.kind}
                  src={item.image}
                  alt={item.alt}
                  className={FRAME_WIDTH[item.kind]}
                />
              </div>
              <div className="flex flex-col items-start gap-5">
                <p className="text-eyebrow font-semibold text-accent uppercase">{item.eyebrow}</p>
                <h3 className="font-serif text-section text-balance lg:text-section-lg">
                  {item.title}
                </h3>
                <p className="text-lg text-text-muted">{item.text}</p>
                <ul className="flex flex-col gap-3">
                  {item.points.map((point) => (
                    <li key={point} className="flex items-start gap-3">
                      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                        <Check size={18} aria-hidden="true" />
                      </span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
