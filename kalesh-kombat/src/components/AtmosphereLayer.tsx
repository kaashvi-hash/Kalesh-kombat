interface AtmosphereLayerProps {
  accentColor?: string;
  showEmbers?: boolean;
}

const EMBERS = [
  { left: '8%', size: 2, dur: 11, delay: 0 },
  { left: '16%', size: 3, dur: 15, delay: 3 },
  { left: '27%', size: 2, dur: 12, delay: 1.5 },
  { left: '38%', size: 2, dur: 14, delay: 6 },
  { left: '49%', size: 3, dur: 16, delay: 2 },
  { left: '58%', size: 2, dur: 10, delay: 4.5 },
  { left: '66%', size: 3, dur: 13, delay: 1 },
  { left: '74%', size: 2, dur: 15, delay: 5 },
  { left: '83%', size: 2, dur: 12, delay: 2.5 },
  { left: '91%', size: 3, dur: 14, delay: 7 },
];

export function AtmosphereLayer({
  accentColor = '#8D101C',
  showEmbers = true,
}: AtmosphereLayerProps) {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {/* Subtle deep crimson smoke plumes */}
      <div
        className="absolute -left-1/4 top-1/4 w-[70vw] h-[70vh] rounded-full blur-[120px] animate-smoke-drift"
        style={{ background: `radial-gradient(circle, ${accentColor}48 0%, transparent 70%)` }}
      />
      <div
        className="absolute -right-1/5 -bottom-1/4 w-[65vw] h-[65vh] rounded-full blur-[130px] animate-smoke-drift"
        style={{
          background: 'radial-gradient(circle, rgba(198, 164, 91, 0.16) 0%, transparent 70%)',
          animationDelay: '-7s',
        }}
      />

      {/* Rising subtle metallic-gold embers */}
      {showEmbers &&
        EMBERS.map((e, i) => (
          <span
            key={i}
            className="absolute bottom-[-12px] rounded-full bg-[#E4C989]"
            style={{
              left: e.left,
              width: e.size,
              height: e.size,
              boxShadow: '0 0 8px rgba(198, 164, 91, 0.75)',
              animation: `emberRise ${e.dur}s linear ${e.delay}s infinite`,
              opacity: 0,
            }}
          />
        ))}

      {/* Cinematic vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, transparent 28%, rgba(9, 9, 13, 0.88) 100%)',
        }}
      />
    </div>
  );
}
