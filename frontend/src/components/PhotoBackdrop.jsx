/**
 * Full-page river photograph used behind the console and sign-in screens.
 * A navy veil keeps text readable; `strength` sets how much of the photo shows.
 */
export default function PhotoBackdrop({ strength = "normal" }) {
  const veil =
    strength === "soft"
      ? "from-abyss-950/90 via-abyss-950/80 to-abyss-950/95"
      : "from-abyss-950/70 via-abyss-950/55 to-abyss-950/85";

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div
        className="pb-photo absolute inset-[-3%] bg-cover bg-center"
        style={{
          backgroundImage: "url(/photos/basin-aerial.jpg)",
          filter: "brightness(1.45) saturate(1.2)",
        }}
      />
      <div className={`absolute inset-0 bg-gradient-to-b ${veil}`} />
    </div>
  );
}
