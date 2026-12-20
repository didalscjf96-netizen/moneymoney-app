# 머니머니 iOS 앱

Expo Router + React Native로 만든 머니머니 네이티브 iOS 앱이에요. 데이터는 https://moneymoney-kr.vercel.app 과 해외 거래소 공개 시세를 써요.

- 탭: 홈 · 시세 · 예금·카드 · 내 투자 · 커뮤니티
- iOS 빌드: GitHub Actions → Actions → "iOS TestFlight" → Run workflow (upload 켜면 TestFlight 업로드, 끄면 .ipa 아티팩트)
- 비밀값은 저장소 Secrets에만 있어요. 코드에는 없어요.
