# 書燈 LampReader

[English](README.en.md)

本機 epub 小說閱讀器，支援 Windows x64 與 Android TV / Google TV。

- 資料夾捷徑（長壓排序）、清空最近閱讀
- 中文 / English、註解彈窗、插圖總覽、行距三段
- Windows：字體選擇、邊距調整、字數統計
- 分頁閱讀、單/雙頁、5 種主題、字體 70%–415%
- Windows：Ctrl+F 全書搜尋、點左右三分之一翻頁
- TV：OK 鍵開選單，顯示本章頁數、全書百分比與時間

## TV 自訂字型

在內部儲存或 USB 最外層建立 `fonts` 資料夾，放入 `.ttf`、`.otf`、`.woff`、`.woff2`。

## 建置

Windows：
    cd windows
    npx @electron/packager@18.4.4 . LampReader --platform=win32 --arch=x64 --electron-version=38.2.0

Android TV（Ubuntu）：`python3 android/build.py`

## 致謝

介面與分頁做法參考並改寫自 [malguem](https://github.com/mmooyyii/malguem)（MIT，Copyright (c) 2025 Mo Yi）。
