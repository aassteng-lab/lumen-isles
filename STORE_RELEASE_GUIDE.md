# 《光嶼微瀾 · Lumen Isles》雙商店（App Store & Google Play）上架指南

本專案已整合 **Capacitor 6 原生雙平台架構**與 **GitHub Actions 雲端自動打包流程**，無需在本機安裝 Android Studio 或 macOS Xcode，即可透過 GitHub 雲端打包出：
- **Android 測試用 APK**（`Build Android App` → `lumen-isles-android-debug-apk`）
- **Google Play 正式上架 AAB**（設定 Keystore Secrets 後自動產出 `lumen-isles-google-play-aab`）
- **Apple App Store 正式上架 IPA**（設定 Apple 憑證 Secrets 後由雲端 `macos-15` 自動產出 `lumen-isles-app-store-ipa`）
- **雙語隱私權政策頁**（`privacy-policy.html`，透過 `Deploy Privacy Policy` 部署至 GitHub Pages）

## 本機若已安裝 Node.js 20+ 的快速指令
```bash
npm install
npm run cap:init:android   # 建立 Android 原生專案
npm run cap:init:ios       # 建立 iOS 原生專案（需 macOS 才能執行 Xcode）
npm run assets:generate    # 由 resources/icon.png 與 splash.png 自動生成全尺寸圖示
npm run cap:sync           # 同步最新遊戲檔案至原生專案
```

## GitHub Actions 必要 Secrets 一覽
### Google Play 正式簽章（可選，未填仍會產出測試用 Debug APK）
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

### Apple App Store 正式簽章（可選，未填仍會執行 macOS 雲端模擬器編譯檢查）
- `IOS_P12_BASE64`
- `IOS_P12_PASSWORD`
- `IOS_PROVISION_PROFILE_BASE64`
- `APPLE_TEAM_ID`

詳細申請費用、商店繁中／英文文案包與審核問卷速填對照，請查閱工作區簡報文件 `app_store_publish_guide.md`。
