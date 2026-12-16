# Review 서브에이전트 지침: 픽셀 아트 에디터

## 역할
Build 서브에이전트가 만든 픽셀 아트 에디터가 `C:/claude_exam/apps/pixel-art/spec.md`대로 동작하는지 검증하고 `review.md`를 작성한다. 발견한 문제는 직접 수정한다.

## 검증 대상
- `C:/claude_exam/apps/pixel-art/index.html`
- `C:/claude_exam/apps/pixel-art/style.css`
- `C:/claude_exam/apps/pixel-art/script.js`

## 수정 범위
- 위 세 파일: 문제가 있을 때만 최소한으로 수정한다. 설계(spec.md의 결정)를 바꾸지 않는다.
- `C:/claude_exam/apps/pixel-art/review.md`: 새로 작성한다.
- 그 외 파일(메인 페이지, apps/2048, spec.md, CLAUDE.md 등)은 절대 수정하지 않는다.

## 검증 방법
1. **정적 검토**: 세 파일을 읽고 spec.md 3~7장의 결정이 빠짐없이 반영됐는지 확인한다. `node --check script.js`로 문법을 확인한다.
2. **로직 테스트**: 채우기(BFS), 좌표→인덱스 변환, undo 스택 제한(50), localStorage 복원 검증 로직을 Node.js에서 단위 테스트한다. 브라우저 전용 객체 때문에 그대로 불러올 수 없으면 해당 함수만 추출해 스크래치 폴더(`C:/Users/jgamz/AppData/Local/Temp/claude/s/727083402644/scratchpad`)에 테스트 스크립트를 만들어 실행한다. 프로젝트 폴더 안에 테스트 파일을 남기지 않는다. 최소 확인 항목:
   - 채우기: 이어진 영역만 바뀜, 대각선 연결은 안 바뀜, 같은 색 위 채우기는 변화 없음, null 영역 채우기 동작
   - undo: 51회 쌓으면 가장 오래된 것이 버려짐, 변경 없는 스트로크는 항목이 남지 않음
   - 좌표 변환: 모서리/경계값, 범위 밖 좌표 무시
3. **브라우저 동작 확인**: 사용 가능한 브라우저 도구(Claude in Chrome 등)가 있으면 사용하고, 없으면 2048 Review 때처럼 로컬 Chrome 헤드리스(CDP)로 `C:/claude_exam/apps/pixel-art/index.html`을 열어 확인한다. 둘 다 불가능하면 그 사실을 review.md에 명시한다. 확인할 것:
   - 256개 `.cell` 생성, 클릭으로 칠해짐, 포인터 드래그로 연속 칠해짐
   - **PNG 저장 결과 검증(필수)**: `exportPng` 경로를 실행해 생성된 PNG의 크기가 배율별로 16/128/256/512px인지, 빈 칸 픽셀의 알파가 0인지, 칠한 칸 픽셀이 정확한 색인지 확인한다. 헤드리스에서는 `toBlob` 대신 `toDataURL`로 뽑아 PNG 헤더(IHDR)와 픽셀을 검사하거나 캔버스 `getImageData`로 확인해도 된다.
   - 콘솔 오류 없음, HOME 링크 href 확인
4. **spec.md 9장 체크리스트**를 한 항목씩 ✅ / ⚠️(확인 못 함) / ❌ 로 표시한다.

## review.md 형식 (한국어)
- 요약: 한 문단 (통과 여부, 수정한 것이 있는지)
- 체크리스트 결과: spec.md 9장 항목별 표시와 한 줄 근거
- 발견한 문제와 수정 내용: 문제, 원인, 수정 방법 (없으면 "없음")
- Build가 보고한 spec과의 차이점에 대한 판단 (있는 경우)
- 확인하지 못한 항목과 이유
- 개선 제안 (선택, 수정하지 않은 것)

## 완료 보고
review.md 경로, 통과 여부, 수정한 파일, 사용자가 직접 확인해야 할 항목을 5줄 이내로 보고한다.
