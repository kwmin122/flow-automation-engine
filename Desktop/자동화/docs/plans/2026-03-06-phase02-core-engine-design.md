# Flow Engine PHASE 02: Core Engine 구현 설계서

> 2026-03-06 | 민경욱
> 승인됨

---

## 1. 목표

로컬 환경에서 Flow Engine 코어를 완성하고, 4개 검증 시나리오를 JSON 워크플로우로 실행할 수 있는 수준까지 구현한다.

### 마일스톤
- 3월 말: 코어 엔진 + REST API + 웹훅 트리거 로컬 동작
- 4~5월: AWS 배포 전환 (Lambda + DynamoDB + SQS)
- 6월: UI 연동 + 최종 검증

---

## 2. 아키텍처

### 2.1 로컬 개발 아키텍처

```
[Express Server]
  ├── POST /webhooks/:id      → Webhook Trigger
  ├── POST /flows/:id/execute → Manual Trigger
  ├── GET/POST /flows         → 워크플로우 CRUD
  └── GET /executions         → 실행 조회
          │
          ▼
[Flow Engine Core]
  Parser → Executor → Decision Engine
                        │
              ┌─────────┼─────────┐
              ▼         ▼         ▼
          TaskRunner  Controls  Variable
          (api_call,  (loop,    Resolver
           llm,       parallel, ({{변수}}
           notify)    wait)      치환)
          │
          ▼
[State Manager]
  MemoryStore (로컬) → DynamoStore (AWS 전환 시)
```

### 2.2 AWS 배포 전환 계획

| 로컬 | AWS |
|------|-----|
| Express | Lambda + API Gateway |
| MemoryStore | DynamoDB |
| 동기 순차 실행 | SQS 기반 비동기 실행 |
| 로컬 cron (node-cron) | EventBridge |
| console.log | CloudWatch |

코어 엔진 코드 수정 없이, 어댑터만 교체.

---

## 3. 프로젝트 구조

```
flow-engine/
├── src/
│   ├── core/
│   │   ├── parser.ts            # JSON → DAG 파서 + 검증
│   │   ├── executor.ts          # 워크플로우 오케스트레이터
│   │   ├── decision-engine.ts   # 조건 분기 평가 (IF/Switch)
│   │   ├── variable-resolver.ts # {{변수}} 치환 엔진
│   │   └── expression-parser.ts # 안전한 조건식 평가
│   ├── state/
│   │   ├── types.ts             # StateStore 인터페이스
│   │   └── memory-store.ts      # 로컬 인메모리 저장소
│   ├── tasks/
│   │   ├── task-runner.ts       # Task 라우터
│   │   ├── api-call.ts
│   │   ├── llm.ts
│   │   ├── notify.ts
│   │   ├── db-operation.ts
│   │   ├── transform.ts
│   │   ├── file-generate.ts
│   │   └── code-execute.ts
│   ├── triggers/
│   │   ├── webhook.ts
│   │   ├── schedule.ts
│   │   └── manual.ts
│   ├── controls/
│   │   ├── loop.ts
│   │   ├── parallel.ts
│   │   └── wait.ts
│   ├── server/
│   │   └── app.ts               # Express 로컬 서버
│   └── index.ts
├── workflows/
│   ├── bid-analysis.json
│   ├── leave-approval.json
│   ├── payroll.json
│   └── crm-notification.json
├── tests/
├── docs/
│   ├── plans/
│   └── reports/
├── tsconfig.json
├── package.json
└── jest.config.ts
```

---

## 4. 핵심 인터페이스

### 4.1 StateStore (저장소 추상화)

```typescript
interface StateStore {
  // Workflow CRUD
  saveWorkflow(workflow: Workflow): Promise<void>;
  getWorkflow(id: string): Promise<Workflow | null>;
  listWorkflows(): Promise<Workflow[]>;
  deleteWorkflow(id: string): Promise<void>;

  // Execution 관리
  createExecution(data: Execution): Promise<void>;
  getExecution(id: string): Promise<Execution | null>;
  listExecutions(flowId?: string): Promise<Execution[]>;
  updateNodeState(execId: string, nodeId: string, state: NodeState): Promise<void>;
  completeExecution(id: string, status: 'COMPLETED' | 'FAILED'): Promise<void>;
}
```

### 4.2 TaskHandler (Task 노드 인터페이스)

```typescript
interface TaskHandler {
  execute(config: Record<string, any>, context: ExecutionContext): Promise<any>;
}

interface ExecutionContext {
  execution_id: string;
  trigger: Record<string, any>;
  variables: Record<string, any>;
  node_outputs: Record<string, any>;  // { node_id: output }
}
```

### 4.3 워크플로우 JSON 스키마

```typescript
interface WorkflowDefinition {
  id: string;
  name: string;
  version: number;
  description?: string;
  trigger: {
    type: 'webhook' | 'schedule' | 'manual' | 'email_received' | 'file_watch';
    config: Record<string, any>;
  };
  variables?: Record<string, any>;
  nodes: NodeDefinition[];
}

interface NodeDefinition {
  id: string;
  type: 'trigger' | 'task' | 'control';
  name: string;
  // Task 노드
  task_type?: 'api_call' | 'llm' | 'notify' | 'db_operation' | 'transform' | 'file_generate' | 'code_execute' | 'openclaw';
  // Control 노드
  control_type?: 'decision' | 'switch' | 'loop' | 'parallel' | 'wait';
  config: Record<string, any>;
  next?: string | null;
  on_error?: string;
  retry?: { max_attempts: number; backoff: 'linear' | 'exponential'; delay_ms: number; };
  timeout?: string;
}
```

---

## 5. 핵심 설계 결정

| 항목 | 결정 | 이유 |
|------|------|------|
| 로컬 저장소 | 인메모리 Map | 인터페이스 추상화, 배포 시 DynamoDB 교체 |
| 노드 실행 | 동기 순차 실행 | Lambda+SQS 비동기는 AWS 배포 시 전환 |
| 변수 치환 | 커스텀 `{{}}` 파서 | eval 없이 안전하게, Handlebars 스타일 |
| 조건 평가 | 커스텀 Expression Parser | eval/Function 미사용 (보안) |
| API 서버 | Express | lemon-hello-api 패턴, Lambda 전환 용이 |
| 테스트 | Jest + 워크플로우 JSON 통합 테스트 | 각 시나리오가 곧 테스트 케이스 |
| TypeScript | strict mode | 프로젝트 규칙 준수 |

---

## 6. 구현 로드맵 (3월)

### Week 1 (3/6~3/12): 기반 + Parser
- 프로젝트 scaffold (TS + Jest + ESLint)
- JSON 워크플로우 스키마 확정
- Parser: JSON → DAG 변환 + 순환참조 검증 (Kahn's algorithm)
- Variable Resolver: {{변수}} 치환
- 단위 테스트

### Week 2 (3/13~3/19): Executor + Decision
- State Manager (인메모리 구현)
- Executor: 노드 순차 실행 오케스트레이터
- Decision Engine: IF/Switch 조건 평가
- Expression Parser: 비교/논리 연산
- 휴가 승인 워크플로우로 통합 테스트

### Week 3 (3/20~3/26): Task Runner + Triggers
- Task Runner: api_call, notify, transform
- Webhook Trigger (Express)
- Manual Trigger (Express)
- Loop/Parallel Control
- 입찰 분석 워크플로우로 E2E 테스트

### Week 4 (3/27~3/31): API + 통합
- REST API (워크플로우 CRUD, 실행 관리)
- 실행 로그 조회 API
- 4개 시나리오 JSON 완성 + 검증
- 수행계획서 최종 제출 준비

---

## 7. 검증 기준

### 코어 엔진 검증
- [ ] Parser: 유효한 JSON → DAG 변환 성공
- [ ] Parser: 순환참조 감지 시 에러
- [ ] Parser: 없는 노드 참조 시 에러
- [ ] Variable Resolver: {{trigger.field}}, {{node_id.output}}, {{variables.key}} 치환
- [ ] Decision: IF 조건 true/false 분기
- [ ] Decision: Switch 다중 분기 + default
- [ ] Executor: 선형 워크플로우 순차 실행
- [ ] Executor: 분기 포함 워크플로우 실행
- [ ] Loop: 배열 순회 실행
- [ ] Parallel: 병렬 노드 동시 실행 + 결과 합류

### 시나리오 검증
- [ ] 휴가 승인 워크플로우 (8 노드) end-to-end 통과
- [ ] 입찰 분석 워크플로우 (13 노드) end-to-end 통과
- [ ] 근태/급여 워크플로우 (7 노드) end-to-end 통과
- [ ] CRM 알림 워크플로우 (6 노드) end-to-end 통과
