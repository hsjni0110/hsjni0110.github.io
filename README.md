# 한석진 포트폴리오

[GitHub Pages에서 보기](https://hsjni0110.github.io/)

백엔드 개발자 한석진의 실무 경험, 기술, 프로젝트 사례와 기술 글을 소개합니다. 메인과 상세 페이지 4개, 404 페이지 모두 HTML, CSS, JavaScript로 작성했습니다. 사이트를 열 때 패키지 설치나 빌드가 필요하지 않습니다.

![데스크톱에서 본 포트폴리오](docs/screenshots/home-1440.png)

[태블릿 화면](docs/screenshots/home-768.png) · [모바일 화면](docs/screenshots/home-390.png)

## 로컬 실행

VS Code에서 저장소 최상위 폴더를 열고 권장 확장 Live Server를 설치합니다. 루트의 `index.html`을 우클릭해 **Open with Live Server**를 선택하면 [로컬 사이트](http://127.0.0.1:5500/)가 열립니다. 파일을 저장하면 브라우저가 갱신됩니다. 사이트 루트 기준으로 자산을 참조하므로 HTTP 서버로 열어 주세요.

## 구조와 동작

- `index.html`은 주요 메뉴를 nav에, 주제별 내용을 section에, 독립적으로 읽을 수 있는 경험과 사례를 article에 담습니다. `projects/*/index.html`에 상세 본문이 있어 JavaScript 없이도 읽을 수 있습니다.
- `css/style.css`는 한 줄에 정렬하는 메뉴에 Flexbox를, 화면 너비에 맞춰 열 수가 바뀌는 저장소 카드에 Grid를 씁니다. 주요 분기점은 768px과 1024px입니다. 이미지와 화면 자료는 `images/`, Pretendard는 `fonts/`에 있습니다.
- `js/main.js`에서 querySelector로 찾은 버튼에 addEventListener로 클릭을 연결합니다. 테마가 바뀌면 html의 data-theme와 버튼의 aria-pressed를 갱신하고 localStorage의 theme 키에 저장합니다.
- 60px부터 헤더 배경이 바뀌고 300px부터 맨 위로 가는 버튼이 나타납니다. Intersection Observer는 요소가 20% 보이면 한 번만 애니메이션을 실행합니다. 동작 줄이기 설정을 존중하며 `js/character.js`에서 캐릭터 재생과 정지를 관리합니다.
- `js/home.js`는 GitHub 프로젝트 영역이 화면에서 400px 이내로 들어오면 fetch와 async/await로 [공개 저장소](https://api.github.com/users/hsjni0110/repos?sort=updated&per_page=30)를 조회합니다. 최근 갱신된 30개에서 포크와 포트폴리오에서 제외한 프로젝트를 걸러냅니다. 언어 버튼을 누르면 추가 요청 없이 `Array.prototype.filter()`로 해당 언어의 저장소를 추리고 최근 6개까지 표시합니다. 언어가 지정되지 않은 저장소는 기타로 분류하며 전체 버튼으로 초기 목록을 복원합니다. map으로 각 저장소의 이름, 설명, 언어를 구조분해해 카드로 바꿉니다. 요청 중, 결과 없음, 실패 및 재시도 화면을 구분합니다. 요청은 10초 후에 중단하며, 실패해도 기존 프로젝트 사례와 전체 저장소 링크를 사용할 수 있습니다.
- 문의 폼은 input과 submit 시 필수값과 이메일 형식을 확인합니다. 오류는 해당 필드 아래에 표시합니다. 검증에 성공하면 완료 메시지만 표시합니다. 폼은 이메일을 발송하거나 입력 내용을 서버에 전송하지 않습니다.

## 검사와 배포

Node.js 24, Python 3, Chrome이 설치된 환경에서 아래 명령으로 선택적 개발 도구를 설치하고 검사합니다. Playwright는 테스트에만 사용합니다.

```sh
npm ci
npm run verify
```

`npm run check`는 공개 파일만 dist에 복사하고 자바스크립트 문법, 링크, 이미지, 폰트와 승인된 이력서의 동일성을 확인합니다. 이력서를 갱신할 때는 `resume.pdf`와 `output/pdf/han-seokjin-resume.pdf`를 같은 파일로 교체합니다. 이전 생성 스크립트는 사용하지 않습니다.

main에 푸시하면 GitHub Actions가 검사 후 정적 파일을 배포합니다. [배포 안내](docs/deployment.md)
