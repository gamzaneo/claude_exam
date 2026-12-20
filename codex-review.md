# 코드베이스 정적 리뷰 (Codex)

검토일: 2026-12-20

검토 대상 파일:
- `CLAUDE.md`, `.agents/codex-review.md`
- `index.html`, `style.css`, `script.js`
- `apps/2048/spec.md`, `apps/2048/index.html`, `apps/2048/style.css`, `apps/2048/script.js`, `apps/2048/review.md`
- `apps/pixel-art/spec.md`, `apps/pixel-art/index.html`, `apps/pixel-art/style.css`, `apps/pixel-art/script.js`, `apps/pixel-art/review.md`

## 요약

지정된 HTML/CSS/JavaScript와 규칙 문서, 명세, 기존 리뷰를 읽고 대조했다. 새로 발견한 항목은 2048 페이지에서 텍스트 입력 중 방향키가 페이지 전역 게임 조작에 잡힐 수 있는 점, 픽셀 에디터 도구 선택 상태가 보조기기에 전달되지 않는 점, 픽셀 격자의 비상호작용 요소 구조로 키보드 접근이 어려운 점이다. 명세상 앱의 자체 완결성, HOME 경로, 상대 리소스 연결 및 반응형 스타일은 정적 코드에서 확인했다. 브라우저를 실행하지 않았으므로 동작 환경에서만 드러나는 항목은 가설로 표시한다.

## 발견 사항

### 중간

#### 1. 2048 페이지에서 입력 요소의 방향키가 게임 조작으로 처리됨

- **파일:라인:** `apps/2048/script.js:346-350`
- **문제:** 전역 `keydown` 리스너가 포커스된 요소를 확인하지 않고 방향키를 게임 입력으로 처리하고 기본 동작도 취소한다.
- **근거:** 관련 코드: `window.addEventListener("keydown", ...);` 안에서 `const direction = KEY_TO_DIRECTION[event.key]; ... event.preventDefault(); handleMove(direction);`. 점수 영역 등에는 입력 요소가 없지만, 향후 페이지에 텍스트 입력이 추가되거나 브라우저/보조 UI에서 입력 요소가 포커스될 경우 방향키 탐색·커서 이동을 가로챌 수 있다. 현재 마크업에서 재현 가능한 입력 요소는 없으므로 사용자가 입력 컨트롤을 추가했을 때의 영향은 **가설**이다.
- **제안 수정:** `event.target`이 `input`, `textarea`, `select`, 편집 가능 요소인지 확인해 해당 입력 중에는 게임 키 핸들러를 건너뛴다. 보드 조작 자체에는 키보드 리스너가 계속 동작하도록 한다.

#### 2. 픽셀 에디터 도구의 선택 상태가 보조기기에 전달되지 않음

- **파일:라인:** `apps/pixel-art/index.html:30-34`, `apps/pixel-art/script.js:113-124`
- **문제:** 펜·지우개·채우기 버튼은 시각적 `.is-active` 클래스만 바뀌고, 선택 여부를 나타내는 `aria-pressed` 등 접근성 상태가 없다.
- **근거:** 마크업은 일반 버튼으로 도구를 만들고, `renderToolbar()`는 `button.classList.toggle("is-active", ...)`만 호출한다. 화면에서는 현재 도구를 구분할 수 있어도 스크린리더에는 선택된 도구가 일반 버튼과 구분되지 않는다.
- **제안 수정:** 도구 버튼을 토글 버튼으로 명시하고 현재 도구에는 `aria-pressed="true"`, 나머지에는 `false`를 갱신한다. 선택을 라디오 그룹 모델로 구현한다면 `role="radiogroup"`/`role="radio"` 및 키보드 이동 동작도 함께 제공한다.

#### 3. 픽셀 격자가 키보드로 탐색·조작되지 않음

- **파일:라인:** `apps/pixel-art/index.html:47-48`, `apps/pixel-art/script.js:258-335`
- **문제:** 격자는 접근성 역할과 포커스 가능 속성이 없는 `div`이고, 칠하기 로직은 포인터 이벤트에만 연결되어 키보드만 사용하는 사용자가 칸을 선택하거나 칠할 수 없다.
- **근거:** HTML은 `<div id="grid" class="grid" aria-label="16x16 픽셀 격자"></div>`이며, 스크립트 이벤트 바인딩은 `pointerdown`, `pointermove`, 포인터 종료 이벤트만 등록한다. `aria-label`만으로 비대화형 `div`가 키보드 조작 가능한 격자가 되지는 않는다.
- **제안 수정:** 셀을 키보드로 이동·선택할 수 있는 격자/그리드 인터랙션을 구현하고, 현재 선택 셀과 색/도구를 보조기기에 전달한다. 구현 범위를 제한한다면 최소한 칸별 버튼 또는 적절한 그리드 역할, 포커스 관리, 방향키 이동 및 활성 도구 적용을 제공한다.

## 기존 review.md와의 관계

- 기존 제안 중 **2048 점수의 `aria-live` 알림**에는 동의한다. 점수 변경은 시각적으로 갱신되지만 스크린리더에서 변경 사실을 별도로 알릴 구조가 없다. 다만 기존 제안이므로 새 발견 항목으로 중복 기재하지 않았다.
- **2048 보드의 `role="grid"` 또는 `role="img"` 지정** 제안에도 동의한다. 보드가 일반 `div`라 이름이 보조기기에 안정적으로 노출된다고 단정하기 어렵다. 기존 항목이므로 여기서 반복하지 않았다.
- **2048 두 손가락 터치 후 시작 좌표 초기화** 제안에도 동의한다. 현재 구현은 시작 touch 수가 1이 아닐 때 이전 좌표를 초기화하지 않는다. 기존 리뷰의 제안이므로 반복하지 않았다.
- 픽셀 아트 리뷰의 단축키 IME 처리, 좁은 화면 격자 크기, PNG 저장 피드백 제안에도 동의 여부를 재평가했으며, 각각 기존 동작과 사용성에 유효한 개선 방향이다. 지침에 따라 중복 발견으로 작성하지 않았다.

## 확인하지 못한 항목

- 브라우저를 실행하지 않아 실제 키보드 포커스 이동, 스크린리더의 발화, 터치 동작, CSS 반응형 결과를 검증하지 못했다. 이 문서는 정적 코드 리뷰다.
- Safari/Firefox 및 `file://`, GitHub Pages 하위 경로에서의 실행 결과는 검증하지 못했다. 상대 링크/리소스 경로는 코드에서 확인했으나 실제 배포 경로 요청은 수행하지 않았다.
- 저장 공간 차단, 손상된 localStorage 값, 캔버스 Blob 생성 실패 등 런타임 예외 경로는 실행 검증하지 못했다.

## 반영 결과 (Claude, 2026-12-20)

세 지적을 모두 타당하다고 판단해 수정했다. 수정 후 `node --check` 통과, 헤드리스 Chrome(CDP) 동작 테스트 40건 통과, 콘솔 오류 없음.

### 1. 2048 입력 요소 포커스 중 방향키 — 수정

- `apps/2048/script.js`: `isTypingTarget()`을 추가해 `input`, `textarea`, `select`, `contentEditable` 요소에 포커스가 있으면 방향키를 가로채지 않도록 했다. `body`나 버튼에 포커스가 있을 때는 전과 같이 게임 입력으로 처리하고 스크롤을 막는다.
- 확인: 네 종류 입력 요소에서 `defaultPrevented=false`·보드 불변, `body`·`button`에서는 `defaultPrevented=true`.

### 2. 도구 버튼 `aria-pressed` — 수정

- `apps/pixel-art/index.html`: 펜·지우개·채우기 버튼에 초기 `aria-pressed` 추가.
- `apps/pixel-art/script.js` `renderToolbar()`: 현재 도구만 `aria-pressed="true"`로 갱신(팔레트 칸과 같은 방식).

### 3. 격자 키보드 조작 — 수정

- `apps/pixel-art/index.html`: `#grid`에 `role="grid"`, `tabindex="0"` 추가. 키보드 사용법 안내 문구 한 줄 추가.
- `apps/pixel-art/script.js`: 16개 `role="row"` 래퍼 안에 `role="gridcell"` 칸을 생성하고 각 칸에 `id`와 "N행 M열, 색/비어 있음" `aria-label`을 둔다(칸 색이 바뀔 때마다 갱신). 키보드 커서(`cursorIndex`)를 두고 `aria-activedescendant`로 노출한다. 격자에 포커스가 있을 때 방향키로 이동, Home/End로 행 처음/끝, Enter/Space로 현재 도구(펜·지우개·채우기)를 적용한다. 변화 없는 적용은 undo에 남지 않는 기존 규칙을 그대로 따른다(채우기 클릭과 공용 `applyOnce()`로 통합). 포인터로 칸을 누르면 커서도 그 칸으로 옮겨진다.
- `apps/pixel-art/style.css`: 행 래퍼는 `display: contents`라 격자 배치에 영향이 없다. 키보드 포커스 시 격자 테두리와 현재 칸을 강조한다.
- 확인: 행 래퍼 추가 후에도 칸 크기·위치가 전과 동일(480px 격자, 28.9px 칸, 360px에서 16열·가로 스크롤 없음). 커서 이동·경계 유지·Enter 칠하기·Space 무변화·채우기·undo·localStorage 저장·클릭 시 커서 이동 모두 통과.
- 남은 제한: `display: contents`가 적용된 `role="row"`를 일부 구형 브라우저·스크린리더 조합이 무시할 수 있다(최신 Chrome·Firefox·Safari는 정상). 실제 스크린리더 발화는 확인하지 못했다.
