# PHASE 04: 프론트엔드 설계서

> 2026-03-07 | 민경욱
> Next.js App Router + React Flow + TanStack Query + Zustand + Tailwind CSS

---

## 1. 개요

PHASE 03에서 API 확장 + 안정성(Retry, LLM, DB, Auth, Tenant, Scheduler, Notify)을 완성했다.
PHASE 04는 React Flow 기반 비주얼 워크플로우 에디터와 실행 대시보드를 구축한다.

### 기술 스택

| 레이어 | 도구 | 역할 |
|--------|------|------|
| 라우팅 | Next.js 14 App Router | 파일 기반 라우팅, SSR |
| 서버 상태 | TanStack React Query | API 캐싱, polling, optimistic update |
| 클라이언트 상태 | Zustand | 에디터 캔버스 상태 (노드 선택, 줌, undo/redo) |
| 캔버스 | React Flow | 노드 드래그, 엣지 연결, 줌/팬 |
| 스타일 | Tailwind CSS | Scandinavian Minimal 디자인 토큰 |

### 디자인 토큰

```
Background:  #FAF8F5 (cream)
Card:        #FFFFFF
Border:      #E8E4DF
Text:        #2C2C2C (primary), #8C8C8C (secondary), #AAAAAA (muted)
Accent:      #7C9082 (sage green)
Orange:      #E8A87C
Purple:      #9B8EC4
Success:     #6B8F71 / #E8F5E9
Warning:     #E8A87C / #FFF3E0
Error:       #D32F2F / #FFEBEE
Font Title:  Fraunces
Font Body:   Inter
Radius:      20px (card), 12px (badge/node), 10px (input)
```

---

## 2. 라우팅

```
/                    → Dashboard
/workflows           → Workflows List
/workflows/new       → Workflow Editor (신규)
/workflows/[id]      → Workflow Editor (편집)
/executions          → Executions List
/executions/[id]     → Execution Detail
/schedules           → Schedules List
```

---

## 3. API 매핑

| 화면 | HTTP | Endpoint | 용도 |
|------|------|----------|------|
| Dashboard | GET | /flows | 워크플로우 목록 + 메트릭 계산 |
| Dashboard | GET | /executions | 최근 실행 목록 |
| Workflows List | GET | /flows | 전체 목록 |
| Workflows List | DELETE | /flows/:id | 워크플로우 삭제 |
| Workflows List | POST | /flows/:id/execute | 즉시 실행 |
| Workflow Editor | GET | /flows/:id | 편집용 로드 |
| Workflow Editor | POST | /flows | 저장 (생성/덮어쓰기) |
| Workflow Editor | POST | /flows/:id/execute | 실행 |
| Executions List | GET | /executions | 목록 (필터: flow_id, status) |
| Execution Detail | GET | /executions/:id | 상세 (polling) |
| Execution Detail | POST | /flows/:flow_id/execute | 재실행 |
| Schedules | GET | /schedules | 목록 |
| Schedules | POST | /schedules | 생성 |
| Schedules | DELETE | /schedules/:id | 삭제 |
| Schedules | GET | /flows | 워크플로우 드롭다운용 |

---

## 4. 화면별 인터랙션 플로우

### 4.1 Dashboard (`/`)

| # | 요소 | 액션 | 결과 |
|---|------|------|------|
| 1 | Nav "Dashboard" | click | active 상태 |
| 2 | Nav "Workflows" | click | → `/workflows` |
| 3 | Nav "Executions" | click | → `/executions` |
| 4 | Nav "Schedules" | click | → `/schedules` |
| 5 | Search box | Enter | → `/workflows?q={검색어}` |
| 6 | Avatar "MK" | click | 드롭다운: Profile, Logout |
| 7 | "+ New Workflow" | click | → `/workflows/new` |
| 8 | Metric "Total Workflows" | click | → `/workflows` |
| 9 | Metric "Active Executions" | click | → `/executions?status=RUNNING` |
| 10 | Metric "Success Rate" | click | → `/executions` |
| 11 | Metric "Schedules" | click | → `/schedules` |
| 12 | "View all →" (Workflows) | click | → `/workflows` |
| 13 | Workflow Card | click | → `/workflows/{id}` |
| 14 | "View all →" (Executions) | click | → `/executions` |
| 15 | Execution Row | click | → `/executions/{id}` |

데이터 로딩: 페이지 마운트 시 `GET /flows` + `GET /executions` 병렬 호출 → 메트릭 계산

### 4.2 Workflows List (`/workflows`)

| # | 요소 | 액션 | API | 결과 |
|---|------|------|-----|------|
| 16 | "+ New Workflow" | click | — | → `/workflows/new` |
| 17 | Search bar | input | — | 클라이언트 필터 (name) |
| 18 | Trigger filter | click | — | 클라이언트 필터 (All/Webhook/Schedule/Manual) |
| 19 | Workflow row | click | — | → `/workflows/{id}` |
| 20 | Row "Run" icon | click | POST /flows/{id}/execute | toast → `/executions/{exec_id}` |
| 21 | Row "Delete" icon | click | — | Confirm 다이얼로그 |
| 22 | Confirm "Delete" | click | DELETE /flows/{id} | toast "Deleted" → 목록 갱신 |
| 23 | Confirm "Cancel" | click | — | 다이얼로그 닫기 |

### 4.3 Workflow Editor (`/workflows/new` 또는 `/workflows/[id]`)

#### Top Bar

| # | 요소 | 액션 | API | 결과 |
|---|------|------|-----|------|
| 24 | "←" Back | click | — | 변경사항 있으면 "Unsaved changes" Confirm → `/workflows` |
| 25 | Workflow name | double-click | — | inline 편집 → Enter 확정 |
| 26 | "v1.0" badge | — | — | 읽기 전용 |
| 27 | "Save Draft" | click | POST /flows | validate → toast "Saved" or error |
| 28 | "Run" | click | POST /flows/{id}/execute | 미저장 시 자동 저장 → toast + "View" 링크 |

#### Left Sidebar — Node Palette

| # | 요소 | 액션 | 결과 |
|---|------|------|------|
| 29 | Search box | input | 노드 목록 필터링 |
| 30 | Trigger 노드 | drag to canvas | Webhook/Schedule/Manual/Email/FileWatch 생성 |
| 31 | Task 노드 | drag to canvas | API Call/LLM/Notify/DB Op/Transform/File Gen/Code Execute 생성 |
| 32 | Control 노드 | drag to canvas | Decision/Switch/Loop/Parallel/Wait 생성 |
| 33 | 노드 항목 | click | 캔버스 중앙에 자동 배치 |

#### Center Canvas (React Flow)

| # | 요소 | 액션 | 결과 |
|---|------|------|------|
| 34 | 빈 캔버스 | drag | 팬 (이동) |
| 35 | 빈 캔버스 | scroll/pinch | 줌 (25%~200%) |
| 36 | 빈 캔버스 | double-click | fit view (줌 리셋) |
| 37 | 노드 | click | 선택 → Properties Panel 열기 |
| 38 | 노드 | drag | 위치 이동 |
| 39 | 노드 | double-click | 이름 inline 편집 |
| 40 | 노드 output 핸들 | drag → 다른 노드 | 엣지 생성 → node.next 설정 |
| 41 | 엣지 | click | 조건 편집 팝오버 (Decision 엣지) |
| 42 | 엣지 | hover | "x" 삭제 버튼 표시 |
| 43 | 엣지 "x" | click | 엣지 삭제 → node.next 해제 |
| 44 | 선택된 요소 | Delete 키 | 삭제 (노드+연결 엣지 or 엣지) |
| 45 | 선택된 노드 | Ctrl+D | 복제 |
| 46 | 전체 | Ctrl+Z | Undo |
| 47 | 전체 | Ctrl+Shift+Z | Redo |
| 48 | 전체 | Ctrl+S | Save Draft |

#### Right Panel — Properties

| # | 요소 | 타입 | 바인딩 |
|---|------|------|--------|
| 49 | "x" 닫기 | click | 패널 닫기 + 선택 해제 |
| 50 | Node Name | text input | node.name |
| 51 | Node ID | read-only + copy | node.id |
| 52 | Task Type (task) | dropdown | node.task_type (8옵션) |
| 53 | Control Type (control) | dropdown | node.control_type (5옵션) |
| 54 | Trigger Type (trigger) | dropdown | trigger.type (5옵션) |

**Task Type별 동적 Config:**

| Task Type | 필드 |
|-----------|------|
| api_call | URL (text), Method (select), Headers (JSON), Body (JSON), mock_output (JSON) |
| llm | Provider (select), Model (select), System (textarea), Prompt (textarea), Temperature (slider), Max tokens (number), mock_output (JSON) |
| notify | Channel (select), To (text), Subject (text), Message (textarea), mock_output (JSON) |
| db_operation | Operation (select), Table (text), Key (JSON), Item (JSON), Condition (JSON), mock_output (JSON) |
| transform | Expression (textarea) |

**Control Type별 동적 Config:**

| Control Type | 필드 |
|-------------|------|
| decision | Condition (expression), True→ (node select), False→ (node select) |
| switch | Expression (text), Cases (key→node 매핑 테이블) |
| loop | Collection (expression), Iterator var (text), Body→ (node select) |
| parallel | Branches (multi-node select) |
| wait | Duration (text, e.g. "30s") |

**공통 하단:**

| # | 요소 | 타입 | 바인딩 |
|---|------|------|--------|
| 55 | Next Node | dropdown | node.next |
| 56 | On Error | dropdown | node.on_error |
| 57 | Retry toggle | on/off | node.retry 존재 여부 |
| 58 | Max Attempts | number | node.retry.max_attempts |
| 59 | Backoff | select | node.retry.backoff (linear/exponential) |
| 60 | Delay (ms) | number | node.retry.delay_ms |
| 61 | Timeout | text | node.timeout |
| 62 | Delete Node | danger button | 노드 삭제 |

### 4.4 Executions List (`/executions`)

| # | 요소 | 액션 | API | 결과 |
|---|------|------|-----|------|
| 63 | Status tabs (All/Running/Completed/Failed) | click | GET /executions | 필터 적용 |
| 64 | Workflow filter | select | GET /executions?flow_id={id} | 필터 적용 |
| 65 | Row | click | — | → `/executions/{id}` |
| 66 | Auto-refresh toggle | click | — | ON: 3초 polling / OFF: 수동 |
| 67 | "Refresh" button | click | GET /executions | 목록 갱신 |

### 4.5 Execution Detail (`/executions/[id]`)

| # | 요소 | 액션 | API | 결과 |
|---|------|------|-----|------|
| 68 | "←" Back | click | — | → `/executions` |
| 69 | Status badge | — | — | 읽기 전용 (색상 코드) |
| 70 | "Re-run" | click | POST /flows/{flow_id}/execute | 새 실행 → `/executions/{new_id}` |
| 71 | "View Workflow" | click | — | → `/workflows/{flow_id}` |
| 72 | Node Timeline | — | — | 각 노드 PENDING→RUNNING→COMPLETED/FAILED |
| 73 | Timeline node | click | — | 아코디언: input/output/error/duration/retry_count |
| 74 | "Trigger Data" | click | — | JSON 뷰어 토글 |
| 75 | "Variables" | click | — | JSON 뷰어 토글 |
| 76 | Error section | — | — | 실패 시 자동 펼침 (빨간 하이라이트) |
| 77 | Auto-refresh | — | — | RUNNING이면 2초 polling → 완료 시 중지 |

### 4.6 Schedules List (`/schedules`)

| # | 요소 | 액션 | API | 결과 |
|---|------|------|-----|------|
| 78 | "+ New Schedule" | click | — | 모달 열기 |
| 79 | Modal: Workflow dropdown | select | GET /flows | 목록 로드 |
| 80 | Modal: Cron input | text | — | 실시간 미리보기 |
| 81 | Modal: "Create" | click | POST /schedules | toast → 목록 갱신 → 닫기 |
| 82 | Modal: "Cancel" | click | — | 모달 닫기 |
| 83 | Row "Delete" icon | click | — | Confirm 다이얼로그 |
| 84 | Confirm "Delete" | click | DELETE /schedules/{id} | toast → 목록 갱신 |
| 85 | Row: Workflow name | click | — | → `/workflows/{flow_id}` |

---

## 5. Global Patterns

| 패턴 | 동작 |
|------|------|
| Toast | 우상단 3초 자동 닫힘. 성공: sage green, 에러: red |
| Confirm Dialog | 삭제 시 "정말 삭제하시겠습니까?" 모달 |
| Loading | Skeleton UI |
| Empty State | 메시지 + CTA 버튼 |
| Error State | 에러 메시지 + Retry 버튼 |
| 404 Page | "Page not found" + Dashboard 링크 |
| Keyboard | Ctrl+S 저장, Delete 삭제, Ctrl+Z/Y undo/redo, Escape 선택 해제 |

---

## 6. 컴포넌트 구조

```
frontend/
  app/
    layout.tsx              ← 공통 레이아웃 (Nav, Toast Provider)
    page.tsx                ← Dashboard
    workflows/
      page.tsx              ← Workflows List
      new/page.tsx          ← Editor (new)
      [id]/page.tsx         ← Editor (edit)
    executions/
      page.tsx              ← Executions List
      [id]/page.tsx         ← Execution Detail
    schedules/
      page.tsx              ← Schedules List
  components/
    layout/
      TopNav.tsx            ← 상단 네비게이션
      SearchBox.tsx         ← 글로벌 검색
    dashboard/
      MetricCard.tsx        ← 메트릭 카드 (4개)
      WorkflowCard.tsx      ← 워크플로우 카드
      ExecutionRow.tsx      ← 실행 테이블 행
    workflows/
      WorkflowTable.tsx     ← 목록 테이블
    editor/
      EditorTopBar.tsx      ← 상단 바 (이름, Save, Run)
      NodePalette.tsx       ← 좌측 노드 팔레트
      FlowCanvas.tsx        ← React Flow 캔버스
      PropertiesPanel.tsx   ← 우측 프로퍼티 패널
      config/
        ApiCallConfig.tsx   ← api_call 설정 폼
        LlmConfig.tsx       ← llm 설정 폼
        NotifyConfig.tsx    ← notify 설정 폼
        DbOpConfig.tsx      ← db_operation 설정 폼
        TransformConfig.tsx ← transform 설정 폼
        DecisionConfig.tsx  ← decision 설정 폼
        SwitchConfig.tsx    ← switch 설정 폼
        LoopConfig.tsx      ← loop 설정 폼
        ParallelConfig.tsx  ← parallel 설정 폼
        WaitConfig.tsx      ← wait 설정 폼
      nodes/
        TriggerNode.tsx     ← 커스텀 React Flow 노드 (녹색)
        TaskNode.tsx         ← 커스텀 React Flow 노드 (주황)
        ControlNode.tsx      ← 커스텀 React Flow 노드 (보라)
    executions/
      ExecutionTable.tsx    ← 목록 테이블
      NodeTimeline.tsx      ← 실행 상세 타임라인
      JsonViewer.tsx        ← JSON 접기/펼치기 뷰어
    schedules/
      ScheduleTable.tsx     ← 목록 테이블
      CreateScheduleModal.tsx ← 생성 모달
    shared/
      StatusBadge.tsx       ← 상태 배지 (Completed/Running/Failed)
      ConfirmDialog.tsx     ← 삭제 확인 모달
      Toast.tsx             ← 토스트 알림
      EmptyState.tsx        ← 빈 상태
      ErrorState.tsx        ← 에러 상태
  hooks/
    useFlows.ts             ← React Query: flows CRUD
    useExecutions.ts        ← React Query: executions
    useSchedules.ts         ← React Query: schedules
    useEditorStore.ts       ← Zustand: 에디터 상태
  lib/
    api.ts                  ← fetch wrapper (base URL, auth header)
    constants.ts            ← 디자인 토큰, node type 정의
    types.ts                ← 프론트엔드 타입 (백엔드 types 미러링)
    flow-utils.ts           ← WorkflowDefinition ↔ React Flow 변환
```

---

## 7. 핵심 데이터 변환

### WorkflowDefinition ↔ React Flow

```
저장된 JSON (nodes[], trigger)
  ↕ flow-utils.ts
React Flow (RF nodes[], RF edges[])
```

- `flow-utils.ts`의 `toReactFlow(workflow)` → RF nodes + edges 변환
- `flow-utils.ts`의 `toWorkflow(rfNodes, rfEdges, meta)` → WorkflowDefinition 변환
- 노드 위치: `node.config.__position = { x, y }` 에 저장 (백엔드 무시)

---

## 8. 의존성

```json
{
  "next": "^14.x",
  "react": "^18.x",
  "reactflow": "^11.x",
  "@tanstack/react-query": "^5.x",
  "zustand": "^4.x",
  "tailwindcss": "^3.x"
}
```

---

## 9. 총 인터랙션 수

- 6개 화면, 85개 인터랙션, 12개 API 엔드포인트 매핑
- 10개 Task/Control type별 동적 Config 폼
- 6개 Global 패턴 (Toast, Confirm, Loading, Empty, Error, 404)
