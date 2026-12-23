# GitHub Pages 배포

[공개 저장소](https://github.com/hsjni0110/hsjni0110.github.io)의 Settings → Pages에서 GitHub Actions를 배포 소스로 사용합니다. 사이트는 [도메인 루트](https://hsjni0110.github.io/)에 게시됩니다.

1. 공개 저장소의 최신 main을 기준으로 변경합니다. 개인 작업 폴더의 별도 Git 이력이나 내부 문서, 임시 파일을 업로드하지 않습니다.
2. README의 로컬 검사를 실행하고 공개할 화면, 연락처와 이력서를 검토합니다.
3. main에 푸시하면 `.github/workflows/deploy.yml`이 `npm run check`를 실행합니다. `scripts/prepare.mjs`가 지정한 공개 파일을 dist에 복사하며, 검사에 통과한 dist만 Pages에 게시됩니다.
4. [Actions](https://github.com/hsjni0110/hsjni0110.github.io/actions)에서 완료를 확인하고 홈페이지, 상세 주소, PDF, 모바일 탐색, 테마, 프로젝트 링크와 문의 폼을 확인합니다.
