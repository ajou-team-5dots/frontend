---
name: create-pr
description: 이 저장소(ajou-team-5dots/frontend) 규칙에 맞게 PR을 작성한다. 리뷰는 Claude가 PR 코멘트로 단다. PR 생성, 작업 마무리 요청에 사용.
---

`docs/ISSUE_PR_GUIDE.md`를 먼저 읽고 그대로 따른다.

1. 연결할 이슈 번호를 확인한다 (브랜치 이름 또는 사용자에게 질문). 이슈에 담당자가 없으면 먼저 지정한다
2. `pnpm check`와 `pnpm build`를 실행한다. 실패하면 PR을 만들지 말고 보고한다
3. `.github/PULL_REQUEST_TEMPLATE.md`를 복사해 채운다. 체크리스트는 실제로 통과한 항목만 `[x]`
4. 제목은 커밋 메시지 형식 (`feat(scope): 제목`)
5. 리뷰어는 지정하지 않는다. 리뷰는 Claude가 PR 코멘트로 단다
6. 제목과 본문을 사용자에게 보여 주고 확인받는다
7. `git push -u origin <브랜치>` 후 `gh pr create --base dev --title ... --body-file ... --assignee @me --label <라벨>`. hotfix만 `--base main`
8. PR URL과 CI(`check`) 결과를 보고한다

릴리스(`dev` → `main`)를 요청받으면 `docs/ISSUE_PR_GUIDE.md` 4장 순서를 따른다. 병합은 merge commit
