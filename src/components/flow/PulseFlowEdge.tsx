import {
  BaseEdge,
  EdgeLabelRenderer,
  Position,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react'

import type { PulseEdgeData } from '@/components/flow/layout'

type PulseEdge = Edge<PulseEdgeData, 'pulseFlow'>

/** 自定义光纤脉冲边：多层柔光光纤 + 双层光晕流动粒子 + 高对比度吞吐胶囊。 */
export function PulseFlowEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<PulseEdge>) {
  // 顶对顶跨节点直通弧线（如 06 消费 → 08 上屏免审直入）：显式抬升弧顶，避免同高 Bezier 压在中间节点顶部。
  const isTopArch = sourcePosition === Position.Top && targetPosition === Position.Top
  const archControlY = Math.min(sourceY, targetY) - 86
  const [edgePath, labelX, labelY] = isTopArch
    ? [
        `M ${sourceX} ${sourceY} C ${sourceX} ${archControlY}, ${targetX} ${archControlY}, ${targetX} ${targetY}`,
        (sourceX + targetX) / 2,
        0.25 * Math.min(sourceY, targetY) + 0.75 * archControlY,
      ]
    : getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
      })

  const accent = data?.accent || 'var(--obs-primary)'
  const kind = data?.kind || 'main'
  const isDimmed = Boolean(data?.isDimmed)
  const isSpotlight = Boolean(data?.isSpotlight)
  const isAlert = Boolean(data?.isAlert)
  const flowing = data?.flowing ?? true

  const strokeWidth = isSpotlight ? 3.5 : kind === 'main' ? 2.4 : 1.6
  const opacity = isDimmed ? 0.14 : isSpotlight ? 1 : kind === 'main' ? 0.88 : 0.58
  const dash = kind === 'branch' || isAlert ? '5 5' : undefined

  const particleCount = isDimmed || !flowing ? 0 : kind === 'main' || isSpotlight ? 6 : 3
  const duration = isSpotlight ? 1.6 : isAlert ? 1.9 : kind === 'main' ? 2.4 : 3.2
  const radius = kind === 'main' ? (isSpotlight ? 4.4 : 3.5) : 2.6

  return (
    <>
      {/* 多层霓虹柔光光纤底层（不依赖外部 SVG filter，规避 Chromium 0x0 裁切问题） */}
      {!isDimmed && (kind === 'main' || isSpotlight || isAlert) && (
        <>
          <path
            d={edgePath}
            fill="none"
            stroke={accent}
            strokeWidth={strokeWidth * 4.2}
            strokeOpacity={isSpotlight ? 0.18 : 0.09}
            strokeLinecap="round"
            className="pointer-events-none"
          />
          <path
            d={edgePath}
            fill="none"
            stroke={accent}
            strokeWidth={strokeWidth * 2.4}
            strokeOpacity={isSpotlight ? 0.34 : 0.18}
            strokeLinecap="round"
            className="pointer-events-none"
          />
        </>
      )}

      {/* 主光纤路径 */}
      <BaseEdge
        id={id}
        path={edgePath}
        style={{
          stroke: accent,
          strokeWidth,
          strokeOpacity: opacity,
          strokeDasharray: dash,
        }}
      />

      {/* 双层光晕流动粒子（外层柔光圈 + 内核亮芯） */}
      {Array.from({ length: particleCount }, (_, idx) => {
        const beginOffset = -(idx * (duration / particleCount))
        return (
          <g key={idx} className="pointer-events-none">
            <circle r={radius * 2.2} fill={accent} fillOpacity={0.26}>
              <animateMotion
                dur={`${duration}s`}
                begin={`${beginOffset}s`}
                repeatCount="indefinite"
                path={edgePath}
              />
            </circle>
            <circle r={radius} fill={accent} fillOpacity={0.98}>
              <animateMotion
                dur={`${duration}s`}
                begin={`${beginOffset}s`}
                repeatCount="indefinite"
                path={edgePath}
              />
            </circle>
          </g>
        )
      })}

      {/* 吞吐 / 耗时胶囊标签（与原型 Edge Pill 样式一致） */}
      {data?.label && !isDimmed && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan pointer-events-none px-2.5 py-0.5 rounded-full text-xs font-mono whitespace-nowrap"
            style={{
              position: 'absolute',
              zIndex: isSpotlight ? 35 : 22,
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              background: 'rgba(14, 23, 42, 0.94)',
              border: `1px solid ${isSpotlight || isAlert ? accent : '#1e2e4d'}`,
              color: isAlert ? 'var(--obs-error)' : 'var(--obs-fg)',
              boxShadow: isSpotlight ? `0 0 14px -2px ${accent}` : '0 2px 8px rgba(5, 9, 20, 0.6)',
            }}
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}
