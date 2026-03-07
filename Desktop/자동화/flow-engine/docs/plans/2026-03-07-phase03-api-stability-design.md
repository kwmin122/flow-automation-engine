# PHASE 03: API 확장 + 안정성 설계서

> 2026-03-07 | 민경욱
> 하이브리드 접근: 횡단 관심사 순차 → 독립 기능 병렬

---

## 1. 개요

PHASE 02에서 Core Engine(Parser, Executor, DecisionEngine, TaskRunner, MemoryStore)을 완성했다.
PHASE 03은 엔진 안정성과 SaaS 기능을 동시에 추가한다.

### 구현 대상 (6개)

| # | 기능 | 카테고리 | 의존성 |
|---|------|---------|--------|
| 1 | Retry 로직 | 엔진 안정성 | Executor |
| 2 | LLM 핸들러 | Task 확장 | TaskRunner |
| 3 | DB Operation 핸들러 | Task 확장 | TaskRunner |
| 4 | 멀티테넌트 미들웨어 | SaaS | app.ts, StateStore |
| 5 | 인증 미들웨어 | SaaS | app.ts |
| 6 | 스케줄러 | 트리거 확장 | Executor, StateStore |
| 7 | 알림 채널 확장 | Task 확장 | NotifyHandler |

---

## 2. Retry 로직

### 설계

types.ts에 이미 정의된 RetryConfig를 Executor에서 실제로 사용한다.

```typescript
// 기존 types.ts
interface RetryConfig {
  max_attempts: number;
  backoff: 'linear' | 'exponential';
  delay_ms: number;
}
```

### 동작 흐름

```
노드 실행 실패
  → node.retry 존재?
    → NO: on_error 분기 또는 throw
    → YES: retry_count < max_attempts?
      → YES: backoff 대기 → 재실행
      → NO: 최종 실패 → on_error 분기 또는 throw
```

### Backoff 계산

- linear: `delay_ms * attempt` (1초, 2초, 3초...)
- exponential: `delay_ms * 2^(attempt-1)` (1초, 2초, 4초...)
- 상한: 30초 (하드코딩)

### 변경 파일

- `src/core/executor.ts` — try/catch 블록에 retry 루프 추가
- `tests/core/executor.test.ts` — retry 성공/실패 테스트

---

## 3. LLM 핸들러

### 설계

OpenAI/Claude API를 호출하는 Task 핸들러. 로컬 개발 시 mock_output 지원.

```typescript
// config 구조
{
  "task_type": "llm",
  "config": {
    "provider": "openai" | "claude",
    "model": "gpt-4o-mini" | "claude-sonnet-4-5-20250929",
    "system": "시스템 프롬프트",
    "prompt": "{{trigger.document}}를 분석하세요",
    "temperature": 0.7,
    "max_tokens": 1000,
    "mock_output": { "analysis": "..." }  // 로컬용
  }
}
```

### 구현

- `src/tasks/llm.ts` — LlmHandler 클래스
- mock_output 있으면 즉시 반환 (api-call 패턴 동일)
- 실제 호출: fetch로 OpenAI/Claude REST API 직접 호출
- API 키: 환경변수 `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`

---

## 4. DB Operation 핸들러

### 설계

DynamoDB 스타일 CRUD 추상화. 로컬에서는 in-memory Map 사용.

```typescript
// config 구조
{
  "task_type": "db_operation",
  "config": {
    "operation": "put" | "get" | "query" | "update" | "delete",
    "table": "employees",
    "key": { "id": "emp_001" },
    "item": { ... },
    "condition": { "field": "department", "value": "engineering" },
    "mock_output": { ... }
  }
}
```

### 구현

- `src/tasks/db-operation.ts` — DbOperationHandler 클래스
- 로컬 저장소: `Map<string, Map<string, any>>` (table → key → item)
- mock_output 지원
- AWS 배포 시 DynamoDB SDK로 교체

---

## 5. 멀티테넌트 미들웨어

### 설계

모든 API 요청에 tenant_id를 주입하여 데이터 격리를 보장한다.

```
Request → tenantMiddleware → handler
                |
                ├─ X-Tenant-Id 헤더 추출
                ├─ req.tenantId에 주입
                └─ 없으면 'default' 사용 (개발 모드)
```

### 변경 사항

- `src/server/middleware/tenant.ts` — 새 파일
- `src/types.ts` — WorkflowDefinition에 `tenant_id?: string` 추가
- `src/state/memory-store.ts` — listWorkflows/listExecutions에 tenant_id 필터 추가
- `src/server/app.ts` — 미들웨어 등록 (웹훅 제외)

### 테넌트 격리 규칙

- 워크플로우 저장 시 tenant_id 자동 설정
- 조회 시 해당 tenant_id의 데이터만 반환
- 웹훅 엔드포인트는 미들웨어 적용 안 함

---

## 6. 인증 미들웨어

### 설계

두 가지 인증 방식 지원. 로컬에서는 간단한 검증, AWS에서는 Cognito JWT로 교체.

```
Request → authMiddleware → tenantMiddleware → handler
              |
              ├─ Authorization: Bearer <token> → JWT 검증
              ├─ X-API-Key: <key> → API Key 검증
              └─ 둘 다 없으면 → 401 Unauthorized
```

### 구현

- `src/server/middleware/auth.ts` — 새 파일
- 로컬 모드: 환경변수 `AUTH_DISABLED=true`로 인증 우회 가능
- API Key: in-memory Map (개발용), 나중에 DynamoDB로 교체
- JWT: 간단한 base64 디코드 (로컬), 나중에 Cognito 검증으로 교체
- 인증 건너뛰는 경로: `/webhooks/*`, `/health`

---

## 7. 스케줄러

### 설계

cron 표현식 기반 워크플로우 자동 실행. 로컬: node-cron, AWS: EventBridge.

```typescript
interface Schedule {
  id: string;
  flow_id: string;
  cron: string;           // "0 9 * * *" (매일 9시)
  enabled: boolean;
  last_run?: string;
  next_run?: string;
}
```

### 구현

- `src/scheduler/flow-scheduler.ts` — FlowScheduler 클래스
- `node-cron` 패키지로 cron 작업 등록
- schedule trigger type 워크플로우 자동 감지
- REST API: `POST /schedules`, `GET /schedules`, `DELETE /schedules/:id`
- `src/server/app.ts`에 스케줄 엔드포인트 추가

### 동작 흐름

```
서버 시작
  → listWorkflows()에서 trigger.type === 'schedule' 필터
  → 각각 cron job 등록
  → cron 시간 도달 → executor.execute(dag, { scheduled_at: ... })
```

---

## 8. 알림 채널 확장

### 설계

NotifyHandler를 어댑터 패턴으로 리팩토링.

```typescript
interface NotifyAdapter {
  send(config: NotifyConfig): Promise<{ status: string }>;
}

// 어댑터 구현
ConsoleAdapter   — console.log (기존, 기본)
SlackAdapter     — Slack Incoming Webhook POST
EmailAdapter     — Resend/SES API (로컬: mock)
```

### 구현

- `src/tasks/notify.ts` — 어댑터 패턴으로 리팩토링
- `src/tasks/adapters/console-adapter.ts`
- `src/tasks/adapters/slack-adapter.ts`
- `src/tasks/adapters/email-adapter.ts`
- 환경변수: `SLACK_WEBHOOK_URL`, `EMAIL_API_KEY`
- 환경변수 없으면 자동으로 ConsoleAdapter로 폴백

---

## 9. 새 파일 목록

```
src/
  server/
    middleware/
      tenant.ts          ← 멀티테넌트
      auth.ts            ← 인증
  tasks/
    llm.ts               ← LLM 핸들러
    db-operation.ts      ← DB Operation 핸들러
    adapters/
      console-adapter.ts ← 알림 콘솔
      slack-adapter.ts   ← 알림 Slack
      email-adapter.ts   ← 알림 이메일
  scheduler/
    flow-scheduler.ts    ← 스케줄러

tests/
  core/
    executor-retry.test.ts    ← Retry 테스트
  tasks/
    llm.test.ts               ← LLM 테스트
    db-operation.test.ts      ← DB Operation 테스트
    notify-adapters.test.ts   ← 알림 어댑터 테스트
  server/
    middleware.test.ts        ← 미들웨어 테스트
  scheduler/
    flow-scheduler.test.ts    ← 스케줄러 테스트
```

---

## 10. 구현 순서

### Phase A: 횡단 관심사 (순차)
1. 멀티테넌트 미들웨어
2. 인증 미들웨어
3. app.ts에 미들웨어 통합

### Phase B: 독립 기능 (병렬 서브에이전트)
4. Retry 로직 (Executor)
5. LLM 핸들러
6. DB Operation 핸들러
7. 스케줄러
8. 알림 채널 확장

---

## 11. 의존성 추가

```json
{
  "node-cron": "^3.x"   // 스케줄러
}
```

node-cron만 추가. OpenAI/Claude는 fetch로 직접 호출 (별도 SDK 불필요).
