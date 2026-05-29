interface ScoreGaugeProps {
  score: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const sizes = {
  sm: { svg: 80, radius: 32, stroke: 8, text: "text-xl" },
  md: { svg: 96, radius: 40, stroke: 8, text: "text-2xl" },
  lg: { svg: 128, radius: 56, stroke: 12, text: "text-3xl" },
};

function getScoreColor(score: number): string {
  if (score >= 85) return "#10B981"; // green
  if (score >= 70) return "#F59E0B"; // yellow
  return "#EF4444"; // red
}

export function ScoreGauge({ score, size = "md", showLabel = false }: ScoreGaugeProps) {
  const { svg, radius, stroke, text } = sizes[size];
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  const color = getScoreColor(score);

  return (
    <div className="relative" style={{ width: svg, height: svg }}>
      <svg className="transform -rotate-90" width={svg} height={svg}>
        <circle
          cx={svg / 2}
          cy={svg / 2}
          r={radius}
          stroke="#E5E7EB"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={svg / 2}
          cy={svg / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`${text} font-bold`} style={{ color }}>
          {score}%
        </span>
        {showLabel && <span className="text-xs text-slate-500">Score</span>}
      </div>
    </div>
  );
}
