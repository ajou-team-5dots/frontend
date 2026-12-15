# 색상 기준 (Figma 디자인 시스템)

이 프로젝트의 모든 색은 Figma 파일 `Akkadia-Dashboard-v3-new`의 `AK · 02 Color`와 `AK · 03 Data Viz` 값을 그대로 사용한다. 가독성이나 임의 판단으로 코드에서 색을 바꾸지 않으며, 색을 바꿔야 할 때는 Figma를 먼저 수정한 뒤 `design-tokens/tokens.json`에 반영한다.

`pnpm tokens:doc`가 아래 표의 `--ak-*` 토큰 이름과 hex 값이 `design-tokens/tokens.json`과 일치하는지 자동 검사한다.

## 1. 의미 색 (`AK · 02 Color`)

| 토큰 | hex | 쓰임 |
| --- | --- | --- |
| `--ak-bg-canvas` | `#fbfbfb` | 페이지 바탕 (Figma 값 그대로) |
| `--ak-bg-surface` | `#ffffff` | 카드·팝오버·사이드바 바탕 (Figma 값 그대로) |
| `--ak-bg-surface-subtle` | `#eef5f5` | 보조 표면 바탕 (Figma 값 그대로) |
| `--ak-bg-surface-muted` | `#e6f0f0` | 비강조 표면·트랙 바탕 (Figma 값 그대로) |
| `--ak-bg-selected` | `#e0f3f2` | 선택 상태 바탕 (Figma 값 그대로) |
| `--ak-bg-inverse` | `#132f2f` | 반전 바탕 (Figma 값 그대로) |
| `--ak-bg-skeleton` | `#ffffff` | 불러오는 중 스켈레톤의 흰 박스 (Figma 값 그대로) |
| `--ak-bg-skeleton-shape` | `#f3f3f3` | 스켈레톤 박스 안 차트·글자 실루엣, 무채색 회색 (Figma 값 그대로) |
| `--ak-text-primary` | `#132f2f` | 기본 글자 (Figma 값 그대로) |
| `--ak-text-secondary` | `#456565` | 보조 글자·부제 (Figma 값 그대로) |
| `--ak-text-tertiary` | `#638383` | 약한 보조 글자 (Figma 값 그대로, 대비 hold) |
| `--ak-text-disabled` | `#7f9b9a` | 비활성 글자 (Figma 값 그대로, 대비 hold) |
| `--ak-text-on-action` | `#ffffff` | Primary 액션 위 글자 (Figma 값 그대로) |
| `--ak-text-action` | `#00686a` | 액션·링크 글자 (Figma 값 그대로) |
| `--ak-text-brand` | `#d3b881` | 브랜드 텍스트 (Figma 값 그대로, 대비 hold) |
| `--ak-text-danger` | `#a33729` | 위험·오류 글자 (Figma 값 그대로) |
| `--ak-text-success` | `#24715b` | 긍정·성공 글자 (Figma 값 그대로) |
| `--ak-text-low-sample` | `#9db3b3` | 표본 부족 줄의 글자(몬스터별 점검 표) (Figma 값 그대로, 대비 hold) |
| `--ak-icon-primary` | `#132f2f` | 기본 아이콘 (Figma 값 그대로) |
| `--ak-icon-secondary` | `#456565` | 보조 아이콘 (Figma 값 그대로) |
| `--ak-icon-action` | `#00686a` | 액션 아이콘 (Figma 값 그대로) |
| `--ak-icon-on-action` | `#ffffff` | Primary 액션 위 아이콘 (Figma 값 그대로) |
| `--ak-icon-disabled` | `#9db3b3` | 비활성 아이콘 (Figma 값 그대로, 대비 hold) |
| `--ak-border-subtle` | `#d8e6e6` | 카드·구분선 테두리 (Figma 값 그대로) |
| `--ak-border-control` | `#638383` | 입력·컨트롤 테두리 (Figma 값 그대로) |
| `--ak-border-strong` | `#456565` | 강조 테두리 (Figma 값 그대로) |
| `--ak-border-selected` | `#00686a` | 선택 상태 테두리 (Figma 값 그대로) |
| `--ak-border-focus` | `#148e8d` | 포커스 테두리·링 (Figma 값 그대로) |
| `--ak-action-primary` | `#03797a` | Primary 버튼 바탕 (Figma 값 그대로) |
| `--ak-action-primary-hover` | `#00686a` | Primary 버튼 hover 바탕 (Figma 값 그대로) |
| `--ak-action-primary-pressed` | `#00524f` | Primary 버튼 pressed 바탕 (Figma 값 그대로) |
| `--ak-action-secondary-hover` | `#eef5f5` | Secondary·Ghost hover 바탕 (Figma 값 그대로) |
| `--ak-action-secondary-pressed` | `#e6f0f0` | Secondary·Ghost pressed 바탕 (Figma 값 그대로) |
| `--ak-action-disabled` | `#d8e6e6` | 비활성 액션 바탕 (Figma 값 그대로) |
| `--ak-status-positive` | `#24715b` | 긍정 상태 (Figma 값 그대로) |
| `--ak-status-negative` | `#a33729` | 부정·오류 상태 (Figma 값 그대로) |
| `--ak-status-warning` | `#956008` | 경고 상태 (Figma 값 그대로) |
| `--ak-status-info` | `#00686a` | 정보 상태 (Figma 값 그대로) |
| `--ak-overlay-scrim` | `#132f2f52` | 모달 배경 딤 (Figma 값 그대로) |

## 2. 데이터 시각화 색 (`AK · 03 Data Viz`)

| 토큰 | hex | 쓰임 |
| --- | --- | --- |
| `--ak-viz-dungeon-forest` | `#2c640f` | 던전 범주: 숲 (Figma 값 그대로) |
| `--ak-viz-dungeon-rock` | `#6f6c69` | 던전 범주: 바위산 (Figma 값 그대로) |
| `--ak-viz-dungeon-mine` | `#b57a12` | 던전 범주: 광산 (Figma 값 그대로) |
| `--ak-viz-dungeon-nether` | `#8d58b7` | 던전 범주: 네더 (Figma 값 그대로) |
| `--ak-viz-activity-gather` | `#dfad40` | 활동 범주: 수집 위주 (Figma 값 그대로, 대비 hold) |
| `--ak-viz-activity-mixed` | `#eeddb9` | 활동 범주: 섞임 (Figma 값 그대로, 대비 hold) |
| `--ak-viz-activity-combat` | `#4c3148` | 활동 범주: 전투 위주 (Figma 값 그대로) |
| `--ak-viz-activity-compare-gather` | `#bda36b` | 활동 범주 · 비교 B 줄: 수집 위주 (Figma 값 그대로, 대비 hold) |
| `--ak-viz-activity-compare-mixed` | `#e6dece` | 활동 범주 · 비교 B 줄: 섞임 (Figma 값 그대로, 대비 hold) |
| `--ak-viz-activity-compare-combat` | `#806a7c` | 활동 범주 · 비교 B 줄: 전투 위주 (Figma 값 그대로) |
| `--ak-viz-role-normal` | `#99948d` | 몬스터 역할: 일반 (Figma 값 그대로) |
| `--ak-viz-role-mid` | `#726e69` | 몬스터 역할: 중간 보스 (Figma 값 그대로) |
| `--ak-viz-role-boss` | `#39363a` | 몬스터 역할: 보스 (Figma 값 그대로) |
| `--ak-viz-outcome-kill` | `#03797a` | 결과 범주: 처치 (Figma 값 그대로) |
| `--ak-viz-outcome-death` | `#7c2767` | 결과 범주: 사망 (Figma 값 그대로) |
| `--ak-viz-outcome-unresolved` | `#99948d` | 결과 범주: 미처치 (Figma 값 그대로) |
| `--ak-viz-period-current` | `#03797a` | 조회 기간 A: 채운 막대·실선·채운 점 (Figma 값 그대로) |
| `--ak-viz-period-compare-fill` | `#ebe7e1` | 비교 기간 B: 막대의 연한 채움 (Figma 값 그대로) |
| `--ak-viz-period-compare-ink` | `#97918b` | 비교 기간 B: 테두리·점선·빈 점 (Figma 값 그대로) |
| `--ak-viz-period-compare-text` | `#6d6964` | 비교 기간 B: 값 글자 (Figma 값 그대로) |
| `--ak-viz-seq-teal-1` | `#bce6e2` | 순차 청록 1단계(조회 A의 순서 구간·건수) (Figma 값 그대로) |
| `--ak-viz-seq-teal-2` | `#8ad2cd` | 순차 청록 2단계(조회 A의 순서 구간·건수) (Figma 값 그대로) |
| `--ak-viz-seq-teal-3` | `#58bcb8` | 순차 청록 3단계(조회 A의 순서 구간·건수) (Figma 값 그대로) |
| `--ak-viz-seq-teal-4` | `#26a3a0` | 순차 청록 4단계(조회 A의 순서 구간·건수) (Figma 값 그대로) |
| `--ak-viz-seq-teal-5` | `#03797a` | 순차 청록 5단계(조회 A의 순서 구간·건수) (Figma 값 그대로) |
| `--ak-viz-seq-teal-6` | `#00524f` | 순차 청록 6단계(조회 A의 순서 구간·건수) (Figma 값 그대로) |
| `--ak-viz-seq-gray-1` | `#f5f3ef` | 순차 회색 1단계(비교 B의 순서 구간) (Figma 값 그대로) |
| `--ak-viz-seq-gray-2` | `#e5e1db` | 순차 회색 2단계(비교 B의 순서 구간) (Figma 값 그대로) |
| `--ak-viz-seq-gray-3` | `#d2cdc7` | 순차 회색 3단계(비교 B의 순서 구간) (Figma 값 그대로) |
| `--ak-viz-seq-gray-4` | `#bcb6af` | 순차 회색 4단계(비교 B의 순서 구간) (Figma 값 그대로) |
| `--ak-viz-seq-gray-5` | `#99948d` | 순차 회색 5단계(비교 B의 순서 구간) (Figma 값 그대로) |
| `--ak-viz-seq-gray-6` | `#726e69` | 순차 회색 6단계(비교 B의 순서 구간) (Figma 값 그대로) |
| `--ak-viz-seq-gold-1` | `#f6e5b9` | 순차 금색 1단계 (Figma 값 그대로) |
| `--ak-viz-seq-gold-2` | `#e8c673` | 순차 금색 2단계 (Figma 값 그대로) |
| `--ak-viz-seq-gold-3` | `#be8a2e` | 순차 금색 3단계 (Figma 값 그대로) |
| `--ak-viz-seq-gold-4` | `#946327` | 순차 금색 4단계 (Figma 값 그대로) |
| `--ak-viz-diverging-increase-fill` | `#fdc9c1` | 발산: 증가(↑ 커짐) 배지 바탕 (Figma 값 그대로) |
| `--ak-viz-diverging-increase-ink` | `#af2b25` | 발산: 증가(↑ 커짐) 글자·화살표. 배지는 바탕 없이 표 위(bg/surface 6.57:1) (Figma 값 그대로) |
| `--ak-viz-diverging-decrease-fill` | `#9dc7fe` | 발산: 감소(↓ 작아짐) 배지 바탕, 파랑 (Figma 값 그대로) |
| `--ak-viz-diverging-decrease-ink` | `#2457a6` | 발산: 감소(↓ 작아짐) 글자·화살표, 파랑 (Figma 값 그대로) |
| `--ak-viz-diverging-neutral-ink` | `#456565` | 발산: 변화 없음 글자 (Figma 값 그대로) |
| `--ak-viz-change-increase-1` | `#fdc9c1` | 증감: 조회 − 비교가 늘어난 구간, 작은 차이 (Figma 값 그대로) |
| `--ak-viz-change-increase-2` | `#e97368` | 증감: 조회 − 비교가 늘어난 구간, 중간 차이 (Figma 값 그대로) |
| `--ak-viz-change-increase-3` | `#af2b25` | 증감: 조회 − 비교가 늘어난 구간, 큰 차이 · 증가 숫자 글자 (Figma 값 그대로) |
| `--ak-viz-change-decrease-1` | `#9dc7fe` | 증감: 조회 − 비교가 줄어든 구간, 작은 차이 (Figma 값 그대로) |
| `--ak-viz-change-decrease-2` | `#6e9edb` | 증감: 조회 − 비교가 줄어든 구간, 중간 차이 (Figma 값 그대로) |
| `--ak-viz-change-decrease-3` | `#2457a6` | 증감: 조회 − 비교가 줄어든 구간, 큰 차이 · 감소 숫자 글자 (Figma 값 그대로) |
| `--ak-viz-change-none` | `#f1efec` | 증감 없음 칸·0건 칸 (Figma 값 그대로) |
| `--ak-viz-emphasis-value` | `#03797a` | 강조: 이 몬스터 점(값) (Figma 값 그대로) |
| `--ak-viz-emphasis-reference` | `#39363a` | 강조: 기준선·평균·중앙값 눈금 (Figma 값 그대로) |
| `--ak-viz-emphasis-band` | `#e6d8bc` | 강조: 비교 대상 범위 띠(모래) (Figma 값 그대로) |
| `--ak-viz-emphasis-muted` | `#d2cdc7` | 비강조 요소 (Figma 값 그대로) |
| `--ak-viz-emphasis-selection` | `#03797a14` | 고른 단계·hover한 열의 세로 띠(청록 8%) (Figma 값 그대로) |
| `--ak-viz-attack-usage` | `#3aaaa6` | 공격 종류별 사용 비중 막대 (Figma 값 그대로, 대비 hold) |
| `--ak-viz-attack-damage` | `#7c2767` | 공격 종류별 피해 비중 막대 (Figma 값 그대로) |
| `--ak-viz-annotation-patch` | `#8d8780` | 패치 날짜 주석 선 (Figma 값 그대로) |
| `--ak-viz-axis-grid` | `#d8e6e6` | 차트 눈금선 (Figma 값 그대로) |
| `--ak-viz-axis-baseline` | `#9db3b3` | 차트 기준축 (Figma 값 그대로) |
| `--ak-viz-axis-label` | `#456565` | 차트 축 라벨 (Figma 값 그대로) |
| `--ak-viz-track` | `#f1efec` | 막대 트랙 바탕 (Figma 값 그대로) |
| `--ak-viz-low-sample` | `#d2cdc7` | 표본 부족(30회 미만) 표시 (Figma 값 그대로) |
| `--ak-viz-flow-node-enter` | `#03797a` | 구성 생키 규격 node-enter (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-node-direct` | `#b583b3` | 구성 생키 규격 node-direct (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-node-mine` | `#dfad40` | 구성 생키 규격 node-mine (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-node-fight` | `#4c3148` | 구성 생키 규격 node-fight (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-node-death` | `#7c2767` | 구성 생키 규격 node-death (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-node-exit` | `#99948d` | 구성 생키 규격 node-exit (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-link-enter` | `#8ad2cd` | 구성 생키 규격 link-enter (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-link-direct` | `#ecd0e8` | 구성 생키 규격 link-direct (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-link-mine` | `#f8da8e` | 구성 생키 규격 link-mine (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-link-fight` | `#e0d4e2` | 구성 생키 규격 link-fight (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-link-death` | `#dcb3cd` | 구성 생키 규격 link-death (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-link-exit` | `#d2cdc7` | 구성 생키 규격 link-exit (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-rise-enter` | `#58bcb8` | 구성 생키 규격 rise-enter (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-rise-direct` | `#d9a9d4` | 구성 생키 규격 rise-direct (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-rise-mine` | `#efc255` | 구성 생키 규격 rise-mine (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-rise-fight` | `#bda9bd` | 구성 생키 규격 rise-fight (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-rise-death` | `#c98bb3` | 구성 생키 규격 rise-death (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-rise-exit` | `#bcb6af` | 구성 생키 규격 rise-exit (Figma 예비, 지금 화면에서 안 씀) (Figma 값 그대로) |
| `--ak-viz-flow-rise` | `#fdc9c1` | 생키: B보다 늘어난 몫 바탕 (Figma 값 그대로) |
| `--ak-viz-flow-fall` | `#9dc7fe` | 생키: B보다 줄어든 몫 바탕 (Figma 값 그대로) |
| `--ak-viz-flow-a-node` | `#03797a` | 생키: 조회 A 기둥 (Figma 값 그대로) |
| `--ak-viz-flow-a-link-start` | `#dcf3f1` | 생키: 조회 A 띠 출발 쪽 (Figma 값 그대로) |
| `--ak-viz-flow-a-link-end` | `#58bcb8` | 생키: 조회 A 띠 도착 쪽 (Figma 값 그대로) |
| `--ak-viz-sankey-legacy-gather` | `#91c867` | 생키 임시 예전 색: 채굴 있음 (12-15 이전 값, 생키 디자인 수정 전까지) (Figma 값 그대로, 대비 hold) |
| `--ak-viz-sankey-legacy-combat` | `#de866b` | 생키 임시 예전 색: 다음 전투 (12-15 이전 값, 생키 디자인 수정 전까지) (Figma 값 그대로, 대비 hold) |
| `--ak-viz-sankey-legacy-muted` | `#becad5` | 생키 임시 예전 색: 채굴 없이 교전 (12-15 이전 값, 생키 디자인 수정 전까지) (Figma 값 그대로) |
| `--ak-viz-sankey-legacy-unresolved` | `#475c77` | 생키 임시 예전 색: 퇴장 (12-15 이전 값, 생키 디자인 수정 전까지) (Figma 값 그대로) |
| `--ak-viz-sankey-legacy-death` | `#be4028` | 생키 임시 예전 색: 사망 (12-15 이전 값, 생키 디자인 수정 전까지) (Figma 값 그대로) |
| `--ak-viz-sankey-legacy-baseline` | `#a1b1bd` | 생키 임시 예전 색: 기둥·띠 바탕 (12-15 이전 값, 생키 디자인 수정 전까지) (Figma 값 그대로) |
| `--ak-viz-sankey-legacy-text-primary` | `#192d3a` | 생키 임시 예전 색: 안 글자(기본) (12-15 이전 값, 생키 디자인 수정 전까지) (Figma 값 그대로) |
| `--ak-viz-sankey-legacy-text-secondary` | `#4c6271` | 생키 임시 예전 색: 안 글자(보조) (12-15 이전 값, 생키 디자인 수정 전까지) (Figma 값 그대로) |
| `--ak-viz-sankey-legacy-text-tertiary` | `#6a808f` | 생키 임시 예전 색: 안 글자(0런) (12-15 이전 값, 생키 디자인 수정 전까지) (Figma 값 그대로, 대비 hold) |

