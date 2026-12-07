
export default function Logo({ size = 56 }: { size?: number }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <div className="rounded-full flex items-center justify-center text-white font-light" style={{ width: size, height: size, background: "linear-gradient(180deg,#7B0091 0%,#E91E8C 100%)", fontSize: size * 0.55 }}>O</div>
        <span className="absolute rounded-full bg-magenta" style={{ width: 6, height: 6, top: -2, left: 6 }} />
        <span className="absolute rounded-full bg-primary" style={{ width: 4, height: 4, top: 4, left: -2 }} />
        <span className="absolute rounded-full bg-magenta" style={{ width: 3, height: 3, top: 10, left: -6 }} />
      </div>
      <div className="text-navy font-light tracking-wide mt-1" style={{ fontSize: size * 0.42 }}>Oraldents</div>
    </div>
  );
}
