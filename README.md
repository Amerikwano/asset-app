# 내 자산

통장·적금·연금·주식과 대출을 한 화면에서 보는 개인 자산 관리 앱이에요. 안드로이드, iOS, 웹에서 모두 돌아가요.

- 자산 구성 도넛 차트 (대분류 / 세부)
- 매달 넣는 적금·연금은 **한 번 설정하면 매달 그날 자동으로 잔액에 반영** (못 넣은 달은 건너뛰기)
- 대출도 매달 상환일에 자동으로 남은 금액이 줄어듦
- 분류에 맞는 은행·증권사를 골라서 입력
- 데이터는 기기 안에만 저장 (휴대폰: SQLite, 웹: 브라우저 저장소). 서버로 보내지 않아요.
- 이자는 아직 계산하지 않아요.

## 바로 써 보기 (웹)

`main` 브랜치에 올리면 GitHub Actions가 자동으로 GitHub Pages에 배포해요.
주소: `https://<GitHub 아이디>.github.io/asset-app/`

처음 한 번은 저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 바꿔 주세요.

## 휴대폰에서 실행 (안드로이드·iOS)

1. 컴퓨터에 Node.js 22 이상을 설치해요.
2. 저장소를 받고 실행해요.
   ```bash
   git clone https://github.com/<GitHub 아이디>/asset-app.git
   cd asset-app
   npm install
   npx expo start
   ```
3. 휴대폰에 **Expo Go** 앱(Play 스토어 / App Store)을 설치하고, 터미널에 나온 QR 코드를 찍으면 앱이 열려요. 컴퓨터와 휴대폰이 같은 와이파이에 있어야 해요.

### 설치 파일 만들기 (선택)

Expo Go 없이 휴대폰에 앱으로 설치하려면 EAS Build를 써요. Expo 계정이 필요해요.

```bash
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview   # 안드로이드 APK
npx eas-cli@latest build --platform ios                          # iOS (Apple 개발자 계정 필요)
```

## 개발

```bash
npm test            # 납입·상환 계산 테스트
npx tsc --noEmit    # 타입 검사
npx expo start      # 개발 서버
```

| 위치 | 내용 |
|---|---|
| `src/app/(tabs)/index.tsx` | 자산 화면 |
| `src/components/` | 차트, 목록, 입력 팝업, 기관·분류 선택 |
| `src/logic/schedule.ts` | 매달 납입·상환 자동 계산 |
| `src/data/` | 분류, 금융기관 목록 |
| `src/storage.ts` / `storage.web.ts` | 기기 저장 |
