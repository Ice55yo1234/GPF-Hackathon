import React, { useState } from 'react';
import { formatCompactTHB, formatTHB } from '../utils/gpfCalculator';
import type { YearlyProjectionPoint } from '../types/lifeshift';

interface ComparisonAreaChartProps {
  baselineTimeline: YearlyProjectionPoint[];
  simulatedTimeline: YearlyProjectionPoint[];
}

export const ComparisonAreaChart: React.FC<ComparisonAreaChartProps> = ({
  baselineTimeline,
  simulatedTimeline,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (simulatedTimeline.length === 0) return null;

  const width = 760;
  const height = 270;
  const pad = { top: 24, right: 24, bottom: 36, left: 64 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxBase = baselineTimeline[baselineTimeline.length - 1]?.totalFund ?? 0;
  const maxSim = simulatedTimeline[simulatedTimeline.length - 1]?.totalFund ?? 0;
  const maxY = Math.max(maxBase, maxSim, 500_000) * 1.12;

  const xForIndex = (i: number) => {
    if (simulatedTimeline.length <= 1) return pad.left + plotW / 2;
    return pad.left + (i / (simulatedTimeline.length - 1)) * plotW;
  };

  const yForValue = (val: number) => {
    const ratio = Math.min(1, Math.max(0, val / maxY));
    return pad.top + plotH - ratio * plotH;
  };

  const buildLine = (pts: YearlyProjectionPoint[]) =>
    pts.map((p, i) => `${xForIndex(i).toFixed(1)},${yForValue(p.totalFund).toFixed(1)}`).join(' L ');

  const buildArea = (pts: YearlyProjectionPoint[]) => {
    const topPts = pts.map((p, i) => `${xForIndex(i).toFixed(1)},${yForValue(p.totalFund).toFixed(1)}`);
    const botPts = [...pts]
      .reverse()
      .map((_, idx) => {
        const origIdx = pts.length - 1 - idx;
        return `${xForIndex(origIdx).toFixed(1)},${yForValue(0).toFixed(1)}`;
      });
    return `M ${topPts.join(' L ')} L ${botPts.join(' L ')} Z`;
  };

  const yTicks = [0, 0.5, 1].map((t) => Math.round(maxY * t));
  const xLabelStep = Math.max(1, Math.floor((simulatedTimeline.length - 1) / 5));

  const idx = hoverIdx ?? simulatedTimeline.length - 1;
  const activeSim = simulatedTimeline[idx];
  const activeBase = baselineTimeline[idx] ?? activeSim;
  const delta = activeSim.totalFund - activeBase.totalFund;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
          marginBottom: 10,
          fontSize: '0.94rem',
          color: 'var(--text-secondary)',
        }}
      >
        <div>
          ณ อายุ <strong>{activeSim.age} ปี</strong>: แผนที่เลือก{' '}
          <strong className="tabular-nums" style={{ color: 'var(--royal-blue)' }}>
            {formatCompactTHB(activeSim.totalFund)}
          </strong>{' '}
          (สะสมพื้นฐานเดิม {formatCompactTHB(activeBase.totalFund)})
        </div>
        {delta !== 0 && (
          <span
            className="tabular-nums"
            style={{
              fontWeight: 700,
              color: delta >= 0 ? 'var(--emerald-dark)' : 'var(--danger)',
            }}
          >
            {delta >= 0 ? '+' : ''}
            {formatTHB(delta)} บาท
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-label="กราฟเปรียบเทียบเงินก้อน กบข. ระหว่างสะสมพื้นฐานเดิมกับแผนที่เลือก"
      >
        <defs>
          <linearGradient id="emeraldAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#059669" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#059669" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="royalAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0B4F9F" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0B4F9F" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick, i) => {
          const y = yForValue(tick);
          const label =
            tick >= 1_000_000
              ? `${(tick / 1_000_000).toFixed(1)} ล้าน`
              : tick >= 1_000
              ? `${Math.round(tick / 1_000)} พัน`
              : '0';
          return (
            <g key={i}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="#E4ECF4" strokeWidth={1} />
              <text x={pad.left - 10} y={y + 4} textAnchor="end" fontSize="11.5" fill="#687B90">
                {label}
              </text>
            </g>
          );
        })}

        <path d={buildArea(simulatedTimeline)} fill="url(#emeraldAreaGrad)" />
        <path d={buildArea(baselineTimeline)} fill="url(#royalAreaGrad)" />

        <path
          d={`M ${buildLine(baselineTimeline)}`}
          fill="none"
          stroke="#0B4F9F"
          strokeWidth={2.2}
          strokeDasharray="6 4"
        />
        <path
          d={`M ${buildLine(simulatedTimeline)}`}
          fill="none"
          stroke="#059669"
          strokeWidth={3}
        />

        {simulatedTimeline.map((p, i) => {
          const isEdge = i === 0 || i === simulatedTimeline.length - 1;
          if (!isEdge && i % xLabelStep !== 0) return null;
          return (
            <text
              key={p.yearIndex}
              x={xForIndex(i)}
              y={height - 10}
              textAnchor="middle"
              fontSize="12"
              fill="#435468"
            >
              อายุ {p.age}
            </text>
          );
        })}

        {simulatedTimeline.map((p, i) => {
          const x = xForIndex(i);
          const basePt = baselineTimeline[i] ?? p;
          const sliceW = simulatedTimeline.length > 1 ? plotW / (simulatedTimeline.length - 1) : plotW;
          return (
            <g key={p.yearIndex}>
              {hoverIdx === i && (
                <>
                  <line
                    x1={x}
                    y1={pad.top}
                    x2={x}
                    y2={pad.top + plotH}
                    stroke="#0B4F9F"
                    strokeOpacity={0.35}
                    strokeWidth={1.2}
                  />
                  <circle
                    cx={x}
                    cy={yForValue(basePt.totalFund)}
                    r={5}
                    fill="#0B4F9F"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                  <circle
                    cx={x}
                    cy={yForValue(p.totalFund)}
                    r={6}
                    fill="#059669"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                </>
              )}
              <rect
                x={x - sliceW / 2}
                y={pad.top}
                width={Math.max(12, sliceW)}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoverIdx(i)}
                onMouseLeave={() => setHoverIdx(null)}
                style={{ cursor: 'crosshair' }}
              />
            </g>
          );
        })}
      </svg>

      <div style={{ display: 'flex', gap: 22, marginTop: 10, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <span style={{ width: 12, height: 12, borderRadius: 4, background: '#059669', display: 'inline-block' }} />
          แผนส่วนตัวของคุณ
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
          <span style={{ width: 14, height: 4, borderRadius: 2, background: '#0B4F9F', display: 'inline-block' }} />
          สะสมพื้นฐาน 3% เดิม
        </span>
      </div>
    </div>
  );
};
