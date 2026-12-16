# Build 서브에이전트 지침: 픽셀 아트 에디터

## 역할
`C:/claude_exam/apps/pixel-art/spec.md`에 적힌 계획을 그대로 구현한다. spec.md가 유일한 설계 문서이며, 여기 적힌 결정을 바꾸지 않는다.

## 수정 범위 (이 외의 파일은 만들거나 수정하지 않는다)
- `C:/claude_exam/apps/pixel-art/index.html` (새로 작성)
- `C:/claude_exam/apps/pixel-art/style.css` (새로 작성)
- `C:/claude_exam/apps/pixel-art/script.js` (새로 작성)

메인 페이지(`/index.html`, `/style.css`, `/script.js`), `apps/2048/*`, `spec.md`, `CLAUDE.md`는 절대 수정하지 않는다. 메인 페이지 연동(Embed)은 별도 단계에서 진행한다.

## 참고 (읽기만)
- `C:/claude_exam/apps/2048/index.html`, `style.css`: 상단 바 구조와 `.btn`, `.btn--primary`, `.btn--ghost` 스타일을 그대로 가져와 톤을 맞춘다.

## 반드시 지킬 것
- 순수 HTML, CSS, JavaScript. 외부 라이브러리, CDN, 이미지 파일, npm, 빌드 도구를 쓰지 않는다.
- `index.html`에서 `style.css`, `script.js`를 상대 경로로 불러와 파일을 직접 열어도 동작하게 한다.
- HOME 버튼은 `<a class="btn btn--ghost" href="../../index.html">홈으로</a>`.
- 코드 주석과 UI 문구는 모두 한국어.
- 인라인 스타일은 쓰지 않는다. JS가 칸 색(`background-color`)을 적용하는 것만 예외.
- spec.md 3~7장을 항목별로 빠짐없이 구현한다. 특히:
  - 256개 `.cell`을 JS가 `DocumentFragment`로 생성, `data-index` 부여
  - Pointer Events(`pointerdown/move/up/cancel`, `setPointerCapture`), `getBoundingClientRect`로 칸 인덱스 계산, 범위 밖 무시, 직전 칸과 같으면 무시
  - `#grid`에 `touch-action: none`, `user-select: none`, `contextmenu` 차단
  - 도구: 펜/지우개(드래그 가능), 채우기(BFS, 같은 색이면 무시), 전체 지우기(`confirm`)
  - `setPixel(index, color)` 단일 변경 함수, `renderCell`/`renderAll`/`renderToolbar`
  - undo 스택 최대 50, 스트로크 단위, 변경 없는 스트로크는 항목 제거, 버튼 `disabled` 동기화, Ctrl/Cmd+Z
  - 단축키 P/E/F, `<input>`/`<select>` 포커스 시 무시
  - 팔레트 16색(spec 표의 코드 그대로), `<input type="color">`, 현재 색 견본 + 소문자 hex 코드, `.is-active` 표시
  - PNG: 숨은 canvas, `clearRect` 후 `fillRect`, `toBlob` → `<a download>` → `revokeObjectURL`, 배율 select(1/8/16/32, 기본 16), 파일명 `pixel-art-{크기}px-{YYYYMMDD}-{HHMMSS}.png`
  - localStorage 키 `pixelArt.pixels`, 로드 시 길이 256 배열 검증
  - 체커보드 빈 칸(`.cell` 기본), 칠해진 칸은 `.is-filled`로 `background-image: none`
  - 격자 폭 `min(92vw, 480px)`, 480px 이하 모바일 레이아웃

## 완료 조건
- `node --check script.js`가 통과한다.
- 세 파일을 다시 읽어 spec.md 9장 체크리스트 중 코드만으로 확인 가능한 항목을 스스로 점검한다.
- 완료 보고에는 만든 파일 목록, spec.md와 달라진 점이 있으면 그 이유, 스스로 확인하지 못한 항목을 적는다.
