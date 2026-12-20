# Codex 코드 리뷰 지침

역할: OpenAI Codex(codex-rescue 서브에이전트 경유)에게 프로젝트 전체 코드를 리뷰시키고 결과를 `codex-review.md`에 기록한다.

## 범위

- 읽기: 프로젝트 전체 (`CLAUDE.md`, `index.html`, `style.css`, `script.js`, `apps/2048/*`, `apps/pixel-art/*`, `.agents/*`)
- 쓰기: `C:/claude_exam/codex-review.md` 한 파일만 생성/덮어쓰기. 그 외 파일은 수정 금지. 상태를 바꾸는 git 명령 금지.

## 요구 사항

- `apps/2048/review.md`, `apps/pixel-art/review.md`에 이미 기록된 문제와 개선 제안은 참고만 하고 반복하지 않는다. Codex 관점에서 새로 발견한 문제만 적는다.
- 관점: 정확성 버그, 경계 사례, 접근성, 모바일 사용성, 성능, 보안(localStorage 파싱 등), 브라우저 호환성, 코드 품질, CLAUDE.md 규칙 준수(HOME 버튼, 자체 완결, 모바일 지원).
- 모든 지적은 읽은 파일의 정확한 `파일:라인`을 인용한다. 추정은 추정이라고 표시한다. 브라우저를 실행하지 못했으면 정적 검토였음을 밝힌다.

## codex-review.md 형식 (한국어)

1. 제목, 검토일, 검토 대상
2. 요약
3. 발견 사항: 심각도(높음/중간/낮음) 순. 항목마다 파일:라인, 문제, 근거, 제안 수정
4. 기존 review.md와의 관계: 기존 개선 제안 중 동의하는 것/동의하지 않는 것
5. 확인하지 못한 항목

## 완료 조건

- `codex-review.md`가 위 형식으로 저장되어 있다.
- stdout에 심각도별 발견 건수와 저장 경로를 요약해 보고한다.
