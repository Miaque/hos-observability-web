import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  applyNodeChanges,
  useNodesInitialized,
  useReactFlow,
  useViewport,
  type Node,
  type NodeChange,
} from '@xyflow/react'

import { BranchSinkNode } from '@/components/flow/BranchSinkNode'
import { buildFlowEdges, buildFlowNodes } from '@/components/flow/layout'
import { PulseFlowEdge } from '@/components/flow/PulseFlowEdge'
import { ServiceGroupNode } from '@/components/flow/ServiceGroupNode'
import { TelemetryStageNode } from '@/components/flow/TelemetryStageNode'
import { useDashboardStore } from '@/store/dashboardStore'
import type {
  ObservabilityFlowResponse,
  ObservabilityNodeId,
  ObservabilityTraceResponse,
} from '@/types/observability'

const nodeTypes = {
  serviceGroup: ServiceGroupNode,
  telemetryStage: TelemetryStageNode,
  branchSink: BranchSinkNode,
}

const edgeTypes = {
  pulseFlow: PulseFlowEdge,
}

interface PipelineCanvasProps {
  flow: ObservabilityFlowResponse
  spotlight: ObservabilityTraceResponse | null
  quickTraceId?: string
}

function InnerPipelineCanvas({ flow, spotlight, quickTraceId }: PipelineCanvasProps) {
  const { fitView, zoomIn, zoomOut } = useReactFlow()
  const { zoom } = useViewport()
  const nodesInitialized = useNodesInitialized()
  const {
    sourceScope,
    selectedNodeId,
    selectNode,
    inspectorOpen,
    flowing,
    toggleFlowing,
    clearSpotlight,
    activateSpotlight,
    demoMode,
    setDemoScenario,
  } = useDashboardStore()

  const customPositionsRef = useRef<Partial<Record<ObservabilityNodeId, { x: number; y: number }>>>(
    {},
  )

  const [nodes, setNodes] = useState<Node[]>(() =>
    buildFlowNodes(flow, sourceScope, selectedNodeId, spotlight, customPositionsRef.current),
  )

  // 当数据、视角、选中节点或聚光灯变化时更新节点，同时保留 React Flow 已测量的尺寸与用户拖拽坐标。
  useEffect(() => {
    const freshNodes = buildFlowNodes(
      flow,
      sourceScope,
      selectedNodeId,
      spotlight,
      customPositionsRef.current,
    )
    setNodes((prev) => {
      const prevMap = new Map(prev.map((item) => [item.id, item]))
      return freshNodes.map((nextNode) => {
        const old = prevMap.get(nextNode.id)
        if (!old) return nextNode
        return {
          ...nextNode,
          measured: old.measured,
        }
      })
    })
  }, [flow, sourceScope, selectedNodeId, spotlight])

  const edges = useMemo(
    () => buildFlowEdges(flow, sourceScope, spotlight, flowing),
    [flow, sourceScope, spotlight, flowing],
  )

  // 节点测量完成、视角切换、右侧透视舱开关或窗口尺寸变化时自动将全链路完整居中适配视口。
  useEffect(() => {
    if (!nodesInitialized) return
    const runFit = () => {
      void fitView({ padding: 0.04, duration: 220 })
    }
    const timer = window.setTimeout(runFit, 40)
    window.addEventListener('resize', runFit)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', runFit)
    }
  }, [nodesInitialized, sourceScope, inspectorOpen, fitView])

  // 完整应用 React Flow 的 dimensions/position/select 变更，确保边与 MiniMap 始终精准渲染。
  const handleNodesChange = useCallback((changes: NodeChange<Node>[]) => {
    for (const ch of changes) {
      if (ch.type === 'position' && ch.position && !ch.id.startsWith('g_')) {
        customPositionsRef.current[ch.id as ObservabilityNodeId] = ch.position
      }
    }
    setNodes((nds) => applyNodeChanges(changes, nds))
  }, [])

  const handleNodeClick = useCallback(
    (_evt: React.MouseEvent, node: Node) => {
      if (node.id.startsWith('g_')) return
      selectNode(node.id as ObservabilityNodeId)
    },
    [selectNode],
  )

  const handleResetLayout = useCallback(() => {
    customPositionsRef.current = {}
    const resetNodes = buildFlowNodes(flow, sourceScope, selectedNodeId, spotlight, {})
    setNodes((prev) => {
      const prevMap = new Map(prev.map((item) => [item.id, item]))
      return resetNodes.map((nextNode) => ({
        ...nextNode,
        measured: prevMap.get(nextNode.id)?.measured,
      }))
    })
    window.setTimeout(() => {
      void fitView({ padding: 0.06, duration: 260 })
    }, 40)
  }, [flow, sourceScope, selectedNodeId, spotlight, fitView])

  const primaryAlert = flow.health.alerts[0]

  return (
    <div className="relative flex-1 min-w-0 h-full rf-bigscreen-bg">
      {/* 顶部浮动聚光灯提示或异常告警横幅 */}
      {spotlight ? (
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 z-30 max-w-[92%] sm:max-w-2xl hud-glass rounded-xl px-4 py-2 text-xs flex items-center gap-3"
          style={{ borderColor: 'var(--obs-primary)' }}
        >
          <span className="px-2 py-0.5 rounded bg-[var(--obs-primary)]/20 text-[var(--obs-primary)] font-mono font-semibold shrink-0 whitespace-nowrap">
            聚光灯模式
          </span>
          <span className="text-[var(--obs-fg)] truncate font-mono">{spotlight.identity}</span>
          <button
            type="button"
            onClick={clearSpotlight}
            className="px-2.5 py-1 rounded-lg bg-[var(--obs-card)] border border-[var(--obs-border)] text-[var(--obs-fg)] hover:border-[var(--obs-primary)] cursor-pointer shrink-0"
          >
            退出聚光灯
          </button>
        </div>
      ) : primaryAlert ? (
        <div
          className="absolute top-3 left-1/2 -translate-x-1/2 z-30 max-w-[92%] sm:max-w-2xl hud-glass rounded-xl px-4 py-2 text-xs flex items-center gap-3"
          style={{
            borderColor: primaryAlert.level === 'error' ? 'var(--obs-error)' : 'var(--obs-warning)',
          }}
        >
          <span className="text-[var(--obs-fg)]">{primaryAlert.message}</span>
          {demoMode && (
            <button
              type="button"
              onClick={() => setDemoScenario('normal')}
              className="px-2.5 py-1 rounded-lg bg-[var(--obs-card)] border border-[var(--obs-border)] text-[var(--obs-fg)] hover:border-[var(--obs-primary)] cursor-pointer shrink-0"
            >
              恢复常规
            </button>
          )}
        </div>
      ) : null}

      {/* 左上角浮动图例与快捷聚光灯入口 */}
      <div className="absolute top-3 left-3 z-20 hud-glass rounded-xl px-3 py-2 text-xs space-y-1.5 max-w-[290px]">
        <div className="flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap font-medium text-[var(--obs-fg)]">
          <span>数据流图例</span>
          <span className="font-mono text-[var(--obs-muted)]">8 阶 · 11 主节点</span>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[var(--obs-muted)]">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--obs-chart-1)]" />抽帧
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--obs-chart-2)]" />模型
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--obs-chart-3)]" />标准化
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--obs-chart-4)]" />规则/投递
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--obs-chart-5)]" />接收/审核
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--obs-success)]" />正式上屏
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[var(--obs-error)]" />异常/拦截
          </span>
        </div>
        {quickTraceId && (
          <div className="pt-1 border-t border-[var(--obs-card-border)] flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap">
            <span className="text-[var(--obs-muted)]">一键验证链路:</span>
            <button
              type="button"
              onClick={() => activateSpotlight(quickTraceId)}
              className="text-[var(--obs-primary)] hover:underline font-medium cursor-pointer"
            >
              {demoMode ? '点亮双摄像头聚合 ↗' : '点亮近期真实链路 ↗'}
            </button>
          </div>
        )}
      </div>

      {/* 左下角：与原型 1:1 一致的一体化横向玻璃控制条 */}
      <div className="absolute bottom-3 left-3 z-30 hud-glass rounded-xl p-1.5 flex items-center gap-1 text-xs">
        <button
          type="button"
          title="放大"
          onClick={() => void zoomIn({ duration: 180 })}
          className="pill-btn w-8 h-8 rounded-lg flex items-center justify-center font-bold cursor-pointer"
        >
          ＋
        </button>
        <button
          type="button"
          title="缩小"
          onClick={() => void zoomOut({ duration: 180 })}
          className="pill-btn w-8 h-8 rounded-lg flex items-center justify-center font-bold cursor-pointer"
        >
          －
        </button>
        <button
          type="button"
          title="自适应画布 Fit View"
          onClick={() => void fitView({ padding: 0.06, duration: 240 })}
          className="pill-btn px-2.5 h-8 rounded-lg flex items-center justify-center cursor-pointer font-mono"
        >
          Fit
        </button>
        <button
          type="button"
          title="恢复默认拓扑排布"
          onClick={handleResetLayout}
          className="pill-btn px-2.5 h-8 rounded-lg flex items-center justify-center cursor-pointer"
        >
          重置布局
        </button>
        <div className="w-px h-5 bg-[var(--obs-border)] mx-0.5" />
        <button
          type="button"
          onClick={toggleFlowing}
          className={`pill-btn ${flowing ? 'active' : ''} px-2.5 h-8 rounded-lg flex items-center gap-1 cursor-pointer`}
        >
          <span>{flowing ? '⏸' : '▶'}</span>
          <span className="hidden sm:inline">{flowing ? '脉冲' : '已停'}</span>
        </button>
        <span className="px-2 font-mono text-[var(--obs-muted)] mono-num">
          {Math.round(zoom * 100)}%
        </span>
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={handleNodesChange}
        onNodeClick={handleNodeClick}
        fitView
        fitViewOptions={{ padding: 0.06 }}
        minZoom={0.28}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
      >
        {/* 右下角：与原型一致的带标题栏 MiniMap */}
        <Panel position="bottom-right" className="hidden md:block !m-3">
          <div className="hud-glass rounded-xl p-2 space-y-1">
            <div className="flex items-center justify-between text-xs text-[var(--obs-muted)] px-0.5">
              <span className="font-mono">MiniMap</span>
              <span className="font-mono text-[var(--obs-primary)]">Live</span>
            </div>
            <MiniMap
              className="!static !m-0"
              style={{ width: 184, height: 92 }}
              pannable
              zoomable
              maskColor="rgba(5, 9, 20, 0.58)"
              maskStrokeColor="#38bdf8"
              maskStrokeWidth={2}
              nodeStrokeWidth={3}
              nodeStrokeColor={(node) => {
                if (node.id === 'g_analysis') return 'rgba(56, 189, 248, 0.42)'
                if (node.id === 'g_eventhub') return 'rgba(45, 212, 191, 0.42)'
                if (node.id === 'g_platform') return 'rgba(129, 140, 248, 0.55)'
                return 'transparent'
              }}
              nodeColor={(node) => {
                if (node.id.startsWith('g_')) return 'transparent'
                if (node.id === 's_ingerr' || node.id === 's_dlvfail' || node.id === 's_plat_drop') return '#f43f5e'
                if (node.id === 's_rfilt' || node.id === 's_plat_rej') return '#f59e0b'
                if (node.id.startsWith('s_')) return '#8ea4c8'
                if (node.id === 'n_other_src') return '#c084fc'
                if (node.id === 'n_plat_alarm') return '#22c55e'
                if (node.id === 'n_plat_consume' || node.id === 'n_plat_review') return '#818cf8'
                if (node.id === 'n_rule' || node.id === 'n_mq') return '#fbbf24'
                if (node.id === 'n_detect' || node.id === 'n_ingest') return '#2dd4bf'
                if (node.id === 'n_screen' || node.id === 'n_review') return '#a78bfa'
                return '#38bdf8'
              }}
            />
          </div>
        </Panel>
      </ReactFlow>
    </div>
  )
}

export function PipelineCanvas(props: PipelineCanvasProps) {
  return (
    <ReactFlowProvider>
      <InnerPipelineCanvas {...props} />
    </ReactFlowProvider>
  )
}
