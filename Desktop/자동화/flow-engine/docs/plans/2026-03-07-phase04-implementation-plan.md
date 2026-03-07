# PHASE 04 Frontend Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Next.js 프론트엔드 — React Flow 워크플로우 에디터 + 실행 대시보드 (6화면, 85 인터랙션)

**Architecture:** Next.js 14 App Router로 6개 화면을 구성하고, React Flow로 비주얼 에디터를 구현한다. TanStack React Query로 백엔드 API와 통신하며, Zustand로 에디터 클라이언트 상태를 관리한다. Tailwind CSS로 Scandinavian Minimal 디자인 토큰을 적용한다.

**Tech Stack:** Next.js 14, React 18, React Flow 11, TanStack React Query 5, Zustand 4, Tailwind CSS 3

**Design:** `docs/plans/2026-03-07-phase04-frontend-design.md`

---

## Task 1: Next.js 프로젝트 스캐폴딩 + Tailwind + 의존성

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tailwind.config.ts`
- Create: `frontend/postcss.config.js`
- Create: `frontend/next.config.js`
- Create: `frontend/app/globals.css`
- Create: `frontend/app/layout.tsx`
- Create: `frontend/app/page.tsx`

**Step 1: Next.js 프로젝트 생성**

```bash
cd /Users/min-kyungwook/Desktop/자동화/flow-engine
npx create-next-app@14 frontend --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --no-git
```

**Step 2: 추가 의존성 설치**

```bash
cd frontend
npm install reactflow @tanstack/react-query zustand
npm install -D @testing-library/react @testing-library/jest-dom jest jest-environment-jsdom @types/jest
```

**Step 3: tailwind.config.ts에 디자인 토큰 추가**

`frontend/tailwind.config.ts`:
```typescript
import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F5',
        border: '#E8E4DF',
        primary: '#2C2C2C',
        secondary: '#8C8C8C',
        muted: '#AAAAAA',
        sage: '#7C9082',
        'sage-light': '#E8F5E9',
        orange: '#E8A87C',
        'orange-light': '#FFF3E0',
        purple: '#9B8EC4',
        'error-red': '#D32F2F',
        'error-light': '#FFEBEE',
        'success-green': '#6B8F71',
      },
      fontFamily: {
        title: ['Fraunces', 'serif'],
        body: ['Inter', 'sans-serif'],
      },
      borderRadius: {
        card: '20px',
        badge: '12px',
        input: '10px',
      },
    },
  },
  plugins: [],
}
export default config
```

**Step 4: globals.css 설정**

`frontend/app/globals.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@400;600;700&family=Inter:wght@400;500;600;700&display=swap');

body {
  font-family: 'Inter', sans-serif;
  background-color: #FAF8F5;
  color: #2C2C2C;
}
```

**Step 5: 기본 layout.tsx 확인 + dev 서버 실행**

```bash
cd frontend && npm run dev
```

브라우저에서 `http://localhost:3000` 접속 → 기본 페이지 확인

**Step 6: Commit**

```bash
git add frontend/
git commit -m "feat: Next.js 14 프론트엔드 스캐폴딩 + Tailwind 디자인 토큰"
```

---

## Task 2: 공통 라이브러리 (api, types, constants)

**Files:**
- Create: `frontend/lib/api.ts`
- Create: `frontend/lib/types.ts`
- Create: `frontend/lib/constants.ts`

**Step 1: API 클라이언트 작성**

`frontend/lib/api.ts`:
```typescript
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { params, ...init } = options;

  let url = `${API_BASE}${path}`;
  if (params) {
    const qs = new URLSearchParams(params).toString();
    url += `?${qs}`;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };

  if (typeof window !== 'undefined') {
    const apiKey = localStorage.getItem('api_key');
    if (apiKey) headers['X-API-Key'] = apiKey;
    const tenantId = localStorage.getItem('tenant_id') || 'default';
    headers['X-Tenant-Id'] = tenantId;
  }

  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  get: <T>(path: string, params?: Record<string, string>) =>
    request<T>(path, { method: 'GET', params }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  delete: <T>(path: string) =>
    request<T>(path, { method: 'DELETE' }),
};
```

**Step 2: 프론트엔드 타입 정의**

`frontend/lib/types.ts`:
```typescript
// 백엔드 types.ts 미러링

export interface WorkflowDefinition {
  id: string;
  name: string;
  version: number;
  description?: string;
  tenant_id?: string;
  trigger: TriggerDefinition;
  variables?: Record<string, any>;
  nodes: NodeDefinition[];
}

export interface TriggerDefinition {
  type: 'webhook' | 'schedule' | 'manual' | 'email_received' | 'file_watch';
  config: Record<string, any>;
}

export type TaskType =
  | 'api_call' | 'llm' | 'notify' | 'db_operation'
  | 'transform' | 'file_generate' | 'code_execute' | 'openclaw';

export type ControlType =
  | 'decision' | 'switch' | 'loop' | 'parallel' | 'wait';

export interface NodeDefinition {
  id: string;
  type: 'task' | 'control';
  name: string;
  task_type?: TaskType;
  control_type?: ControlType;
  config: Record<string, any>;
  next?: string | null;
  on_error?: string;
  retry?: RetryConfig;
  timeout?: string;
}

export interface RetryConfig {
  max_attempts: number;
  backoff: 'linear' | 'exponential';
  delay_ms: number;
}

export type ExecutionStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'WAITING';
export type NodeStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';

export interface Execution {
  id: string;
  flow_id: string;
  tenant_id?: string;
  status: ExecutionStatus;
  trigger_data: Record<string, any>;
  variables: Record<string, any>;
  node_states: Record<string, NodeState>;
  node_outputs: Record<string, any>;
  started_at: string;
  completed_at?: string;
  error?: { node_id: string; message: string };
}

export interface NodeState {
  node_id: string;
  status: NodeStatus;
  started_at?: string;
  completed_at?: string;
  result?: any;
  error?: string;
  retry_count: number;
}

export interface Schedule {
  id: string;
  flow_id: string;
  cron: string;
  enabled: boolean;
  last_run?: string;
  next_run?: string;
}

// API Response wrappers
export interface ListResponse<T> {
  data: T[];
  total: number;
}

export interface CreateResponse {
  id: string;
  status: string;
}

export interface ExecuteResponse {
  execution_id: string;
  status: string;
}
```

**Step 3: 상수 정의**

`frontend/lib/constants.ts`:
```typescript
export const TRIGGER_TYPES = [
  { value: 'webhook', label: 'Webhook', color: 'sage' },
  { value: 'schedule', label: 'Schedule', color: 'sage' },
  { value: 'manual', label: 'Manual', color: 'sage' },
  { value: 'email_received', label: 'Email Received', color: 'sage' },
  { value: 'file_watch', label: 'File Watch', color: 'sage' },
] as const;

export const TASK_TYPES = [
  { value: 'api_call', label: 'API Call', color: 'orange' },
  { value: 'llm', label: 'LLM', color: 'orange' },
  { value: 'notify', label: 'Notify', color: 'orange' },
  { value: 'db_operation', label: 'DB Operation', color: 'orange' },
  { value: 'transform', label: 'Transform', color: 'orange' },
  { value: 'file_generate', label: 'File Generate', color: 'orange' },
  { value: 'code_execute', label: 'Code Execute', color: 'orange' },
  { value: 'openclaw', label: 'OpenClaw', color: 'orange' },
] as const;

export const CONTROL_TYPES = [
  { value: 'decision', label: 'Decision', color: 'purple' },
  { value: 'switch', label: 'Switch', color: 'purple' },
  { value: 'loop', label: 'Loop', color: 'purple' },
  { value: 'parallel', label: 'Parallel', color: 'purple' },
  { value: 'wait', label: 'Wait', color: 'purple' },
] as const;

export const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  QUEUED:    { bg: 'bg-gray-100', text: 'text-gray-600' },
  RUNNING:   { bg: 'bg-orange-light', text: 'text-orange' },
  COMPLETED: { bg: 'bg-sage-light', text: 'text-success-green' },
  FAILED:    { bg: 'bg-error-light', text: 'text-error-red' },
  CANCELLED: { bg: 'bg-gray-100', text: 'text-gray-500' },
  WAITING:   { bg: 'bg-purple/10', text: 'text-purple' },
};

export const NODE_COLORS = {
  trigger: { border: '#7C9082', badge: '#7C9082', label: 'TRIGGER' },
  task:    { border: '#E8A87C', badge: '#E8A87C', label: 'TASK' },
  control: { border: '#9B8EC4', badge: '#9B8EC4', label: 'CONTROL' },
} as const;
```

**Step 4: Commit**

```bash
git add frontend/lib/
git commit -m "feat: API 클라이언트 + 프론트엔드 타입 + 상수 정의"
```

---

## Task 3: 공유 컴포넌트 (Toast, ConfirmDialog, StatusBadge, EmptyState)

**Files:**
- Create: `frontend/components/shared/Toast.tsx`
- Create: `frontend/components/shared/ToastProvider.tsx`
- Create: `frontend/components/shared/ConfirmDialog.tsx`
- Create: `frontend/components/shared/StatusBadge.tsx`
- Create: `frontend/components/shared/EmptyState.tsx`
- Create: `frontend/components/shared/ErrorState.tsx`

**Step 1: Toast 시스템**

`frontend/components/shared/Toast.tsx`:
```tsx
'use client';

interface ToastProps {
  message: string;
  type: 'success' | 'error' | 'info';
  onClose: () => void;
}

export function Toast({ message, type, onClose }: ToastProps) {
  const colors = {
    success: 'bg-sage text-white',
    error: 'bg-error-red text-white',
    info: 'bg-primary text-white',
  };

  return (
    <div className={`${colors[type]} px-4 py-3 rounded-badge shadow-lg flex items-center gap-3 animate-slide-in`}>
      <span className="font-body text-sm">{message}</span>
      <button onClick={onClose} className="opacity-70 hover:opacity-100">✕</button>
    </div>
  );
}
```

`frontend/components/shared/ToastProvider.tsx`:
```tsx
'use client';
import { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Toast } from './Toast';

interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ToastContextType {
  toast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const ToastContext = createContext<ToastContextType>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  let nextId = 0;

  const toast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = ++nextId;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  const removeToast = (id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map(t => (
          <Toast key={t.id} message={t.message} type={t.type} onClose={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}
```

**Step 2: ConfirmDialog**

`frontend/components/shared/ConfirmDialog.tsx`:
```tsx
'use client';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({ open, title, message, confirmLabel = 'Delete', onConfirm, onCancel }: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-card p-6 w-[400px] shadow-xl">
        <h3 className="font-title text-lg font-semibold text-primary mb-2">{title}</h3>
        <p className="font-body text-sm text-secondary mb-6">{message}</p>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} className="px-4 py-2 text-sm font-medium text-secondary rounded-input hover:bg-cream">
            Cancel
          </button>
          <button onClick={onConfirm} className="px-4 py-2 text-sm font-medium text-white bg-error-red rounded-input hover:opacity-90">
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
```

**Step 3: StatusBadge**

`frontend/components/shared/StatusBadge.tsx`:
```tsx
import { STATUS_COLORS } from '@/lib/constants';

interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const colors = STATUS_COLORS[status] || STATUS_COLORS.QUEUED;
  return (
    <span className={`${colors.bg} ${colors.text} px-3 py-1 rounded-badge text-xs font-medium`}>
      {status}
    </span>
  );
}
```

**Step 4: EmptyState + ErrorState**

`frontend/components/shared/EmptyState.tsx`:
```tsx
import Link from 'next/link';

interface EmptyStateProps {
  message: string;
  actionLabel?: string;
  actionHref?: string;
}

export function EmptyState({ message, actionLabel, actionHref }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-cream flex items-center justify-center mb-4">
        <span className="text-2xl text-muted">∅</span>
      </div>
      <p className="text-secondary font-body text-sm mb-4">{message}</p>
      {actionLabel && actionHref && (
        <Link href={actionHref} className="px-4 py-2 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
```

`frontend/components/shared/ErrorState.tsx`:
```tsx
interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-full bg-error-light flex items-center justify-center mb-4">
        <span className="text-2xl text-error-red">!</span>
      </div>
      <p className="text-error-red font-body text-sm mb-4">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-badge hover:opacity-90">
          Retry
        </button>
      )}
    </div>
  );
}
```

**Step 5: Commit**

```bash
git add frontend/components/shared/
git commit -m "feat: 공유 컴포넌트 — Toast, ConfirmDialog, StatusBadge, EmptyState, ErrorState"
```

---

## Task 4: 레이아웃 — TopNav + 라우트 셸

**Files:**
- Create: `frontend/components/layout/TopNav.tsx`
- Modify: `frontend/app/layout.tsx`
- Create: `frontend/app/providers.tsx`

**Step 1: React Query Provider**

`frontend/app/providers.tsx`:
```tsx
'use client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, ReactNode } from 'react';
import { ToastProvider } from '@/components/shared/ToastProvider';

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: { staleTime: 10_000, retry: 1 },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        {children}
      </ToastProvider>
    </QueryClientProvider>
  );
}
```

**Step 2: TopNav 컴포넌트**

`frontend/components/layout/TopNav.tsx`:
```tsx
'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';

const NAV_ITEMS = [
  { label: 'Dashboard', href: '/' },
  { label: 'Workflows', href: '/workflows' },
  { label: 'Executions', href: '/executions' },
  { label: 'Schedules', href: '/schedules' },
];

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [search, setSearch] = useState('');

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && search.trim()) {
      router.push(`/workflows?q=${encodeURIComponent(search.trim())}`);
    }
  };

  return (
    <header className="h-[72px] bg-white border-b border-border flex items-center px-20 justify-between">
      <div className="flex items-center gap-10">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-8 h-8 bg-sage rounded-lg" />
          <span className="font-title text-lg font-semibold text-primary">Flow Engine</span>
        </Link>
        <nav className="flex gap-8">
          {NAV_ITEMS.map(item => (
            <Link
              key={item.href}
              href={item.href}
              className={`font-body text-sm ${
                isActive(item.href)
                  ? 'text-primary font-semibold'
                  : 'text-secondary hover:text-primary'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <input
          type="text"
          placeholder="Search workflows..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={handleSearch}
          className="w-44 px-3 py-2 text-sm font-body bg-cream border border-border rounded-input outline-none focus:border-sage"
        />
        <div className="w-9 h-9 bg-sage rounded-full flex items-center justify-center">
          <span className="text-white text-xs font-semibold">MK</span>
        </div>
      </div>
    </header>
  );
}
```

**Step 3: layout.tsx에 Provider + TopNav 통합**

`frontend/app/layout.tsx`:
```tsx
import type { Metadata } from 'next';
import './globals.css';
import { Providers } from './providers';
import { TopNav } from '@/components/layout/TopNav';

export const metadata: Metadata = {
  title: 'Flow Engine',
  description: 'Visual workflow automation platform',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-cream min-h-screen">
        <Providers>
          <TopNav />
          <main>{children}</main>
        </Providers>
      </body>
    </html>
  );
}
```

**Step 4: 빈 페이지 placeholder 생성**

각 라우트에 임시 페이지 생성:

`frontend/app/page.tsx`:
```tsx
export default function DashboardPage() {
  return <div className="px-20 py-8"><h1 className="font-title text-3xl">Dashboard</h1></div>;
}
```

`frontend/app/workflows/page.tsx`:
```tsx
export default function WorkflowsPage() {
  return <div className="px-20 py-8"><h1 className="font-title text-3xl">Workflows</h1></div>;
}
```

`frontend/app/workflows/new/page.tsx`:
```tsx
export default function NewWorkflowPage() {
  return <div>New Workflow Editor</div>;
}
```

`frontend/app/workflows/[id]/page.tsx`:
```tsx
export default function EditWorkflowPage() {
  return <div>Edit Workflow Editor</div>;
}
```

`frontend/app/executions/page.tsx`:
```tsx
export default function ExecutionsPage() {
  return <div className="px-20 py-8"><h1 className="font-title text-3xl">Executions</h1></div>;
}
```

`frontend/app/executions/[id]/page.tsx`:
```tsx
export default function ExecutionDetailPage() {
  return <div>Execution Detail</div>;
}
```

`frontend/app/schedules/page.tsx`:
```tsx
export default function SchedulesPage() {
  return <div className="px-20 py-8"><h1 className="font-title text-3xl">Schedules</h1></div>;
}
```

**Step 5: dev 서버로 네비게이션 동작 확인**

```bash
cd frontend && npm run dev
```

모든 라우트 접속 확인: `/`, `/workflows`, `/executions`, `/schedules`

**Step 6: Commit**

```bash
git add frontend/
git commit -m "feat: TopNav + React Query Provider + 전체 라우트 셸"
```

---

## Task 5: React Query 훅 (useFlows, useExecutions, useSchedules)

**Files:**
- Create: `frontend/hooks/useFlows.ts`
- Create: `frontend/hooks/useExecutions.ts`
- Create: `frontend/hooks/useSchedules.ts`

**Step 1: useFlows 훅**

`frontend/hooks/useFlows.ts`:
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { WorkflowDefinition, ListResponse, CreateResponse, ExecuteResponse } from '@/lib/types';

export function useFlows() {
  return useQuery({
    queryKey: ['flows'],
    queryFn: () => api.get<ListResponse<WorkflowDefinition>>('/flows'),
  });
}

export function useFlow(id: string | undefined) {
  return useQuery({
    queryKey: ['flows', id],
    queryFn: () => api.get<WorkflowDefinition>(`/flows/${id}`),
    enabled: !!id,
  });
}

export function useSaveFlow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (workflow: WorkflowDefinition) =>
      api.post<CreateResponse>('/flows', workflow),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flows'] }),
  });
}

export function useDeleteFlow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/flows/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flows'] }),
  });
}

export function useExecuteFlow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body?: Record<string, any> }) =>
      api.post<ExecuteResponse>(`/flows/${id}/execute`, body || {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['executions'] }),
  });
}
```

**Step 2: useExecutions 훅**

`frontend/hooks/useExecutions.ts`:
```typescript
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Execution, ListResponse } from '@/lib/types';

export function useExecutions(flowId?: string, refetchInterval?: number) {
  return useQuery({
    queryKey: ['executions', flowId],
    queryFn: () => {
      const params: Record<string, string> = {};
      if (flowId) params.flow_id = flowId;
      return api.get<ListResponse<Execution>>('/executions', params);
    },
    refetchInterval: refetchInterval || false,
  });
}

export function useExecution(id: string | undefined, refetchInterval?: number) {
  return useQuery({
    queryKey: ['executions', id],
    queryFn: () => api.get<Execution>(`/executions/${id}`),
    enabled: !!id,
    refetchInterval: refetchInterval || false,
  });
}
```

**Step 3: useSchedules 훅**

`frontend/hooks/useSchedules.ts`:
```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { Schedule, CreateResponse } from '@/lib/types';

export function useSchedules() {
  return useQuery({
    queryKey: ['schedules'],
    queryFn: () => api.get<{ data: Schedule[] }>('/schedules'),
  });
}

export function useCreateSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { flow_id: string; cron: string }) =>
      api.post<CreateResponse>('/schedules', data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['schedules'] }),
  });
}

export function useDeleteSchedule() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/schedules/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['schedules'] }),
  });
}
```

**Step 4: Commit**

```bash
git add frontend/hooks/
git commit -m "feat: React Query 훅 — useFlows, useExecutions, useSchedules"
```

---

## Task 6: Dashboard 페이지

**Files:**
- Create: `frontend/components/dashboard/MetricCard.tsx`
- Create: `frontend/components/dashboard/WorkflowCard.tsx`
- Create: `frontend/components/dashboard/ExecutionRow.tsx`
- Modify: `frontend/app/page.tsx`

**Step 1: MetricCard**

`frontend/components/dashboard/MetricCard.tsx`:
```tsx
'use client';
import { useRouter } from 'next/navigation';

interface MetricCardProps {
  icon: string;
  iconColor: string;
  value: string | number;
  label: string;
  trend?: string;
  trendColor?: string;
  href: string;
}

export function MetricCard({ icon, iconColor, value, label, trend, trendColor, href }: MetricCardProps) {
  const router = useRouter();
  return (
    <div
      onClick={() => router.push(href)}
      className="bg-white rounded-card border border-border p-6 flex-1 cursor-pointer hover:shadow-md transition-shadow"
    >
      <div className={`w-10 h-10 rounded-badge ${iconColor} flex items-center justify-center text-lg mb-3`}>
        {icon}
      </div>
      <div className="font-title text-4xl font-bold text-primary">{value}</div>
      <div className="font-body text-sm text-secondary mt-1">{label}</div>
      {trend && (
        <div className={`font-body text-xs mt-1 ${trendColor || 'text-sage'}`}>{trend}</div>
      )}
    </div>
  );
}
```

**Step 2: WorkflowCard**

`frontend/components/dashboard/WorkflowCard.tsx`:
```tsx
'use client';
import { useRouter } from 'next/navigation';
import { WorkflowDefinition } from '@/lib/types';

interface WorkflowCardProps {
  workflow: WorkflowDefinition;
}

export function WorkflowCard({ workflow }: WorkflowCardProps) {
  const router = useRouter();
  const badgeColor = workflow.trigger.type === 'schedule'
    ? 'bg-orange-light text-orange'
    : 'bg-sage-light text-success-green';

  return (
    <div
      onClick={() => router.push(`/workflows/${workflow.id}`)}
      className="bg-white rounded-card border border-border p-6 flex-1 cursor-pointer hover:shadow-md transition-shadow"
    >
      <span className={`${badgeColor} px-3 py-1 rounded-badge text-xs font-medium`}>
        {workflow.trigger.type === 'schedule' ? 'Scheduled' : 'Active'}
      </span>
      <h3 className="font-body text-[15px] font-semibold text-primary mt-3">{workflow.name}</h3>
      <p className="font-body text-sm text-secondary mt-1 line-clamp-2">
        {workflow.description || 'No description'}
      </p>
      <div className="flex gap-4 mt-3">
        <span className="font-body text-xs text-muted">{workflow.nodes.length} nodes</span>
      </div>
    </div>
  );
}
```

**Step 3: ExecutionRow**

`frontend/components/dashboard/ExecutionRow.tsx`:
```tsx
'use client';
import { useRouter } from 'next/navigation';
import { Execution } from '@/lib/types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ExecutionRowProps {
  execution: Execution;
  workflowName?: string;
}

export function ExecutionRow({ execution, workflowName }: ExecutionRowProps) {
  const router = useRouter();
  const duration = execution.completed_at
    ? ((new Date(execution.completed_at).getTime() - new Date(execution.started_at).getTime()) / 1000).toFixed(1) + 's'
    : '—';
  const timeAgo = getTimeAgo(execution.started_at);

  return (
    <div
      onClick={() => router.push(`/executions/${execution.id}`)}
      className="flex items-center px-6 py-3.5 border-b border-border/50 hover:bg-cream/50 cursor-pointer"
    >
      <span className="flex-1 font-body text-sm text-primary">{workflowName || execution.flow_id}</span>
      <span className="w-[100px]"><StatusBadge status={execution.status} /></span>
      <span className="w-[100px] font-body text-sm text-secondary">{duration}</span>
      <span className="w-[140px] font-body text-sm text-muted">{timeAgo}</span>
    </div>
  );
}

function getTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}
```

**Step 4: Dashboard 페이지 조립**

`frontend/app/page.tsx`:
```tsx
'use client';
import Link from 'next/link';
import { useFlows } from '@/hooks/useFlows';
import { useExecutions } from '@/hooks/useExecutions';
import { MetricCard } from '@/components/dashboard/MetricCard';
import { WorkflowCard } from '@/components/dashboard/WorkflowCard';
import { ExecutionRow } from '@/components/dashboard/ExecutionRow';

export default function DashboardPage() {
  const { data: flowsData } = useFlows();
  const { data: execData } = useExecutions();

  const flows = flowsData?.data || [];
  const executions = execData?.data || [];
  const running = executions.filter(e => e.status === 'RUNNING').length;
  const completed = executions.filter(e => e.status === 'COMPLETED').length;
  const total = executions.length;
  const successRate = total > 0 ? ((completed / total) * 100).toFixed(1) : '0';

  const flowMap = new Map(flows.map(f => [f.id, f.name]));

  return (
    <div className="px-20 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-title text-3xl font-semibold text-primary">Dashboard</h1>
          <p className="font-body text-sm text-secondary mt-1">Monitor your workflows and executions</p>
        </div>
        <Link href="/workflows/new" className="px-5 py-2.5 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">
          + New Workflow
        </Link>
      </div>

      {/* Metrics */}
      <div className="flex gap-5">
        <MetricCard icon="📊" iconColor="bg-sage" value={flows.length} label="Total Workflows" href="/workflows" />
        <MetricCard icon="⚡" iconColor="bg-orange" value={running} label="Active Executions" trend={`${running} running now`} trendColor="text-orange" href="/executions?status=RUNNING" />
        <MetricCard icon="✓" iconColor="bg-success-green" value={`${successRate}%`} label="Success Rate" href="/executions" />
        <MetricCard icon="⏰" iconColor="bg-purple" value="—" label="Schedules" href="/schedules" />
      </div>

      {/* Recent Workflows */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-title text-xl font-semibold text-primary">Recent Workflows</h2>
          <Link href="/workflows" className="font-body text-sm text-sage">View all →</Link>
        </div>
        <div className="flex gap-5">
          {flows.slice(0, 3).map(f => <WorkflowCard key={f.id} workflow={f} />)}
          {flows.length === 0 && <p className="text-secondary text-sm">No workflows yet</p>}
        </div>
      </div>

      {/* Recent Executions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-title text-xl font-semibold text-primary">Recent Executions</h2>
          <Link href="/executions" className="font-body text-sm text-sage">View all →</Link>
        </div>
        <div className="bg-white rounded-card border border-border overflow-hidden">
          <div className="flex px-6 py-3 bg-[#F5F3F0]">
            <span className="flex-1 font-body text-xs font-semibold text-secondary">Workflow</span>
            <span className="w-[100px] font-body text-xs font-semibold text-secondary">Status</span>
            <span className="w-[100px] font-body text-xs font-semibold text-secondary">Duration</span>
            <span className="w-[140px] font-body text-xs font-semibold text-secondary">Time</span>
          </div>
          {executions.slice(0, 5).map(e => (
            <ExecutionRow key={e.id} execution={e} workflowName={flowMap.get(e.flow_id)} />
          ))}
          {executions.length === 0 && (
            <div className="px-6 py-8 text-center text-secondary text-sm">No executions yet</div>
          )}
        </div>
      </div>
    </div>
  );
}
```

**Step 5: Commit**

```bash
git add frontend/components/dashboard/ frontend/app/page.tsx
git commit -m "feat: Dashboard 페이지 — MetricCard + WorkflowCard + ExecutionRow + 메트릭 계산"
```

---

## Task 7: Workflows List 페이지

**Files:**
- Create: `frontend/components/workflows/WorkflowTable.tsx`
- Modify: `frontend/app/workflows/page.tsx`

**Step 1: WorkflowTable**

`frontend/components/workflows/WorkflowTable.tsx`:
```tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { WorkflowDefinition } from '@/lib/types';
import { useDeleteFlow, useExecuteFlow } from '@/hooks/useFlows';
import { useToast } from '@/components/shared/ToastProvider';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

interface WorkflowTableProps {
  workflows: WorkflowDefinition[];
  search: string;
  triggerFilter: string;
}

export function WorkflowTable({ workflows, search, triggerFilter }: WorkflowTableProps) {
  const router = useRouter();
  const { toast } = useToast();
  const deleteFlow = useDeleteFlow();
  const executeFlow = useExecuteFlow();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const filtered = workflows.filter(w => {
    const matchName = w.name.toLowerCase().includes(search.toLowerCase());
    const matchTrigger = triggerFilter === 'all' || w.trigger.type === triggerFilter;
    return matchName && matchTrigger;
  });

  const handleRun = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      const result = await executeFlow.mutateAsync({ id });
      toast(`Execution started: ${result.execution_id}`);
      router.push(`/executions/${result.execution_id}`);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteFlow.mutateAsync(deleteTarget);
      toast('Workflow deleted');
    } catch (err: any) {
      toast(err.message, 'error');
    }
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="bg-white rounded-card border border-border overflow-hidden">
        <div className="flex px-6 py-3 bg-[#F5F3F0]">
          <span className="flex-1 font-body text-xs font-semibold text-secondary">Name</span>
          <span className="w-[120px] font-body text-xs font-semibold text-secondary">Trigger</span>
          <span className="w-[80px] font-body text-xs font-semibold text-secondary">Nodes</span>
          <span className="w-[100px] font-body text-xs font-semibold text-secondary">Actions</span>
        </div>
        {filtered.map(w => (
          <div
            key={w.id}
            onClick={() => router.push(`/workflows/${w.id}`)}
            className="flex items-center px-6 py-3.5 border-b border-border/50 hover:bg-cream/50 cursor-pointer"
          >
            <span className="flex-1 font-body text-sm text-primary font-medium">{w.name}</span>
            <span className="w-[120px] font-body text-xs text-secondary capitalize">{w.trigger.type}</span>
            <span className="w-[80px] font-body text-sm text-secondary">{w.nodes.length}</span>
            <span className="w-[100px] flex gap-2">
              <button
                onClick={(e) => handleRun(e, w.id)}
                className="px-2 py-1 text-xs font-medium text-sage bg-sage-light rounded-input hover:opacity-80"
              >
                ▶ Run
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); setDeleteTarget(w.id); }}
                className="px-2 py-1 text-xs font-medium text-error-red bg-error-light rounded-input hover:opacity-80"
              >
                🗑
              </button>
            </span>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="px-6 py-8 text-center text-secondary text-sm">No workflows found</div>
        )}
      </div>
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Workflow"
        message="This action cannot be undone. Are you sure?"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
```

**Step 2: Workflows List 페이지**

`frontend/app/workflows/page.tsx`:
```tsx
'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useFlows } from '@/hooks/useFlows';
import { WorkflowTable } from '@/components/workflows/WorkflowTable';
import { EmptyState } from '@/components/shared/EmptyState';

const FILTERS = ['all', 'webhook', 'schedule', 'manual'] as const;

export default function WorkflowsPage() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [triggerFilter, setTriggerFilter] = useState<string>('all');
  const { data, isLoading } = useFlows();
  const workflows = data?.data || [];

  return (
    <div className="px-20 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-title text-3xl font-semibold text-primary">Workflows</h1>
        <Link href="/workflows/new" className="px-5 py-2.5 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">
          + New Workflow
        </Link>
      </div>

      <div className="flex gap-4 items-center">
        <input
          type="text"
          placeholder="Search by name..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-64 px-3 py-2 text-sm font-body bg-white border border-border rounded-input outline-none focus:border-sage"
        />
        <div className="flex gap-1">
          {FILTERS.map(f => (
            <button
              key={f}
              onClick={() => setTriggerFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-input capitalize ${
                triggerFilter === f ? 'bg-sage text-white' : 'bg-white text-secondary border border-border hover:bg-cream'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-secondary text-sm">Loading...</div>
      ) : workflows.length === 0 ? (
        <EmptyState message="No workflows yet" actionLabel="Create your first workflow" actionHref="/workflows/new" />
      ) : (
        <WorkflowTable workflows={workflows} search={search} triggerFilter={triggerFilter} />
      )}
    </div>
  );
}
```

**Step 3: Commit**

```bash
git add frontend/components/workflows/ frontend/app/workflows/page.tsx
git commit -m "feat: Workflows List — 검색, 트리거 필터, Run/Delete 액션"
```

---

## Task 8: Flow 변환 유틸 + Zustand 에디터 스토어

**Files:**
- Create: `frontend/lib/flow-utils.ts`
- Create: `frontend/hooks/useEditorStore.ts`

**Step 1: flow-utils.ts — WorkflowDefinition ↔ React Flow 변환**

`frontend/lib/flow-utils.ts`:
```typescript
import { Node, Edge } from 'reactflow';
import { WorkflowDefinition, NodeDefinition } from './types';
import { NODE_COLORS } from './constants';

export function toReactFlow(workflow: WorkflowDefinition): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = workflow.nodes.map((nd, i) => {
    const position = nd.config.__position || { x: 100, y: 100 + i * 130 };
    const category = nd.type === 'task' ? 'task' : 'control';
    return {
      id: nd.id,
      type: `${category}Node`,
      position,
      data: {
        ...nd,
        nodeType: nd.type,
        subType: nd.task_type || nd.control_type,
        colors: NODE_COLORS[category],
      },
    };
  });

  // Add trigger node
  nodes.unshift({
    id: '__trigger__',
    type: 'triggerNode',
    position: workflow.nodes[0]?.config.__position
      ? { x: (workflow.nodes[0].config.__position as any).x, y: (workflow.nodes[0].config.__position as any).y - 130 }
      : { x: 100, y: 0 },
    data: {
      trigger: workflow.trigger,
      name: `${workflow.trigger.type} trigger`,
      colors: NODE_COLORS.trigger,
    },
  });

  const edges: Edge[] = [];

  // Trigger → first node
  if (workflow.nodes.length > 0) {
    edges.push({
      id: `__trigger__-${workflow.nodes[0].id}`,
      source: '__trigger__',
      target: workflow.nodes[0].id,
    });
  }

  // Node edges from next/on_error/decision branches
  for (const nd of workflow.nodes) {
    if (nd.next) {
      edges.push({ id: `${nd.id}-${nd.next}`, source: nd.id, target: nd.next });
    }
    if (nd.on_error) {
      edges.push({
        id: `${nd.id}-err-${nd.on_error}`,
        source: nd.id,
        target: nd.on_error,
        label: 'on_error',
        style: { stroke: '#D32F2F' },
      });
    }
    // Decision branches
    if (nd.control_type === 'decision') {
      const trueBranch = nd.config.on_true;
      const falseBranch = nd.config.on_false;
      if (trueBranch) {
        edges.push({ id: `${nd.id}-true-${trueBranch}`, source: nd.id, target: trueBranch, label: 'true', sourceHandle: 'true' });
      }
      if (falseBranch) {
        edges.push({ id: `${nd.id}-false-${falseBranch}`, source: nd.id, target: falseBranch, label: 'false', sourceHandle: 'false' });
      }
    }
  }

  return { nodes, edges };
}

export function toWorkflow(
  rfNodes: Node[],
  rfEdges: Edge[],
  meta: { id: string; name: string; version: number; description?: string; trigger: WorkflowDefinition['trigger']; variables?: Record<string, any> }
): WorkflowDefinition {
  const nodes: NodeDefinition[] = rfNodes
    .filter(n => n.id !== '__trigger__')
    .map(n => {
      const data = n.data as any;
      const nd: NodeDefinition = {
        id: n.id,
        type: data.nodeType || data.type,
        name: data.name,
        config: { ...data.config, __position: n.position },
      };
      if (data.task_type) nd.task_type = data.task_type;
      if (data.control_type) nd.control_type = data.control_type;
      if (data.retry) nd.retry = data.retry;
      if (data.timeout) nd.timeout = data.timeout;
      if (data.on_error) nd.on_error = data.on_error;

      // Derive next from edges
      const outEdge = rfEdges.find(e => e.source === n.id && !e.label);
      if (outEdge) nd.next = outEdge.target;

      return nd;
    });

  return { ...meta, nodes };
}

export function generateNodeId(): string {
  return 'node_' + Math.random().toString(36).substring(2, 9);
}
```

**Step 2: Zustand 에디터 스토어**

`frontend/hooks/useEditorStore.ts`:
```typescript
import { create } from 'zustand';
import { Node, Edge, applyNodeChanges, applyEdgeChanges, NodeChange, EdgeChange, Connection, addEdge } from 'reactflow';

interface EditorState {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: string | null;
  isDirty: boolean;
  history: { nodes: Node[]; edges: Edge[] }[];
  historyIndex: number;

  setNodes: (nodes: Node[]) => void;
  setEdges: (edges: Edge[]) => void;
  onNodesChange: (changes: NodeChange[]) => void;
  onEdgesChange: (changes: EdgeChange[]) => void;
  onConnect: (connection: Connection) => void;
  selectNode: (id: string | null) => void;
  addNode: (node: Node) => void;
  deleteNode: (id: string) => void;
  updateNodeData: (id: string, data: Partial<any>) => void;
  deleteEdge: (id: string) => void;
  setDirty: (dirty: boolean) => void;
  undo: () => void;
  redo: () => void;
  pushHistory: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  isDirty: false,
  history: [],
  historyIndex: -1,

  setNodes: (nodes) => set({ nodes }),
  setEdges: (edges) => set({ edges }),

  onNodesChange: (changes) => {
    set(state => ({
      nodes: applyNodeChanges(changes, state.nodes),
      isDirty: true,
    }));
  },

  onEdgesChange: (changes) => {
    set(state => ({
      edges: applyEdgeChanges(changes, state.edges),
      isDirty: true,
    }));
  },

  onConnect: (connection) => {
    set(state => ({
      edges: addEdge(connection, state.edges),
      isDirty: true,
    }));
    get().pushHistory();
  },

  selectNode: (id) => set({ selectedNodeId: id }),

  addNode: (node) => {
    set(state => ({
      nodes: [...state.nodes, node],
      isDirty: true,
    }));
    get().pushHistory();
  },

  deleteNode: (id) => {
    set(state => ({
      nodes: state.nodes.filter(n => n.id !== id),
      edges: state.edges.filter(e => e.source !== id && e.target !== id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
      isDirty: true,
    }));
    get().pushHistory();
  },

  updateNodeData: (id, data) => {
    set(state => ({
      nodes: state.nodes.map(n => n.id === id ? { ...n, data: { ...n.data, ...data } } : n),
      isDirty: true,
    }));
  },

  deleteEdge: (id) => {
    set(state => ({
      edges: state.edges.filter(e => e.id !== id),
      isDirty: true,
    }));
    get().pushHistory();
  },

  setDirty: (dirty) => set({ isDirty: dirty }),

  pushHistory: () => {
    const { nodes, edges, history, historyIndex } = get();
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ nodes: structuredClone(nodes), edges: structuredClone(edges) });
    if (newHistory.length > 50) newHistory.shift();
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex <= 0) return;
    const prev = history[historyIndex - 1];
    set({ nodes: prev.nodes, edges: prev.edges, historyIndex: historyIndex - 1, isDirty: true });
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex >= history.length - 1) return;
    const next = history[historyIndex + 1];
    set({ nodes: next.nodes, edges: next.edges, historyIndex: historyIndex + 1, isDirty: true });
  },
}));
```

**Step 3: Commit**

```bash
git add frontend/lib/flow-utils.ts frontend/hooks/useEditorStore.ts
git commit -m "feat: flow-utils 변환 유틸 + Zustand 에디터 스토어 (undo/redo)"
```

---

## Task 9: 커스텀 React Flow 노드 (TriggerNode, TaskNode, ControlNode)

**Files:**
- Create: `frontend/components/editor/nodes/TriggerNode.tsx`
- Create: `frontend/components/editor/nodes/TaskNode.tsx`
- Create: `frontend/components/editor/nodes/ControlNode.tsx`

**Step 1: TriggerNode**

`frontend/components/editor/nodes/TriggerNode.tsx`:
```tsx
import { Handle, Position, NodeProps } from 'reactflow';

export function TriggerNode({ data, selected }: NodeProps) {
  return (
    <div className={`bg-white rounded-badge border-2 px-4 py-3 min-w-[180px] ${
      selected ? 'border-sage shadow-lg' : 'border-sage'
    }`}>
      <Handle type="source" position={Position.Bottom} className="!bg-sage !w-3 !h-3" />
      <div className="text-[9px] font-bold tracking-wider text-sage mb-1">TRIGGER</div>
      <div className="text-sm font-semibold text-primary">{data.name}</div>
      <div className="text-xs text-secondary mt-0.5">{data.trigger?.type}</div>
    </div>
  );
}
```

**Step 2: TaskNode**

`frontend/components/editor/nodes/TaskNode.tsx`:
```tsx
import { Handle, Position, NodeProps } from 'reactflow';

export function TaskNode({ data, selected }: NodeProps) {
  return (
    <div className={`bg-white rounded-badge border-2 px-4 py-3 min-w-[180px] ${
      selected ? 'border-orange shadow-lg' : 'border-orange'
    }`}>
      <Handle type="target" position={Position.Top} className="!bg-orange !w-3 !h-3" />
      <Handle type="source" position={Position.Bottom} className="!bg-orange !w-3 !h-3" />
      <div className="text-[9px] font-bold tracking-wider text-orange mb-1">TASK</div>
      <div className="text-sm font-semibold text-primary">{data.name}</div>
      <div className="text-xs text-secondary mt-0.5">{data.subType}</div>
    </div>
  );
}
```

**Step 3: ControlNode**

`frontend/components/editor/nodes/ControlNode.tsx`:
```tsx
import { Handle, Position, NodeProps } from 'reactflow';

export function ControlNode({ data, selected }: NodeProps) {
  const isDecision = data.control_type === 'decision';

  return (
    <div className={`bg-white rounded-badge border-2 px-4 py-3 min-w-[180px] ${
      selected ? 'border-purple shadow-lg' : 'border-purple'
    }`}>
      <Handle type="target" position={Position.Top} className="!bg-purple !w-3 !h-3" />
      {isDecision ? (
        <>
          <Handle type="source" position={Position.Bottom} id="true" className="!bg-success-green !w-3 !h-3 !left-[30%]" />
          <Handle type="source" position={Position.Bottom} id="false" className="!bg-error-red !w-3 !h-3 !left-[70%]" />
        </>
      ) : (
        <Handle type="source" position={Position.Bottom} className="!bg-purple !w-3 !h-3" />
      )}
      <div className="text-[9px] font-bold tracking-wider text-purple mb-1">CONTROL</div>
      <div className="text-sm font-semibold text-primary">{data.name}</div>
      <div className="text-xs text-secondary mt-0.5">{data.subType}</div>
    </div>
  );
}
```

**Step 4: Commit**

```bash
git add frontend/components/editor/nodes/
git commit -m "feat: 커스텀 React Flow 노드 — TriggerNode, TaskNode, ControlNode"
```

---

## Task 10: NodePalette + FlowCanvas

**Files:**
- Create: `frontend/components/editor/NodePalette.tsx`
- Create: `frontend/components/editor/FlowCanvas.tsx`

**Step 1: NodePalette (드래그 소스)**

`frontend/components/editor/NodePalette.tsx`:
```tsx
'use client';
import { useState, DragEvent } from 'react';
import { TRIGGER_TYPES, TASK_TYPES, CONTROL_TYPES } from '@/lib/constants';

const SECTIONS = [
  { label: 'TRIGGERS', items: TRIGGER_TYPES, color: 'bg-sage' },
  { label: 'TASKS', items: TASK_TYPES, color: 'bg-orange' },
  { label: 'CONTROLS', items: CONTROL_TYPES, color: 'bg-purple' },
];

export function NodePalette() {
  const [search, setSearch] = useState('');

  const onDragStart = (e: DragEvent, item: { value: string; label: string }, category: string) => {
    e.dataTransfer.setData('application/flow-node', JSON.stringify({ ...item, category }));
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-[240px] bg-white border-r border-border p-4 flex flex-col gap-5 overflow-y-auto">
      <h3 className="font-body text-sm font-bold text-primary">Nodes</h3>
      <input
        type="text"
        placeholder="Search nodes..."
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="px-3 py-2 text-xs font-body bg-cream rounded-input border-none outline-none"
      />
      {SECTIONS.map(section => {
        const filtered = section.items.filter(i => i.label.toLowerCase().includes(search.toLowerCase()));
        if (filtered.length === 0) return null;
        return (
          <div key={section.label}>
            <div className="text-[10px] font-bold tracking-wider text-muted mb-2">{section.label}</div>
            <div className="flex flex-col gap-1">
              {filtered.map(item => (
                <div
                  key={item.value}
                  draggable
                  onDragStart={e => onDragStart(e, item, section.label.toLowerCase().slice(0, -1))}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-input hover:bg-cream cursor-grab active:cursor-grabbing"
                >
                  <div className={`w-2 h-2 rounded-full ${section.color}`} />
                  <span className="font-body text-xs text-primary">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
```

**Step 2: FlowCanvas**

`frontend/components/editor/FlowCanvas.tsx`:
```tsx
'use client';
import { useCallback, useRef, DragEvent } from 'react';
import ReactFlow, {
  Background,
  Controls,
  ReactFlowProvider,
  ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useEditorStore } from '@/hooks/useEditorStore';
import { TriggerNode } from './nodes/TriggerNode';
import { TaskNode } from './nodes/TaskNode';
import { ControlNode } from './nodes/ControlNode';
import { generateNodeId } from '@/lib/flow-utils';

const nodeTypes = {
  triggerNode: TriggerNode,
  taskNode: TaskNode,
  controlNode: ControlNode,
};

export function FlowCanvas() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const rfInstance = useRef<ReactFlowInstance | null>(null);

  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, selectNode, addNode, deleteNode, deleteEdge } = useEditorStore();

  const onInit = useCallback((instance: ReactFlowInstance) => {
    rfInstance.current = instance;
  }, []);

  const onNodeClick = useCallback((_: any, node: any) => {
    selectNode(node.id);
  }, [selectNode]);

  const onPaneClick = useCallback(() => {
    selectNode(null);
  }, [selectNode]);

  const onDrop = useCallback((event: DragEvent) => {
    event.preventDefault();
    const data = event.dataTransfer.getData('application/flow-node');
    if (!data || !rfInstance.current || !reactFlowWrapper.current) return;

    const { value, label, category } = JSON.parse(data);
    const bounds = reactFlowWrapper.current.getBoundingClientRect();
    const position = rfInstance.current.project({
      x: event.clientX - bounds.left,
      y: event.clientY - bounds.top,
    });

    const nodeId = generateNodeId();
    const nodeTypeMap: Record<string, string> = { trigger: 'triggerNode', task: 'taskNode', control: 'controlNode' };

    const newNode = {
      id: nodeId,
      type: nodeTypeMap[category] || 'taskNode',
      position,
      data: {
        id: nodeId,
        name: label,
        nodeType: category === 'trigger' ? 'trigger' : category === 'control' ? 'control' : 'task',
        subType: value,
        task_type: category === 'task' ? value : undefined,
        control_type: category === 'control' ? value : undefined,
        trigger: category === 'trigger' ? { type: value, config: {} } : undefined,
        config: {},
      },
    };

    addNode(newNode);
  }, [addNode]);

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onKeyDown = useCallback((event: KeyboardEvent) => {
    const { selectedNodeId, undo, redo } = useEditorStore.getState();
    if (event.key === 'Delete' || event.key === 'Backspace') {
      if (selectedNodeId) deleteNode(selectedNodeId);
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'z') {
      event.shiftKey ? redo() : undo();
    }
  }, [deleteNode]);

  return (
    <div ref={reactFlowWrapper} className="flex-1 h-full" tabIndex={0} onKeyDown={onKeyDown as any}>
      <ReactFlowProvider>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onInit={onInit}
          onNodeClick={onNodeClick}
          onPaneClick={onPaneClick}
          onDrop={onDrop}
          onDragOver={onDragOver}
          nodeTypes={nodeTypes}
          fitView
          className="bg-[#F5F3F0]"
        >
          <Background gap={20} size={1} color="#E8E4DF" />
          <Controls />
        </ReactFlow>
      </ReactFlowProvider>
    </div>
  );
}
```

**Step 3: Commit**

```bash
git add frontend/components/editor/NodePalette.tsx frontend/components/editor/FlowCanvas.tsx
git commit -m "feat: NodePalette (drag) + FlowCanvas (React Flow + drop + undo/redo)"
```

---

## Task 11: Properties Panel + Top Bar

**Files:**
- Create: `frontend/components/editor/PropertiesPanel.tsx`
- Create: `frontend/components/editor/EditorTopBar.tsx`

**Step 1: PropertiesPanel**

`frontend/components/editor/PropertiesPanel.tsx`:
```tsx
'use client';
import { useEditorStore } from '@/hooks/useEditorStore';
import { TASK_TYPES, CONTROL_TYPES, TRIGGER_TYPES } from '@/lib/constants';

export function PropertiesPanel() {
  const { nodes, selectedNodeId, selectNode, updateNodeData, deleteNode } = useEditorStore();

  const node = nodes.find(n => n.id === selectedNodeId);
  if (!node) return null;

  const data = node.data as any;
  const isTrigger = node.type === 'triggerNode';
  const isTask = data.nodeType === 'task';
  const isControl = data.nodeType === 'control';

  const update = (key: string, value: any) => {
    updateNodeData(node.id, { [key]: value });
  };

  const updateConfig = (key: string, value: any) => {
    updateNodeData(node.id, { config: { ...data.config, [key]: value } });
  };

  return (
    <div className="w-[300px] bg-white border-l border-border p-5 flex flex-col gap-5 overflow-y-auto">
      <div className="flex items-center justify-between">
        <h3 className="font-body text-sm font-bold text-primary">Properties</h3>
        <button onClick={() => selectNode(null)} className="text-muted hover:text-primary">✕</button>
      </div>

      {/* Name */}
      <Field label="Node Name">
        <input value={data.name || ''} onChange={e => update('name', e.target.value)}
          className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none" />
      </Field>

      {/* ID */}
      <Field label="Node ID">
        <div className="flex items-center gap-2">
          <span className="flex-1 px-3 py-2.5 text-sm font-body bg-cream rounded-input text-secondary truncate">{node.id}</span>
          <button onClick={() => navigator.clipboard.writeText(node.id)} className="text-xs text-sage">Copy</button>
        </div>
      </Field>

      {/* Type selectors */}
      {isTrigger && (
        <Field label="Trigger Type">
          <select value={data.trigger?.type || ''} onChange={e => update('trigger', { ...data.trigger, type: e.target.value })}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none">
            {TRIGGER_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
      )}

      {isTask && (
        <Field label="Task Type">
          <select value={data.task_type || ''} onChange={e => update('task_type', e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none">
            {TASK_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
      )}

      {isControl && (
        <Field label="Control Type">
          <select value={data.control_type || ''} onChange={e => update('control_type', e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none">
            {CONTROL_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </Field>
      )}

      {/* Dynamic config based on task_type */}
      {isTask && data.task_type === 'llm' && (
        <>
          <Field label="Provider">
            <select value={data.config?.provider || 'openai'} onChange={e => updateConfig('provider', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none">
              <option value="openai">OpenAI</option>
              <option value="claude">Claude</option>
            </select>
          </Field>
          <Field label="Model">
            <input value={data.config?.model || ''} onChange={e => updateConfig('model', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none" placeholder="gpt-4o-mini" />
          </Field>
          <Field label="Prompt">
            <textarea value={data.config?.prompt || ''} onChange={e => updateConfig('prompt', e.target.value)}
              rows={3} className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none resize-none" />
          </Field>
        </>
      )}

      {isTask && data.task_type === 'api_call' && (
        <>
          <Field label="URL">
            <input value={data.config?.url || ''} onChange={e => updateConfig('url', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none" placeholder="https://..." />
          </Field>
          <Field label="Method">
            <select value={data.config?.method || 'GET'} onChange={e => updateConfig('method', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none">
              {['GET', 'POST', 'PUT', 'DELETE'].map(m => <option key={m}>{m}</option>)}
            </select>
          </Field>
        </>
      )}

      {isTask && data.task_type === 'notify' && (
        <>
          <Field label="Channel">
            <select value={data.config?.channel || 'console'} onChange={e => updateConfig('channel', e.target.value)}
              className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none">
              {['console', 'slack', 'email'].map(c => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Message">
            <textarea value={data.config?.message || ''} onChange={e => updateConfig('message', e.target.value)}
              rows={2} className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none resize-none" />
          </Field>
        </>
      )}

      {isControl && data.control_type === 'decision' && (
        <Field label="Condition">
          <input value={data.config?.condition || ''} onChange={e => updateConfig('condition', e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none" placeholder="score >= 70" />
        </Field>
      )}

      {/* Common: Retry */}
      {!isTrigger && (
        <>
          <div className="flex items-center gap-2">
            <input type="checkbox" checked={!!data.retry} onChange={e => {
              if (e.target.checked) update('retry', { max_attempts: 3, backoff: 'linear', delay_ms: 1000 });
              else update('retry', undefined);
            }} />
            <span className="text-xs font-body text-secondary">Enable Retry</span>
          </div>
          {data.retry && (
            <div className="flex gap-3">
              <Field label="Max Retries">
                <input type="number" value={data.retry.max_attempts} onChange={e => update('retry', { ...data.retry, max_attempts: parseInt(e.target.value) })}
                  className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none" />
              </Field>
              <Field label="Delay (ms)">
                <input type="number" value={data.retry.delay_ms} onChange={e => update('retry', { ...data.retry, delay_ms: parseInt(e.target.value) })}
                  className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none" />
              </Field>
            </div>
          )}
        </>
      )}

      {/* Delete */}
      {!isTrigger && (
        <button onClick={() => deleteNode(node.id)}
          className="mt-4 w-full py-2 text-sm font-medium text-error-red bg-error-light rounded-input hover:opacity-80">
          Delete Node
        </button>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-semibold text-secondary">{label}</span>
      {children}
    </div>
  );
}
```

**Step 2: EditorTopBar**

`frontend/components/editor/EditorTopBar.tsx`:
```tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useEditorStore } from '@/hooks/useEditorStore';
import { useToast } from '@/components/shared/ToastProvider';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

interface EditorTopBarProps {
  name: string;
  version: number;
  onNameChange: (name: string) => void;
  onSave: () => Promise<void>;
  onRun: () => Promise<void>;
}

export function EditorTopBar({ name, version, onNameChange, onSave, onRun }: EditorTopBarProps) {
  const router = useRouter();
  const { isDirty } = useEditorStore();
  const [editing, setEditing] = useState(false);
  const [showUnsaved, setShowUnsaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleBack = () => {
    if (isDirty) {
      setShowUnsaved(true);
    } else {
      router.push('/workflows');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try { await onSave(); } finally { setSaving(false); }
  };

  return (
    <>
      <div className="h-14 bg-white border-b border-border flex items-center px-6 justify-between">
        <div className="flex items-center gap-3">
          <button onClick={handleBack} className="w-9 h-9 bg-cream rounded-input flex items-center justify-center hover:bg-border">
            <span className="text-primary">←</span>
          </button>
          {editing ? (
            <input
              autoFocus
              value={name}
              onChange={e => onNameChange(e.target.value)}
              onBlur={() => setEditing(false)}
              onKeyDown={e => e.key === 'Enter' && setEditing(false)}
              className="font-title text-lg font-semibold text-primary bg-transparent border-b border-sage outline-none"
            />
          ) : (
            <span className="font-title text-lg font-semibold text-primary cursor-pointer" onDoubleClick={() => setEditing(true)}>
              {name}
            </span>
          )}
          <span className="px-2.5 py-1 text-[11px] font-medium text-secondary bg-cream rounded-badge">
            v{version}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <button onClick={handleSave} disabled={saving}
            className="px-4 py-2 text-sm font-medium text-primary bg-cream rounded-badge hover:bg-border disabled:opacity-50">
            {saving ? 'Saving...' : 'Save Draft'}
          </button>
          <button onClick={onRun}
            className="px-5 py-2 text-sm font-semibold text-white bg-sage rounded-badge hover:opacity-90">
            ▶ Run
          </button>
        </div>
      </div>
      <ConfirmDialog
        open={showUnsaved}
        title="Unsaved Changes"
        message="You have unsaved changes. Leave without saving?"
        confirmLabel="Leave"
        onConfirm={() => router.push('/workflows')}
        onCancel={() => setShowUnsaved(false)}
      />
    </>
  );
}
```

**Step 3: Commit**

```bash
git add frontend/components/editor/PropertiesPanel.tsx frontend/components/editor/EditorTopBar.tsx
git commit -m "feat: PropertiesPanel (동적 config) + EditorTopBar (Save/Run/Back)"
```

---

## Task 12: Workflow Editor 페이지 조립

**Files:**
- Modify: `frontend/app/workflows/new/page.tsx`
- Modify: `frontend/app/workflows/[id]/page.tsx`
- Create: `frontend/components/editor/WorkflowEditor.tsx`

**Step 1: WorkflowEditor 공통 컴포넌트**

`frontend/components/editor/WorkflowEditor.tsx`:
```tsx
'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useEditorStore } from '@/hooks/useEditorStore';
import { useSaveFlow, useExecuteFlow } from '@/hooks/useFlows';
import { useToast } from '@/components/shared/ToastProvider';
import { toReactFlow, toWorkflow } from '@/lib/flow-utils';
import { WorkflowDefinition } from '@/lib/types';
import { EditorTopBar } from './EditorTopBar';
import { NodePalette } from './NodePalette';
import { FlowCanvas } from './FlowCanvas';
import { PropertiesPanel } from './PropertiesPanel';

interface WorkflowEditorProps {
  workflow?: WorkflowDefinition;
}

export function WorkflowEditor({ workflow }: WorkflowEditorProps) {
  const router = useRouter();
  const { toast } = useToast();
  const saveFlow = useSaveFlow();
  const executeFlow = useExecuteFlow();
  const { setNodes, setEdges, nodes, edges, setDirty, pushHistory, selectedNodeId } = useEditorStore();

  const [name, setName] = useState(workflow?.name || 'Untitled Workflow');
  const [id] = useState(workflow?.id || `wf_${Date.now()}`);
  const [version] = useState(workflow?.version || 1);
  const [trigger, setTrigger] = useState(workflow?.trigger || { type: 'manual' as const, config: {} });

  useEffect(() => {
    if (workflow) {
      const { nodes: rfNodes, edges: rfEdges } = toReactFlow(workflow);
      setNodes(rfNodes);
      setEdges(rfEdges);
      setDirty(false);
      pushHistory();
    }
  }, [workflow]);

  const handleSave = useCallback(async () => {
    const wf = toWorkflow(nodes, edges, { id, name, version, trigger });
    try {
      await saveFlow.mutateAsync(wf);
      setDirty(false);
      toast('Workflow saved');
    } catch (err: any) {
      toast(err.message, 'error');
    }
  }, [nodes, edges, id, name, version, trigger]);

  const handleRun = useCallback(async () => {
    const { isDirty } = useEditorStore.getState();
    if (isDirty) await handleSave();
    try {
      const result = await executeFlow.mutateAsync({ id });
      toast(`Execution started: ${result.execution_id}`);
      router.push(`/executions/${result.execution_id}`);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  }, [handleSave, id]);

  // Ctrl+S
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [handleSave]);

  return (
    <div className="h-[calc(100vh-72px)] flex flex-col">
      <EditorTopBar name={name} version={version} onNameChange={setName} onSave={handleSave} onRun={handleRun} />
      <div className="flex flex-1 overflow-hidden">
        <NodePalette />
        <FlowCanvas />
        {selectedNodeId && <PropertiesPanel />}
      </div>
    </div>
  );
}
```

**Step 2: 새 워크플로우 페이지**

`frontend/app/workflows/new/page.tsx`:
```tsx
import { WorkflowEditor } from '@/components/editor/WorkflowEditor';

export default function NewWorkflowPage() {
  return <WorkflowEditor />;
}
```

**Step 3: 편집 워크플로우 페이지**

`frontend/app/workflows/[id]/page.tsx`:
```tsx
'use client';
import { useParams } from 'next/navigation';
import { useFlow } from '@/hooks/useFlows';
import { WorkflowEditor } from '@/components/editor/WorkflowEditor';

export default function EditWorkflowPage() {
  const { id } = useParams<{ id: string }>();
  const { data: workflow, isLoading } = useFlow(id);

  if (isLoading) return <div className="p-8 text-secondary">Loading...</div>;
  if (!workflow) return <div className="p-8 text-error-red">Workflow not found</div>;

  return <WorkflowEditor workflow={workflow} />;
}
```

**Step 4: Commit**

```bash
git add frontend/components/editor/WorkflowEditor.tsx frontend/app/workflows/new/page.tsx frontend/app/workflows/\\[id\\]/page.tsx
git commit -m "feat: Workflow Editor 페이지 — 3-panel 레이아웃 + Save/Run + Ctrl+S"
```

---

## Task 13: Executions List 페이지

**Files:**
- Create: `frontend/components/executions/ExecutionTable.tsx`
- Modify: `frontend/app/executions/page.tsx`

**Step 1: ExecutionTable**

`frontend/components/executions/ExecutionTable.tsx`:
```tsx
'use client';
import { useRouter } from 'next/navigation';
import { Execution } from '@/lib/types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface ExecutionTableProps {
  executions: Execution[];
  flowNames: Map<string, string>;
}

export function ExecutionTable({ executions, flowNames }: ExecutionTableProps) {
  const router = useRouter();

  return (
    <div className="bg-white rounded-card border border-border overflow-hidden">
      <div className="flex px-6 py-3 bg-[#F5F3F0]">
        <span className="w-[200px] font-body text-xs font-semibold text-secondary">ID</span>
        <span className="flex-1 font-body text-xs font-semibold text-secondary">Workflow</span>
        <span className="w-[120px] font-body text-xs font-semibold text-secondary">Status</span>
        <span className="w-[100px] font-body text-xs font-semibold text-secondary">Duration</span>
        <span className="w-[140px] font-body text-xs font-semibold text-secondary">Started</span>
      </div>
      {executions.map(e => {
        const dur = e.completed_at
          ? ((new Date(e.completed_at).getTime() - new Date(e.started_at).getTime()) / 1000).toFixed(1) + 's'
          : '—';
        return (
          <div key={e.id} onClick={() => router.push(`/executions/${e.id}`)}
            className="flex items-center px-6 py-3.5 border-b border-border/50 hover:bg-cream/50 cursor-pointer">
            <span className="w-[200px] font-body text-xs text-muted font-mono truncate">{e.id.slice(0, 12)}...</span>
            <span className="flex-1 font-body text-sm text-primary">{flowNames.get(e.flow_id) || e.flow_id}</span>
            <span className="w-[120px]"><StatusBadge status={e.status} /></span>
            <span className="w-[100px] font-body text-sm text-secondary">{dur}</span>
            <span className="w-[140px] font-body text-sm text-muted">{new Date(e.started_at).toLocaleTimeString()}</span>
          </div>
        );
      })}
    </div>
  );
}
```

**Step 2: Executions List 페이지**

`frontend/app/executions/page.tsx`:
```tsx
'use client';
import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useExecutions } from '@/hooks/useExecutions';
import { useFlows } from '@/hooks/useFlows';
import { ExecutionTable } from '@/components/executions/ExecutionTable';
import { EmptyState } from '@/components/shared/EmptyState';

const STATUS_TABS = ['All', 'RUNNING', 'COMPLETED', 'FAILED'] as const;

export default function ExecutionsPage() {
  const searchParams = useSearchParams();
  const initStatus = searchParams.get('status') || 'All';
  const [statusFilter, setStatusFilter] = useState(initStatus);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const { data: execData } = useExecutions(undefined, autoRefresh ? 3000 : undefined);
  const { data: flowsData } = useFlows();

  const executions = execData?.data || [];
  const filtered = statusFilter === 'All' ? executions : executions.filter(e => e.status === statusFilter);
  const flowNames = new Map((flowsData?.data || []).map(f => [f.id, f.name]));

  return (
    <div className="px-20 py-8 space-y-6">
      <h1 className="font-title text-3xl font-semibold text-primary">Executions</h1>

      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {STATUS_TABS.map(s => (
            <button key={s} onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-input ${
                statusFilter === s ? 'bg-sage text-white' : 'bg-white text-secondary border border-border hover:bg-cream'
              }`}>
              {s}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-xs text-secondary cursor-pointer">
          <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
          Auto-refresh (3s)
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState message="No executions found" />
      ) : (
        <ExecutionTable executions={filtered} flowNames={flowNames} />
      )}
    </div>
  );
}
```

**Step 3: Commit**

```bash
git add frontend/components/executions/ frontend/app/executions/page.tsx
git commit -m "feat: Executions List — 상태 필터 + auto-refresh polling"
```

---

## Task 14: Execution Detail 페이지

**Files:**
- Create: `frontend/components/executions/NodeTimeline.tsx`
- Create: `frontend/components/executions/JsonViewer.tsx`
- Modify: `frontend/app/executions/[id]/page.tsx`

**Step 1: JsonViewer**

`frontend/components/executions/JsonViewer.tsx`:
```tsx
'use client';
import { useState } from 'react';

interface JsonViewerProps {
  label: string;
  data: any;
  defaultOpen?: boolean;
}

export function JsonViewer({ label, data, defaultOpen = false }: JsonViewerProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border border-border rounded-input overflow-hidden">
      <button onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-cream hover:bg-border/50 text-sm font-medium text-primary">
        {label}
        <span className="text-muted">{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <pre className="px-4 py-3 text-xs font-mono text-secondary bg-white overflow-x-auto max-h-64">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
}
```

**Step 2: NodeTimeline**

`frontend/components/executions/NodeTimeline.tsx`:
```tsx
'use client';
import { useState } from 'react';
import { NodeState } from '@/lib/types';
import { StatusBadge } from '@/components/shared/StatusBadge';

interface NodeTimelineProps {
  nodeStates: Record<string, NodeState>;
  nodeOutputs: Record<string, any>;
}

export function NodeTimeline({ nodeStates, nodeOutputs }: NodeTimelineProps) {
  const [expanded, setExpanded] = useState<string | null>(null);

  const entries = Object.values(nodeStates).sort((a, b) =>
    (a.started_at || '').localeCompare(b.started_at || '')
  );

  return (
    <div className="space-y-2">
      {entries.map(ns => {
        const isOpen = expanded === ns.node_id;
        const duration = ns.started_at && ns.completed_at
          ? ((new Date(ns.completed_at).getTime() - new Date(ns.started_at).getTime()) / 1000).toFixed(2) + 's'
          : '—';

        return (
          <div key={ns.node_id} className="border border-border rounded-input overflow-hidden">
            <button onClick={() => setExpanded(isOpen ? null : ns.node_id)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-cream/50">
              <div className={`w-2 h-2 rounded-full ${
                ns.status === 'COMPLETED' ? 'bg-success-green' :
                ns.status === 'FAILED' ? 'bg-error-red' :
                ns.status === 'RUNNING' ? 'bg-orange animate-pulse' : 'bg-muted'
              }`} />
              <span className="flex-1 text-left text-sm font-medium text-primary">{ns.node_id}</span>
              <StatusBadge status={ns.status} />
              <span className="text-xs text-muted w-16 text-right">{duration}</span>
              <span className="text-muted">{isOpen ? '▾' : '▸'}</span>
            </button>
            {isOpen && (
              <div className="px-4 py-3 bg-white border-t border-border space-y-2">
                {ns.retry_count > 0 && (
                  <div className="text-xs text-orange">Retries: {ns.retry_count}</div>
                )}
                {ns.error && (
                  <div className="text-xs text-error-red bg-error-light p-2 rounded">{ns.error}</div>
                )}
                {nodeOutputs[ns.node_id] && (
                  <pre className="text-xs font-mono text-secondary bg-cream p-2 rounded overflow-x-auto max-h-40">
                    {JSON.stringify(nodeOutputs[ns.node_id], null, 2)}
                  </pre>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
```

**Step 3: Execution Detail 페이지**

`frontend/app/executions/[id]/page.tsx`:
```tsx
'use client';
import { useParams, useRouter } from 'next/navigation';
import { useExecution } from '@/hooks/useExecutions';
import { useExecuteFlow } from '@/hooks/useFlows';
import { useToast } from '@/components/shared/ToastProvider';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { NodeTimeline } from '@/components/executions/NodeTimeline';
import { JsonViewer } from '@/components/executions/JsonViewer';

export default function ExecutionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const executeFlow = useExecuteFlow();

  const isRunning = (status?: string) => status === 'RUNNING' || status === 'QUEUED';
  const { data: execution, isLoading } = useExecution(id, undefined);

  // Poll if running
  const { data: polledExec } = useExecution(id, isRunning(execution?.status) ? 2000 : undefined);
  const exec = polledExec || execution;

  if (isLoading) return <div className="p-8 text-secondary">Loading...</div>;
  if (!exec) return <div className="p-8 text-error-red">Execution not found</div>;

  const handleRerun = async () => {
    try {
      const result = await executeFlow.mutateAsync({ id: exec.flow_id });
      toast(`Re-run started: ${result.execution_id}`);
      router.push(`/executions/${result.execution_id}`);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="px-20 py-8 space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={() => router.push('/executions')} className="w-9 h-9 bg-white border border-border rounded-input flex items-center justify-center hover:bg-cream">
          ←
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="font-title text-2xl font-semibold text-primary">Execution</h1>
            <StatusBadge status={exec.status} />
          </div>
          <p className="text-xs text-muted font-mono mt-1">{exec.id}</p>
        </div>
        <button onClick={() => router.push(`/workflows/${exec.flow_id}`)}
          className="px-4 py-2 text-sm font-medium text-sage bg-sage-light rounded-badge hover:opacity-80">
          View Workflow
        </button>
        <button onClick={handleRerun}
          className="px-4 py-2 text-sm font-semibold text-white bg-sage rounded-badge hover:opacity-90">
          Re-run
        </button>
      </div>

      {exec.error && (
        <div className="bg-error-light border border-error-red/20 rounded-card p-4">
          <div className="text-sm font-semibold text-error-red">Error at node: {exec.error.node_id}</div>
          <div className="text-sm text-error-red mt-1">{exec.error.message}</div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-4 text-sm">
        <div className="bg-white rounded-card border border-border p-4">
          <div className="text-xs text-secondary mb-1">Flow ID</div>
          <div className="font-mono text-xs text-primary">{exec.flow_id}</div>
        </div>
        <div className="bg-white rounded-card border border-border p-4">
          <div className="text-xs text-secondary mb-1">Started</div>
          <div className="text-primary">{new Date(exec.started_at).toLocaleString()}</div>
        </div>
        <div className="bg-white rounded-card border border-border p-4">
          <div className="text-xs text-secondary mb-1">Completed</div>
          <div className="text-primary">{exec.completed_at ? new Date(exec.completed_at).toLocaleString() : '—'}</div>
        </div>
      </div>

      <h2 className="font-title text-xl font-semibold text-primary">Node Timeline</h2>
      <NodeTimeline nodeStates={exec.node_states} nodeOutputs={exec.node_outputs} />

      <div className="space-y-3">
        <JsonViewer label="Trigger Data" data={exec.trigger_data} />
        <JsonViewer label="Variables" data={exec.variables} />
      </div>
    </div>
  );
}
```

**Step 4: Commit**

```bash
git add frontend/components/executions/ frontend/app/executions/\\[id\\]/page.tsx
git commit -m "feat: Execution Detail — NodeTimeline + JsonViewer + Re-run + auto-polling"
```

---

## Task 15: Schedules List 페이지

**Files:**
- Create: `frontend/components/schedules/ScheduleTable.tsx`
- Create: `frontend/components/schedules/CreateScheduleModal.tsx`
- Modify: `frontend/app/schedules/page.tsx`

**Step 1: CreateScheduleModal**

`frontend/components/schedules/CreateScheduleModal.tsx`:
```tsx
'use client';
import { useState } from 'react';
import { WorkflowDefinition } from '@/lib/types';

interface CreateScheduleModalProps {
  open: boolean;
  workflows: WorkflowDefinition[];
  onCreate: (flowId: string, cron: string) => void;
  onCancel: () => void;
}

export function CreateScheduleModal({ open, workflows, onCreate, onCancel }: CreateScheduleModalProps) {
  const [flowId, setFlowId] = useState('');
  const [cron, setCron] = useState('');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div className="bg-white rounded-card p-6 w-[440px] shadow-xl space-y-4">
        <h3 className="font-title text-lg font-semibold text-primary">New Schedule</h3>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-secondary">Workflow</span>
          <select value={flowId} onChange={e => setFlowId(e.target.value)}
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none">
            <option value="">Select a workflow...</option>
            {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-[11px] font-semibold text-secondary">Cron Expression</span>
          <input value={cron} onChange={e => setCron(e.target.value)}
            placeholder="0 9 * * *"
            className="w-full px-3 py-2.5 text-sm font-body bg-cream rounded-input outline-none" />
          <span className="text-[10px] text-muted">e.g. &quot;0 9 * * *&quot; = every day at 9:00 AM</span>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button onClick={onCancel} className="px-4 py-2 text-sm font-medium text-secondary rounded-input hover:bg-cream">Cancel</button>
          <button onClick={() => { if (flowId && cron) onCreate(flowId, cron); }}
            disabled={!flowId || !cron}
            className="px-5 py-2 text-sm font-semibold text-white bg-sage rounded-input hover:opacity-90 disabled:opacity-50">
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
```

**Step 2: ScheduleTable**

`frontend/components/schedules/ScheduleTable.tsx`:
```tsx
'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Schedule } from '@/lib/types';
import { useDeleteSchedule } from '@/hooks/useSchedules';
import { useToast } from '@/components/shared/ToastProvider';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';

interface ScheduleTableProps {
  schedules: Schedule[];
  flowNames: Map<string, string>;
}

export function ScheduleTable({ schedules, flowNames }: ScheduleTableProps) {
  const router = useRouter();
  const { toast } = useToast();
  const deleteSchedule = useDeleteSchedule();
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSchedule.mutateAsync(deleteTarget);
      toast('Schedule deleted');
    } catch (err: any) {
      toast(err.message, 'error');
    }
    setDeleteTarget(null);
  };

  return (
    <>
      <div className="bg-white rounded-card border border-border overflow-hidden">
        <div className="flex px-6 py-3 bg-[#F5F3F0]">
          <span className="w-[200px] font-body text-xs font-semibold text-secondary">ID</span>
          <span className="flex-1 font-body text-xs font-semibold text-secondary">Workflow</span>
          <span className="w-[160px] font-body text-xs font-semibold text-secondary">Cron</span>
          <span className="w-[80px] font-body text-xs font-semibold text-secondary">Status</span>
          <span className="w-[80px] font-body text-xs font-semibold text-secondary">Actions</span>
        </div>
        {schedules.map(s => (
          <div key={s.id} className="flex items-center px-6 py-3.5 border-b border-border/50">
            <span className="w-[200px] font-body text-xs text-muted font-mono truncate">{s.id.slice(0, 12)}...</span>
            <span className="flex-1 font-body text-sm text-sage cursor-pointer hover:underline"
              onClick={() => router.push(`/workflows/${s.flow_id}`)}>
              {flowNames.get(s.flow_id) || s.flow_id}
            </span>
            <span className="w-[160px] font-body text-xs font-mono text-secondary">{s.cron}</span>
            <span className="w-[80px]">
              <span className={`px-2 py-0.5 text-[10px] font-medium rounded-badge ${s.enabled ? 'bg-sage-light text-success-green' : 'bg-gray-100 text-gray-500'}`}>
                {s.enabled ? 'Active' : 'Paused'}
              </span>
            </span>
            <span className="w-[80px]">
              <button onClick={() => setDeleteTarget(s.id)}
                className="px-2 py-1 text-xs font-medium text-error-red bg-error-light rounded-input hover:opacity-80">
                🗑
              </button>
            </span>
          </div>
        ))}
      </div>
      <ConfirmDialog open={!!deleteTarget} title="Delete Schedule" message="Remove this schedule?"
        onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
    </>
  );
}
```

**Step 3: Schedules 페이지**

`frontend/app/schedules/page.tsx`:
```tsx
'use client';
import { useState } from 'react';
import { useSchedules, useCreateSchedule } from '@/hooks/useSchedules';
import { useFlows } from '@/hooks/useFlows';
import { useToast } from '@/components/shared/ToastProvider';
import { ScheduleTable } from '@/components/schedules/ScheduleTable';
import { CreateScheduleModal } from '@/components/schedules/CreateScheduleModal';
import { EmptyState } from '@/components/shared/EmptyState';

export default function SchedulesPage() {
  const { toast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const { data: schedData } = useSchedules();
  const { data: flowsData } = useFlows();
  const createSchedule = useCreateSchedule();

  const schedules = schedData?.data || [];
  const workflows = flowsData?.data || [];
  const flowNames = new Map(workflows.map(f => [f.id, f.name]));

  const handleCreate = async (flowId: string, cron: string) => {
    try {
      await createSchedule.mutateAsync({ flow_id: flowId, cron });
      toast('Schedule created');
      setShowModal(false);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="px-20 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-title text-3xl font-semibold text-primary">Schedules</h1>
        <button onClick={() => setShowModal(true)}
          className="px-5 py-2.5 bg-sage text-white text-sm font-medium rounded-badge hover:opacity-90">
          + New Schedule
        </button>
      </div>

      {schedules.length === 0 ? (
        <EmptyState message="No schedules yet" />
      ) : (
        <ScheduleTable schedules={schedules} flowNames={flowNames} />
      )}

      <CreateScheduleModal open={showModal} workflows={workflows} onCreate={handleCreate} onCancel={() => setShowModal(false)} />
    </div>
  );
}
```

**Step 4: Commit**

```bash
git add frontend/components/schedules/ frontend/app/schedules/page.tsx
git commit -m "feat: Schedules List — 생성 모달 + 삭제 Confirm + 테이블"
```

---

## Task 16: 통합 테스트 + 최종 검증

**Step 1: 백엔드 서버 실행**

```bash
cd /Users/min-kyungwook/Desktop/자동화/flow-engine
AUTH_DISABLED=true npm run dev
```

**Step 2: 프론트엔드 서버 실행**

```bash
cd /Users/min-kyungwook/Desktop/자동화/flow-engine/frontend
NEXT_PUBLIC_API_URL=http://localhost:3000 npm run dev
```

**Step 3: 전체 플로우 검증 체크리스트**

- [ ] Dashboard: 메트릭 카드 4개 표시
- [ ] Dashboard: "+ New Workflow" → `/workflows/new` 이동
- [ ] Workflows List: 검색, 트리거 필터 동작
- [ ] Workflows List: Run 아이콘 → 실행 생성
- [ ] Workflows List: Delete 아이콘 → Confirm → 삭제
- [ ] Editor: 노드 팔레트에서 드래그 앤 드롭
- [ ] Editor: 노드 클릭 → Properties Panel 표시
- [ ] Editor: Properties 편집 → 노드 데이터 업데이트
- [ ] Editor: 노드 간 엣지 연결
- [ ] Editor: Save Draft → API 호출
- [ ] Editor: Run → 실행 생성 + 리디렉트
- [ ] Editor: Ctrl+S 저장
- [ ] Editor: Ctrl+Z/Shift+Z undo/redo
- [ ] Executions List: 상태 필터, auto-refresh
- [ ] Execution Detail: Node Timeline, JSON 뷰어
- [ ] Execution Detail: Re-run 동작
- [ ] Schedules: 생성 모달, 삭제

**Step 4: build 검증**

```bash
cd frontend && npm run build
```

빌드 에러 없음 확인

**Step 5: 최종 Commit**

```bash
git add -A
git commit -m "feat: PHASE 04 프론트엔드 완성 — 6화면 85인터랙션 통합 검증"
```

---

## 요약

| Task | 내용 | 의존성 |
|------|------|--------|
| 1 | Next.js 스캐폴딩 + Tailwind | — |
| 2 | api, types, constants | Task 1 |
| 3 | 공유 컴포넌트 (Toast, Confirm, Badge) | Task 1 |
| 4 | TopNav + 라우트 셸 + Providers | Task 2, 3 |
| 5 | React Query 훅 | Task 2 |
| 6 | Dashboard 페이지 | Task 4, 5 |
| 7 | Workflows List 페이지 | Task 4, 5 |
| 8 | flow-utils + Zustand 스토어 | Task 2 |
| 9 | 커스텀 React Flow 노드 | Task 1 |
| 10 | NodePalette + FlowCanvas | Task 8, 9 |
| 11 | PropertiesPanel + EditorTopBar | Task 8 |
| 12 | Workflow Editor 조립 | Task 10, 11 |
| 13 | Executions List | Task 4, 5 |
| 14 | Execution Detail | Task 4, 5 |
| 15 | Schedules List | Task 4, 5 |
| 16 | 통합 테스트 | Task 6-15 |

**병렬 가능 그룹:**
- Phase A (순차): Task 1 → Task 2, 3 (병렬) → Task 4
- Phase B (병렬): Task 5, 8, 9 (독립)
- Phase C (병렬): Task 6, 7, 13, 14, 15 (독립 — 모두 Task 4, 5에만 의존)
- Phase D (순차): Task 10 → 11 → 12
- Phase E: Task 16 (통합)
