import type { CSSProperties } from 'react'
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'

import type { StageNodeData } from '@/components/flow/layout'

type StageNode = Node<StageNodeData, 'telemetryStage'>

const POSITION_MAP: Record<'top' | 'right' | 'bottom' | 'left', Position> = {
  top: Position.Top,
  right: Position.Right,
  bottom: Position.Bottom,
  left: Position.Left,
}

/** 主链路核心指标节点（尺寸、对齐与发光质感 1:1 对齐原型，Header 严格单行不折行）。 */
export function TelemetryStageNode({ data, selected }: NodeProps<StageNode>) {
  const accent = data.isAlert ? 'var(--obs-error)' : data.accent
  const isSelected = selected || data.isSpotlight

  const nodeStyle: CSSProperties & { '--node-accent': string } = {
    width: data.width,
    height: data.height,
    '--node-accent': accent,
    background: 'color-mix(in srgb, var(--obs-card) 94%, transparent)',
    border: `1px solid ${isSelected ? accent : `color-mix(in srgb, ${accent} 35%, var(--obs-card-border))`}`,
    boxShadow: data.isSpotlight
      ? `0 0 0 2px ${accent}, 0 0 34px -2px color-mix(in srgb, ${accent} 65%, transparent)`
      : isSelected
        ? `0 0 0 2px color-mix(in srgb, ${accent} 55%, transparent), 0 0 28px -4px color-mix(in srgb, ${accent} 48%, transparent)`
        : `0 10px 28px -10px color-mix(in srgb, ${accent} 25%, transparent)`,
    opacity: data.isDimmed ? 0.24 : 1,
    filter: data.isDimmed ? 'saturate(0.35)' : undefined,
  }

  return (
    <div
      className={`obs-rf-node rounded-[14px] p-3 flex flex-col justify-between select-none ${
        data.isAlert ? 'node-alert-pulse' : ''
      }`}
      style={nodeStyle}
    >
      {data.handles.map((pos) => (
        <Handle
          key={pos}
          id={pos}
          type={pos === 'left' || pos === 'top' ? 'target' : 'source'}
          position={POSITION_MAP[pos]}
          style={{
            width: 10,
            height: 10,
            background: 'var(--obs-card)',
            border: `2px solid ${accent}`,
            boxShadow: `0 0 8px color-mix(in srgb, ${accent} 65%, transparent)`,
          }}
        />
      ))}

      {/* 节点 Header：强制单行不换行 */}
      <div className="flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap text-xs">
        <span className="font-mono font-semibold truncate min-w-0 whitespace-nowrap" style={{ color: accent }}>
          {data.stageTag}
        </span>
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ background: accent }}
        />
      </div>

      <div className="min-w-0">
        <div className="text-xs font-semibold text-[var(--obs-fg)] truncate whitespace-nowrap">
          {data.title}
        </div>
        <div className="flex flex-nowrap items-baseline gap-1.5 mt-0.5 whitespace-nowrap">
          <span
            className="text-xl font-bold mono-num shrink-0"
            style={{ color: data.warnValue ? 'var(--obs-error)' : 'var(--obs-fg)' }}
          >
            {data.mainText}
          </span>
          <span className="text-xs text-[var(--obs-muted)] truncate">{data.unitText}</span>
        </div>
      </div>

      <div className="pt-1.5 border-t border-[var(--obs-card-border)] space-y-0.5 text-xs">
        <div className="text-[var(--obs-muted)] truncate whitespace-nowrap">{data.sub1}</div>
        <div
          className="font-mono truncate whitespace-nowrap"
          style={{ color: data.warnValue ? 'var(--obs-warning)' : 'var(--obs-muted)' }}
        >
          {data.sub2}
        </div>
      </div>
    </div>
  )
}
