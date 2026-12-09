import type { CSSProperties } from 'react'
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'

import type { SinkNodeData } from '@/components/flow/layout'

type SinkNode = Node<SinkNodeData, 'branchSink'>

/** 下方收敛/异常分流节点及上方旁路汇入节点（Header 强制单行不换行）。 */
export function BranchSinkNode({ data, selected }: NodeProps<SinkNode>) {
  const accent = data.isAlert ? 'var(--obs-error)' : data.accent
  const isSelected = selected || data.isSpotlight

  const nodeStyle: CSSProperties & { '--node-accent': string } = {
    width: data.width,
    height: data.height,
    '--node-accent': accent,
    background: 'color-mix(in srgb, var(--obs-card) 94%, transparent)',
    border: `1px dashed ${isSelected ? accent : `color-mix(in srgb, ${accent} 42%, var(--obs-card-border))`}`,
    boxShadow: data.isSpotlight
      ? `0 0 0 2px ${accent}, 0 0 32px -2px color-mix(in srgb, ${accent} 62%, transparent)`
      : isSelected
        ? `0 0 0 2px color-mix(in srgb, ${accent} 55%, transparent), 0 0 26px -4px color-mix(in srgb, ${accent} 48%, transparent)`
        : `0 10px 28px -10px color-mix(in srgb, ${accent} 22%, transparent)`,
    opacity: data.isDimmed ? 0.24 : 1,
    filter: data.isDimmed ? 'saturate(0.35)' : undefined,
  }

  return (
    <div
      className={`obs-rf-node rounded-[14px] px-3 py-2 flex flex-col justify-between select-none ${
        data.isAlert ? 'node-alert-pulse' : ''
      }`}
      style={nodeStyle}
    >
      <Handle
        id={data.handlePos}
        type={data.handlePos === 'bottom' ? 'source' : 'target'}
        position={data.handlePos === 'bottom' ? Position.Bottom : Position.Top}
        style={{
          width: 10,
          height: 10,
          background: 'var(--obs-card)',
          border: `2px solid ${accent}`,
          boxShadow: `0 0 8px color-mix(in srgb, ${accent} 65%, transparent)`,
        }}
      />

      {/* Header 强制单行 */}
      <div className="flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap text-xs">
        <span className="font-medium text-[var(--obs-fg)] truncate min-w-0">{data.title}</span>
        <span
          className="font-mono px-1.5 py-0.5 rounded text-xs shrink-0 whitespace-nowrap leading-none"
          style={{
            background: `color-mix(in srgb, ${accent} 16%, transparent)`,
            color: accent,
          }}
        >
          {data.stageTag}
        </span>
      </div>

      <div className="flex flex-nowrap items-baseline gap-1.5 whitespace-nowrap">
        <span className="text-base font-bold mono-num text-[var(--obs-fg)] shrink-0">
          {data.mainText}
        </span>
        <span className="text-xs text-[var(--obs-muted)] truncate">{data.unitText}</span>
      </div>

      <div className="text-xs text-[var(--obs-muted)] truncate whitespace-nowrap">{data.sub1}</div>
    </div>
  )
}
