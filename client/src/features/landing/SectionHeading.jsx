// Eyebrow, serif title and an optional line of text at the top of a landing section.
export default function SectionHeading({ id, eyebrow, title, text, align = 'center' }) {
  const isCenter = align === 'center';

  return (
    <div
      className={`flex max-w-[44rem] flex-col gap-4 ${isCenter ? 'mx-auto items-center text-center' : 'items-start'}`}
    >
      <p className="text-eyebrow font-semibold text-accent uppercase">{eyebrow}</p>
      <h2 id={id} className="text-section text-balance lg:text-section-lg">
        {title}
      </h2>
      {text && <p className="text-lg text-text-muted">{text}</p>}
    </div>
  );
}
