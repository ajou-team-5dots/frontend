# 디자인 토큰

모든 색·간격·반경·크기·서체·그림자의 원본은 `design-tokens/tokens.json` 하나다. 값은 Figma 파일 `Akkadia-Dashboard-v3-new`의 변수를 그대로 옮겼으며, 모드는 단일 라이트 모드(다크 모드 없음)다.

## 1. 생성 파일과 명령어

`design-tokens/tokens.json`만 수정하고 아래 명령으로 생성물을 갱신한다. 생성 파일 3개는 직접 수정하지 않는다.

| 파일                    | 역할                                                                                                                                                                    |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles/tokens.css` | `:root`의 `--ak-*` CSS 변수 347개 (별칭은 `var()` 유지)                                                                                                                 |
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

- `primitive.*`는 원색이다(Figma에서도 상당수가 `hiddenFromPublishing`). 별칭 해석을 위해 CSS 변수로만 내보내며, 컴포넌트에서는 직접 쓰지 않고 의미 토큰(`color.*`, `dataviz.*`)만 사용한다.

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
| `--foreground`, `--card-foreground`, `--popover-foreground`, `--secondary-foreground`, `--accent-foreground`, `--sidebar-foreground`, `--sidebar-accent-foreground` | `var(--ak-text-primary)`           | `#132f2f` |
| `--card`, `--popover`, `--sidebar`                                                                                                                                  | `var(--ak-bg-surface)`             | `#ffffff` |
| `--primary`, `--sidebar-primary`                                                                                                                                    | `var(--ak-action-primary)`         | `#03797a` |
| `--primary-foreground`, `--sidebar-primary-foreground`                                                                                                              | `var(--ak-text-on-action)`         | `#ffffff` |
| `--secondary`                                                                                                                                                       | `var(--ak-bg-surface)`             | `#ffffff` |
| `--muted`                                                                                                                                                           | `var(--ak-bg-surface-muted)`       | `#e6f0f0` |
| `--muted-foreground`                                                                                                                                                | `var(--ak-text-secondary)`         | `#456565` |
| `--accent`, `--sidebar-accent`                                                                                                                                      | `var(--ak-action-secondary-hover)` | `#eef5f5` |
| `--destructive`                                                                                                                                                     | `var(--ak-status-negative)`        | `#a33729` |
| `--border`, `--sidebar-border`                                                                                                                                      | `var(--ak-border-subtle)`          | `#d8e6e6` |
| `--input`                                                                                                                                                           | `var(--ak-border-control)`         | `#638383` |
| `--ring`, `--sidebar-ring`                                                                                                                                          | `var(--ak-border-focus)`           | `#148e8d` |
| `--radius`                                                                                                                                                          | `var(--ak-radius-lg)`              | `12px`    |

## 4. 대비·색약 검사와 `hold`

**색은 Figma 값 그대로 두고, 대비 기준에 못 미치는 항목은 값을 바꾸지 않고 `hold`로 기록만 남긴다.** (`pnpm tokens:contrast` 결과: 86 통과, 18 보류, 0 색약 경고, 0 실패)

- **글자 4.5:1**: `text/*`, `status/*` on `bg/canvas`·`bg/surface`, `text/on-action` on `action/primary*`, `diverging/increase·decrease-ink` on `bg/surface`·`bg/surface-subtle`(바탕 없는 Change Badge와 hover), `neutral-ink`·`axis/label`·`period/compare-text`·`change/*-3` on `bg/surface`.
- **아이콘·테두리·차트 3:1**: `icon/*`, `border/control·strong·focus`, `dungeon`·`activity`·`activity-compare`·`role`·`outcome`·`period/current·compare-ink`·`attack/*`·`emphasis/value·reference`·`annotation/patch` on `bg/surface`.
- **색약 거리(경고만)**: `dungeon`·`activity`·`activity-compare`·`role`·`outcome`에 OKLab 0.1 / 색약 시뮬레이션 0.05 경고(12-15 색에서 경고 없음).

### 보류 (`hold`) 목록 (13개)

| 규칙                                                  | 값        | 대비        | 비고                                                                         |
| ----------------------------------------------------- | --------- | ----------- | ---------------------------------------------------------------------------- |
| `text/tertiary` on `bg/canvas` · `bg/surface` (4.5)   | `#638383` | 3.98 · 4.11 | Figma 값 그대로 유지(대비 미달 기록만)                                       |
| `text/disabled` on `bg/canvas` · `bg/surface` (4.5)   | `#7f9b9a` | 2.88 · 2.98 | Figma 값 그대로 유지(대비 미달 기록만) · 비활성 요소는 WCAG 1.4.3 대비 예외  |
| `text/brand` on `bg/canvas` · `bg/surface` (4.5)      | `#d3b881` | 1.85 · 1.92 | Figma 값 그대로 유지(대비 미달 기록만)                                       |
| `text/low-sample` on `bg/canvas` · `bg/surface` (4.5) | `#9db3b3` | 2.13 · 2.20 | Figma 값 그대로 유지(대비 미달 기록만) · 표본 부족 줄을 일부러 흐리게 씀     |
| `icon/disabled` on `bg/canvas` · `bg/surface` (3.0)   | `#9db3b3` | 2.13 · 2.20 | Figma 값 그대로 유지(대비 미달 기록만) · 비활성 요소는 WCAG 1.4.11 대비 예외 |
| `activity/gather` on `bg/surface` (3.0)               | `#dfad40` | 2.06        | Figma 값 그대로 유지(대비 미달 기록만)                                       |
| `activity/mixed` on `bg/surface` (3.0)                | `#eeddb9` | 1.34        | Figma 값 그대로 유지(대비 미달 기록만)                                       |
| `activity-compare/gather` on `bg/surface` (3.0)       | `#bda36b` | 2.44        | Figma 값 그대로 유지(대비 미달 기록만)                                       |
| `activity-compare/mixed` on `bg/surface` (3.0)        | `#e6dece` | 1.34        | Figma 값 그대로 유지(대비 미달 기록만)                                       |
| `attack/usage` on `bg/surface` (3.0)                  | `#3aaaa6` | 2.81        | Figma 값 그대로 유지(대비 미달 기록만)                                       |
| `sankey-legacy/gather` on `bg/surface` (3.0)          | `#91c867` | 1.97        | 예전 값 그대로 유지(대비 미달 기록만) · 생키 디자인 수정 전까지 임시         |
| `sankey-legacy/combat` on `bg/surface` (3.0)          | `#de866b` | 2.72        | 예전 값 그대로 유지(대비 미달 기록만) · 생키 디자인 수정 전까지 임시         |
| `sankey-legacy/text-tertiary` on `bg/surface` (4.5)   | `#6a808f` | 4.12        | 예전 값 그대로 유지(대비 미달 기록만) · 생키 디자인 수정 전까지 임시         |

## 5. 전체 토큰 표

### AK · 01 Primitive (95, 별칭 원본 전용)

| 색상군    | 단계: 값                                                                                                                                                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `neutral` | `0` `#ffffff` · `25` `#fbfbfb` · `50` `#eef5f5` · `75` `#e6f0f0` · `100` `#d8e6e6` · `200` `#bacccc` · `300` `#9db3b3` · `400` `#7f9b9a` · `500` `#638383` · `600` `#456565` · `700` `#365252` · `800` `#244040` · `900` `#132f2f` · `950` `#091e1e`   |
| `blue`    | `50` `#e7effc` · `100` `#dceafe` · `200` `#9dc7fe` · `300` `#8fbbf0` · `400` `#6e9edb` · `500` `#5382be` · `600` `#2c6baf` · `700` `#2457a6` · `800` `#1c478a` · `900` `#16376c`                                                                       |
| `jade`    | `20` `#e0f3f2` · `25` `#dcf3f1` · `50` `#cbecea` · `100` `#bce6e2` · `150` `#b9e4e2` · `175` `#a0d8d6` · `200` `#8ad2cd` · `300` `#58bcb8` · `350` `#3aaaa6` · `400` `#26a3a0` · `450` `#148e8d` · `500` `#03797a` · `550` `#00686a` · `600` `#00524f` |
| `sand`    | `100` `#e6dece` · `200` `#e6d8bc` · `300` `#d3b881` · `400` `#bda36b`                                                                                                                                                                                  |
| `amber`   | `50` `#f6e5b9` · `100` `#eeddb9` · `150` `#f8da8e` · `200` `#e8c673` · `250` `#efc255` · `300` `#dfad40` · `400` `#be8a2e` · `500` `#b57a12` · `600` `#946327` · `700` `#956008`                                                                       |
| `red`     | `50` `#fdc9c1` · `200` `#f39d93` · `300` `#e97368` · `400` `#d64f43` · `600` `#be4028` · `650` `#af2b25` · `700` `#a33729`                                                                                                                             |
| `berry`   | `700` `#87304e`                                                                                                                                                                                                                                        |
| `green`   | `600` `#2c640f` · `700` `#24715b`                                                                                                                                                                                                                      |
| `teal`    | `50` `#cef0f3` · `600` `#00849b` · `800` `#086574`                                                                                                                                                                                                     |
| `slate`   | `600` `#475c77`                                                                                                                                                                                                                                        |
| `ash`     | `50` `#f5f3ef` · `100` `#f1efec` · `150` `#ebe7e1` · `200` `#e5e1db` · `300` `#d2cdc7` · `400` `#bcb6af` · `500` `#99948d` · `550` `#97918b` · `575` `#8d8780` · `600` `#726e69` · `625` `#6f6c69` · `650` `#6d6964` · `800` `#39363a`                 |
| `plum`    | `100` `#ecd0e8` · `150` `#e0d4e2` · `200` `#dcb3cd` · `250` `#d9a9d4` · `300` `#bda9bd` · `325` `#c98bb3` · `350` `#b583b3` · `400` `#8d58b7` · `450` `#806a7c` · `500` `#83449a` · `600` `#7c2767` · `700` `#4c3148`                                  |
| `gray`    | `50` `#f3f3f3` · `75` `#e2e2e2` (무채색. 컴포넌트는 `bg/skeleton-shape`로만 쓴다)                                                                                                                                                                      |
| `alpha`   | `scrim` `#132f2f52` · `band` `#03797a14`                                                                                                                                                                                                               |

### AK · 02 Color (39, 의미 색)

| CSS 변수                        | Tailwind                        | 별칭                    | 값          |
| ------------------------------- | ------------------------------- | ----------------------- | ----------- |
| `--ak-bg-canvas`                | `*-ak-bg-canvas`                | `var(--ak-neutral-25)`  | `#fbfbfb`   |
| `--ak-bg-surface`               | `*-ak-bg-surface`               | `var(--ak-neutral-0)`   | `#ffffff`   |
| `--ak-bg-surface-subtle`        | `*-ak-bg-surface-subtle`        | `var(--ak-neutral-50)`  | `#eef5f5`   |
| `--ak-bg-surface-muted`         | `*-ak-bg-surface-muted`         | `var(--ak-neutral-75)`  | `#e6f0f0`   |
| `--ak-bg-selected`              | `*-ak-bg-selected`              | `var(--ak-jade-20)`     | `#e0f3f2`   |
| `--ak-bg-inverse`               | `*-ak-bg-inverse`               | `var(--ak-neutral-900)` | `#132f2f`   |
| `--ak-bg-skeleton`              | `*-ak-bg-skeleton`              | `var(--ak-neutral-0)`   | `#ffffff`   |
| `--ak-bg-skeleton-shape`        | `*-ak-bg-skeleton-shape`        | `var(--ak-gray-50)`     | `#f3f3f3`   |
| `--ak-text-primary`             | `*-ak-text-primary`             | `var(--ak-neutral-900)` | `#132f2f`   |
| `--ak-text-secondary`           | `*-ak-text-secondary`           | `var(--ak-neutral-600)` | `#456565`   |
| `--ak-text-tertiary`            | `*-ak-text-tertiary`            | `var(--ak-neutral-500)` | `#638383`   |
| `--ak-text-disabled`            | `*-ak-text-disabled`            | `var(--ak-neutral-400)` | `#7f9b9a`   |
| `--ak-text-on-action`           | `*-ak-text-on-action`           | `var(--ak-neutral-0)`   | `#ffffff`   |
| `--ak-text-action`              | `*-ak-text-action`              | `var(--ak-jade-550)`    | `#00686a`   |
| `--ak-text-brand`               | `*-ak-text-brand`               | `var(--ak-sand-300)`    | `#d3b881`   |
| `--ak-text-danger`              | `*-ak-text-danger`              | `var(--ak-red-700)`     | `#a33729`   |
| `--ak-text-success`             | `*-ak-text-success`             | `var(--ak-green-700)`   | `#24715b`   |
| `--ak-text-low-sample`          | `*-ak-text-low-sample`          | `var(--ak-neutral-300)` | `#9db3b3`   |
| `--ak-icon-primary`             | `*-ak-icon-primary`             | `var(--ak-neutral-900)` | `#132f2f`   |
| `--ak-icon-secondary`           | `*-ak-icon-secondary`           | `var(--ak-neutral-600)` | `#456565`   |
| `--ak-icon-action`              | `*-ak-icon-action`              | `var(--ak-jade-550)`    | `#00686a`   |
| `--ak-icon-on-action`           | `*-ak-icon-on-action`           | `var(--ak-neutral-0)`   | `#ffffff`   |
| `--ak-icon-disabled`            | `*-ak-icon-disabled`            | `var(--ak-neutral-300)` | `#9db3b3`   |
| `--ak-border-subtle`            | `*-ak-border-subtle`            | `var(--ak-neutral-100)` | `#d8e6e6`   |
| `--ak-border-control`           | `*-ak-border-control`           | `var(--ak-neutral-500)` | `#638383`   |
| `--ak-border-strong`            | `*-ak-border-strong`            | `var(--ak-neutral-600)` | `#456565`   |
| `--ak-border-selected`          | `*-ak-border-selected`          | `var(--ak-jade-550)`    | `#00686a`   |
| `--ak-border-focus`             | `*-ak-border-focus`             | `var(--ak-jade-450)`    | `#148e8d`   |
| `--ak-action-primary`           | `*-ak-action-primary`           | `var(--ak-jade-500)`    | `#03797a`   |
| `--ak-action-primary-hover`     | `*-ak-action-primary-hover`     | `var(--ak-jade-550)`    | `#00686a`   |
| `--ak-action-primary-pressed`   | `*-ak-action-primary-pressed`   | `var(--ak-jade-600)`    | `#00524f`   |
| `--ak-action-secondary-hover`   | `*-ak-action-secondary-hover`   | `var(--ak-neutral-50)`  | `#eef5f5`   |
| `--ak-action-secondary-pressed` | `*-ak-action-secondary-pressed` | `var(--ak-neutral-75)`  | `#e6f0f0`   |
| `--ak-action-disabled`          | `*-ak-action-disabled`          | `var(--ak-neutral-100)` | `#d8e6e6`   |
| `--ak-status-positive`          | `*-ak-status-positive`          | `var(--ak-green-700)`   | `#24715b`   |
| `--ak-status-negative`          | `*-ak-status-negative`          | `var(--ak-red-700)`     | `#a33729`   |
| `--ak-status-warning`           | `*-ak-status-warning`           | `var(--ak-amber-700)`   | `#956008`   |
| `--ak-status-info`              | `*-ak-status-info`              | `var(--ak-jade-550)`    | `#00686a`   |
| `--ak-overlay-scrim`            | `*-ak-overlay-scrim`            | `var(--ak-alpha-scrim)` | `#132f2f52` |

### AK · 03 Data Viz (93)

- `diverging`은 `increase`(↑ 커짐, 빨강) / `decrease`(↓ 작아짐, 파랑) / `neutral`이다(Figma 이름 그대로).
- `period`는 조회 기간 A(`current`)와 비교 기간 B(`compare-*`), `seq-teal`·`seq-gray`는 A·B의 순서 구간, `change`는 조회 − 비교 증감의 세기다(12-15 색 정의, Figma 1556:10502).
- `flow`는 생키 전용이다. 지금 화면은 `a-node`·`a-link-start`·`a-link-end`(조회 A)와 `rise`·`fall`(증감 띠)만 쓴다. `sankey-legacy`는 생키 카드 연결 전까지 남은 임시 예전 색이다(Figma 변수 아님).

| CSS 변수                                | Tailwind                                | 별칭                              | 값          |
| --------------------------------------- | --------------------------------------- | --------------------------------- | ----------- |
| `--ak-viz-dungeon-forest`               | `*-ak-viz-dungeon-forest`               | `var(--ak-green-600)`             | `#2c640f`   |
| `--ak-viz-dungeon-rock`                 | `*-ak-viz-dungeon-rock`                 | `var(--ak-ash-625)`               | `#6f6c69`   |
| `--ak-viz-dungeon-mine`                 | `*-ak-viz-dungeon-mine`                 | `var(--ak-amber-500)`             | `#b57a12`   |
| `--ak-viz-dungeon-nether`               | `*-ak-viz-dungeon-nether`               | `var(--ak-plum-400)`              | `#8d58b7`   |
| `--ak-viz-activity-gather`              | `*-ak-viz-activity-gather`              | `var(--ak-amber-300)`             | `#dfad40`   |
| `--ak-viz-activity-mixed`               | `*-ak-viz-activity-mixed`               | `var(--ak-amber-100)`             | `#eeddb9`   |
| `--ak-viz-activity-combat`              | `*-ak-viz-activity-combat`              | `var(--ak-plum-700)`              | `#4c3148`   |
| `--ak-viz-activity-compare-gather`      | `*-ak-viz-activity-compare-gather`      | `var(--ak-sand-400)`              | `#bda36b`   |
| `--ak-viz-activity-compare-mixed`       | `*-ak-viz-activity-compare-mixed`       | `var(--ak-sand-100)`              | `#e6dece`   |
| `--ak-viz-activity-compare-combat`      | `*-ak-viz-activity-compare-combat`      | `var(--ak-plum-450)`              | `#806a7c`   |
| `--ak-viz-role-normal`                  | `*-ak-viz-role-normal`                  | `var(--ak-ash-500)`               | `#99948d`   |
| `--ak-viz-role-mid`                     | `*-ak-viz-role-mid`                     | `var(--ak-ash-600)`               | `#726e69`   |
| `--ak-viz-role-boss`                    | `*-ak-viz-role-boss`                    | `var(--ak-ash-800)`               | `#39363a`   |
| `--ak-viz-outcome-kill`                 | `*-ak-viz-outcome-kill`                 | `var(--ak-jade-500)`              | `#03797a`   |
| `--ak-viz-outcome-death`                | `*-ak-viz-outcome-death`                | `var(--ak-plum-600)`              | `#7c2767`   |
| `--ak-viz-outcome-unresolved`           | `*-ak-viz-outcome-unresolved`           | `var(--ak-ash-500)`               | `#99948d`   |
| `--ak-viz-period-current`               | `*-ak-viz-period-current`               | `var(--ak-jade-500)`              | `#03797a`   |
| `--ak-viz-period-compare-fill`          | `*-ak-viz-period-compare-fill`          | `var(--ak-ash-150)`               | `#ebe7e1`   |
| `--ak-viz-period-compare-ink`           | `*-ak-viz-period-compare-ink`           | `var(--ak-ash-550)`               | `#97918b`   |
| `--ak-viz-period-compare-text`          | `*-ak-viz-period-compare-text`          | `var(--ak-ash-650)`               | `#6d6964`   |
| `--ak-viz-seq-teal-1`                   | `*-ak-viz-seq-teal-1`                   | `var(--ak-jade-100)`              | `#bce6e2`   |
| `--ak-viz-seq-teal-2`                   | `*-ak-viz-seq-teal-2`                   | `var(--ak-jade-200)`              | `#8ad2cd`   |
| `--ak-viz-seq-teal-3`                   | `*-ak-viz-seq-teal-3`                   | `var(--ak-jade-300)`              | `#58bcb8`   |
| `--ak-viz-seq-teal-4`                   | `*-ak-viz-seq-teal-4`                   | `var(--ak-jade-400)`              | `#26a3a0`   |
| `--ak-viz-seq-teal-5`                   | `*-ak-viz-seq-teal-5`                   | `var(--ak-jade-500)`              | `#03797a`   |
| `--ak-viz-seq-teal-6`                   | `*-ak-viz-seq-teal-6`                   | `var(--ak-jade-600)`              | `#00524f`   |
| `--ak-viz-seq-gray-1`                   | `*-ak-viz-seq-gray-1`                   | `var(--ak-ash-50)`                | `#f5f3ef`   |
| `--ak-viz-seq-gray-2`                   | `*-ak-viz-seq-gray-2`                   | `var(--ak-ash-200)`               | `#e5e1db`   |
| `--ak-viz-seq-gray-3`                   | `*-ak-viz-seq-gray-3`                   | `var(--ak-ash-300)`               | `#d2cdc7`   |
| `--ak-viz-seq-gray-4`                   | `*-ak-viz-seq-gray-4`                   | `var(--ak-ash-400)`               | `#bcb6af`   |
| `--ak-viz-seq-gray-5`                   | `*-ak-viz-seq-gray-5`                   | `var(--ak-ash-500)`               | `#99948d`   |
| `--ak-viz-seq-gray-6`                   | `*-ak-viz-seq-gray-6`                   | `var(--ak-ash-600)`               | `#726e69`   |
| `--ak-viz-seq-gold-1`                   | `*-ak-viz-seq-gold-1`                   | `var(--ak-amber-50)`              | `#f6e5b9`   |
| `--ak-viz-seq-gold-2`                   | `*-ak-viz-seq-gold-2`                   | `var(--ak-amber-200)`             | `#e8c673`   |
| `--ak-viz-seq-gold-3`                   | `*-ak-viz-seq-gold-3`                   | `var(--ak-amber-400)`             | `#be8a2e`   |
| `--ak-viz-seq-gold-4`                   | `*-ak-viz-seq-gold-4`                   | `var(--ak-amber-600)`             | `#946327`   |
| `--ak-viz-diverging-increase-fill`      | `*-ak-viz-diverging-increase-fill`      | `var(--ak-red-50)`                | `#fdc9c1`   |
| `--ak-viz-diverging-increase-ink`       | `*-ak-viz-diverging-increase-ink`       | `var(--ak-red-650)`               | `#af2b25`   |
| `--ak-viz-diverging-decrease-fill`      | `*-ak-viz-diverging-decrease-fill`      | `var(--ak-blue-200)`              | `#9dc7fe`   |
| `--ak-viz-diverging-decrease-ink`       | `*-ak-viz-diverging-decrease-ink`       | `var(--ak-blue-700)`              | `#2457a6`   |
| `--ak-viz-diverging-neutral-ink`        | `*-ak-viz-diverging-neutral-ink`        | `var(--ak-neutral-600)`           | `#456565`   |
| `--ak-viz-change-increase-1`            | `*-ak-viz-change-increase-1`            | `var(--ak-red-50)`                | `#fdc9c1`   |
| `--ak-viz-change-increase-2`            | `*-ak-viz-change-increase-2`            | `var(--ak-red-300)`               | `#e97368`   |
| `--ak-viz-change-increase-3`            | `*-ak-viz-change-increase-3`            | `var(--ak-red-650)`               | `#af2b25`   |
| `--ak-viz-change-decrease-1`            | `*-ak-viz-change-decrease-1`            | `var(--ak-blue-200)`              | `#9dc7fe`   |
| `--ak-viz-change-decrease-2`            | `*-ak-viz-change-decrease-2`            | `var(--ak-blue-400)`              | `#6e9edb`   |
| `--ak-viz-change-decrease-3`            | `*-ak-viz-change-decrease-3`            | `var(--ak-blue-700)`              | `#2457a6`   |
| `--ak-viz-change-none`                  | `*-ak-viz-change-none`                  | `var(--ak-ash-100)`               | `#f1efec`   |
| `--ak-viz-emphasis-value`               | `*-ak-viz-emphasis-value`               | `var(--ak-jade-500)`              | `#03797a`   |
| `--ak-viz-emphasis-reference`           | `*-ak-viz-emphasis-reference`           | `var(--ak-ash-800)`               | `#39363a`   |
| `--ak-viz-emphasis-band`                | `*-ak-viz-emphasis-band`                | `var(--ak-sand-200)`              | `#e6d8bc`   |
| `--ak-viz-emphasis-muted`               | `*-ak-viz-emphasis-muted`               | `var(--ak-ash-300)`               | `#d2cdc7`   |
| `--ak-viz-emphasis-selection`           | `*-ak-viz-emphasis-selection`           | `var(--ak-alpha-band)`            | `#03797a14` |
| `--ak-viz-attack-usage`                 | `*-ak-viz-attack-usage`                 | `var(--ak-jade-350)`              | `#3aaaa6`   |
| `--ak-viz-attack-damage`                | `*-ak-viz-attack-damage`                | `var(--ak-plum-600)`              | `#7c2767`   |
| `--ak-viz-annotation-patch`             | `*-ak-viz-annotation-patch`             | `var(--ak-ash-575)`               | `#8d8780`   |
| `--ak-viz-axis-grid`                    | `*-ak-viz-axis-grid`                    | `var(--ak-neutral-100)`           | `#d8e6e6`   |
| `--ak-viz-axis-baseline`                | `*-ak-viz-axis-baseline`                | `var(--ak-neutral-300)`           | `#9db3b3`   |
| `--ak-viz-axis-label`                   | `*-ak-viz-axis-label`                   | `var(--ak-neutral-600)`           | `#456565`   |
| `--ak-viz-track`                        | `*-ak-viz-track`                        | `var(--ak-ash-100)`               | `#f1efec`   |
| `--ak-viz-low-sample`                   | `*-ak-viz-low-sample`                   | `var(--ak-ash-300)`               | `#d2cdc7`   |
| `--ak-viz-flow-node-enter`              | `*-ak-viz-flow-node-enter`              | `var(--ak-jade-500)`              | `#03797a`   |
| `--ak-viz-flow-node-direct`             | `*-ak-viz-flow-node-direct`             | `var(--ak-plum-350)`              | `#b583b3`   |
| `--ak-viz-flow-node-mine`               | `*-ak-viz-flow-node-mine`               | `var(--ak-amber-300)`             | `#dfad40`   |
| `--ak-viz-flow-node-fight`              | `*-ak-viz-flow-node-fight`              | `var(--ak-plum-700)`              | `#4c3148`   |
| `--ak-viz-flow-node-death`              | `*-ak-viz-flow-node-death`              | `var(--ak-plum-600)`              | `#7c2767`   |
| `--ak-viz-flow-node-exit`               | `*-ak-viz-flow-node-exit`               | `var(--ak-ash-500)`               | `#99948d`   |
| `--ak-viz-flow-link-enter`              | `*-ak-viz-flow-link-enter`              | `var(--ak-jade-200)`              | `#8ad2cd`   |
| `--ak-viz-flow-link-direct`             | `*-ak-viz-flow-link-direct`             | `var(--ak-plum-100)`              | `#ecd0e8`   |
| `--ak-viz-flow-link-mine`               | `*-ak-viz-flow-link-mine`               | `var(--ak-amber-150)`             | `#f8da8e`   |
| `--ak-viz-flow-link-fight`              | `*-ak-viz-flow-link-fight`              | `var(--ak-plum-150)`              | `#e0d4e2`   |
| `--ak-viz-flow-link-death`              | `*-ak-viz-flow-link-death`              | `var(--ak-plum-200)`              | `#dcb3cd`   |
| `--ak-viz-flow-link-exit`               | `*-ak-viz-flow-link-exit`               | `var(--ak-ash-300)`               | `#d2cdc7`   |
| `--ak-viz-flow-rise-enter`              | `*-ak-viz-flow-rise-enter`              | `var(--ak-jade-300)`              | `#58bcb8`   |
| `--ak-viz-flow-rise-direct`             | `*-ak-viz-flow-rise-direct`             | `var(--ak-plum-250)`              | `#d9a9d4`   |
| `--ak-viz-flow-rise-mine`               | `*-ak-viz-flow-rise-mine`               | `var(--ak-amber-250)`             | `#efc255`   |
| `--ak-viz-flow-rise-fight`              | `*-ak-viz-flow-rise-fight`              | `var(--ak-plum-300)`              | `#bda9bd`   |
| `--ak-viz-flow-rise-death`              | `*-ak-viz-flow-rise-death`              | `var(--ak-plum-325)`              | `#c98bb3`   |
| `--ak-viz-flow-rise-exit`               | `*-ak-viz-flow-rise-exit`               | `var(--ak-ash-400)`               | `#bcb6af`   |
| `--ak-viz-flow-rise`                    | `*-ak-viz-flow-rise`                    | `var(--ak-viz-change-increase-1)` | `#fdc9c1`   |
| `--ak-viz-flow-fall`                    | `*-ak-viz-flow-fall`                    | `var(--ak-viz-change-decrease-1)` | `#9dc7fe`   |
| `--ak-viz-flow-a-node`                  | `*-ak-viz-flow-a-node`                  | `var(--ak-viz-period-current)`    | `#03797a`   |
| `--ak-viz-flow-a-link-start`            | `*-ak-viz-flow-a-link-start`            | `var(--ak-jade-25)`               | `#dcf3f1`   |
| `--ak-viz-flow-a-link-end`              | `*-ak-viz-flow-a-link-end`              | `var(--ak-jade-300)`              | `#58bcb8`   |
| `--ak-viz-sankey-legacy-gather`         | `*-ak-viz-sankey-legacy-gather`         | —                                 | `#91c867`   |
| `--ak-viz-sankey-legacy-combat`         | `*-ak-viz-sankey-legacy-combat`         | —                                 | `#de866b`   |
| `--ak-viz-sankey-legacy-muted`          | `*-ak-viz-sankey-legacy-muted`          | —                                 | `#becad5`   |
| `--ak-viz-sankey-legacy-unresolved`     | `*-ak-viz-sankey-legacy-unresolved`     | —                                 | `#475c77`   |
| `--ak-viz-sankey-legacy-death`          | `*-ak-viz-sankey-legacy-death`          | —                                 | `#be4028`   |
| `--ak-viz-sankey-legacy-baseline`       | `*-ak-viz-sankey-legacy-baseline`       | —                                 | `#a1b1bd`   |
| `--ak-viz-sankey-legacy-text-primary`   | `*-ak-viz-sankey-legacy-text-primary`   | —                                 | `#192d3a`   |
| `--ak-viz-sankey-legacy-text-secondary` | `*-ak-viz-sankey-legacy-text-secondary` | —                                 | `#4c6271`   |
| `--ak-viz-sankey-legacy-text-tertiary`  | `*-ak-viz-sankey-legacy-text-tertiary`  | —                                 | `#6a808f`   |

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
| `shadow.elevation.1`                                                | `shadow-ak-elevation-1`                                          | `0 4px 16px 0 #132f2f1f` (Popover)                        |
| `shadow.elevation.2`                                                | `shadow-ak-elevation-2`                                          | `0 2px 6px 0 #132f2f14, 0 16px 40px 0 #132f2f2e` (Dialog) |
| `shadow.focus.ring`                                                 | `shadow-ak-focus-ring`                                           | `0 0 0 2px #ffffff, 0 0 0 4px #148e8d` (Focus)            |
