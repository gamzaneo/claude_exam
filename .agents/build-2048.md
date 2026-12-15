# Build 서브에이전트 지침: 2048 게임

## 역할
`C:/claude_exam/apps/2048/spec.md`에 적힌 계획을 그대로 구현한다. spec.md가 유일한 설계 문서이며, 여기 적힌 결정을 바꾸지 않는다.

## 수정 범위 (이 외의 파일은 만들거나 수정하지 않는다)
- `C:/claude_exam/apps/2048/index.html` (새로 작성)
- `C:/claude_exam/apps/2048/style.css` (새로 작성)
- `C:/claude_exam/apps/2048/script.js` (새로 작성)

메인 페이지(`/index.html`, `/style.css`, `/script.js`)와 `spec.md`, `CLAUDE.md`는 절대 수정하지 않는다. 메인 페이지 연동(Embed)은 별도 단계에서 진행한다.

## 반드시 지킬 것
- 순수 HTML, CSS, JavaScript. 외부 라이브러리, CDN, 이미지 파일, npm, 빌드 도구를 쓰지 않는다.
- `index.html`에서 `style.css`, `script.js`를 상대 경로로 불러와 파일을 직접 열어도 동작하게 한다.
- HOME 버튼은 `<a href="../../index.html">`로 메인 페이지로 돌아간다. 문구는 "홈으로".
- 코드 주석과 UI 문구는 모두 한국어.
- 인라인 스타일은 쓰지 않는다. JS가 동적으로 적용하는 값(타일의 grid 위치 등 꼭 필요한 경우)만 예외.
- spec.md 3장(게임 규칙), 4장(조작), 5장(UI), 6장(디자인), 7장(상태 관리)을 항목별로 빠짐없이 구현한다. 특히:
  - 한 줄을 왼쪽으로 미는 함수 하나를 두고 회전/반전으로 네 방향 재사용
  - 한 번의 이동에서 타일은 한 번만 합쳐짐 (`[2,2,2,2]` → `[4,4,0,0]`)
  - 보드가 바뀌지 않은 입력은 무시하고 새 타일을 만들지 않음
  - 새 타일 2(90%) / 4(10%)
  - 최고 점수 localStorage 키 `game2048.bestScore`
  - 승리 오버레이 + 계속하기(`keepPlaying`), 게임 오버 오버레이, 오버레이 중 입력 무시
  - 방향키 `preventDefault`, 보드 `touch-action: none`, 스와이프 임계값 30px
  - `.tile--new`, `.tile--merged` 애니메이션
  - 보드 폭 `min(92vw, 460px)`, 타일 색상표 그대로

## 완료 조건
- `node --check script.js`가 통과한다.
- 세 파일을 다시 읽어 spec.md 9장 체크리스트 중 코드만으로 확인 가능한 항목을 스스로 점검한다.
- 완료 보고에는 만든 파일 목록, spec.md와 달라진 점이 있으면 그 이유, 스스로 확인하지 못한 항목을 적는다.
