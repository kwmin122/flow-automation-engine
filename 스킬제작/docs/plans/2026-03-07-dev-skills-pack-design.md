# Dev Skills Pack - 설계 문서

> 날짜: 2026-03-07
> 목적: superpowers 수준의 전역 개발 스킬 10개 제작
> 저장 위치: `~/.claude/skills/`

## 설계 원칙

모든 스킬에 공통 적용:

1. **Iron Law** - 위반 불가 원칙 1개
2. **Phase Gate** - 이전 단계 완료 전 다음 단계 진입 금지
3. **Rationalization Table** - 스킵 핑계 + 현실 대응표
4. **Red Flags** - 위반 직전 자기 점검 목록
5. **Quick Reference** - 스캔용 요약 테이블
6. **Cross-references** - 관련 스킬 간 REQUIRED BACKGROUND 링크

### YAML Frontmatter 규칙
- `name`: 하이픈 구분, 영문 소문자
- `description`: "Use when..." 시작, 트리거 조건만, 3인칭, 500자 이내
- workflow 요약 절대 금지 (CSO 원칙)

---

## 디렉토리 구조

```
~/.claude/skills/
  enterprise-security-audit/
    SKILL.md
    owasp-checklist.md
    threat-model-template.md
  performance-profiling/
    SKILL.md
  api-design-review/
    SKILL.md
  database-design-review/
    SKILL.md
  deployment-readiness/
    SKILL.md
  architecture-decision-review/
    SKILL.md
  technical-writing/
    SKILL.md
    adr-template.md
  observability-driven-development/
    SKILL.md
  dependency-audit/
    SKILL.md
  cost-aware-development/
    SKILL.md
```

---

## Skill 1: enterprise-security-audit

### Iron Law
코드를 커밋하기 전에 보안 점검 없이 "안전하다"고 주장하는 것은 거짓말이다.

### 6 Phase Gate

| Phase | 이름 | 핵심 활동 | 게이트 조건 |
|-------|------|-----------|-------------|
| 1 | AI 생성 코드 검증 | AI 출력 수동 보안 리뷰, 환각 함수/패키지 확인 | AI 코드 전수 검토 완료 |
| 2 | 코드 레벨 스캔 | OWASP Top 10 2025, injection, XSS, CSRF, 인증/인가, 시크릿, 입력 검증, 에러 핸들링 | 전항목 체크 |
| 3 | 인프라 보안 | Docker, IAM 최소권한, 네트워크, TLS, CORS, 보안 헤더(helmet), rate limiting | 설정 전수 검토 |
| 4 | 의존성 & 공급망 | npm audit, CVE, 라이선스, 악성/환각 패키지, lock file, typosquatting | 0 critical/high |
| 5 | 아키텍처 위협 모델링 | STRIDE + LLM 확장, 데이터 흐름도, 신뢰 경계, 공격 표면 | 위협 + 대응 매핑 |
| 6 | 컴플라이언스 & 대응 | GDPR(ROPA, DPIA, 72h), ISMS(ISO 27001), 로깅 감사, 인시던트 대응 | 증적 확보 |

### 분리 파일
- `owasp-checklist.md`: OWASP Top 10 Web 2025 (A01-A10) + OWASP Top 10 LLM 2025 (LLM01-LLM10) 항목별 코드 패턴 + 수정 예시
- `threat-model-template.md`: STRIDE + LLM 확장 위협 모델링 템플릿

### Red Flags
- "이건 내부용이라 보안 안 해도 돼"
- "나중에 보안 추가하면 되지"
- "이 엔드포인트는 인증 없어도 괜찮아"
- "환경변수니까 안전해"
- ".env는 gitignore에 있으니까"
- "개발 환경이라 상관없어"
- "ORM이라 injection 불가"
- "AI가 만든 코드니까 검증 안 해도 돼"
- "Claude가 안전하다고 했으니까"
- "npm install 했는데 경고 무시해도 돼"
- "helmet 안 써도 프록시에서 처리해"
- "rate limiting은 나중에"
- "개인정보인데 암호화 안 해도 내부 DB니까"
- "로그에 유저 데이터 찍어도 디버깅용이니까"
- "MCP 서버는 신뢰할 수 있어"
- "이 프롬프트는 인젝션 안 돼"

### Rationalization Table

| 핑계 | 현실 |
|------|------|
| "프로토타입이라 보안 불필요" | 프로토타입이 프로덕션 되는 건 시간문제 |
| "ORM이라 injection 불가" | raw query, 동적 쿼리 빌더는 여전히 위험 |
| "HTTPS면 충분" | 전송 암호화 != 저장 암호화 != 접근 제어 |
| "내부 API라 인증 불필요" | Zero Trust 원칙. 내부 네트워크도 침투당함 |
| "시크릿은 환경변수에 있음" | 환경변수도 로그에 찍히고 프로세스에 노출됨 |
| "AI가 만든 코드라 안전" | 연구: AI 코드 62%가 취약점 포함 |
| "npm audit 통과했으니 안전" | audit는 알려진 CVE만 체크 |
| "helmet 쓰면 충분" | helmet은 헤더만. CORS, CSP, rate limit 별도 |
| "내부 LLM이라 프롬프트 인젝션 무관" | 사용자 입력 처리하면 동일하게 취약 |
| "GDPR은 EU만 해당" | EU 사용자 1명이라도 있으면 적용. 매출 4% 벌금 |
| "로그는 많을수록 좋다" | PII 로그 = 컴플라이언스 위반 |
| "Claude Code Hook은 편의 기능" | CVE-2025-59536: 악성 repo hook -> RCE + API 키 탈취 |

---

## Skill 2: performance-profiling

### Iron Law
측정 없이 "느리다" 또는 "빠르다"고 주장하는 것은 추측이다.

### 3 Phase Gate

| Phase | 이름 | 핵심 활동 |
|-------|------|-----------|
| 1 | 측정 | 병목 프로파일링. CPU/메모리/I-O/네트워크 증거 확보 |
| 2 | 분석 | 핫스팟, Big-O, N+1, 불필요 렌더링, 메모리 누수 |
| 3 | 최적화 & 검증 | 단일 변경 -> 벤치마크 비교 -> 회귀 없음 확인 |

### Red Flags
- "이건 O(n)이니까 빠를 거야" (n 크기 미확인)
- "캐시 추가하면 해결돼" (무효화 전략 없음)
- "인덱스 걸면 끝" (실행계획 안 봄)
- "async로 바꾸면 빨라져" (I/O vs CPU bound 구분 안 함)
- "premature optimization은 나쁘다" (측정 결과 무시)

### Rationalization Table

| 핑계 | 현실 |
|------|------|
| "체감상 빠르다" | 체감 != 측정. p95 latency 확인 필수 |
| "로컬에서 빠르니까 괜찮아" | 프로덕션 데이터/동시접속 전혀 다름 |
| "나중에 최적화하면 돼" | 아키텍처 레벨 병목은 나중에 못 고침 |
| "캐시가 만능" | 일관성, 만료, 메모리 비용 고려 필수 |

---

## Skill 3: api-design-review

### Iron Law
API는 한번 배포하면 영원히 지원해야 한다. 설계 단계에서 못 잡으면 끝이다.

### 4 Phase Gate

| Phase | 이름 | 핵심 활동 |
|-------|------|-----------|
| 1 | 일관성 검사 | 네이밍, URL 구조, HTTP 메서드 적합성 |
| 2 | 계약 검증 | 요청/응답 스키마, 타입 안전성, 페이지네이션 |
| 3 | 에러 & 엣지케이스 | RFC 7807 에러 포맷, 상태코드, 부분 실패, rate limit |
| 4 | 진화 가능성 | 버저닝, 하위호환성, deprecation 정책 |

### Red Flags
- "PUT으로 부분 업데이트해도 되지"
- "에러는 그냥 500 내려보내면 돼"
- "버저닝은 나중에"
- "프론트가 알아서 처리하겠지"
- "필드 이름 바꿔도 괜찮아"
- "인증은 쿼리 파라미터로"

### Rationalization Table

| 핑계 | 현실 |
|------|------|
| "내부 API라 문서 불필요" | 3개월 후의 자신이 외부 사용자 |
| "클라가 하나뿐이라 breaking change 가능" | 클라가 늘어나는 건 시간문제 |
| "GraphQL이라 버저닝 불필요" | 스키마 변경은 여전히 breaking change |
| "HATEOAS는 오버엔지니어링" | 최소 self link, pagination link 필수 |

---

## Skill 4: database-design-review

### Iron Law
마이그레이션은 되돌릴 수 없다. 스키마 변경 전에 검토 없이 실행하면 데이터를 잃는다.

### 4 Phase Gate

| Phase | 이름 | 핵심 활동 |
|-------|------|-----------|
| 1 | 스키마 검토 | 정규화(3NF), 관계 무결성, 외래키, NOT NULL, 기본값 |
| 2 | 인덱스 & 쿼리 | 조회 패턴 기반 인덱스, EXPLAIN 확인, 풀스캔, 복합 인덱스 순서 |
| 3 | 마이그레이션 안전성 | 롤백 가능 여부, 데이터 손실 위험, 다운타임, blue-green |
| 4 | 확장성 | 데이터 증가 예측, 파티셔닝/샤딩, 아카이빙, 연결 풀 |

### Red Flags
- "일단 컬럼 추가하고 나중에 정리"
- "인덱스 많을수록 좋아"
- "ORM이 알아서 최적화해줘"
- "DROP COLUMN 해도 돼"
- "VARCHAR(255) 기본이니까"
- "마이그레이션 롤백은 필요 없어"

### Rationalization Table

| 핑계 | 현실 |
|------|------|
| "NoSQL이라 스키마 자유" | 스키마 없음 = 무질서. 앱 레벨 검증 더 엄격 필요 |
| "데이터 적으니 인덱스 불필요" | 적을 때 안 걸면 많아졌을 때 마이그레이션 지옥 |
| "EXPLAIN은 DBA 일" | 본인 쿼리는 본인 검증. 개발자 기본 소양 |
| "soft delete로 충분" | 쿼리 복잡성 + 저장 비용 + GDPR 실제 삭제 충돌 |

---

## Skill 5: deployment-readiness

### Iron Law
배포 체크리스트를 통과하지 않은 코드는 배포할 자격이 없다.

### 5 Phase Gate

| Phase | 이름 | 핵심 활동 |
|-------|------|-----------|
| 1 | 빌드 검증 | 클린 빌드, 타입 에러 0, lint, 테스트 전체 통과 |
| 2 | 컨테이너 & 이미지 | non-root, 멀티스테이지, 최소 base, .dockerignore, 시크릿 미포함 |
| 3 | 환경 설정 | 환경변수 완전성, 시크릿 관리, 환경별 config, feature flag |
| 4 | 인프라 & 네트워크 | IAM, 보안그룹, VPC, SSL, CDN, 헬스체크 |
| 5 | 롤백 & 모니터링 | 롤백 절차, 헬스체크 엔드포인트, 알럿, 로그, 카나리/블루그린 |

### Red Flags
- "로컬에서 돌아가니까 배포해도 돼"
- "Docker 이미지 root로 실행해도 괜찮아"
- "환경변수는 하드코딩해도 개발 서버니까"
- "롤백은 git revert 하면 되지"
- "헬스체크는 나중에 추가"
- "모니터링 없이 배포해도 트래픽 적으니까"
- "CI 통과했으니 수동 검증 불필요"

### Rationalization Table

| 핑계 | 현실 |
|------|------|
| "스테이징에서 테스트했으니 충분" | 스테이징 != 프로덕션 |
| "롤백 계획은 오버엔지니어링" | 낙하산 없는 스카이다이빙 |
| "Docker latest 태그로 충분" | latest는 재현 불가. 특정 버전 태그 필수 |
| "CI/CD가 자동이니 안심" | 파이프라인도 공격 벡터 |
| "다운타임 0 불가능" | 블루그린/카나리로 가능 |

---

## Skill 6: architecture-decision-review

### Iron Law
아키텍처 결정은 되돌리기 가장 비싸다. 대안 비교 없이 선택하는 것은 도박이다.

### 3 Phase Gate

| Phase | 이름 | 핵심 활동 |
|-------|------|-----------|
| 1 | 요구사항 명확화 | 기능/비기능 요구사항, 제약조건, 성공 기준 |
| 2 | 대안 비교 | 최소 3개 대안, 트레이드오프, YAGNI, 복잡성 대비 가치 |
| 3 | 결정 기록 | ADR 작성: 컨텍스트/결정/결과/대안 |

### 핵심 체크포인트
- 되돌리기 쉬운 결정인가? (reversible vs irreversible)
- 인터페이스 경계 명확한가?
- 단일 책임 원칙 준수?
- 테스트 가능한 구조?
- 팀 역량으로 운영 가능?
- 확장 시 어디가 깨지는가?

### Red Flags
- "마이크로서비스가 트렌드니까"
- "이 프레임워크가 인기니까"
- "일단 모놀리스로" 하면서 경계 설계 안 함
- "리팩토링하면 되지" (아키텍처 변경 != 리팩토링)
- "오버엔지니어링 아닌가?" 하며 추상화 생략
- "이전 프로젝트에서 이렇게 했으니까"

### Rationalization Table

| 핑계 | 현실 |
|------|------|
| "빨리 만들어야 해서 설계 생략" | 잘못된 아키텍처 위에 빠르게 쌓기 = 빠르게 무너짐 |
| "모놀리스면 단순해" | 경계 없는 모놀리스 = 빅볼오브머드 |
| "마이크로서비스로 확장성" | 2명이 운영 불가 인프라 = 오버엔지니어링 |
| "이 패턴이 Best Practice" | 컨텍스트 없는 Best Practice는 없음 |
| "추상화는 오버헤드" | 변경 비용 > 추상화 비용이면 추상화가 정답 |

---

## Skill 7: technical-writing

### Iron Law
문서가 없는 코드는 존재하지 않는 코드와 같다. 6개월 후의 자신은 타인이다.

### 4 Phase Gate

| Phase | 이름 | 핵심 활동 |
|-------|------|-----------|
| 1 | 대상 파악 | 누가 읽는가? 어떤 상황에서 찾는가? |
| 2 | 구조 설계 | 문서 타입 결정 (ADR/README/런북/API/변경로그) |
| 3 | 작성 | 짧은 문장, 능동태, 구체적 예시, 코드 블록 |
| 4 | 검증 | 문서만 보고 따라할 수 있는가? 최신 상태인가? |

### 문서 타입별 필수 요소

| 타입 | 필수 섹션 |
|------|----------|
| README | What, Why, Quick Start, Prerequisites, 설치, 사용법 |
| ADR | 컨텍스트, 결정, 상태, 결과, 대안 |
| 런북 | 트리거 조건, 단계별 절차, 롤백, 에스컬레이션 |
| API 문서 | 엔드포인트, 요청/응답 예시, 에러 코드, 인증 |
| 변경로그 | Added/Changed/Deprecated/Removed/Fixed/Security |

### 분리 파일
- `adr-template.md`: ADR 템플릿

### Red Flags
- "코드가 자기 문서화되니까"
- "주석으로 충분해"
- "위키에 있을 거야"
- "나중에 문서화하면 돼"
- "팀원이 알고 있으니까"

---

## Skill 8: observability-driven-development

### Iron Law
관측할 수 없는 시스템은 운영할 수 없다. 로그/메트릭/트레이스 없이 배포하면 눈 감고 운전하는 것이다.

### 3 Pillar + 3 Phase

**3 Pillar:**
- Logging: 구조화(JSON), 로그 레벨, PII 미포함, correlation ID
- Metrics: RED(Rate/Error/Duration), 비즈니스, 리소스, SLI/SLO
- Tracing: OpenTelemetry, span 경계, 서비스 간 전파

**3 Phase Gate:**

| Phase | 이름 | 핵심 활동 |
|-------|------|-----------|
| 1 | 계측 설계 | 추적 이벤트 정의, 비즈니스/기술 분리 |
| 2 | 구현 검증 | 로그/메트릭/트레이스 실제 요청으로 확인 |
| 3 | 알럿 & 대시보드 | 임계치, 대시보드, 온콜, 런북 연결 |

### Red Flags
- "console.log면 충분해"
- "에러 나면 그때 로그 추가하지"
- "모든 것을 로깅하면 돼"
- "알럿은 나중에 설정"
- "메트릭은 APM이 자동 수집"
- "로그에 유저 이메일 찍어도 디버깅용이니까"

### Rationalization Table

| 핑계 | 현실 |
|------|------|
| "트래픽 적어서 불필요" | 적을 때 안 세팅하면 많아졌을 때 늦음 |
| "APM이 다 해줘" | 비즈니스 메트릭은 직접 설계 |
| "로그 많으면 비용 부담" | 레벨 + 샘플링 해결. 로그 없는 장애가 더 비쌈 |
| "OpenTelemetry 러닝커브" | 한번 설정 = 영구 가치. 장애 추적 90% 감소 |

---

## Skill 9: dependency-audit

### Iron Law
설치하는 모든 패키지는 공격 표면이다. 검증 없이 npm install은 낯선 사람에게 서버 키를 주는 것이다.

### 4 Phase Gate

| Phase | 이름 | 핵심 활동 |
|-------|------|-----------|
| 1 | 필요성 검증 | 정말 필요한가? 직접 구현? 기존 의존성? |
| 2 | 신뢰도 평가 | 유지보수 상태, 다운로드 수, typosquatting |
| 3 | 보안 스캔 | npm audit, CVE, 라이선스, postinstall 스크립트 |
| 4 | lock file 관리 | 커밋 필수, 버전 고정, npm ci, diff 리뷰 |

### Red Flags
- "npm install 후 바로 커밋"
- "별 5000개니까 안전해"
- "left-pad 같은 건 안 일어나"
- "devDependency라 프로덕션 무관"
- "lock file 리뷰 불필요"
- "메이저 버전 업데이트해도 괜찮겠지"
- "패키지 이름 비슷한데 이거 맞겠지"

### Rationalization Table

| 핑계 | 현실 |
|------|------|
| "인기 패키지라 안전" | event-stream: 인기 패키지도 악성 코드 삽입 |
| "최신 버전이면 안전" | 최신 = 검증 안 된 코드 |
| "라이선스는 오픈소스니까 자유" | GPL/AGPL 감염성. 상용 치명적 |
| "devDependency는 무해" | 빌드 타임 실행. postinstall로 시스템 접근 |
| "패키지 하나 더 추가해도" | 전이 의존성 수십 개. 공격 표면 기하급수 |

---

## Skill 10: cost-aware-development

### Iron Law
클라우드 비용은 아키텍처 결정이다. 비용을 모니터링하지 않는 것은 신용카드를 열어두고 자는 것이다.

### 3 Phase Gate

| Phase | 이름 | 핵심 활동 |
|-------|------|-----------|
| 1 | 비용 가시성 | 대시보드, 서비스별 분류, 예산 알럿, 태깅 |
| 2 | 설계 시 비용 분석 | 서비스 비교(Lambda vs EC2 vs Fargate), 데이터 전송, 저장소 티어링 |
| 3 | 최적화 & 가드레일 | 미사용 정리, Reserved/Spot, auto-scaling, 이상 탐지 |

### 비용 폭탄 체크리스트
- API Gateway + Lambda 요청당 비용 계산
- S3 리전간 데이터 전송 비용
- CloudWatch 로그 보존 기간
- NAT Gateway GB당 과금
- DynamoDB 온디맨드 vs 프로비저닝
- 개발/스테이징 야간/주말 셧다운
- EBS 스냅샷 정리 주기

### Red Flags
- "AWS 프리티어니까 무료"
- "스케일 안 하면 비용 안 나와"
- "비용은 인프라팀 일"
- "서버리스니까 0원"
- "로그 다 남겨도 싸니까"
- "개발 환경은 항상 켜놔도 돼"

### Rationalization Table

| 핑계 | 현실 |
|------|------|
| "월 10달러면 싸지" | 10 x 10 x 12 = 연 1200달러 |
| "서버리스가 항상 싸다" | 트래픽 따라 EC2가 70% 저렴할 수 있음 |
| "비용 최적화는 premature" | 아키텍처 결정 = 비용 구조 결정 |
| "태깅은 번거로워" | 태그 없으면 비용 파악 불가 |
| "프리티어 끝나면 그때 보지" | 첫 달 청구서 충격 사례 무수 |

---

## 구현 우선순위

1. enterprise-security-audit (핵심 요청)
2. dependency-audit (보안 연관)
3. deployment-readiness (배포 안전)
4. performance-profiling
5. database-design-review
6. api-design-review
7. architecture-decision-review
8. observability-driven-development
9. technical-writing
10. cost-aware-development
