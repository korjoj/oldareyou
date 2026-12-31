# 몇 살이야

등록한 사람의 한국나이와 만나이를 보여주는 앱.

## 설치

- **안드로이드**: [oldareyou.apk](https://github.com/korjoj/oldareyou/releases/download/android/oldareyou.apk)를 받아 설치합니다.
- **iPhone**: Safari에서 <https://korjoj.github.io/oldareyou/>를 열고 공유 버튼 → **홈 화면에 추가**를 누릅니다.

등록한 정보는 기기 안에만 저장됩니다.

## 개발

- `npm start`: 개발 서버
- `npm test`, `npm run typecheck`: 검사
- `npm run build:web`: iPhone용 웹앱을 `dist`에 생성 (`gh-pages` 브랜치로 배포)
- `main`에 푸시하면 GitHub Actions가 APK를 다시 만듭니다.
