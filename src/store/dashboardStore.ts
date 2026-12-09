/** 大屏全局交互状态（筛选条件、演示模式、聚光灯溯源、选中节点与脉冲开关）。 */

import { create } from 'zustand'

import type {
  DemoScenario,
  ObservabilityMode,
  ObservabilityNodeId,
  ObservabilitySourceScope,
  ObservabilityWindow,
} from '@/types/observability'

export type InspectorTab = 'node' | 'trace'

interface DashboardState {
  demoMode: boolean
  demoScenario: DemoScenario
  window: ObservabilityWindow
  tenantId: string
  siteId: string
  mode: ObservabilityMode
  sourceScope: ObservabilitySourceScope
  allTenants: boolean
  selectedNodeId: ObservabilityNodeId
  inspectorTab: InspectorTab
  inspectorOpen: boolean
  spotlightIdentity: string | null
  flowing: boolean
  setDemoMode: (val: boolean) => void
  setDemoScenario: (sc: DemoScenario) => void
  setWindow: (w: ObservabilityWindow) => void
  setTenantId: (id: string) => void
  setSiteId: (id: string) => void
  setMode: (m: ObservabilityMode) => void
  setSourceScope: (s: ObservabilitySourceScope) => void
  setAllTenants: (v: boolean) => void
  selectNode: (id: ObservabilityNodeId) => void
  setInspectorTab: (tab: InspectorTab) => void
  setInspectorOpen: (open: boolean) => void
  activateSpotlight: (identity: string) => void
  clearSpotlight: () => void
  toggleFlowing: () => void
}

const defaultDemo = String(import.meta.env?.VITE_DEFAULT_DEMO_MODE ?? 'true').toLowerCase() !== 'false'

export const useDashboardStore = create<DashboardState>((set) => ({
  demoMode: defaultDemo,
  demoScenario: 'normal',
  window: '1h',
  tenantId: '',
  siteId: '',
  mode: 'realtime',
  sourceScope: 'vision',
  allTenants: false,
  selectedNodeId: 'n_screen',
  inspectorTab: 'node',
  inspectorOpen: true,
  spotlightIdentity: null,
  flowing: true,
  setDemoMode: (demoMode) => set({ demoMode, spotlightIdentity: null }),
  setDemoScenario: (demoScenario) => set({ demoScenario }),
  setWindow: (window) => set({ window }),
  setTenantId: (tenantId) => set({ tenantId, siteId: '' }),
  setSiteId: (siteId) => set({ siteId }),
  setMode: (mode) => set({ mode }),
  setSourceScope: (sourceScope) => set({ sourceScope }),
  setAllTenants: (allTenants) => set({ allTenants, tenantId: '', siteId: '' }),
  selectNode: (selectedNodeId) =>
    set({ selectedNodeId, inspectorTab: 'node', inspectorOpen: true }),
  setInspectorTab: (inspectorTab) => set({ inspectorTab }),
  setInspectorOpen: (inspectorOpen) => set({ inspectorOpen }),
  activateSpotlight: (spotlightIdentity) =>
    set({ spotlightIdentity, inspectorTab: 'trace', inspectorOpen: true }),
  clearSpotlight: () => set({ spotlightIdentity: null }),
  toggleFlowing: () => set((s) => ({ flowing: !s.flowing })),
}))
