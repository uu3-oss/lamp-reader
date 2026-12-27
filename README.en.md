# LampReader

[中文](README.md)

A local epub novel reader for Windows x64 and Android TV / Google TV.

- Pinned folders (long-press to reorder), recently read, 中文 / English
- Paged reading, one or two pages, 5 themes, 3 line spacings, footnote popups, image gallery
- Windows: full-text search, fonts, margins, word count
- TV: OK opens the menu; long-press OK selects footnotes on the page; long-press a menu item to reorder

## Custom fonts on TV

Put `.ttf`, `.otf`, `.woff` or `.woff2` files in a `fonts` folder at the top level of internal or USB storage.

## Build

Windows: `cd windows && npx @electron/packager@18.4.4 . LampReader --platform=win32 --arch=x64 --electron-version=38.2.0`

Android TV (Ubuntu): `python3 android/build.py`

## Credits

UI and paging adapted from [malguem](https://github.com/mmooyyii/malguem) (MIT, Copyright (c) 2025 Mo Yi).
