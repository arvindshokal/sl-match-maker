export default function PlayerSkillMeter({ batting, bowling }) {
  return (
    <div className="w-full">
      <div className="mb-1 flex justify-between font-data text-xs text-text-muted tabular-nums">
        <span>BAT {batting}%</span>
        <span>BOWL {bowling}%</span>
      </div>
      <div className="relative flex h-2 w-full overflow-hidden rounded-full bg-border">
        <div
          className="h-full bg-accent-a transition-[width] duration-500 ease-out"
          style={{ width: `${batting / 2}%` }}
        />
        <div
          className="ml-auto h-full bg-accent-b transition-[width] duration-500 ease-out"
          style={{ width: `${bowling / 2}%` }}
        />
      </div>
    </div>
  );
}
