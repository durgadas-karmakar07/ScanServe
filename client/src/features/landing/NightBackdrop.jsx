// Decoration behind the dark landing sections: a faint grid and two soft glows, orange and
// olive. Purely visual, so it is hidden from screen readers.
export default function NightBackdrop() {
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,var(--color-bg)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-bg)_1px,transparent_1px)] bg-size-[64px_64px] opacity-[0.05]"
      />
      <div
        aria-hidden="true"
        className="absolute -top-48 left-1/2 -z-10 size-[44rem] -translate-x-1/2 rounded-full bg-accent/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-56 -left-40 -z-10 size-[36rem] rounded-full bg-primary/60 blur-3xl"
      />
    </>
  );
}
