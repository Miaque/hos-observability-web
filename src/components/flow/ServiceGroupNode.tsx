import type { Node, NodeProps } from '@xyflow/react'

import type { GroupNodeData } from '@/components/flow/layout'

type GroupNode = Node<GroupNodeData, 'serviceGroup'>

/** 三大服务边界虚线容器节点（Header 强制单行不换行）。 */
export function ServiceGroupNode({ data }: NodeProps<GroupNode>) {
  return (
    <div
      className="rounded-[18px] pointer-events-none"
      style={{
        width: data.width,
        height: data.height,
        border: `1.5px dashed color-mix(in srgb, ${data.accent} 42%, var(--obs-border))`,
        background: `color-mix(in srgb, ${data.accent} 5%, transparent)`,
      }}
    >
      <div
        className="px-4 py-2 flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap text-xs border-b border-dashed"
        style={{ borderColor: `color-mix(in srgb, ${data.accent} 32%, var(--obs-border))` }}
      >
        <span className="font-semibold text-[var(--obs-fg)] flex items-center gap-2 min-w-0 truncate whitespace-nowrap">
          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: data.accent }} />
          <span className="truncate">{data.title}</span>
        </span>
        <span className="font-mono text-[var(--obs-muted)] shrink-0 whitespace-nowrap">
          {data.badge}
        </span>
      </div>
    </div>
  )
}
