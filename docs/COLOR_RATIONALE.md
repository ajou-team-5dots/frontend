# 색상 기준 (Figma 디자인 시스템)

이 프로젝트의 모든 색은 Figma 파일 `Akkadia-Dashboard-v3-new`의 `AK · 02 Color`와 `AK · 03 Data Viz` 값을 그대로 사용한다. 가독성이나 임의 판단으로 코드에서 색을 바꾸지 않으며, 색을 바꿔야 할 때는 Figma를 먼저 수정한 뒤 `design-tokens/tokens.json`에 반영한다.

`pnpm tokens:doc`가 아래 표의 `--ak-*` 토큰 이름과 hex 값이 `design-tokens/tokens.json`과 일치하는지 자동 검사한다.

## 1. 의미 색 (`AK · 02 Color`)

| 토큰 | hex | 쓰임 |
| --- | --- | --- |
| `--ak-bg-canvas` | `#fbfbfb` | 페이지 바탕 (Figma 값 그대로) |
| `--ak-bg-surface` | `#ffffff` | 카드·팝오버·사이드바 바탕 (Figma 값 그대로) |
| `--ak-bg-surface-subtle` | `#f0f4f9` | 보조 표면 바탕 (Figma 값 그대로) |
| `--ak-bg-surface-muted` | `#e8eff5` | 비강조 표면·스켈레톤·트랙 바탕 (Figma 값 그대로) |
| `--ak-bg-selected` | `#e7effc` | 선택 상태 바탕 (Figma 값 그대로) |
| `--ak-bg-inverse` | `#192d3a` | 반전 바탕 (Figma 값 그대로) |
| `--ak-bg-skeleton` | `#ffffff` | 불러오는 중 스켈레톤의 흰 박스 (Figma 값 그대로) |
| `--ak-bg-skeleton-shape` | `#f3f3f3` | 스켈레톤 박스 안 차트·글자 실루엣, 무채색 회색 (Figma 값 그대로) |
| `--ak-text-primary` | `#192d3a` | 기본 글자 (Figma 값 그대로) |
| `--ak-text-secondary` | `#4c6271` | 보조 글자·부제 (Figma 값 그대로) |
| `--ak-text-tertiary` | `#6a808f` | 약한 보조 글자 (Figma 값 그대로, 대비 hold) |
| `--ak-text-disabled` | `#8598a6` | 비활성 글자 (Figma 값 그대로, 대비 hold) |
| `--ak-text-on-action` | `#ffffff` | Primary 액션 위 글자 (Figma 값 그대로) |
| `--ak-text-action` | `#2457a6` | 액션·링크 글자 (Figma 값 그대로) |
| `--ak-text-brand` | `#d3b881` | 브랜드 텍스트 (Figma 값 그대로, 대비 hold) |
| `--ak-text-danger` | `#a33729` | 위험·오류 글자 (Figma 값 그대로) |
| `--ak-text-success` | `#24715b` | 긍정·성공 글자 (Figma 값 그대로) |
| `--ak-icon-primary` | `#192d3a` | 기본 아이콘 (Figma 값 그대로) |
| `--ak-icon-secondary` | `#4c6271` | 보조 아이콘 (Figma 값 그대로) |
| `--ak-icon-action` | `#2457a6` | 액션 아이콘 (Figma 값 그대로) |
| `--ak-icon-on-action` | `#ffffff` | Primary 액션 위 아이콘 (Figma 값 그대로) |
| `--ak-icon-disabled` | `#a1b1bd` | 비활성 아이콘 (Figma 값 그대로, 대비 hold) |
| `--ak-border-subtle` | `#dce4ed` | 카드·구분선 테두리 (Figma 값 그대로) |
| `--ak-border-control` | `#6a808f` | 입력·컨트롤 테두리 (Figma 값 그대로) |
| `--ak-border-strong` | `#4c6271` | 강조 테두리 (Figma 값 그대로) |
| `--ak-border-selected` | `#2457a6` | 선택 상태 테두리 (Figma 값 그대로) |
| `--ak-border-focus` | `#2c6baf` | 포커스 테두리·링 (Figma 값 그대로) |
| `--ak-action-primary` | `#2457a6` | Primary 버튼 바탕 (Figma 값 그대로) |
| `--ak-action-primary-hover` | `#1c478a` | Primary 버튼 hover 바탕 (Figma 값 그대로) |
| `--ak-action-primary-pressed` | `#16376c` | Primary 버튼 pressed 바탕 (Figma 값 그대로) |
| `--ak-action-secondary-hover` | `#f0f4f9` | Secondary·Ghost hover 바탕 (Figma 값 그대로) |
| `--ak-action-secondary-pressed` | `#e8eff5` | Secondary·Ghost pressed 바탕 (Figma 값 그대로) |
| `--ak-action-disabled` | `#dce4ed` | 비활성 액션 바탕 (Figma 값 그대로) |
| `--ak-status-positive` | `#24715b` | 긍정 상태 (Figma 값 그대로) |
| `--ak-status-negative` | `#a33729` | 부정·오류 상태 (Figma 값 그대로) |
| `--ak-status-warning` | `#956008` | 경고 상태 (Figma 값 그대로) |
| `--ak-status-info` | `#2457a6` | 정보 상태 (Figma 값 그대로) |
| `--ak-overlay-scrim` | `#192d3a52` | 모달 배경 딤 (Figma 값 그대로) |

## 2. 데이터 시각화 색 (`AK · 03 Data Viz`)

| 토큰 | hex | 쓰임 |
| --- | --- | --- |
| `--ak-viz-dungeon-forest` | `#35852e` | 던전 범주: 숲 (Figma 값 그대로) |
| `--ak-viz-dungeon-rock` | `#363b47` | 던전 범주: 바위산 (Figma 값 그대로) |
| `--ak-viz-dungeon-mine` | `#00849b` | 던전 범주: 광산 (Figma 값 그대로) |
| `--ak-viz-dungeon-nether` | `#be4028` | 던전 범주: 네더 (Figma 값 그대로) |
| `--ak-viz-activity-gather` | `#91c867` | 활동 범주: 수집 위주 (Figma 값 그대로, 대비 hold) |
| `--ak-viz-activity-mixed` | `#f7dc78` | 활동 범주: 섞임 (Figma 값 그대로, 대비 hold) |
| `--ak-viz-activity-combat` | `#de866b` | 활동 범주: 전투 위주 (Figma 값 그대로, 대비 hold) |
| `--ak-viz-role-normal` | `#2c6baf` | 몬스터 역할: 일반 (Figma 값 그대로) |
| `--ak-viz-role-mid` | `#956008` | 몬스터 역할: 중간 보스 (Figma 값 그대로) |
| `--ak-viz-role-boss` | `#87304e` | 몬스터 역할: 보스 (Figma 값 그대로) |
| `--ak-viz-outcome-kill` | `#00849b` | 결과 범주: 처치 (Figma 값 그대로) |
| `--ak-viz-outcome-death` | `#be4028` | 결과 범주: 사망 (Figma 값 그대로) |
| `--ak-viz-outcome-unresolved` | `#475c77` | 결과 범주: 미처치 (Figma 값 그대로) |
| `--ak-viz-seq-blue-1` | `#cedff5` | 순차 파랑 1단계 (Figma 값 그대로) |
| `--ak-viz-seq-blue-2` | `#a9c6eb` | 순차 파랑 2단계 (Figma 값 그대로) |
| `--ak-viz-seq-blue-3` | `#7da3d7` | 순차 파랑 3단계 (Figma 값 그대로) |
| `--ak-viz-seq-blue-4` | `#5382be` | 순차 파랑 4단계 (Figma 값 그대로) |
| `--ak-viz-seq-blue-5` | `#2f609a` | 순차 파랑 5단계 (Figma 값 그대로) |
| `--ak-viz-seq-blue-6` | `#234679` | 순차 파랑 6단계 (Figma 값 그대로) |
| `--ak-viz-seq-gold-1` | `#fae4ad` | 순차 금색 1단계 (Figma 값 그대로) |
| `--ak-viz-seq-gold-2` | `#f3c861` | 순차 금색 2단계 (Figma 값 그대로) |
| `--ak-viz-seq-gold-3` | `#dc9a22` | 순차 금색 3단계 (Figma 값 그대로) |
| `--ak-viz-seq-gold-4` | `#a76415` | 순차 금색 4단계 (Figma 값 그대로) |
| `--ak-viz-diverging-increase-fill` | `#ffddd5` | 발산: 증가(↑ 커짐) 배지 바탕 (Figma 값 그대로) |
| `--ak-viz-diverging-increase-ink` | `#a33729` | 발산: 증가(↑ 커짐) 글자·화살표 (Figma 값 그대로) |
| `--ak-viz-diverging-decrease-fill` | `#cef0f3` | 발산: 감소(↓ 작아짐) 배지 바탕 (Figma 값 그대로) |
| `--ak-viz-diverging-decrease-ink` | `#086574` | 발산: 감소(↓ 작아짐) 글자·화살표 (Figma 값 그대로) |
| `--ak-viz-diverging-neutral-ink` | `#4c6271` | 발산: 변화 없음 글자 (Figma 값 그대로) |
| `--ak-viz-emphasis-value` | `#2c6baf` | 강조: 현재 값 (Figma 값 그대로) |
| `--ak-viz-emphasis-reference` | `#475c77` | 강조: 기준선·평균 (Figma 값 그대로) |
| `--ak-viz-emphasis-band` | `#dceafe` | 강조: 범위 띠 (Figma 값 그대로) |
| `--ak-viz-emphasis-muted` | `#becad5` | 비강조 요소 (Figma 값 그대로) |
| `--ak-viz-annotation-patch` | `#6a808f` | 패치 날짜 주석 선 (Figma 값 그대로) |
| `--ak-viz-axis-grid` | `#dce4ed` | 차트 눈금선 (Figma 값 그대로) |
| `--ak-viz-axis-baseline` | `#a1b1bd` | 차트 기준축 (Figma 값 그대로) |
| `--ak-viz-axis-label` | `#4c6271` | 차트 축 라벨 (Figma 값 그대로) |
| `--ak-viz-track` | `#e8eff5` | 막대 트랙 바탕 (Figma 값 그대로) |
| `--ak-viz-low-sample` | `#becad5` | 표본 부족(30회 미만) 표시 (Figma 값 그대로) |
