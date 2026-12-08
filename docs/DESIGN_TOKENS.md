# 디자인 토큰

모든 색·간격·반경·크기·서체·그림자의 원본은 `design-tokens/tokens.json` 하나다. 값은 Figma 파일 `Akkadia-Dashboard-v3-new`의 변수를 그대로 옮겼으며, 모드는 단일 라이트 모드(다크 모드 없음)다.

## 1. 생성 파일과 명령어

`design-tokens/tokens.json`만 수정하고 아래 명령으로 생성물을 갱신한다. 생성 파일 3개는 직접 수정하지 않는다.

| 파일                    | 역할                                                                                                                                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles/tokens.css` | `:root`의 `--ak-*` CSS 변수 253개 (별칭은 `var()` 유지)                                                                                                                 |
| `src/styles/theme.css`  | Tailwind `@theme inline` 유틸리티 매핑                                                                                                                                  |
| `src/styles/tokens.ts`  | 차트·SVG용 TypeScript 상수 (`COLOR`, `DATAVIZ`, `SPACE`, `RADIUS`, `BORDER_WIDTH`, `SIZE`, `STROKE`, `LAYOUT`, `OPACITY`, `FONT`, `TYPOGRAPHY`, `SHADOW`, `TOKEN_LIST`) |

```bash
pnpm tokens            # tokens.json → tokens.css, theme.css, tokens.ts 생성
pnpm tokens:check      # 생성물 3개가 tokens.json과 일치하는지 확인
pnpm tokens:contrast   # WCAG 대비·색약 거리 검사
pnpm tokens:doc        # docs/COLOR_RATIONALE.md의 토큰 이름·hex 일치 검사
```

## 2. 이름 규칙

### CSS 변수 (`src/styles/tokens.css`)

| `tokens.json` 경로                                                                                               | CSS 변수               | 예시                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `primitive.<색상군>.<단계>`                                                                                      | `--ak-<색상군>-<단계>` | `primitive.neutral.25` → `--ak-neutral-25`, `primitive.alpha.scrim` → `--ak-alpha-scrim`                                                         |
| `color.<그룹>.<이름>`                                                                                            | `--ak-<그룹>-<이름>`   | `color.text.action` → `--ak-text-action`                                                                                                         |
| `dataviz.<경로>`                                                                                                 | `--ak-viz-<경로>`      | `dataviz.dungeon.forest` → `--ak-viz-dungeon-forest`, `dataviz.track` → `--ak-viz-track`                                                         |
| 그 밖 (`space`, `radius`, `border-width`, `size`, `stroke`, `layout`, `opacity`, `font`, `typography`, `shadow`) | `--ak-<경로 전체>`     | `space.16` → `--ak-space-16`, `typography.body.m.font-size` → `--ak-typography-body-m-font-size`, `shadow.focus.ring` → `--ak-shadow-focus-ring` |

- `primitive.*`는 Figma에서 `hiddenFromPublishing`이다. 별칭 해석을 위해 CSS 변수로만 내보내며, 컴포넌트에서는 직접 쓰지 않고 의미 토큰(`color.*`, `dataviz.*`)만 사용한다.

### Tailwind 유틸리티 (`src/styles/theme.css`)

유틸리티 이름은 Tailwind 접두어 + `ak-` + CSS 변수 이름(`--ak-` 제외)이다.

| 토큰                                         | 유틸리티 예시                                                                                                                                                                             | 비고                                                                                                                                           |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `color.*`, `dataviz.*`                       | `bg-ak-bg-canvas`, `text-ak-text-secondary`, `border-ak-border-subtle`, `fill-ak-viz-dungeon-forest`, `stroke-ak-viz-axis-grid`                                                           | 색 접두어(`bg`, `text`, `border`, `fill`, `stroke`, `ring` 등) 모두 사용                                                                       |
| `typography.*`                               | `text-ak-headline-page`, `text-ak-title-card`, `text-ak-numeric-kpi`, `text-ak-body-m`, `text-ak-label-m`, `text-ak-caption` 등 15종                                                      | 한 클래스로 크기·행간·굵기를 함께 적용 (`font-ak-bold`, `leading-ak-24`로 덮어쓰기 가능)                                                       |
| `font.size.*` / `line-height.*` / `weight.*` | `text-ak-15`, `leading-ak-20`, `font-ak-regular`, `font-ak-medium`, `font-ak-bold`                                                                                                        | 개별 지정 시 사용                                                                                                                              |
| `font.family.*`                              | 유틸리티 없음. 글꼴은 `font-sans`(CSS에서는 `var(--font-sans)`)                                                                                                                           | `--ak-font-family-base`(Pretendard)는 Figma 기록용. 실제 글꼴은 `next/font`가 `--font-app`으로 등록하므로 SVG 차트도 `var(--font-sans)`를 쓴다 |
| `space.*`                                    | `p-ak-16`, `gap-ak-12`, `mt-ak-4`, `w-ak-24`                                                                                                                                              | 숫자가 곧 px (`p-ak-16` = 16px)                                                                                                                |
| `radius.xs`~`xl`                             | `rounded-xs`(2), `rounded-sm`(4), `rounded-md`(8), `rounded-lg`(12), `rounded-xl`(18)                                                                                                     | Tailwind 기본 `rounded-xs`~`xl`을 Figma 값으로 덮어씀 (`rounded-none`·`rounded-full`은 기본값 사용)                                            |
| `border-width.*` / `stroke.*`                | `border-(length:--ak-border-width-thin)`(1px), `border-b-(length:--ak-border-width-thick)`(한쪽 2px), `border-(length:--ak-stroke-icon)`(1.5px), `stroke-ak-icon`, `stroke-ak-chart-line` | 테두리·SVG 선 두께. `border-ak-thin`처럼 쓰지 않는다: `@shadcn/lint`의 `no-raw-colors`가 색으로 오인해 lint가 실패한다                         |
| `shadow.*`                                   | `shadow-ak-elevation-1`, `shadow-ak-elevation-2`, `shadow-ak-focus-ring`                                                                                                                  | 팝오버·모달·포커스 링                                                                                                                          |
| `size.*`, `layout.*`, `opacity.*`            | `h-(--ak-size-control-md)`, `w-(--ak-layout-sidebar-width)`, `opacity-(--ak-opacity-disabled)`                                                                                            | 유틸리티를 만들지 않고 CSS 변수 단축형 사용. 반투명 색은 `bg-ak-action-primary/8`처럼 숫자 수식어 사용                                         |

- `body` 기본 글자는 `text-ak-body-m`(15/20 Regular)이다.
- 숫자는 비례폭(Figma 텍스트 노드 기준)으로 두고 `tabular-nums`를 쓰지 않는다.
- 브레이크포인트와 모션은 Figma 변수가 아니라 `tokens.json`에 넣지 않았다.

## 3. shadcn `:root` 매핑 (`src/app/globals.css`)

| shadcn 변수                                                                                                                                                         | 매핑 토큰                          | 값        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- | --------- |
| `--background`                                                                                                                                                      | `var(--ak-bg-canvas)`              | `#fbfbfb` |
| `--foreground`, `--card-foreground`, `--popover-foreground`, `--secondary-foreground`, `--accent-foreground`, `--sidebar-foreground`, `--sidebar-accent-foreground` | `var(--ak-text-primary)`           | `#192d3a` |
| `--card`, `--popover`, `--sidebar`                                                                                                                                  | `var(--ak-bg-surface)`             | `#ffffff` |
| `--primary`, `--sidebar-primary`                                                                                                                                    | `var(--ak-action-primary)`         | `#2457a6` |
| `--primary-foreground`, `--sidebar-primary-foreground`                                                                                                              | `var(--ak-text-on-action)`         | `#ffffff` |
| `--secondary`                                                                                                                                                       | `var(--ak-bg-surface)`             | `#ffffff` |
| `--muted`                                                                                                                                                           | `var(--ak-bg-surface-muted)`       | `#e8eff5` |
| `--muted-foreground`                                                                                                                                                | `var(--ak-text-secondary)`         | `#4c6271` |
| `--accent`, `--sidebar-accent`                                                                                                                                      | `var(--ak-action-secondary-hover)` | `#f0f4f9` |
| `--destructive`                                                                                                                                                     | `var(--ak-status-negative)`        | `#a33729` |
| `--border`, `--sidebar-border`                                                                                                                                      | `var(--ak-border-subtle)`          | `#dce4ed` |
| `--input`                                                                                                                                                           | `var(--ak-border-control)`         | `#6a808f` |
| `--ring`, `--sidebar-ring`                                                                                                                                          | `var(--ak-border-focus)`           | `#2c6baf` |
| `--radius`                                                                                                                                                          | `var(--ak-radius-lg)`              | `12px`    |

## 4. 대비·색약 검사와 `hold`

**색은 Figma 값 그대로 두고, 대비 기준에 못 미치는 항목은 값을 바꾸지 않고 `hold`로 기록만 남긴다.** (`pnpm tokens:contrast` 결과: 65 통과, 11 보류, 2 색약 경고, 0 실패)

- **글자 4.5:1**: `text/*`, `status/*` on `bg/canvas`·`bg/surface`, `text/on-action` on `action/primary*`, `diverging/*-ink` on 짝 fill, `neutral-ink`·`axis/label` on `bg/surface`.
- **아이콘·테두리·차트 3:1**: `icon/*`, `border/control·strong·focus`, `dungeon`·`activity`·`role`·`outcome`·`emphasis/value·reference`·`annotation/patch` on `bg/surface`.
- **색약 거리(경고만)**: `dungeon`·`activity`·`role`·`outcome`에 OKLab 0.1 / 색약 시뮬레이션 0.05 경고(`dungeon` deutan `forest·nether` ΔE 0.022, tritan `forest·mine` ΔE 0.041).

### 보류 (`hold`) 목록 (11개)

| 규칙                                                | 값        | 대비        | 비고                                                 |
| --------------------------------------------------- | --------- | ----------- | ---------------------------------------------------- |
| `text/tertiary` on `bg/canvas` · `bg/surface` (4.5) | `#6a808f` | 3.98 · 4.12 | Figma 값 그대로 유지(대비 미달 기록만)               |
| `text/disabled` on `bg/canvas` · `bg/surface` (4.5) | `#8598a6` | 2.88 · 2.98 | Figma 값 그대로 유지 (비활성 요소는 WCAG 1.4.3 예외) |
| `text/brand` on `bg/canvas` · `bg/surface` (4.5)    | `#d3b881` | 1.85 · 1.92 | Figma 값 그대로 유지 (`bg/inverse` 위에서는 7.40)    |
| `icon/disabled` on `bg/canvas` · `bg/surface` (3.0) | `#a1b1bd` | 2.13 · 2.20 | Figma 값 그대로 유지 (WCAG 1.4.11 예외)              |
| `activity/gather` on `bg/surface` (3.0)             | `#91c867` | 1.97        | Figma 값 그대로 유지(대비 미달 기록만)               |
| `activity/mixed` on `bg/surface` (3.0)              | `#f7dc78` | 1.36        | Figma 값 그대로 유지(대비 미달 기록만)               |
| `activity/combat` on `bg/surface` (3.0)             | `#de866b` | 2.72        | Figma 값 그대로 유지(대비 미달 기록만)               |

## 5. 전체 토큰 표

### AK · 01 Primitive (53, 내부 별칭 전용)

| 색상군                     | 단계: 값                                                                                                                                                                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `neutral`                  | `0` `#ffffff` · `25` `#fbfbfb` · `50` `#f0f4f9` · `75` `#e8eff5` · `100` `#dce4ed` · `200` `#becad5` · `300` `#a1b1bd` · `400` `#8598a6` · `500` `#6a808f` · `600` `#4c6271` · `700` `#3a505e` · `800` `#293e4c` · `900` `#192d3a` · `950` `#0f1c25` |
| `blue`                     | `50` `#e7effc` · `100` `#dceafe` · `200` `#c2d8f5` · `300` `#a9c6eb` · `400` `#7ea4d5` · `500` `#5382be` · `600` `#2c6baf` · `700` `#2457a6` · `800` `#1c478a` · `900` `#16376c`                                                                     |
| `steel`                    | `100` `#cedff5` · `200` `#a9c6eb` · `300` `#7da3d7` · `400` `#5382be` · `500` `#2f609a` · `600` `#234679`                                                                                                                                            |
| `amber`                    | `50` `#fae4ad` · `100` `#f7dc78` · `200` `#f3c861` · `400` `#dc9a22` · `600` `#a76415` · `700` `#956008`                                                                                                                                             |
| `red`                      | `50` `#ffddd5` · `300` `#de866b` · `600` `#be4028` · `700` `#a33729`                                                                                                                                                                                 |
| `green`                    | `300` `#91c867` · `600` `#35852e` · `700` `#24715b`                                                                                                                                                                                                  |
| `teal`                     | `50` `#cef0f3` · `600` `#00849b` · `800` `#086574`                                                                                                                                                                                                   |
| `slate`                    | `600` `#475c77` · `800` `#363b47`                                                                                                                                                                                                                    |
| `sand` / `berry` / `alpha` | `sand-300` `#d3b881` · `berry-700` `#87304e` · `alpha-scrim` `#192d3a52`                                                                                                                                                                             |
| `gray`                     | `50` `#f3f3f3` · `75` `#e2e2e2` (무채색. Figma에서 유일하게 공개된 원색이지만 컴포넌트는 `bg/skeleton-shape`로만 쓴다)                                                                                                                               |

### AK · 02 Color (38, 의미 색)

| CSS 변수                        | Tailwind                        | 별칭                    | 값          |
| ------------------------------- | ------------------------------- | ----------------------- | ----------- |
| `--ak-bg-canvas`                | `*-ak-bg-canvas`                | `var(--ak-neutral-25)`  | `#fbfbfb`   |
| `--ak-bg-surface`               | `*-ak-bg-surface`               | `var(--ak-neutral-0)`   | `#ffffff`   |
| `--ak-bg-surface-subtle`        | `*-ak-bg-surface-subtle`        | `var(--ak-neutral-50)`  | `#f0f4f9`   |
| `--ak-bg-surface-muted`         | `*-ak-bg-surface-muted`         | `var(--ak-neutral-75)`  | `#e8eff5`   |
| `--ak-bg-selected`              | `*-ak-bg-selected`              | `var(--ak-blue-50)`     | `#e7effc`   |
| `--ak-bg-inverse`               | `*-ak-bg-inverse`               | `var(--ak-neutral-900)` | `#192d3a`   |
| `--ak-bg-skeleton`              | `*-ak-bg-skeleton`              | `var(--ak-neutral-0)`   | `#ffffff`   |
| `--ak-bg-skeleton-shape`        | `*-ak-bg-skeleton-shape`        | `var(--ak-gray-50)`     | `#f3f3f3`   |
| `--ak-text-primary`             | `*-ak-text-primary`             | `var(--ak-neutral-900)` | `#192d3a`   |
| `--ak-text-secondary`           | `*-ak-text-secondary`           | `var(--ak-neutral-600)` | `#4c6271`   |
| `--ak-text-tertiary`            | `*-ak-text-tertiary`            | `var(--ak-neutral-500)` | `#6a808f`   |
| `--ak-text-disabled`            | `*-ak-text-disabled`            | `var(--ak-neutral-400)` | `#8598a6`   |
| `--ak-text-on-action`           | `*-ak-text-on-action`           | `var(--ak-neutral-0)`   | `#ffffff`   |
| `--ak-text-action`              | `*-ak-text-action`              | `var(--ak-blue-700)`    | `#2457a6`   |
| `--ak-text-brand`               | `*-ak-text-brand`               | `var(--ak-sand-300)`    | `#d3b881`   |
| `--ak-text-danger`              | `*-ak-text-danger`              | `var(--ak-red-700)`     | `#a33729`   |
| `--ak-text-success`             | `*-ak-text-success`             | `var(--ak-green-700)`   | `#24715b`   |
| `--ak-icon-primary`             | `*-ak-icon-primary`             | `var(--ak-neutral-900)` | `#192d3a`   |
| `--ak-icon-secondary`           | `*-ak-icon-secondary`           | `var(--ak-neutral-600)` | `#4c6271`   |
| `--ak-icon-action`              | `*-ak-icon-action`              | `var(--ak-blue-700)`    | `#2457a6`   |
| `--ak-icon-on-action`           | `*-ak-icon-on-action`           | `var(--ak-neutral-0)`   | `#ffffff`   |
| `--ak-icon-disabled`            | `*-ak-icon-disabled`            | `var(--ak-neutral-300)` | `#a1b1bd`   |
| `--ak-border-subtle`            | `*-ak-border-subtle`            | `var(--ak-neutral-100)` | `#dce4ed`   |
| `--ak-border-control`           | `*-ak-border-control`           | `var(--ak-neutral-500)` | `#6a808f`   |
| `--ak-border-strong`            | `*-ak-border-strong`            | `var(--ak-neutral-600)` | `#4c6271`   |
| `--ak-border-selected`          | `*-ak-border-selected`          | `var(--ak-blue-700)`    | `#2457a6`   |
| `--ak-border-focus`             | `*-ak-border-focus`             | `var(--ak-blue-600)`    | `#2c6baf`   |
| `--ak-action-primary`           | `*-ak-action-primary`           | `var(--ak-blue-700)`    | `#2457a6`   |
| `--ak-action-primary-hover`     | `*-ak-action-primary-hover`     | `var(--ak-blue-800)`    | `#1c478a`   |
| `--ak-action-primary-pressed`   | `*-ak-action-primary-pressed`   | `var(--ak-blue-900)`    | `#16376c`   |
| `--ak-action-secondary-hover`   | `*-ak-action-secondary-hover`   | `var(--ak-neutral-50)`  | `#f0f4f9`   |
| `--ak-action-secondary-pressed` | `*-ak-action-secondary-pressed` | `var(--ak-neutral-75)`  | `#e8eff5`   |
| `--ak-action-disabled`          | `*-ak-action-disabled`          | `var(--ak-neutral-100)` | `#dce4ed`   |
| `--ak-status-positive`          | `*-ak-status-positive`          | `var(--ak-green-700)`   | `#24715b`   |
| `--ak-status-negative`          | `*-ak-status-negative`          | `var(--ak-red-700)`     | `#a33729`   |
| `--ak-status-warning`           | `*-ak-status-warning`           | `var(--ak-amber-700)`   | `#956008`   |
| `--ak-status-info`              | `*-ak-status-info`              | `var(--ak-blue-700)`    | `#2457a6`   |
| `--ak-overlay-scrim`            | `*-ak-overlay-scrim`            | `var(--ak-alpha-scrim)` | `#192d3a52` |

### AK · 03 Data Viz (38)

- `diverging`은 Figma에서 `harder`/`easier`가 `increase`(↑ 커짐, 빨강)/`decrease`(↓ 작아짐, 청록)로 바뀌었다. `--ak-viz-diverging-harder-*`/`easier-*`는 사용처를 옮기는 동안만 남긴 폐기 예정 별칭(새 이름을 가리킴)이며, 새 코드에서는 쓰지 않는다.

| CSS 변수                           | Tailwind                           | 별칭                             | 값                                                          |
| ---------------------------------- | ---------------------------------- | -------------------------------- | ----------------------------------------------------------- |
| `--ak-viz-dungeon-forest`          | `*-ak-viz-dungeon-forest`          | `var(--ak-green-600)`            | `#35852e`                                                   |
| `--ak-viz-dungeon-rock`            | `*-ak-viz-dungeon-rock`            | `var(--ak-slate-800)`            | `#363b47`                                                   |
| `--ak-viz-dungeon-mine`            | `*-ak-viz-dungeon-mine`            | `var(--ak-teal-600)`             | `#00849b`                                                   |
| `--ak-viz-dungeon-nether`          | `*-ak-viz-dungeon-nether`          | `var(--ak-red-600)`              | `#be4028`                                                   |
| `--ak-viz-activity-gather`         | `*-ak-viz-activity-gather`         | `var(--ak-green-300)`            | `#91c867`                                                   |
| `--ak-viz-activity-mixed`          | `*-ak-viz-activity-mixed`          | `var(--ak-amber-100)`            | `#f7dc78`                                                   |
| `--ak-viz-activity-combat`         | `*-ak-viz-activity-combat`         | `var(--ak-red-300)`              | `#de866b`                                                   |
| `--ak-viz-role-normal`             | `*-ak-viz-role-normal`             | `var(--ak-blue-600)`             | `#2c6baf`                                                   |
| `--ak-viz-role-mid`                | `*-ak-viz-role-mid`                | `var(--ak-amber-700)`            | `#956008`                                                   |
| `--ak-viz-role-boss`               | `*-ak-viz-role-boss`               | `var(--ak-berry-700)`            | `#87304e`                                                   |
| `--ak-viz-outcome-kill`            | `*-ak-viz-outcome-kill`            | `var(--ak-teal-600)`             | `#00849b`                                                   |
| `--ak-viz-outcome-death`           | `*-ak-viz-outcome-death`           | `var(--ak-red-600)`              | `#be4028`                                                   |
| `--ak-viz-outcome-unresolved`      | `*-ak-viz-outcome-unresolved`      | `var(--ak-slate-600)`            | `#475c77`                                                   |
| `--ak-viz-seq-blue-1` ~ `6`        | `*-ak-viz-seq-blue-1` ~ `6`        | `var(--ak-steel-100)` ~ `600`    | `#cedff5` `#a9c6eb` `#7da3d7` `#5382be` `#2f609a` `#234679` |
| `--ak-viz-seq-gold-1` ~ `4`        | `*-ak-viz-seq-gold-1` ~ `4`        | `var(--ak-amber-50/200/400/600)` | `#fae4ad` `#f3c861` `#dc9a22` `#a76415`                     |
| `--ak-viz-diverging-increase-fill` | `*-ak-viz-diverging-increase-fill` | `var(--ak-red-50)`               | `#ffddd5`                                                   |
| `--ak-viz-diverging-increase-ink`  | `*-ak-viz-diverging-increase-ink`  | `var(--ak-red-700)`              | `#a33729`                                                   |
| `--ak-viz-diverging-decrease-fill` | `*-ak-viz-diverging-decrease-fill` | `var(--ak-teal-50)`              | `#cef0f3`                                                   |
| `--ak-viz-diverging-decrease-ink`  | `*-ak-viz-diverging-decrease-ink`  | `var(--ak-teal-800)`             | `#086574`                                                   |
| `--ak-viz-diverging-neutral-ink`   | `*-ak-viz-diverging-neutral-ink`   | `var(--ak-neutral-600)`          | `#4c6271`                                                   |
| `--ak-viz-emphasis-value`          | `*-ak-viz-emphasis-value`          | `var(--ak-blue-600)`             | `#2c6baf`                                                   |
| `--ak-viz-emphasis-reference`      | `*-ak-viz-emphasis-reference`      | `var(--ak-slate-600)`            | `#475c77`                                                   |
| `--ak-viz-emphasis-band`           | `*-ak-viz-emphasis-band`           | `var(--ak-blue-100)`             | `#dceafe`                                                   |
| `--ak-viz-emphasis-muted`          | `*-ak-viz-emphasis-muted`          | `var(--ak-neutral-200)`          | `#becad5`                                                   |
| `--ak-viz-annotation-patch`        | `*-ak-viz-annotation-patch`        | `var(--ak-neutral-500)`          | `#6a808f`                                                   |
| `--ak-viz-axis-grid`               | `*-ak-viz-axis-grid`               | `var(--ak-neutral-100)`          | `#dce4ed`                                                   |
| `--ak-viz-axis-baseline`           | `*-ak-viz-axis-baseline`           | `var(--ak-neutral-300)`          | `#a1b1bd`                                                   |
| `--ak-viz-axis-label`              | `*-ak-viz-axis-label`              | `var(--ak-neutral-600)`          | `#4c6271`                                                   |
| `--ak-viz-track`                   | `*-ak-viz-track`                   | `var(--ak-neutral-75)`           | `#e8eff5`                                                   |
| `--ak-viz-low-sample`              | `*-ak-viz-low-sample`              | `var(--ak-neutral-200)`          | `#becad5`                                                   |

### AK · 04 Dimension (45)

| 그룹               | CSS 변수                                                                       | 값                                              |
| ------------------ | ------------------------------------------------------------------------------ | ----------------------------------------------- |
| `space` (13)       | `--ak-space-0` ~ `64` (`*-ak-<n>`)                                             | 0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64px |
| `radius` (7)       | `--ak-radius-none/xs/sm/md/lg/xl/full`                                         | 0, 2, 4, 8, 12, 18, 999px                       |
| `border-width` (2) | `--ak-border-width-thin/thick` (`border-(length:--ak-border-width-*)`)         | 1px, 2px                                        |
| `size` (7)         | `--ak-size-icon-sm/md`, `control-sm/md/lg/xl`, `target-min`                    | 16, 20, 28, 36, 40, 44, 24px                    |
| `stroke` (4)       | `--ak-stroke-icon`, `chart-line`, `chart-reference`, `focus-ring`              | 1.5, 2.5, 1.5, 2px                              |
| `layout` (6)       | `--ak-layout-sidebar-width/gap`, `gutter`, `margin`, `columns`, `card-padding` | 244px, 16px, 12px, 12px, `12`, 20px             |
| `opacity` (6)      | `--ak-opacity-hover/focus/pressed/dragged/disabled/low-sample`                 | 0.08, 0.1, 0.1, 0.16, 0.38, 0.4                 |

### AK · 05 Typography & 텍스트 스타일 (15) & Shadow (3)

| 스타일 / 토큰                                                       | Tailwind                                                         | 값                                                        |
| ------------------------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------- |
| `typography.headline.page`                                          | `text-ak-headline-page`                                          | 40px / 54px · 700                                         |
| `typography.title.card`                                             | `text-ak-title-card`                                             | 27px / 36px · 700                                         |
| `typography.title.dialog`                                           | `text-ak-title-dialog`                                           | 22px / 30px · 700                                         |
| `typography.title.nav`                                              | `text-ak-title-nav`                                              | 17px / 24px · 700                                         |
| `typography.numeric.kpi`                                            | `text-ak-numeric-kpi`                                            | 32px / 40px · 700                                         |
| `typography.body.l` / `m` / `s`                                     | `text-ak-body-l` / `m` / `s`                                     | 16/22 · 15/20 · 14/20 · 400                               |
| `typography.caption`                                                | `text-ak-caption`                                                | 13px / 18px · 400                                         |
| `typography.label.l` / `m` / `s`                                    | `text-ak-label-l` / `m` / `s`                                    | 16/22 · 15/20 · 14/20 · 500                               |
| `typography.label.l-strong` / `m-strong` / `s-strong` / `xs-strong` | `text-ak-label-l-strong` / `m-strong` / `s-strong` / `xs-strong` | 16/22 · 15/20 · 13/18 · 12/16 · 700                       |
| `shadow.elevation.1`                                                | `shadow-ak-elevation-1`                                          | `0 4px 16px 0 #192d3a1f` (Popover)                        |
| `shadow.elevation.2`                                                | `shadow-ak-elevation-2`                                          | `0 2px 6px 0 #192d3a14, 0 16px 40px 0 #192d3a2e` (Dialog) |
| `shadow.focus.ring`                                                 | `shadow-ak-focus-ring`                                           | `0 0 0 2px #ffffff, 0 0 0 4px #2c6baf` (Focus)            |
