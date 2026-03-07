# Dev Skills Pack Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** superpowers 수준의 전역 개발 스킬 10개를 `~/.claude/skills/`에 생성

**Architecture:** 각 스킬은 독립적인 디렉토리 + SKILL.md (+ 선택적 보조 파일). YAML frontmatter + Iron Law + Phase Gate + Rationalization Table + Red Flags 구조.

**Tech Stack:** Markdown (SKILL.md), YAML frontmatter

**Design doc:** `docs/plans/2026-03-07-dev-skills-pack-design.md`

---

### Task 1: 디렉토리 구조 생성

**Files:**
- Create: `~/.claude/skills/` (이미 없으면)
- Create: 10개 스킬 디렉토리

**Step 1: 전체 디렉토리 생성**

```bash
mkdir -p ~/.claude/skills/enterprise-security-audit
mkdir -p ~/.claude/skills/performance-profiling
mkdir -p ~/.claude/skills/api-design-review
mkdir -p ~/.claude/skills/database-design-review
mkdir -p ~/.claude/skills/deployment-readiness
mkdir -p ~/.claude/skills/architecture-decision-review
mkdir -p ~/.claude/skills/technical-writing
mkdir -p ~/.claude/skills/observability-driven-development
mkdir -p ~/.claude/skills/dependency-audit
mkdir -p ~/.claude/skills/cost-aware-development
```

**Step 2: 디렉토리 확인**

Run: `ls -la ~/.claude/skills/`
Expected: 10개 디렉토리 존재

---

### Task 2: enterprise-security-audit/SKILL.md

**Files:**
- Create: `~/.claude/skills/enterprise-security-audit/SKILL.md`

**Step 1: SKILL.md 작성**

전체 내용은 설계 문서 Skill 1 섹션 기반. 구조:

```markdown
---
name: enterprise-security-audit
description: Use when writing, reviewing, or committing code that handles user input, authentication, authorization, secrets, infrastructure config, dependencies, or compliance requirements - especially before deployment or PR creation
---

# Enterprise Security Audit

## Overview
[Iron Law + Core Principle]

## The Iron Law
[보안 점검 없이 안전 주장 = 거짓말]

## When to Use
[트리거 조건 + 사용하지 않을 때]

## The Six Phases
[Phase 1-6 Gate table]

## Phase 1: AI Generated Code Verification
[AI 코드 62% 취약, 환각 패키지, Stanford 연구]

## Phase 2: Code Level Scan
[OWASP Top 10 2025 요약 + 코드 패턴 참조]

## Phase 3: Infrastructure Security
[Docker, IAM, 네트워크, TLS, CORS, helmet, rate limiting]

## Phase 4: Dependencies & Supply Chain
[npm audit, CVE, 라이선스, typosquatting, lock file]

## Phase 5: Architecture Threat Modeling
[STRIDE + LLM 확장, 데이터 흐름, 신뢰 경계]

## Phase 6: Compliance & Incident Response
[GDPR, ISMS, 로깅 감사, 인시던트 대응]

## Red Flags
[16개 항목]

## Common Rationalizations
[12개 Rationalization Table]

## Quick Reference
[Phase summary table]

## Related Skills
- dependency-audit (Phase 4 deep dive)
- deployment-readiness (인프라 보안 연계)
- observability-driven-development (Phase 6 로깅 연계)
```

Word count target: 450-500 words (보조 파일로 무거운 참조 분리)

**Step 2: 파일 확인**

Run: `wc -w ~/.claude/skills/enterprise-security-audit/SKILL.md`
Expected: 400-550 words

---

### Task 3: enterprise-security-audit/owasp-checklist.md

**Files:**
- Create: `~/.claude/skills/enterprise-security-audit/owasp-checklist.md`

**Step 1: OWASP 체크리스트 작성**

구조:

```markdown
# OWASP Security Checklist

## Web Application Top 10 (2025)

### A01: Broken Access Control
[체크 항목 + 코드 패턴 + 수정 예시]

### A02: Security Misconfiguration
...

(A03-A10 동일 구조)

## LLM Application Top 10 (2025)

### LLM01: Prompt Injection
[체크 항목 + 방어 패턴]

### LLM02: Sensitive Information Disclosure
...

(LLM03-LLM10 동일 구조)
```

**Step 2: 파일 확인**

Run: `wc -w ~/.claude/skills/enterprise-security-audit/owasp-checklist.md`
Expected: 600-800 words (상세 참조용)

---

### Task 4: enterprise-security-audit/threat-model-template.md

**Files:**
- Create: `~/.claude/skills/enterprise-security-audit/threat-model-template.md`

**Step 1: STRIDE + LLM 위협 모델 템플릿 작성**

구조:

```markdown
# Threat Model Template

## System Overview
[시스템명, 설명, 데이터 흐름도 작성 가이드]

## Trust Boundaries
[경계 식별 체크리스트]

## STRIDE Analysis

| 위협 유형 | 질문 | 대상 | 대응 |
|-----------|------|------|------|
| Spoofing | ... | ... | ... |
| Tampering | ... | ... | ... |
(6개 유형)

## LLM Extended Threats

| 위협 유형 | 질문 | 대상 | 대응 |
|-----------|------|------|------|
| Prompt Injection | ... | ... | ... |
(5개 유형)

## Risk Matrix
[영향도 x 발생확률 매트릭스]
```

**Step 2: 파일 확인**

Run: `wc -w ~/.claude/skills/enterprise-security-audit/threat-model-template.md`
Expected: 300-400 words

---

### Task 5: performance-profiling/SKILL.md

**Files:**
- Create: `~/.claude/skills/performance-profiling/SKILL.md`

**Step 1: SKILL.md 작성**

설계 문서 Skill 2 기반. 구조:

```markdown
---
name: performance-profiling
description: Use when code feels slow, when making performance claims without measurements, when optimizing queries or algorithms, or when preparing for load testing - before any optimization attempt
---

# Performance Profiling

## Overview + Iron Law
## When to Use
## The Three Phases (측정 -> 분석 -> 최적화&검증)
## Phase 1: Measure (프로파일링 도구, 벤치마크 방법)
## Phase 2: Analyze (핫스팟, Big-O, N+1, 메모리 누수)
## Phase 3: Optimize & Verify (단일 변경, A/B 비교, 회귀 체크)
## Red Flags
## Common Rationalizations
## Quick Reference
```

Word count target: 350-400 words

**Step 2: 확인**

Run: `wc -w ~/.claude/skills/performance-profiling/SKILL.md`
Expected: 300-450 words

---

### Task 6: api-design-review/SKILL.md

**Files:**
- Create: `~/.claude/skills/api-design-review/SKILL.md`

**Step 1: SKILL.md 작성**

설계 문서 Skill 3 기반. 구조:

```markdown
---
name: api-design-review
description: Use when designing new API endpoints, modifying existing APIs, reviewing API contracts, or before releasing any API to consumers - especially when multiple clients will consume the API
---

# API Design Review

## Overview + Iron Law
## When to Use
## The Four Phases (일관성 -> 계약 -> 에러 -> 진화)
## Phase 1: Consistency Check (네이밍, URL, HTTP 메서드)
## Phase 2: Contract Verification (스키마, 타입, 페이지네이션)
## Phase 3: Error & Edge Cases (RFC 7807, 상태코드, rate limit)
## Phase 4: Evolvability (버저닝, 하위호환성, deprecation)
## Red Flags
## Common Rationalizations
## Quick Reference
```

Word count target: 350-400 words

**Step 2: 확인**

Run: `wc -w ~/.claude/skills/api-design-review/SKILL.md`
Expected: 300-450 words

---

### Task 7: database-design-review/SKILL.md

**Files:**
- Create: `~/.claude/skills/database-design-review/SKILL.md`

**Step 1: SKILL.md 작성**

설계 문서 Skill 4 기반. 구조:

```markdown
---
name: database-design-review
description: Use when creating or modifying database schemas, writing migrations, designing indexes, or reviewing query performance - before executing any migration in staging or production
---

# Database Design Review

## Overview + Iron Law
## When to Use
## The Four Phases (스키마 -> 인덱스&쿼리 -> 마이그레이션 -> 확장성)
## Phase 1: Schema Review (정규화, 무결성, 제약조건)
## Phase 2: Index & Query (EXPLAIN, 풀스캔, 복합 인덱스)
## Phase 3: Migration Safety (롤백, 데이터 손실, 다운타임)
## Phase 4: Scalability (파티셔닝, 샤딩, 아카이빙, 연결 풀)
## Red Flags
## Common Rationalizations
## Quick Reference
```

Word count target: 350-400 words

**Step 2: 확인**

Run: `wc -w ~/.claude/skills/database-design-review/SKILL.md`
Expected: 300-450 words

---

### Task 8: deployment-readiness/SKILL.md

**Files:**
- Create: `~/.claude/skills/deployment-readiness/SKILL.md`

**Step 1: SKILL.md 작성**

설계 문서 Skill 5 기반. 구조:

```markdown
---
name: deployment-readiness
description: Use when preparing to deploy code to any environment, creating Docker images, configuring CI/CD pipelines, or setting up cloud infrastructure - before any deployment command is executed
---

# Deployment Readiness

## Overview + Iron Law
## When to Use
## The Five Phases (빌드 -> 컨테이너 -> 환경 -> 인프라 -> 롤백&모니터링)
## Phase 1: Build Verification
## Phase 2: Container & Image Security
## Phase 3: Environment Configuration
## Phase 4: Infrastructure & Network
## Phase 5: Rollback & Monitoring
## Red Flags
## Common Rationalizations
## Quick Reference
```

Word count target: 400-450 words

**Step 2: 확인**

Run: `wc -w ~/.claude/skills/deployment-readiness/SKILL.md`
Expected: 350-500 words

---

### Task 9: architecture-decision-review/SKILL.md

**Files:**
- Create: `~/.claude/skills/architecture-decision-review/SKILL.md`

**Step 1: SKILL.md 작성**

설계 문서 Skill 6 기반. 구조:

```markdown
---
name: architecture-decision-review
description: Use when choosing between frameworks, libraries, or architectural patterns, when designing system boundaries, or when making infrastructure decisions that are expensive to reverse
---

# Architecture Decision Review

## Overview + Iron Law
## When to Use
## The Three Phases (요구사항 -> 대안비교 -> 기록)
## Phase 1: Requirements Clarification
## Phase 2: Alternative Comparison (최소 3개, 트레이드오프)
## Phase 3: Decision Record (ADR 연계)
## Key Checkpoints (6개 체크)
## Red Flags
## Common Rationalizations
## Quick Reference
## Related Skills: technical-writing (ADR 템플릿)
```

Word count target: 300-350 words

**Step 2: 확인**

Run: `wc -w ~/.claude/skills/architecture-decision-review/SKILL.md`
Expected: 250-400 words

---

### Task 10: technical-writing/SKILL.md + adr-template.md

**Files:**
- Create: `~/.claude/skills/technical-writing/SKILL.md`
- Create: `~/.claude/skills/technical-writing/adr-template.md`

**Step 1: SKILL.md 작성**

설계 문서 Skill 7 기반.

```markdown
---
name: technical-writing
description: Use when creating README files, architecture decision records, runbooks, API documentation, changelogs, or any technical documentation - before claiming documentation is complete
---

# Technical Writing

## Overview + Iron Law
## When to Use
## The Four Phases (대상 -> 구조 -> 작성 -> 검증)
## Document Types (README, ADR, 런북, API, 변경로그 필수 섹션 table)
## Writing Principles (짧은 문장, 능동태, 구체적 예시)
## Red Flags
## Common Rationalizations
## Quick Reference
## Supporting Files: adr-template.md
```

Word count target: 300-350 words

**Step 2: adr-template.md 작성**

```markdown
# ADR-NNN: [제목]

## Status
[제안 | 수락 | 폐기 | 대체(by ADR-NNN)]

## Context
[어떤 문제를 해결하는가?]

## Decision
[무엇을 선택했는가?]

## Alternatives Considered
[고려했지만 선택하지 않은 것들 + 이유]

## Consequences
### Positive
### Negative
### Neutral
```

**Step 3: 확인**

Run: `wc -w ~/.claude/skills/technical-writing/SKILL.md ~/.claude/skills/technical-writing/adr-template.md`

---

### Task 11: observability-driven-development/SKILL.md

**Files:**
- Create: `~/.claude/skills/observability-driven-development/SKILL.md`

**Step 1: SKILL.md 작성**

설계 문서 Skill 8 기반.

```markdown
---
name: observability-driven-development
description: Use when building features that need logging, monitoring, or tracing, when debugging production issues without sufficient visibility, or when deploying services without alerting configured
---

# Observability-Driven Development

## Overview + Iron Law
## When to Use
## Three Pillars (Logging, Metrics, Tracing)
## The Three Phases (계측설계 -> 구현검증 -> 알럿&대시보드)
## Phase 1: Instrumentation Design
## Phase 2: Implementation Verification
## Phase 3: Alerts & Dashboards
## Red Flags
## Common Rationalizations
## Quick Reference
## Related Skills: enterprise-security-audit (PII 로깅 주의)
```

Word count target: 350-400 words

**Step 2: 확인**

Run: `wc -w ~/.claude/skills/observability-driven-development/SKILL.md`

---

### Task 12: dependency-audit/SKILL.md

**Files:**
- Create: `~/.claude/skills/dependency-audit/SKILL.md`

**Step 1: SKILL.md 작성**

설계 문서 Skill 9 기반.

```markdown
---
name: dependency-audit
description: Use when adding new packages with npm/yarn/pnpm install, updating dependencies, reviewing lock file changes, or when npm audit reports vulnerabilities - before committing dependency changes
---

# Dependency Audit

## Overview + Iron Law
## When to Use
## The Four Phases (필요성 -> 신뢰도 -> 보안 -> lock file)
## Phase 1: Necessity Check (정말 필요? 직접 구현? 기존?)
## Phase 2: Trust Evaluation (유지보수, 다운로드, typosquatting)
## Phase 3: Security Scan (audit, CVE, 라이선스, postinstall)
## Phase 4: Lock File Management (커밋, npm ci, diff 리뷰)
## Red Flags
## Common Rationalizations
## Quick Reference
## Related Skills: enterprise-security-audit (Phase 4)
```

Word count target: 350-400 words

**Step 2: 확인**

Run: `wc -w ~/.claude/skills/dependency-audit/SKILL.md`

---

### Task 13: cost-aware-development/SKILL.md

**Files:**
- Create: `~/.claude/skills/cost-aware-development/SKILL.md`

**Step 1: SKILL.md 작성**

설계 문서 Skill 10 기반.

```markdown
---
name: cost-aware-development
description: Use when choosing cloud services, designing infrastructure, setting up new AWS resources, or when monthly cloud bill exceeds expectations - before provisioning any new cloud resource
---

# Cost-Aware Development

## Overview + Iron Law
## When to Use
## The Three Phases (가시성 -> 설계시 분석 -> 최적화&가드레일)
## Phase 1: Cost Visibility (대시보드, 서비스별, 태깅)
## Phase 2: Design-Time Cost Analysis (서비스 비교, 데이터 전송, 예상 비용)
## Phase 3: Optimization & Guardrails (미사용 정리, Reserved/Spot, auto-scaling)
## Cost Bomb Checklist (7개 항목)
## Red Flags
## Common Rationalizations
## Quick Reference
```

Word count target: 300-350 words

**Step 2: 확인**

Run: `wc -w ~/.claude/skills/cost-aware-development/SKILL.md`

---

### Task 14: 전체 검증

**Step 1: 전체 파일 존재 확인**

Run: `find ~/.claude/skills -name "*.md" | sort`

Expected:
```
~/.claude/skills/api-design-review/SKILL.md
~/.claude/skills/architecture-decision-review/SKILL.md
~/.claude/skills/cost-aware-development/SKILL.md
~/.claude/skills/database-design-review/SKILL.md
~/.claude/skills/dependency-audit/SKILL.md
~/.claude/skills/deployment-readiness/SKILL.md
~/.claude/skills/enterprise-security-audit/SKILL.md
~/.claude/skills/enterprise-security-audit/owasp-checklist.md
~/.claude/skills/enterprise-security-audit/threat-model-template.md
~/.claude/skills/observability-driven-development/SKILL.md
~/.claude/skills/performance-profiling/SKILL.md
~/.claude/skills/technical-writing/SKILL.md
~/.claude/skills/technical-writing/adr-template.md
```

Total: 13 files

**Step 2: YAML frontmatter 검증**

Run: `for f in ~/.claude/skills/*/SKILL.md; do echo "=== $f ==="; head -4 "$f"; echo; done`

Expected: 모든 파일이 `---` + `name:` + `description:` + `---` 형식

**Step 3: word count 검증**

Run: `for f in ~/.claude/skills/*/SKILL.md; do echo "$(wc -w < "$f") $f"; done`

Expected: 각 파일 250-550 words (enterprise-security-audit만 450-550)

**Step 4: 커밋**

```bash
cd ~/스킬제작
git add docs/plans/2026-03-07-dev-skills-pack-design.md docs/plans/2026-03-07-dev-skills-pack-impl.md
git commit -m "docs: dev skills pack 설계 + 구현 계획서"
```

Note: `~/.claude/skills/`는 프로젝트 외부이므로 별도 관리
