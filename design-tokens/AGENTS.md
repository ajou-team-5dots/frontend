# design-tokens/AGENTS.md

디자인 토큰(색·간격·반경·크기·서체·그림자)을 다루는 AI 에이전트용 작업 지침이다. 사람용 전체 토큰 표와 유틸리티 안내는 [`docs/DESIGN_TOKENS.md`](../docs/DESIGN_TOKENS.md)에 있다.

## 0. 작업 흐름

- 처음: `pnpm install` → `pnpm dev` (Node 26.13.0, pnpm만 사용).
- 흐름: 이슈 → 브랜치 → 커밋 → PR. 규칙은 `docs/ISSUE_PR_GUIDE.md`와 저장소 루트 `AGENTS.md`가 기준이다.
  - 브랜치는 `dev`에서 `<type>/<이슈번호>-<설명>`. type은 Conventional Commits 값만(`design/` 없음).
  - PR은 `dev`로, 본문 첫 줄 `Closes #<이슈번호>`. 리뷰는 Claude가 PR 코멘트로 단다.
  - 아래 세 가지는 CI가 검사하지 않으므로 PR을 열기 전에 직접 확인한다(CI `check`는 빌드·테스트만 본다).
    - **이슈에 담당자(assignee)가 있어야 한다.**
    - **브랜치 설명은 소문자 `[a-z0-9-]`만 쓴다.**
    - **PR 제목은 커밋 형식을 따른다** (`<type>(<scope>): <요약>`, 72자 이내).
- **색 값은 Figma 그대로 둔다.** 색을 바꾸려면 Figma에서 먼저 변경한 뒤 `tokens.json`과 `docs/COLOR_RATIONALE.md`를 함께 동기화한다.
- 이슈·커밋·push·PR은 사람이 요청할 때만 한다.

## 1. 고칠 파일과 생성물

- **`design-tokens/tokens.json`만 고친다.**
- `src/styles/tokens.css`, `src/styles/theme.css`, `src/styles/tokens.ts`는 생성물이다. 직접 고치지 않는다(`pnpm tokens:check`가 실패한다).

```bash
pnpm tokens            # tokens.json → tokens.css, theme.css, tokens.ts 생성
pnpm tokens:check      # 생성물 3개가 tokens.json과 일치하는지 확인
pnpm tokens:contrast   # WCAG 대비·색약 거리 검사
pnpm tokens:doc        # docs/COLOR_RATIONALE.md의 토큰 이름·hex 일치 검사
pnpm check             # lint + format + typecheck + 위 세 검사
```

## 2. `tokens.json` 구조

Figma 파일 `Akkadia-Dashboard-v3-new`의 컬렉션과 1:1로 대응한다(단일 라이트 모드, 다크 모드 없음).

| 그룹                                                                     | 내용                                                                                                                                                                                    |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `primitive`                                                              | `AK · 01 Primitive` 95색 (별칭 원본 전용, 컴포넌트에서 직접 쓰지 않음)                                                                                                                  |
| `color`                                                                  | `AK · 02 Color` 39개 의미 색 (모두 `primitive` 별칭)                                                                                                                                    |
| `dataviz`                                                                | `AK · 03 Data Viz` 84개 차트 색 (`primitive` 별칭, 생키 전용 `viz/flow/*` 23개 포함) + 생키 카드용 임시 예전 색 `sankey-legacy` 5개(Figma 변수 아님, 카드를 비교 기간에 연결할 때 지움) |
| `space`, `radius`, `border-width`, `size`, `stroke`, `layout`, `opacity` | `AK · 04 Dimension` 45개 (`opacity`는 0–1 숫자)                                                                                                                                         |
| `font`, `typography`                                                     | `AK · 05 Typography` 24개 + 텍스트 스타일 `AK/*` 15개                                                                                                                                   |
| `shadow`                                                                 | 효과 스타일 3개 (`elevation.1`, `elevation.2`, `focus.ring`)                                                                                                                            |

- **`$extensions["org.5dots.contrast"]`**: `on` 바탕 위 최소 대비(`min`) 규칙. Figma 값 그대로인데 기준 미달인 항목은 값을 바꾸지 않고 `"hold": "<이유>"`를 달아 `HOLD`로 측정·기록만 남긴다(실패로 세지 않음).
- **`$extensions["org.5dots.distinct"]`**: 범주 그룹(`dungeon`, `activity`, `role`, `outcome`)의 색약 거리 경고(`warn: true`).

## 3. 이름·유틸리티 규칙 요약

자세한 표는 [`docs/DESIGN_TOKENS.md`](../docs/DESIGN_TOKENS.md)를 참고한다.

- **CSS 변수**: `primitive`·`color`는 `--ak-<그룹>-<이름>`, `dataviz`는 `--ak-viz-<경로>`, 나머지는 `--ak-<경로 전체>`.
- **Tailwind 유틸리티**: `bg-ak-bg-canvas`, `text-ak-text-secondary`, `fill-ak-viz-dungeon-forest`, `text-ak-body-m`(텍스트 스타일), `p-ak-16`, `shadow-ak-focus-ring`, `rounded-xs`~`xl`(Figma 2/4/8/12/18px).
- **`primitive`는 컴포넌트에서 직접 쓰지 않는다.** `size`·`layout`·`opacity`는 `h-(--ak-size-control-md)`처럼 CSS 변수 단축형을 쓴다.

## 4. 하지 말 것

- `src/components/**`, `src/app/**`에 색 리터럴(`#hex`, `rgb()`, `color-mix(...)`)이나 임의 치수(`h-[28px]`)를 쓰지 않는다.
- `src/styles/tokens.css`, `src/styles/theme.css`, `src/styles/tokens.ts`를 직접 고치지 않는다.
- Figma 값과 다르게 임의로 색을 조정하거나 대비 규칙을 삭제하지 않는다.
- 다크 모드(`.dark`, `dark:`)를 추가하지 않는다. shadcn 원본에 들어 있는 `dark:` 클래스는 `globals.css`의 `@custom-variant dark`(.dark 아래에서만 켜짐)로 항상 꺼져 있다.
- 커밋·push·PR은 사람이 요청할 때만 한다.
