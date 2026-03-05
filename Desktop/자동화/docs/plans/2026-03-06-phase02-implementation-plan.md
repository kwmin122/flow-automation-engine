# Flow Engine PHASE 02: Core Engine Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 로컬 환경에서 동작하는 Flow Engine 코어 — JSON 워크플로우를 파싱, 실행, 분기, 상태 추적할 수 있는 엔진 + REST API + 웹훅 트리거

**Architecture:** Express 서버 위에 Flow Engine 코어(Parser → Executor → TaskRunner)가 동작. StateStore 인터페이스로 저장소 추상화(로컬: MemoryStore, 배포: DynamoDB). 모든 노드 실행은 동기 순차 방식이며, AWS 전환 시 SQS 비동기로 교체.

**Tech Stack:** TypeScript (strict), Node.js, Express, Jest, ts-node

---

## Week 1: 기반 + Parser + Variable Resolver

### Task 1: 프로젝트 Scaffold

**Files:**
- Create: `flow-engine/package.json`
- Create: `flow-engine/tsconfig.json`
- Create: `flow-engine/jest.config.ts`
- Create: `flow-engine/src/types.ts`

**Step 1: 프로젝트 디렉토리 및 package.json 생성**

```bash
mkdir -p flow-engine && cd flow-engine
npm init -y
npm install typescript ts-node express
npm install -D @types/node @types/express jest ts-jest @types/jest
```

**Step 2: tsconfig.json 생성**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

**Step 3: jest.config.ts 생성**

```typescript
import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
};

export default config;
```

**Step 4: 핵심 타입 정의 — src/types.ts**

```typescript
// === Workflow Definition Types ===

export interface WorkflowDefinition {
  id: string;
  name: string;
  version: number;
  description?: string;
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

// === DAG Types (Parser Output) ===

export interface FlowDAG {
  id: string;
  name: string;
  trigger: TriggerDefinition;
  nodes: Map<string, NodeDefinition>;
  edges: Edge[];
  variables: Record<string, any>;
  startNodeId: string;
}

export interface Edge {
  from: string;
  to: string;
  condition?: string;
}

// === Execution Types ===

export type ExecutionStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'WAITING';
export type NodeStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'SKIPPED';

export interface Execution {
  id: string;
  flow_id: string;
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

// === Interfaces ===

export interface ExecutionContext {
  execution_id: string;
  trigger: Record<string, any>;
  variables: Record<string, any>;
  node_outputs: Record<string, any>;
}

export interface TaskHandler {
  execute(config: Record<string, any>, context: ExecutionContext): Promise<any>;
}

export interface StateStore {
  saveWorkflow(workflow: WorkflowDefinition): Promise<void>;
  getWorkflow(id: string): Promise<WorkflowDefinition | null>;
  listWorkflows(): Promise<WorkflowDefinition[]>;
  deleteWorkflow(id: string): Promise<void>;

  createExecution(data: Execution): Promise<void>;
  getExecution(id: string): Promise<Execution | null>;
  listExecutions(flowId?: string): Promise<Execution[]>;
  updateNodeState(execId: string, nodeId: string, state: NodeState): Promise<void>;
  updateExecution(id: string, updates: Partial<Execution>): Promise<void>;
}
```

**Step 5: 빌드 확인**

Run: `cd flow-engine && npx tsc --noEmit`
Expected: 에러 없음

**Step 6: Commit**

```bash
git add flow-engine/
git commit -m "feat: flow-engine 프로젝트 scaffold (TS + Jest + 핵심 타입)"
```

---

### Task 2: Variable Resolver ({{변수}} 치환)

**Files:**
- Create: `flow-engine/src/core/variable-resolver.ts`
- Create: `flow-engine/tests/core/variable-resolver.test.ts`

**Step 1: 테스트 작성**

```typescript
// tests/core/variable-resolver.test.ts
import { VariableResolver } from '../../src/core/variable-resolver';

describe('VariableResolver', () => {
  const resolver = new VariableResolver();

  const context = {
    trigger: { employee_id: 'emp_001', name: '김철수', days: 3 },
    variables: { max_days: 5, channels: ['slack', 'email'] },
    node_outputs: {
      node_1: { remaining: 12, status: 'active' },
      node_2: { score: 85 },
    },
  };

  test('trigger 변수 치환', () => {
    expect(resolver.resolve('{{trigger.name}}', context)).toBe('김철수');
  });

  test('variables 변수 치환', () => {
    expect(resolver.resolve('{{variables.max_days}}', context)).toBe(5);
  });

  test('node_outputs 변수 치환', () => {
    expect(resolver.resolve('{{node_1.remaining}}', context)).toBe(12);
  });

  test('중첩 경로 치환', () => {
    expect(resolver.resolve('{{node_1.status}}', context)).toBe('active');
  });

  test('문자열 내 여러 변수 치환', () => {
    const template = '{{trigger.name}}님이 {{trigger.days}}일 휴가를 신청했습니다.';
    expect(resolver.resolve(template, context)).toBe('김철수님이 3일 휴가를 신청했습니다.');
  });

  test('변수가 없으면 원본 유지', () => {
    expect(resolver.resolve('{{unknown.field}}', context)).toBe('{{unknown.field}}');
  });

  test('객체 내 변수 재귀 치환', () => {
    const obj = {
      url: '/employees/{{trigger.employee_id}}/balance',
      message: '{{trigger.name}} 조회',
    };
    const result = resolver.resolveObject(obj, context);
    expect(result).toEqual({
      url: '/employees/emp_001/balance',
      message: '김철수 조회',
    });
  });

  test('배열 내 변수 치환', () => {
    const arr = ['{{trigger.name}}', '{{variables.max_days}}'];
    const result = resolver.resolveObject(arr, context);
    expect(result).toEqual(['김철수', 5]);
  });

  test('변수만 있는 경우 원래 타입 유지', () => {
    expect(resolver.resolve('{{trigger.days}}', context)).toBe(3);
    expect(typeof resolver.resolve('{{trigger.days}}', context)).toBe('number');
  });

  test('배열 변수 치환 시 배열 유지', () => {
    expect(resolver.resolve('{{variables.channels}}', context)).toEqual(['slack', 'email']);
  });
});
```

**Step 2: 테스트 실패 확인**

Run: `cd flow-engine && npx jest tests/core/variable-resolver.test.ts`
Expected: FAIL — module not found

**Step 3: 구현**

```typescript
// src/core/variable-resolver.ts

interface ResolverContext {
  trigger: Record<string, any>;
  variables: Record<string, any>;
  node_outputs: Record<string, any>;
}

export class VariableResolver {
  private readonly pattern = /\{\{([^}]+)\}\}/g;

  resolve(template: string, context: ResolverContext): any {
    // 템플릿 전체가 단일 변수인 경우 → 원래 타입 유지
    const singleMatch = template.match(/^\{\{([^}]+)\}\}$/);
    if (singleMatch) {
      const value = this.getValueByPath(singleMatch[1].trim(), context);
      return value !== undefined ? value : template;
    }

    // 문자열 내 여러 변수 → 문자열로 치환
    return template.replace(this.pattern, (match, path) => {
      const value = this.getValueByPath(path.trim(), context);
      return value !== undefined ? String(value) : match;
    });
  }

  resolveObject<T>(obj: T, context: ResolverContext): T {
    if (typeof obj === 'string') {
      return this.resolve(obj, context) as T;
    }
    if (Array.isArray(obj)) {
      return obj.map(item => this.resolveObject(item, context)) as T;
    }
    if (obj !== null && typeof obj === 'object') {
      const result: Record<string, any> = {};
      for (const [key, value] of Object.entries(obj)) {
        result[key] = this.resolveObject(value, context);
      }
      return result as T;
    }
    return obj;
  }

  private getValueByPath(path: string, context: ResolverContext): any {
    const parts = path.split('.');
    const root = parts[0];
    const rest = parts.slice(1);

    let value: any;
    if (root === 'trigger') {
      value = context.trigger;
    } else if (root === 'variables') {
      value = context.variables;
    } else if (root in context.node_outputs) {
      value = context.node_outputs[root];
      // node_outputs는 root가 이미 node_id이므로 rest로 진행
    } else {
      return undefined;
    }

    // trigger.field, variables.key 는 rest로 진행
    // node_id.field 는 이미 value = node_outputs[root]이므로 rest로 진행
    for (const part of rest) {
      if (value === null || value === undefined) return undefined;
      value = value[part];
    }

    return value;
  }
}
```

**Step 4: 테스트 통과 확인**

Run: `cd flow-engine && npx jest tests/core/variable-resolver.test.ts`
Expected: All 10 tests PASS

**Step 5: Commit**

```bash
git add flow-engine/src/core/variable-resolver.ts flow-engine/tests/core/variable-resolver.test.ts
git commit -m "feat: Variable Resolver — {{변수}} 치환 엔진 구현 + 테스트"
```

---

### Task 3: Expression Parser (조건식 평가)

**Files:**
- Create: `flow-engine/src/core/expression-parser.ts`
- Create: `flow-engine/tests/core/expression-parser.test.ts`

**Step 1: 테스트 작성**

```typescript
// tests/core/expression-parser.test.ts
import { ExpressionParser } from '../../src/core/expression-parser';

describe('ExpressionParser', () => {
  const parser = new ExpressionParser();

  describe('비교 연산', () => {
    test('== 동등', () => {
      expect(parser.evaluate('5 == 5')).toBe(true);
      expect(parser.evaluate('"hello" == "hello"')).toBe(true);
      expect(parser.evaluate('5 == 3')).toBe(false);
    });

    test('!= 부등', () => {
      expect(parser.evaluate('5 != 3')).toBe(true);
      expect(parser.evaluate('5 != 5')).toBe(false);
    });

    test('> >= < <=', () => {
      expect(parser.evaluate('10 > 5')).toBe(true);
      expect(parser.evaluate('10 >= 10')).toBe(true);
      expect(parser.evaluate('3 < 5')).toBe(true);
      expect(parser.evaluate('5 <= 5')).toBe(true);
      expect(parser.evaluate('3 > 5')).toBe(false);
    });
  });

  describe('논리 연산', () => {
    test('&& AND', () => {
      expect(parser.evaluate('5 > 3 && 10 > 7')).toBe(true);
      expect(parser.evaluate('5 > 3 && 10 < 7')).toBe(false);
    });

    test('|| OR', () => {
      expect(parser.evaluate('5 > 3 || 10 < 7')).toBe(true);
      expect(parser.evaluate('5 < 3 || 10 < 7')).toBe(false);
    });
  });

  describe('문자열 연산', () => {
    test('contains', () => {
      expect(parser.evaluate('"hello world" contains "world"')).toBe(true);
      expect(parser.evaluate('"hello" contains "xyz"')).toBe(false);
    });
  });

  describe('숫자와 문자열 혼합', () => {
    test('숫자 비교', () => {
      expect(parser.evaluate('70 >= 70')).toBe(true);
      expect(parser.evaluate('69 >= 70')).toBe(false);
    });

    test('소수점', () => {
      expect(parser.evaluate('3.5 > 3.0')).toBe(true);
    });
  });
});
```

**Step 2: 테스트 실패 확인**

Run: `cd flow-engine && npx jest tests/core/expression-parser.test.ts`
Expected: FAIL

**Step 3: 구현**

```typescript
// src/core/expression-parser.ts

type TokenType = 'NUMBER' | 'STRING' | 'OPERATOR' | 'LOGICAL' | 'KEYWORD' | 'BOOLEAN';

interface Token {
  type: TokenType;
  value: string;
}

export class ExpressionParser {
  evaluate(expression: string): boolean {
    const tokens = this.tokenize(expression);
    return this.parseLogical(tokens, 0).value;
  }

  private tokenize(expr: string): Token[] {
    const tokens: Token[] = [];
    let i = 0;

    while (i < expr.length) {
      // Skip whitespace
      if (expr[i] === ' ') { i++; continue; }

      // String literal
      if (expr[i] === '"' || expr[i] === "'") {
        const quote = expr[i];
        let str = '';
        i++;
        while (i < expr.length && expr[i] !== quote) {
          str += expr[i];
          i++;
        }
        i++; // closing quote
        tokens.push({ type: 'STRING', value: str });
        continue;
      }

      // Number
      if (/[0-9]/.test(expr[i]) || (expr[i] === '-' && /[0-9]/.test(expr[i + 1] || ''))) {
        let num = '';
        if (expr[i] === '-') { num += '-'; i++; }
        while (i < expr.length && /[0-9.]/.test(expr[i])) {
          num += expr[i];
          i++;
        }
        tokens.push({ type: 'NUMBER', value: num });
        continue;
      }

      // Boolean
      if (expr.slice(i, i + 4) === 'true') {
        tokens.push({ type: 'BOOLEAN', value: 'true' });
        i += 4;
        continue;
      }
      if (expr.slice(i, i + 5) === 'false') {
        tokens.push({ type: 'BOOLEAN', value: 'false' });
        i += 5;
        continue;
      }

      // Operators
      const twoChar = expr.slice(i, i + 2);
      if (['==', '!=', '>=', '<=', '&&', '||'].includes(twoChar)) {
        const type = ['&&', '||'].includes(twoChar) ? 'LOGICAL' : 'OPERATOR';
        tokens.push({ type, value: twoChar });
        i += 2;
        continue;
      }

      if (['>', '<'].includes(expr[i])) {
        tokens.push({ type: 'OPERATOR', value: expr[i] });
        i++;
        continue;
      }

      // Keywords: contains
      if (expr.slice(i, i + 8) === 'contains') {
        tokens.push({ type: 'KEYWORD', value: 'contains' });
        i += 8;
        continue;
      }

      i++;
    }

    return tokens;
  }

  private parseLogical(tokens: Token[], pos: number): { value: boolean; pos: number } {
    let left = this.parseComparison(tokens, pos);

    while (left.pos < tokens.length && tokens[left.pos]?.type === 'LOGICAL') {
      const op = tokens[left.pos].value;
      const right = this.parseComparison(tokens, left.pos + 1);

      if (op === '&&') {
        left = { value: left.value && right.value, pos: right.pos };
      } else {
        left = { value: left.value || right.value, pos: right.pos };
      }
    }

    return left;
  }

  private parseComparison(tokens: Token[], pos: number): { value: boolean; pos: number } {
    const leftToken = tokens[pos];
    const leftVal = this.tokenValue(leftToken);

    if (pos + 1 >= tokens.length) {
      return { value: Boolean(leftVal), pos: pos + 1 };
    }

    const opToken = tokens[pos + 1];
    if (opToken.type !== 'OPERATOR' && opToken.type !== 'KEYWORD') {
      return { value: Boolean(leftVal), pos: pos + 1 };
    }

    const rightToken = tokens[pos + 2];
    const rightVal = this.tokenValue(rightToken);

    let result: boolean;
    switch (opToken.value) {
      case '==': result = leftVal === rightVal; break;
      case '!=': result = leftVal !== rightVal; break;
      case '>':  result = Number(leftVal) > Number(rightVal); break;
      case '>=': result = Number(leftVal) >= Number(rightVal); break;
      case '<':  result = Number(leftVal) < Number(rightVal); break;
      case '<=': result = Number(leftVal) <= Number(rightVal); break;
      case 'contains': result = String(leftVal).includes(String(rightVal)); break;
      default: result = false;
    }

    return { value: result, pos: pos + 3 };
  }

  private tokenValue(token: Token): string | number | boolean {
    switch (token.type) {
      case 'NUMBER': return parseFloat(token.value);
      case 'STRING': return token.value;
      case 'BOOLEAN': return token.value === 'true';
      default: return token.value;
    }
  }
}
```

**Step 4: 테스트 통과 확인**

Run: `cd flow-engine && npx jest tests/core/expression-parser.test.ts`
Expected: All tests PASS

**Step 5: Commit**

```bash
git add flow-engine/src/core/expression-parser.ts flow-engine/tests/core/expression-parser.test.ts
git commit -m "feat: Expression Parser — 안전한 조건식 평가 엔진 (eval 미사용)"
```

---

### Task 4: Flow Parser (JSON → DAG)

**Files:**
- Create: `flow-engine/src/core/parser.ts`
- Create: `flow-engine/tests/core/parser.test.ts`
- Create: `flow-engine/workflows/leave-approval.json`

**Step 1: 테스트용 워크플로우 JSON 작성**

```json
// workflows/leave-approval.json
{
  "id": "wf_leave_approval",
  "name": "휴가 승인 워크플로우",
  "version": 1,
  "trigger": {
    "type": "webhook",
    "config": { "path": "/leave-request", "method": "POST" }
  },
  "variables": {
    "max_auto_approve_days": 3
  },
  "nodes": [
    {
      "id": "check_balance",
      "type": "task",
      "name": "잔여 연차 확인",
      "task_type": "api_call",
      "config": {
        "url": "{{variables.hr_api}}/employees/{{trigger.employee_id}}/balance",
        "method": "GET"
      },
      "next": "check_sufficient"
    },
    {
      "id": "check_sufficient",
      "type": "control",
      "name": "연차 충분한지 확인",
      "control_type": "decision",
      "config": {
        "conditions": [
          { "if": "{{check_balance.remaining}} >= {{trigger.days}}", "then": "route_approval" },
          { "else": "reject_insufficient" }
        ]
      }
    },
    {
      "id": "route_approval",
      "type": "control",
      "name": "승인 라우팅",
      "control_type": "decision",
      "config": {
        "conditions": [
          { "if": "{{trigger.days}} <= {{variables.max_auto_approve_days}}", "then": "auto_approve" },
          { "else": "manager_approve" }
        ]
      }
    },
    {
      "id": "auto_approve",
      "type": "task",
      "name": "자동 승인",
      "task_type": "api_call",
      "config": {
        "url": "{{variables.hr_api}}/leave/approve",
        "method": "POST",
        "body": { "request_id": "{{trigger.request_id}}", "auto": true }
      },
      "next": "notify_approved"
    },
    {
      "id": "manager_approve",
      "type": "task",
      "name": "팀장 승인 요청",
      "task_type": "notify",
      "config": {
        "channels": ["slack"],
        "message": "{{trigger.name}}님이 {{trigger.days}}일 휴가를 신청했습니다."
      },
      "next": "notify_approved"
    },
    {
      "id": "reject_insufficient",
      "type": "task",
      "name": "연차 부족 알림",
      "task_type": "notify",
      "config": {
        "channels": ["slack"],
        "message": "연차가 부족합니다. 잔여: {{check_balance.remaining}}일"
      },
      "next": null
    },
    {
      "id": "notify_approved",
      "type": "task",
      "name": "승인 완료 알림",
      "task_type": "notify",
      "config": {
        "channels": ["email", "slack"],
        "message": "휴가가 승인되었습니다."
      },
      "next": null
    }
  ]
}
```

**Step 2: 테스트 작성**

```typescript
// tests/core/parser.test.ts
import { FlowParser, ParserError } from '../../src/core/parser';
import leaveApproval from '../../workflows/leave-approval.json';
import { WorkflowDefinition } from '../../src/types';

describe('FlowParser', () => {
  const parser = new FlowParser();

  test('유효한 워크플로우를 DAG로 변환', () => {
    const dag = parser.parse(leaveApproval as WorkflowDefinition);

    expect(dag.id).toBe('wf_leave_approval');
    expect(dag.nodes.size).toBe(7);
    expect(dag.startNodeId).toBe('check_balance');
    expect(dag.edges.length).toBeGreaterThan(0);
  });

  test('모든 노드가 DAG에 포함됨', () => {
    const dag = parser.parse(leaveApproval as WorkflowDefinition);
    const nodeIds = Array.from(dag.nodes.keys());

    expect(nodeIds).toContain('check_balance');
    expect(nodeIds).toContain('check_sufficient');
    expect(nodeIds).toContain('route_approval');
    expect(nodeIds).toContain('auto_approve');
    expect(nodeIds).toContain('notify_approved');
  });

  test('엣지가 올바르게 추출됨', () => {
    const dag = parser.parse(leaveApproval as WorkflowDefinition);

    const fromCheckBalance = dag.edges.filter(e => e.from === 'check_balance');
    expect(fromCheckBalance).toHaveLength(1);
    expect(fromCheckBalance[0].to).toBe('check_sufficient');
  });

  test('순환참조 감지 시 에러', () => {
    const circular: WorkflowDefinition = {
      id: 'wf_circular',
      name: 'circular',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'a', type: 'task', name: 'A', task_type: 'notify', config: {}, next: 'b' },
        { id: 'b', type: 'task', name: 'B', task_type: 'notify', config: {}, next: 'a' },
      ],
    };

    expect(() => parser.parse(circular)).toThrow(ParserError);
    expect(() => parser.parse(circular)).toThrow(/cycle/i);
  });

  test('존재하지 않는 노드 참조 시 에러', () => {
    const badRef: WorkflowDefinition = {
      id: 'wf_badref',
      name: 'badref',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'a', type: 'task', name: 'A', task_type: 'notify', config: {}, next: 'nonexistent' },
      ],
    };

    expect(() => parser.parse(badRef)).toThrow(ParserError);
    expect(() => parser.parse(badRef)).toThrow(/nonexistent/);
  });

  test('빈 노드 배열 시 에러', () => {
    const empty: WorkflowDefinition = {
      id: 'wf_empty',
      name: 'empty',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [],
    };

    expect(() => parser.parse(empty)).toThrow(ParserError);
  });

  test('decision 노드의 조건 분기 엣지', () => {
    const dag = parser.parse(leaveApproval as WorkflowDefinition);

    const fromDecision = dag.edges.filter(e => e.from === 'check_sufficient');
    expect(fromDecision.length).toBe(2);

    const targets = fromDecision.map(e => e.to).sort();
    expect(targets).toEqual(['reject_insufficient', 'route_approval']);
  });
});
```

**Step 3: 테스트 실패 확인**

Run: `cd flow-engine && npx jest tests/core/parser.test.ts`
Expected: FAIL

**Step 4: 구현**

```typescript
// src/core/parser.ts
import { WorkflowDefinition, NodeDefinition, FlowDAG, Edge } from '../types';

export class ParserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ParserError';
  }
}

export class FlowParser {
  parse(definition: WorkflowDefinition): FlowDAG {
    this.validateBasic(definition);

    const nodeMap = this.buildNodeMap(definition.nodes);
    const edges = this.extractEdges(definition.nodes, nodeMap);

    this.validateReferences(definition.nodes, nodeMap);
    this.validateNoCycles(nodeMap, edges);

    const startNodeId = this.findStartNode(definition.nodes, edges);

    return {
      id: definition.id,
      name: definition.name,
      trigger: definition.trigger,
      nodes: nodeMap,
      edges,
      variables: definition.variables || {},
      startNodeId,
    };
  }

  private validateBasic(def: WorkflowDefinition): void {
    if (!def.id) throw new ParserError('Workflow id is required');
    if (!def.nodes || def.nodes.length === 0) {
      throw new ParserError('Workflow must have at least one node');
    }
    if (!def.trigger) throw new ParserError('Workflow trigger is required');
  }

  private buildNodeMap(nodes: NodeDefinition[]): Map<string, NodeDefinition> {
    const map = new Map<string, NodeDefinition>();
    for (const node of nodes) {
      if (map.has(node.id)) {
        throw new ParserError(`Duplicate node id: ${node.id}`);
      }
      map.set(node.id, node);
    }
    return map;
  }

  private extractEdges(nodes: NodeDefinition[], nodeMap: Map<string, NodeDefinition>): Edge[] {
    const edges: Edge[] = [];

    for (const node of nodes) {
      // next 필드로의 엣지
      if (node.next) {
        edges.push({ from: node.id, to: node.next });
      }

      // on_error 엣지
      if (node.on_error) {
        edges.push({ from: node.id, to: node.on_error, condition: 'error' });
      }

      // decision/switch 노드의 조건 분기 엣지
      if (node.control_type === 'decision' && node.config.conditions) {
        for (const cond of node.config.conditions) {
          if (cond.then) {
            edges.push({ from: node.id, to: cond.then, condition: cond.if || 'else' });
          }
          if (cond.else) {
            edges.push({ from: node.id, to: cond.else, condition: 'else' });
          }
        }
      }

      if (node.control_type === 'switch' && node.config.cases) {
        for (const c of node.config.cases) {
          edges.push({ from: node.id, to: c.then, condition: `== ${c.value}` });
        }
        if (node.config.default) {
          edges.push({ from: node.id, to: node.config.default, condition: 'default' });
        }
      }

      // loop 노드의 body 엣지
      if (node.control_type === 'loop' && node.config.body) {
        for (const bodyNodeId of node.config.body) {
          edges.push({ from: node.id, to: bodyNodeId, condition: 'loop_body' });
        }
      }

      // parallel 노드의 branches 엣지
      if (node.control_type === 'parallel' && node.config.branches) {
        for (const branchId of node.config.branches) {
          edges.push({ from: node.id, to: branchId, condition: 'parallel' });
        }
      }
    }

    return edges;
  }

  private validateReferences(nodes: NodeDefinition[], nodeMap: Map<string, NodeDefinition>): void {
    for (const node of nodes) {
      if (node.next && !nodeMap.has(node.next)) {
        throw new ParserError(`Node "${node.id}" references nonexistent node "${node.next}"`);
      }
      if (node.on_error && !nodeMap.has(node.on_error)) {
        throw new ParserError(`Node "${node.id}" on_error references nonexistent node "${node.on_error}"`);
      }

      if (node.control_type === 'decision' && node.config.conditions) {
        for (const cond of node.config.conditions) {
          if (cond.then && !nodeMap.has(cond.then)) {
            throw new ParserError(`Decision "${node.id}" references nonexistent node "${cond.then}"`);
          }
          if (cond.else && !nodeMap.has(cond.else)) {
            throw new ParserError(`Decision "${node.id}" references nonexistent node "${cond.else}"`);
          }
        }
      }
    }
  }

  private validateNoCycles(nodeMap: Map<string, NodeDefinition>, edges: Edge[]): void {
    // Kahn's algorithm for topological sort
    const inDegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>();

    for (const id of nodeMap.keys()) {
      inDegree.set(id, 0);
      adjacency.set(id, []);
    }

    for (const edge of edges) {
      if (nodeMap.has(edge.from) && nodeMap.has(edge.to)) {
        adjacency.get(edge.from)!.push(edge.to);
        inDegree.set(edge.to, (inDegree.get(edge.to) || 0) + 1);
      }
    }

    const queue: string[] = [];
    for (const [id, degree] of inDegree) {
      if (degree === 0) queue.push(id);
    }

    let visited = 0;
    while (queue.length > 0) {
      const current = queue.shift()!;
      visited++;
      for (const neighbor of adjacency.get(current) || []) {
        const newDegree = (inDegree.get(neighbor) || 0) - 1;
        inDegree.set(neighbor, newDegree);
        if (newDegree === 0) queue.push(neighbor);
      }
    }

    if (visited !== nodeMap.size) {
      throw new ParserError('Workflow contains a cycle — DAG validation failed');
    }
  }

  private findStartNode(nodes: NodeDefinition[], edges: Edge[]): string {
    const targetNodes = new Set(edges.map(e => e.to));
    const startNodes = nodes.filter(n => !targetNodes.has(n.id));

    if (startNodes.length === 0) {
      throw new ParserError('Cannot find start node — all nodes are targets');
    }

    return startNodes[0].id;
  }
}
```

**Step 5: 테스트 통과 확인**

Run: `cd flow-engine && npx jest tests/core/parser.test.ts`
Expected: All 7 tests PASS

**Step 6: Commit**

```bash
git add flow-engine/src/core/parser.ts flow-engine/tests/core/parser.test.ts flow-engine/workflows/leave-approval.json
git commit -m "feat: Flow Parser — JSON → DAG 변환 + 순환참조/참조 검증 (Kahn's algorithm)"
```

---

## Week 2: State Manager + Executor + Decision Engine

### Task 5: Memory Store (인메모리 저장소)

**Files:**
- Create: `flow-engine/src/state/memory-store.ts`
- Create: `flow-engine/tests/state/memory-store.test.ts`

**Step 1: 테스트 작성**

```typescript
// tests/state/memory-store.test.ts
import { MemoryStore } from '../../src/state/memory-store';
import { WorkflowDefinition, Execution, NodeState } from '../../src/types';

describe('MemoryStore', () => {
  let store: MemoryStore;

  beforeEach(() => {
    store = new MemoryStore();
  });

  const sampleWorkflow: WorkflowDefinition = {
    id: 'wf_test',
    name: 'Test Flow',
    version: 1,
    trigger: { type: 'manual', config: {} },
    nodes: [{ id: 'n1', type: 'task', name: 'T1', task_type: 'notify', config: {} }],
  };

  test('워크플로우 CRUD', async () => {
    await store.saveWorkflow(sampleWorkflow);
    const got = await store.getWorkflow('wf_test');
    expect(got).toEqual(sampleWorkflow);

    const list = await store.listWorkflows();
    expect(list).toHaveLength(1);

    await store.deleteWorkflow('wf_test');
    expect(await store.getWorkflow('wf_test')).toBeNull();
  });

  test('실행 생성 및 조회', async () => {
    const exec: Execution = {
      id: 'exec_001',
      flow_id: 'wf_test',
      status: 'RUNNING',
      trigger_data: {},
      variables: {},
      node_states: {},
      node_outputs: {},
      started_at: new Date().toISOString(),
    };

    await store.createExecution(exec);
    const got = await store.getExecution('exec_001');
    expect(got?.status).toBe('RUNNING');
  });

  test('노드 상태 업데이트', async () => {
    const exec: Execution = {
      id: 'exec_002',
      flow_id: 'wf_test',
      status: 'RUNNING',
      trigger_data: {},
      variables: {},
      node_states: {},
      node_outputs: {},
      started_at: new Date().toISOString(),
    };

    await store.createExecution(exec);

    const nodeState: NodeState = {
      node_id: 'n1',
      status: 'COMPLETED',
      result: { ok: true },
      retry_count: 0,
    };

    await store.updateNodeState('exec_002', 'n1', nodeState);
    const updated = await store.getExecution('exec_002');
    expect(updated?.node_states['n1'].status).toBe('COMPLETED');
  });

  test('실행 목록 필터링', async () => {
    await store.createExecution({
      id: 'e1', flow_id: 'wf_a', status: 'RUNNING',
      trigger_data: {}, variables: {}, node_states: {}, node_outputs: {},
      started_at: new Date().toISOString(),
    });
    await store.createExecution({
      id: 'e2', flow_id: 'wf_b', status: 'RUNNING',
      trigger_data: {}, variables: {}, node_states: {}, node_outputs: {},
      started_at: new Date().toISOString(),
    });

    const all = await store.listExecutions();
    expect(all).toHaveLength(2);

    const filtered = await store.listExecutions('wf_a');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].flow_id).toBe('wf_a');
  });
});
```

**Step 2: 테스트 실패 확인**

Run: `cd flow-engine && npx jest tests/state/memory-store.test.ts`
Expected: FAIL

**Step 3: 구현**

```typescript
// src/state/memory-store.ts
import { StateStore, WorkflowDefinition, Execution, NodeState } from '../types';

export class MemoryStore implements StateStore {
  private workflows = new Map<string, WorkflowDefinition>();
  private executions = new Map<string, Execution>();

  async saveWorkflow(workflow: WorkflowDefinition): Promise<void> {
    this.workflows.set(workflow.id, structuredClone(workflow));
  }

  async getWorkflow(id: string): Promise<WorkflowDefinition | null> {
    return this.workflows.get(id) ?? null;
  }

  async listWorkflows(): Promise<WorkflowDefinition[]> {
    return Array.from(this.workflows.values());
  }

  async deleteWorkflow(id: string): Promise<void> {
    this.workflows.delete(id);
  }

  async createExecution(data: Execution): Promise<void> {
    this.executions.set(data.id, structuredClone(data));
  }

  async getExecution(id: string): Promise<Execution | null> {
    return this.executions.get(id) ?? null;
  }

  async listExecutions(flowId?: string): Promise<Execution[]> {
    const all = Array.from(this.executions.values());
    if (flowId) return all.filter(e => e.flow_id === flowId);
    return all;
  }

  async updateNodeState(execId: string, nodeId: string, state: NodeState): Promise<void> {
    const exec = this.executions.get(execId);
    if (!exec) throw new Error(`Execution not found: ${execId}`);
    exec.node_states[nodeId] = structuredClone(state);
  }

  async updateExecution(id: string, updates: Partial<Execution>): Promise<void> {
    const exec = this.executions.get(id);
    if (!exec) throw new Error(`Execution not found: ${id}`);
    Object.assign(exec, updates);
  }
}
```

**Step 4: 테스트 통과 확인**

Run: `cd flow-engine && npx jest tests/state/memory-store.test.ts`
Expected: All 4 tests PASS

**Step 5: Commit**

```bash
git add flow-engine/src/state/memory-store.ts flow-engine/tests/state/memory-store.test.ts
git commit -m "feat: MemoryStore — 인메모리 StateStore 구현 (워크플로우/실행 CRUD)"
```

---

### Task 6: Decision Engine (IF/Switch 조건 분기)

**Files:**
- Create: `flow-engine/src/core/decision-engine.ts`
- Create: `flow-engine/tests/core/decision-engine.test.ts`

**Step 1: 테스트 작성**

```typescript
// tests/core/decision-engine.test.ts
import { DecisionEngine } from '../../src/core/decision-engine';
import { ExecutionContext } from '../../src/types';

describe('DecisionEngine', () => {
  const engine = new DecisionEngine();

  const context: ExecutionContext = {
    execution_id: 'exec_001',
    trigger: { days: 3, type: 'annual' },
    variables: { max_auto_approve: 3 },
    node_outputs: {
      check_balance: { remaining: 12 },
      score_node: { score: 85 },
    },
  };

  describe('decision (IF/ELSE)', () => {
    test('조건 true → then 노드 반환', () => {
      const config = {
        conditions: [
          { if: '{{check_balance.remaining}} >= {{trigger.days}}', then: 'approve' },
          { else: 'reject' },
        ],
      };
      expect(engine.evaluateDecision(config, context)).toBe('approve');
    });

    test('조건 false → else 노드 반환', () => {
      const ctx = {
        ...context,
        node_outputs: { check_balance: { remaining: 1 } },
      };
      const config = {
        conditions: [
          { if: '{{check_balance.remaining}} >= {{trigger.days}}', then: 'approve' },
          { else: 'reject' },
        ],
      };
      expect(engine.evaluateDecision(config, ctx)).toBe('reject');
    });

    test('다중 조건 중 첫 번째 매칭', () => {
      const config = {
        conditions: [
          { if: '{{trigger.days}} <= 3', then: 'auto' },
          { if: '{{trigger.days}} <= 7', then: 'manager' },
          { else: 'director' },
        ],
      };
      expect(engine.evaluateDecision(config, context)).toBe('auto');
    });
  });

  describe('switch', () => {
    test('값 매칭 시 해당 노드 반환', () => {
      const config = {
        expression: '{{trigger.type}}',
        cases: [
          { value: 'annual', then: 'annual_flow' },
          { value: 'sick', then: 'sick_flow' },
        ],
        default: 'other_flow',
      };
      expect(engine.evaluateSwitch(config, context)).toBe('annual_flow');
    });

    test('매칭 없으면 default 반환', () => {
      const ctx = { ...context, trigger: { ...context.trigger, type: 'special' } };
      const config = {
        expression: '{{trigger.type}}',
        cases: [
          { value: 'annual', then: 'annual_flow' },
          { value: 'sick', then: 'sick_flow' },
        ],
        default: 'other_flow',
      };
      expect(engine.evaluateSwitch(config, ctx)).toBe('other_flow');
    });
  });
});
```

**Step 2: 테스트 실패 확인**

Run: `cd flow-engine && npx jest tests/core/decision-engine.test.ts`
Expected: FAIL

**Step 3: 구현**

```typescript
// src/core/decision-engine.ts
import { ExecutionContext } from '../types';
import { VariableResolver } from './variable-resolver';
import { ExpressionParser } from './expression-parser';

export class DecisionEngine {
  private variableResolver = new VariableResolver();
  private expressionParser = new ExpressionParser();

  evaluateDecision(config: Record<string, any>, context: ExecutionContext): string {
    const resolverCtx = {
      trigger: context.trigger,
      variables: context.variables,
      node_outputs: context.node_outputs,
    };

    for (const condition of config.conditions) {
      if (condition.if) {
        const resolved = this.variableResolver.resolve(condition.if, resolverCtx);
        const expression = typeof resolved === 'string' ? resolved : String(resolved);
        if (this.expressionParser.evaluate(expression)) {
          return condition.then;
        }
      }
      if (condition.else) {
        return condition.else;
      }
    }

    throw new Error('No condition matched and no else branch defined');
  }

  evaluateSwitch(config: Record<string, any>, context: ExecutionContext): string {
    const resolverCtx = {
      trigger: context.trigger,
      variables: context.variables,
      node_outputs: context.node_outputs,
    };

    const value = String(this.variableResolver.resolve(config.expression, resolverCtx));

    for (const c of config.cases) {
      if (value === c.value) {
        return c.then;
      }
    }

    if (config.default) return config.default;
    throw new Error(`Switch: no case matched for value "${value}" and no default defined`);
  }
}
```

**Step 4: 테스트 통과 확인**

Run: `cd flow-engine && npx jest tests/core/decision-engine.test.ts`
Expected: All 5 tests PASS

**Step 5: Commit**

```bash
git add flow-engine/src/core/decision-engine.ts flow-engine/tests/core/decision-engine.test.ts
git commit -m "feat: Decision Engine — IF/ELSE 조건 분기 + Switch 다중 분기"
```

---

### Task 7: Executor (워크플로우 오케스트레이터)

**Files:**
- Create: `flow-engine/src/core/executor.ts`
- Create: `flow-engine/tests/core/executor.test.ts`

**Step 1: 테스트 작성**

```typescript
// tests/core/executor.test.ts
import { FlowExecutor } from '../../src/core/executor';
import { FlowParser } from '../../src/core/parser';
import { MemoryStore } from '../../src/state/memory-store';
import { TaskHandler, ExecutionContext, WorkflowDefinition } from '../../src/types';

// Mock Task Handler — 입력을 그대로 output으로 반환
class MockTaskHandler implements TaskHandler {
  calls: Array<{ config: any; context: ExecutionContext }> = [];

  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    this.calls.push({ config, context });
    // config에 mock_output이 있으면 그걸 반환
    return config.mock_output ?? { success: true };
  }
}

describe('FlowExecutor', () => {
  let store: MemoryStore;
  let mockHandler: MockTaskHandler;
  let executor: FlowExecutor;
  const parser = new FlowParser();

  beforeEach(() => {
    store = new MemoryStore();
    mockHandler = new MockTaskHandler();
    executor = new FlowExecutor(store, { default: mockHandler });
  });

  test('선형 워크플로우 순차 실행', async () => {
    const workflow: WorkflowDefinition = {
      id: 'wf_linear',
      name: 'Linear',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'a', type: 'task', name: 'A', task_type: 'notify', config: { mock_output: { step: 'a' } }, next: 'b' },
        { id: 'b', type: 'task', name: 'B', task_type: 'notify', config: { mock_output: { step: 'b' } }, next: 'c' },
        { id: 'c', type: 'task', name: 'C', task_type: 'notify', config: { mock_output: { step: 'c' } }, next: null },
      ],
    };

    const dag = parser.parse(workflow);
    const execId = await executor.execute(dag, {});

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['a'].status).toBe('COMPLETED');
    expect(exec?.node_states['b'].status).toBe('COMPLETED');
    expect(exec?.node_states['c'].status).toBe('COMPLETED');
    expect(mockHandler.calls).toHaveLength(3);
  });

  test('decision 분기 실행', async () => {
    const workflow: WorkflowDefinition = {
      id: 'wf_branch',
      name: 'Branch',
      version: 1,
      trigger: { type: 'manual', config: {} },
      variables: { threshold: 70 },
      nodes: [
        {
          id: 'score', type: 'task', name: 'Score', task_type: 'api_call',
          config: { mock_output: { value: 85 } }, next: 'decide',
        },
        {
          id: 'decide', type: 'control', name: 'Decide', control_type: 'decision',
          config: {
            conditions: [
              { if: '{{score.value}} >= 70', then: 'pass' },
              { else: 'fail' },
            ],
          },
        },
        { id: 'pass', type: 'task', name: 'Pass', task_type: 'notify', config: {}, next: null },
        { id: 'fail', type: 'task', name: 'Fail', task_type: 'notify', config: {}, next: null },
      ],
    };

    const dag = parser.parse(workflow);
    const execId = await executor.execute(dag, {});

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['pass'].status).toBe('COMPLETED');
    expect(exec?.node_states['fail']).toBeUndefined();
  });

  test('실행 실패 시 상태가 FAILED', async () => {
    const failHandler: TaskHandler = {
      async execute() { throw new Error('Task failed!'); },
    };

    const failExecutor = new FlowExecutor(store, { default: failHandler });

    const workflow: WorkflowDefinition = {
      id: 'wf_fail',
      name: 'Fail',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        { id: 'a', type: 'task', name: 'A', task_type: 'notify', config: {}, next: null },
      ],
    };

    const dag = parser.parse(workflow);
    const execId = await failExecutor.execute(dag, {});

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('FAILED');
    expect(exec?.error?.node_id).toBe('a');
  });

  test('변수 치환이 context에 반영됨', async () => {
    const workflow: WorkflowDefinition = {
      id: 'wf_vars',
      name: 'Vars',
      version: 1,
      trigger: { type: 'manual', config: {} },
      nodes: [
        {
          id: 'a', type: 'task', name: 'A', task_type: 'api_call',
          config: { url: '/api/{{trigger.id}}', mock_output: { data: 'ok' } },
          next: null,
        },
      ],
    };

    const dag = parser.parse(workflow);
    await executor.execute(dag, { id: '123' });

    expect(mockHandler.calls[0].config.url).toBe('/api/123');
  });
});
```

**Step 2: 테스트 실패 확인**

Run: `cd flow-engine && npx jest tests/core/executor.test.ts`
Expected: FAIL

**Step 3: 구현**

```typescript
// src/core/executor.ts
import { FlowDAG, NodeDefinition, Execution, NodeState, ExecutionContext, TaskHandler } from '../types';
import { StateStore } from '../types';
import { VariableResolver } from './variable-resolver';
import { DecisionEngine } from './decision-engine';

export class FlowExecutor {
  private variableResolver = new VariableResolver();
  private decisionEngine = new DecisionEngine();

  constructor(
    private store: StateStore,
    private handlers: Record<string, TaskHandler>,
  ) {}

  async execute(dag: FlowDAG, triggerData: Record<string, any>): Promise<string> {
    const executionId = `exec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    const execution: Execution = {
      id: executionId,
      flow_id: dag.id,
      status: 'RUNNING',
      trigger_data: triggerData,
      variables: { ...dag.variables },
      node_states: {},
      node_outputs: {},
      started_at: new Date().toISOString(),
    };

    await this.store.createExecution(execution);

    try {
      await this.executeNode(executionId, dag.startNodeId, dag);
      await this.store.updateExecution(executionId, {
        status: 'COMPLETED',
        completed_at: new Date().toISOString(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.store.updateExecution(executionId, {
        status: 'FAILED',
        completed_at: new Date().toISOString(),
        error: { node_id: (error as any).nodeId || 'unknown', message },
      });
    }

    return executionId;
  }

  private async executeNode(executionId: string, nodeId: string, dag: FlowDAG): Promise<void> {
    const node = dag.nodes.get(nodeId);
    if (!node) throw Object.assign(new Error(`Node not found: ${nodeId}`), { nodeId });

    const exec = await this.store.getExecution(executionId);
    if (!exec) throw new Error(`Execution not found: ${executionId}`);

    const context: ExecutionContext = {
      execution_id: executionId,
      trigger: exec.trigger_data,
      variables: exec.variables,
      node_outputs: exec.node_outputs,
    };

    // 노드 시작 상태
    await this.store.updateNodeState(executionId, nodeId, {
      node_id: nodeId,
      status: 'RUNNING',
      started_at: new Date().toISOString(),
      retry_count: 0,
    });

    try {
      let result: any;
      let nextNodeId: string | null | undefined;

      if (node.type === 'task') {
        // 변수 치환
        const resolvedConfig = this.variableResolver.resolveObject(node.config, {
          trigger: context.trigger,
          variables: context.variables,
          node_outputs: context.node_outputs,
        });

        // Task 실행
        const handler = this.handlers[node.task_type || ''] || this.handlers['default'];
        if (!handler) throw new Error(`No handler for task type: ${node.task_type}`);
        result = await handler.execute(resolvedConfig, context);
        nextNodeId = node.next;

      } else if (node.type === 'control') {
        if (node.control_type === 'decision') {
          nextNodeId = this.decisionEngine.evaluateDecision(node.config, context);
        } else if (node.control_type === 'switch') {
          nextNodeId = this.decisionEngine.evaluateSwitch(node.config, context);
        }
        result = { next: nextNodeId };
      }

      // 결과 저장
      await this.store.updateNodeState(executionId, nodeId, {
        node_id: nodeId,
        status: 'COMPLETED',
        started_at: exec.node_states[nodeId]?.started_at,
        completed_at: new Date().toISOString(),
        result,
        retry_count: 0,
      });

      // node_outputs에 결과 저장
      if (result !== undefined) {
        const updatedExec = await this.store.getExecution(executionId);
        if (updatedExec) {
          updatedExec.node_outputs[nodeId] = result;
          await this.store.updateExecution(executionId, {
            node_outputs: updatedExec.node_outputs,
          });
        }
      }

      // 다음 노드 실행
      if (nextNodeId) {
        await this.executeNode(executionId, nextNodeId, dag);
      }

    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      await this.store.updateNodeState(executionId, nodeId, {
        node_id: nodeId,
        status: 'FAILED',
        completed_at: new Date().toISOString(),
        error: message,
        retry_count: 0,
      });

      // on_error 핸들링
      if (node.on_error) {
        await this.executeNode(executionId, node.on_error, dag);
        return;
      }

      throw Object.assign(new Error(message), { nodeId });
    }
  }
}
```

**Step 4: 테스트 통과 확인**

Run: `cd flow-engine && npx jest tests/core/executor.test.ts`
Expected: All 4 tests PASS

**Step 5: Commit**

```bash
git add flow-engine/src/core/executor.ts flow-engine/tests/core/executor.test.ts
git commit -m "feat: Flow Executor — 노드 순차 실행 + decision 분기 + 상태 추적"
```

---

### Task 8: 휴가 승인 워크플로우 통합 테스트

**Files:**
- Create: `flow-engine/tests/integration/leave-approval.test.ts`

**Step 1: 통합 테스트 작성**

```typescript
// tests/integration/leave-approval.test.ts
import { FlowParser } from '../../src/core/parser';
import { FlowExecutor } from '../../src/core/executor';
import { MemoryStore } from '../../src/state/memory-store';
import { TaskHandler, ExecutionContext } from '../../src/types';
import leaveApproval from '../../workflows/leave-approval.json';

class StubTaskHandler implements TaskHandler {
  private responses: Record<string, any>;
  log: string[] = [];

  constructor(responses: Record<string, any>) {
    this.responses = responses;
  }

  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    // config.url 또는 config.message에서 어떤 노드인지 추론
    const nodeId = Object.keys(this.responses).find(key =>
      JSON.stringify(config).includes(key)
    );
    this.log.push(JSON.stringify(config).slice(0, 100));
    return this.responses[nodeId || 'default'] ?? { success: true };
  }
}

describe('휴가 승인 워크플로우 통합 테스트', () => {
  const parser = new FlowParser();

  test('연차 충분 + 3일 이하 → 자동 승인', async () => {
    const store = new MemoryStore();
    const handler = new StubTaskHandler({
      balance: { remaining: 15 },
      default: { success: true },
    });

    const executor = new FlowExecutor(store, { default: handler });
    const dag = parser.parse(leaveApproval as any);

    const execId = await executor.execute(dag, {
      employee_id: 'emp_001',
      name: '김철수',
      days: 2,
      request_id: 'req_001',
    });

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');

    // check_balance → check_sufficient → route_approval → auto_approve → notify_approved
    expect(exec?.node_states['check_balance']?.status).toBe('COMPLETED');
    expect(exec?.node_states['check_sufficient']?.status).toBe('COMPLETED');
    expect(exec?.node_states['route_approval']?.status).toBe('COMPLETED');
    expect(exec?.node_states['auto_approve']?.status).toBe('COMPLETED');
    expect(exec?.node_states['notify_approved']?.status).toBe('COMPLETED');

    // reject 경로는 실행되지 않아야 함
    expect(exec?.node_states['reject_insufficient']).toBeUndefined();
    expect(exec?.node_states['manager_approve']).toBeUndefined();
  });

  test('연차 충분 + 5일 → 팀장 승인', async () => {
    const store = new MemoryStore();
    const handler = new StubTaskHandler({
      balance: { remaining: 15 },
      default: { success: true },
    });

    const executor = new FlowExecutor(store, { default: handler });
    const dag = parser.parse(leaveApproval as any);

    const execId = await executor.execute(dag, {
      employee_id: 'emp_001',
      name: '김철수',
      days: 5,
      request_id: 'req_002',
    });

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['manager_approve']?.status).toBe('COMPLETED');
    expect(exec?.node_states['auto_approve']).toBeUndefined();
  });

  test('연차 부족 → 거절', async () => {
    const store = new MemoryStore();
    const handler = new StubTaskHandler({
      balance: { remaining: 1 },
      default: { success: true },
    });

    const executor = new FlowExecutor(store, { default: handler });
    const dag = parser.parse(leaveApproval as any);

    const execId = await executor.execute(dag, {
      employee_id: 'emp_001',
      name: '김철수',
      days: 5,
    });

    const exec = await store.getExecution(execId);
    expect(exec?.status).toBe('COMPLETED');
    expect(exec?.node_states['reject_insufficient']?.status).toBe('COMPLETED');
    expect(exec?.node_states['auto_approve']).toBeUndefined();
    expect(exec?.node_states['manager_approve']).toBeUndefined();
  });
});
```

**Step 2: 테스트 실행 및 디버그**

Run: `cd flow-engine && npx jest tests/integration/leave-approval.test.ts`
Expected: All 3 tests PASS (통합 테스트에서 발견된 버그가 있으면 이전 모듈 수정)

**Step 3: Commit**

```bash
git add flow-engine/tests/integration/leave-approval.test.ts
git commit -m "test: 휴가 승인 워크플로우 통합 테스트 — 3개 시나리오 (자동승인/팀장승인/거절)"
```

---

## Week 3: Task Runner + Controls + Triggers

### Task 9: Task Runner (api_call, notify, transform)

**Files:**
- Create: `flow-engine/src/tasks/task-runner.ts`
- Create: `flow-engine/src/tasks/api-call.ts`
- Create: `flow-engine/src/tasks/notify.ts`
- Create: `flow-engine/src/tasks/transform.ts`
- Create: `flow-engine/tests/tasks/task-runner.test.ts`

> 구현 내용: TaskRunner는 task_type에 따라 적절한 핸들러로 라우팅. api_call은 fetch 호출, notify는 로그 출력(로컬), transform은 filter/map/sort 등 데이터 변환.

**Step 1: 테스트 작성**

```typescript
// tests/tasks/task-runner.test.ts
import { TaskRunner } from '../../src/tasks/task-runner';
import { ExecutionContext } from '../../src/types';

describe('TaskRunner', () => {
  const runner = new TaskRunner();
  const ctx: ExecutionContext = {
    execution_id: 'test', trigger: {}, variables: {}, node_outputs: {},
  };

  test('transform — filter 동작', async () => {
    const result = await runner.run('transform', {
      input: [1, 2, 3, 4, 5],
      operations: [{ type: 'filter', params: { condition: 'item > 3' } }],
    }, ctx);
    expect(result).toEqual([4, 5]);
  });

  test('transform — map 동작', async () => {
    const result = await runner.run('transform', {
      input: [{ name: 'A', score: 10 }, { name: 'B', score: 20 }],
      operations: [{ type: 'pick', params: { fields: ['name'] } }],
    }, ctx);
    expect(result).toEqual([{ name: 'A' }, { name: 'B' }]);
  });

  test('transform — sort 동작', async () => {
    const result = await runner.run('transform', {
      input: [3, 1, 2],
      operations: [{ type: 'sort', params: {} }],
    }, ctx);
    expect(result).toEqual([1, 2, 3]);
  });

  test('notify — 로컬에서 로그 반환', async () => {
    const result = await runner.run('notify', {
      channels: ['slack'],
      message: 'Test notification',
    }, ctx);
    expect(result.sent_results).toHaveLength(1);
    expect(result.sent_results[0].channel).toBe('slack');
    expect(result.sent_results[0].status).toBe('sent_local');
  });

  test('알 수 없는 task_type → 에러', async () => {
    await expect(runner.run('unknown_type' as any, {}, ctx)).rejects.toThrow(/unknown_type/i);
  });
});
```

**Step 2: 구현**

```typescript
// src/tasks/task-runner.ts
import { TaskHandler, ExecutionContext } from '../types';
import { ApiCallHandler } from './api-call';
import { NotifyHandler } from './notify';
import { TransformHandler } from './transform';

export class TaskRunner {
  private handlers: Map<string, TaskHandler> = new Map();

  constructor() {
    this.handlers.set('api_call', new ApiCallHandler());
    this.handlers.set('notify', new NotifyHandler());
    this.handlers.set('transform', new TransformHandler());
    // llm, db_operation, file_generate, code_execute — Week 3~4에서 추가
  }

  async run(taskType: string, config: Record<string, any>, context: ExecutionContext): Promise<any> {
    const handler = this.handlers.get(taskType);
    if (!handler) {
      throw new Error(`Unknown task type: ${taskType}`);
    }
    return handler.execute(config, context);
  }

  registerHandler(taskType: string, handler: TaskHandler): void {
    this.handlers.set(taskType, handler);
  }
}
```

```typescript
// src/tasks/api-call.ts
import { TaskHandler, ExecutionContext } from '../types';

export class ApiCallHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    const { url, method = 'GET', headers = {}, body } = config;

    // mock_output이 있으면 실제 호출 대신 반환 (테스트/로컬용)
    if (config.mock_output !== undefined) {
      return config.mock_output;
    }

    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });

    const contentType = response.headers.get('content-type') || '';
    const responseBody = contentType.includes('json')
      ? await response.json()
      : await response.text();

    return {
      status_code: response.status,
      body: responseBody,
      headers: Object.fromEntries(response.headers.entries()),
    };
  }
}
```

```typescript
// src/tasks/notify.ts
import { TaskHandler, ExecutionContext } from '../types';

export class NotifyHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    const { channels = [], message = '' } = config;
    const sent_results: Array<{ channel: string; status: string; message: string }> = [];

    for (const channel of channels) {
      // 로컬 개발: 콘솔 출력, AWS 배포 시 실제 API 호출로 교체
      console.log(`[NOTIFY:${channel}] ${message}`);
      sent_results.push({ channel, status: 'sent_local', message });
    }

    return { sent_results, failed: [] };
  }
}
```

```typescript
// src/tasks/transform.ts
import { TaskHandler, ExecutionContext } from '../types';

export class TransformHandler implements TaskHandler {
  async execute(config: Record<string, any>, context: ExecutionContext): Promise<any> {
    let data = config.input;

    for (const op of config.operations || []) {
      data = this.applyOperation(data, op);
    }

    return data;
  }

  private applyOperation(data: any, op: { type: string; params: Record<string, any> }): any {
    if (!Array.isArray(data)) return data;

    switch (op.type) {
      case 'filter':
        return this.filterData(data, op.params);
      case 'sort':
        return this.sortData(data, op.params);
      case 'pick':
        return this.pickFields(data, op.params);
      case 'flatten':
        return data.flat();
      default:
        return data;
    }
  }

  private filterData(data: any[], params: Record<string, any>): any[] {
    const condition = params.condition as string;
    // 간단한 조건 파서: "item > 3", "item.score >= 70"
    const match = condition.match(/^item(?:\.(\w+))?\s*(>|>=|<|<=|==|!=)\s*(.+)$/);
    if (!match) return data;

    const [, field, op, rawValue] = match;
    const value = isNaN(Number(rawValue)) ? rawValue.trim() : Number(rawValue);

    return data.filter(item => {
      const itemVal = field ? item[field] : item;
      switch (op) {
        case '>':  return itemVal > value;
        case '>=': return itemVal >= value;
        case '<':  return itemVal < value;
        case '<=': return itemVal <= value;
        case '==': return itemVal === value;
        case '!=': return itemVal !== value;
        default: return true;
      }
    });
  }

  private sortData(data: any[], params: Record<string, any>): any[] {
    const field = params.field as string | undefined;
    const order = params.order === 'desc' ? -1 : 1;

    return [...data].sort((a, b) => {
      const va = field ? a[field] : a;
      const vb = field ? b[field] : b;
      return va < vb ? -order : va > vb ? order : 0;
    });
  }

  private pickFields(data: any[], params: Record<string, any>): any[] {
    const fields = params.fields as string[];
    return data.map(item => {
      const picked: Record<string, any> = {};
      for (const f of fields) {
        if (f in item) picked[f] = item[f];
      }
      return picked;
    });
  }
}
```

**Step 3: 테스트 통과 확인**

Run: `cd flow-engine && npx jest tests/tasks/task-runner.test.ts`
Expected: All 5 tests PASS

**Step 4: Commit**

```bash
git add flow-engine/src/tasks/ flow-engine/tests/tasks/
git commit -m "feat: TaskRunner + api_call/notify/transform 핸들러 구현"
```

---

### Task 10: Express 서버 + Webhook Trigger + REST API

**Files:**
- Create: `flow-engine/src/server/app.ts`
- Create: `flow-engine/src/index.ts`

**Step 1: Express 서버 구현**

```typescript
// src/server/app.ts
import express from 'express';
import { FlowParser } from '../core/parser';
import { FlowExecutor } from '../core/executor';
import { MemoryStore } from '../state/memory-store';
import { TaskRunner } from '../tasks/task-runner';
import { WorkflowDefinition } from '../types';

export function createApp() {
  const app = express();
  app.use(express.json());

  const store = new MemoryStore();
  const parser = new FlowParser();
  const taskRunner = new TaskRunner();
  const executor = new FlowExecutor(store, { default: taskRunner as any });

  // === Workflow CRUD ===

  app.post('/flows', async (req, res) => {
    try {
      const workflow = req.body as WorkflowDefinition;
      parser.parse(workflow); // 검증
      await store.saveWorkflow(workflow);
      res.status(201).json({ id: workflow.id, status: 'created' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      res.status(400).json({ error: msg });
    }
  });

  app.get('/flows', async (_req, res) => {
    const flows = await store.listWorkflows();
    res.json({ data: flows, total: flows.length });
  });

  app.get('/flows/:id', async (req, res) => {
    const flow = await store.getWorkflow(req.params.id);
    if (!flow) return res.status(404).json({ error: 'Not found' });
    res.json(flow);
  });

  app.delete('/flows/:id', async (req, res) => {
    await store.deleteWorkflow(req.params.id);
    res.json({ status: 'deleted' });
  });

  // === Execution ===

  app.post('/flows/:id/execute', async (req, res) => {
    try {
      const workflow = await store.getWorkflow(req.params.id);
      if (!workflow) return res.status(404).json({ error: 'Workflow not found' });

      const dag = parser.parse(workflow);
      const execId = await executor.execute(dag, req.body || {});

      res.status(202).json({ execution_id: execId, status: 'QUEUED' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({ error: msg });
    }
  });

  app.get('/executions', async (req, res) => {
    const flowId = req.query.flow_id as string | undefined;
    const executions = await store.listExecutions(flowId);
    res.json({ data: executions, total: executions.length });
  });

  app.get('/executions/:id', async (req, res) => {
    const exec = await store.getExecution(req.params.id);
    if (!exec) return res.status(404).json({ error: 'Not found' });
    res.json(exec);
  });

  // === Webhook Trigger ===

  app.post('/webhooks/:webhookId', async (req, res) => {
    try {
      // webhookId로 워크플로우 찾기 (간단 구현: webhook path 매칭)
      const flows = await store.listWorkflows();
      const flow = flows.find(f =>
        f.trigger.type === 'webhook' &&
        f.trigger.config.path === `/${req.params.webhookId}`
      );

      if (!flow) return res.status(404).json({ error: 'No workflow for this webhook' });

      const dag = parser.parse(flow);
      const execId = await executor.execute(dag, {
        headers: req.headers,
        body: req.body,
        query: req.query,
        received_at: new Date().toISOString(),
        ...req.body,
      });

      res.status(202).json({ execution_id: execId, status: 'QUEUED' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({ error: msg });
    }
  });

  return app;
}
```

```typescript
// src/index.ts
import { createApp } from './server/app';

const PORT = process.env.PORT || 3000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`Flow Engine running at http://localhost:${PORT}`);
  console.log('Endpoints:');
  console.log('  POST   /flows              — 워크플로우 생성');
  console.log('  GET    /flows              — 워크플로우 목록');
  console.log('  GET    /flows/:id          — 워크플로우 상세');
  console.log('  DELETE /flows/:id          — 워크플로우 삭제');
  console.log('  POST   /flows/:id/execute  — 수동 실행');
  console.log('  GET    /executions         — 실행 목록');
  console.log('  GET    /executions/:id     — 실행 상세');
  console.log('  POST   /webhooks/:id       — 웹훅 트리거');
});
```

**Step 2: package.json에 스크립트 추가**

```json
{
  "scripts": {
    "dev": "ts-node src/index.ts",
    "test": "jest",
    "build": "tsc"
  }
}
```

**Step 3: 서버 기동 확인**

Run: `cd flow-engine && npm run dev`
Expected: `Flow Engine running at http://localhost:3000`

**Step 4: Commit**

```bash
git add flow-engine/src/server/app.ts flow-engine/src/index.ts flow-engine/package.json
git commit -m "feat: Express 서버 + REST API (워크플로우 CRUD, 실행, 웹훅 트리거)"
```

---

## Week 4: 나머지 시나리오 JSON + 전체 검증

### Task 11: 나머지 워크플로우 JSON 작성

**Files:**
- Create: `flow-engine/workflows/crm-notification.json`
- Create: `flow-engine/workflows/payroll.json`

> 입찰 분석(bid-analysis.json)은 API 외부 의존이 많아 Phase 3에서 완성. CRM과 근태/급여를 먼저 작성.

**Step 1: CRM 알림 워크플로우**

```json
{
  "id": "wf_crm_notification",
  "name": "고객 CRM 알림",
  "version": 1,
  "trigger": { "type": "webhook", "config": { "path": "/crm-event", "method": "POST" } },
  "variables": { "hot_threshold": 80, "warm_threshold": 50 },
  "nodes": [
    {
      "id": "lookup_customer", "type": "task", "name": "고객 조회",
      "task_type": "api_call",
      "config": { "url": "/api/customers/{{trigger.customer_id}}", "method": "GET", "mock_output": { "name": "테스트 고객", "tier": "basic" } },
      "next": "check_type"
    },
    {
      "id": "check_type", "type": "control", "name": "신규/기존 판별",
      "control_type": "decision",
      "config": { "conditions": [
        { "if": "{{trigger.event_type}} == \"signup\"", "then": "score_lead" },
        { "else": "score_lead" }
      ]}
    },
    {
      "id": "score_lead", "type": "task", "name": "리드 점수 계산",
      "task_type": "api_call",
      "config": { "mock_output": { "score": 85 } },
      "next": "route_priority"
    },
    {
      "id": "route_priority", "type": "control", "name": "우선순위 분기",
      "control_type": "decision",
      "config": { "conditions": [
        { "if": "{{score_lead.score}} >= {{variables.hot_threshold}}", "then": "notify_hot" },
        { "if": "{{score_lead.score}} >= {{variables.warm_threshold}}", "then": "notify_warm" },
        { "else": "notify_cold" }
      ]}
    },
    {
      "id": "notify_hot", "type": "task", "name": "HOT 리드 알림",
      "task_type": "notify",
      "config": { "channels": ["slack"], "message": "HOT 리드: {{lookup_customer.name}} ({{score_lead.score}}점)" },
      "next": null
    },
    {
      "id": "notify_warm", "type": "task", "name": "WARM 리드 알림",
      "task_type": "notify",
      "config": { "channels": ["email"], "message": "WARM 리드: {{lookup_customer.name}}" },
      "next": null
    },
    {
      "id": "notify_cold", "type": "task", "name": "COLD 리드 기록",
      "task_type": "notify",
      "config": { "channels": ["email"], "message": "COLD 리드 기록됨" },
      "next": null
    }
  ]
}
```

**Step 2: 근태/급여 워크플로우**

```json
{
  "id": "wf_payroll",
  "name": "근태/급여 자동화",
  "version": 1,
  "trigger": { "type": "schedule", "config": { "cron": "0 9 25 * *", "timezone": "Asia/Seoul" } },
  "variables": { "overtime_threshold": 52 },
  "nodes": [
    {
      "id": "fetch_attendance", "type": "task", "name": "근태 데이터 조회",
      "task_type": "api_call",
      "config": { "url": "/api/attendance/monthly", "method": "GET", "mock_output": { "employees": [
        { "id": "emp_001", "name": "김철수", "hours": 48, "base_salary": 3000000 },
        { "id": "emp_002", "name": "이영희", "hours": 55, "base_salary": 3500000 }
      ]}},
      "next": "calc_salary"
    },
    {
      "id": "calc_salary", "type": "task", "name": "급여 계산",
      "task_type": "transform",
      "config": {
        "input": "{{fetch_attendance.employees}}",
        "operations": [{ "type": "sort", "params": { "field": "name" } }]
      },
      "next": "check_overtime"
    },
    {
      "id": "check_overtime", "type": "control", "name": "52시간 초과 체크",
      "control_type": "decision",
      "config": { "conditions": [
        { "if": "{{fetch_attendance.employees.length}} > 0", "then": "generate_payslip" },
        { "else": "notify_empty" }
      ]}
    },
    {
      "id": "generate_payslip", "type": "task", "name": "급여 명세서 생성",
      "task_type": "notify",
      "config": { "channels": ["email"], "message": "급여 명세서가 생성되었습니다." },
      "next": "notify_complete"
    },
    {
      "id": "notify_empty", "type": "task", "name": "데이터 없음 알림",
      "task_type": "notify",
      "config": { "channels": ["slack"], "message": "이번 달 근태 데이터가 없습니다." },
      "next": null
    },
    {
      "id": "notify_complete", "type": "task", "name": "급여 처리 완료 알림",
      "task_type": "notify",
      "config": { "channels": ["slack", "email"], "message": "급여 처리가 완료되었습니다." },
      "next": null
    }
  ]
}
```

**Step 3: 통합 테스트 추가**

```typescript
// tests/integration/all-scenarios.test.ts — 모든 시나리오 기본 실행 확인
import { FlowParser } from '../../src/core/parser';
import { FlowExecutor } from '../../src/core/executor';
import { MemoryStore } from '../../src/state/memory-store';
import { TaskHandler, ExecutionContext } from '../../src/types';

import leaveApproval from '../../workflows/leave-approval.json';
import crmNotification from '../../workflows/crm-notification.json';
import payroll from '../../workflows/payroll.json';

const mockHandler: TaskHandler = {
  async execute(config: Record<string, any>, ctx: ExecutionContext) {
    return config.mock_output ?? { success: true };
  },
};

describe('전체 시나리오 검증', () => {
  const parser = new FlowParser();

  test.each([
    ['휴가 승인', leaveApproval, { employee_id: 'e1', name: '김', days: 2, request_id: 'r1' }],
    ['CRM 알림', crmNotification, { customer_id: 'c1', event_type: 'signup' }],
    ['근태/급여', payroll, {}],
  ])('%s 워크플로우 — 정상 실행 완료', async (name, workflow, triggerData) => {
    const store = new MemoryStore();
    const executor = new FlowExecutor(store, { default: mockHandler });
    const dag = parser.parse(workflow as any);

    const execId = await executor.execute(dag, triggerData);
    const exec = await store.getExecution(execId);

    expect(exec?.status).toBe('COMPLETED');
  });
});
```

**Step 4: 테스트 통과 확인**

Run: `cd flow-engine && npx jest tests/integration/all-scenarios.test.ts`
Expected: All 3 tests PASS

**Step 5: Commit**

```bash
git add flow-engine/workflows/ flow-engine/tests/integration/all-scenarios.test.ts
git commit -m "feat: CRM/급여 워크플로우 JSON + 전체 시나리오 통합 테스트"
```

---

### Task 12: 전체 테스트 실행 + 최종 확인

**Step 1: 전체 테스트 실행**

Run: `cd flow-engine && npx jest --verbose`
Expected: All tests PASS (약 20~25개 테스트)

**Step 2: 서버 기동 + 수동 검증**

```bash
cd flow-engine && npm run dev &

# 워크플로우 등록
curl -X POST http://localhost:3000/flows \
  -H "Content-Type: application/json" \
  -d @workflows/leave-approval.json

# 수동 실행
curl -X POST http://localhost:3000/flows/wf_leave_approval/execute \
  -H "Content-Type: application/json" \
  -d '{"employee_id":"emp_001","name":"김철수","days":2,"request_id":"req_001"}'

# 실행 결과 확인
curl http://localhost:3000/executions
```

**Step 3: 최종 Commit**

```bash
git add -A
git commit -m "feat: Flow Engine PHASE 02 Week 1-4 완료 — 코어 엔진 + API + 3개 시나리오 검증"
```

---

## Summary

| Task | 내용 | 파일 수 | 테스트 수 |
|------|------|---------|----------|
| 1 | 프로젝트 Scaffold + 타입 정의 | 4 | 0 |
| 2 | Variable Resolver | 2 | 10 |
| 3 | Expression Parser | 2 | 10 |
| 4 | Flow Parser (JSON → DAG) | 3 | 7 |
| 5 | Memory Store | 2 | 4 |
| 6 | Decision Engine | 2 | 5 |
| 7 | Executor | 2 | 4 |
| 8 | 휴가 승인 통합 테스트 | 1 | 3 |
| 9 | TaskRunner + 핸들러 | 5 | 5 |
| 10 | Express 서버 + API | 2 | 0 |
| 11 | 시나리오 JSON + 전체 테스트 | 3 | 3 |
| 12 | 최종 검증 | 0 | — |
| **합계** | | **28 파일** | **~51 테스트** |
