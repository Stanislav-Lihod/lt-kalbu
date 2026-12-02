import type { ReactNode } from 'react';

interface ProgressRingProps {
  value: number;
  total: number;
  label: string;
  size?: number;
  stroke?: number;
  className?: string;
  children?: ReactNode;
}

export function ProgressRing({
  value,
  total,
  label,
  size = 52,
  stroke = 3,
  className,
  children,
}: ProgressRingProps) {
  const clamped = total > 0 ? Math.min(value, total) : 0;
  const complete = total > 0 && clamped >= total;
  const radius = (size - stroke) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - (total > 0 ? clamped / total : 0));

  return (
    <div
      className={`ring${complete ? ' is-complete' : ''}${className ? ` ${className}` : ''}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={clamped}
      aria-label={label}
    >
      <svg className="ring__svg" viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="ring__track" cx={center} cy={center} r={radius} strokeWidth={stroke} />
        {clamped > 0 && (
          <circle
            className="ring__fill"
            cx={center}
            cy={center}
            r={radius}
            strokeWidth={stroke}
            transform={`rotate(-90 ${center} ${center})`}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        )}
      </svg>
      {children}
    </div>
  );
}
