# YouTube Auto Dark

Makes YouTube's own "Use device theme" setting live. When your system flips between light and dark, open
`www.youtube.com` tabs re-theme in place, with no reload. If you picked Dark or Light in YouTube's appearance menu, the
extension leaves the page alone. There is no popup and there are no settings.

![YouTube home page, light on the left half and dark on the right](assets/screenshots/light-dark.png)

![Chrome Web Store](https://img.shields.io/badge/dynamic/regex?url=https%3A%2F%2Fchromewebstore.google.com%2Fdetail%2Faliblljfghfdbkhcadhkiicobahenkhi&search=%28%5B0-9%5D%5B0-9%2C%5D%2A%29%20users&replace=%241&labelColor=f1f3f4&color=white&label=Chrome%20Web%20Store%20users&style=flat-square&logo=googlechrome&logoColor=4285F4)\
![Mozilla Add-on](https://img.shields.io/amo/users/youtube-auto-dark@avi12.com?labelColor=f1f3f4&color=white&label=Firefox%20Add-ons%20users%E2%A0%80%E3%85%A4&style=flat-square&logo=firefoxbrowser)\
![Opera Add-ons](https://img.shields.io/badge/dynamic/regex?url=https%3A%2F%2Faddons.opera.com%2Fextensions%2Fdetails%2Fapp_id%2Fnlmmiciphachkfpddahncdlpkoldbcak%2F&search=Downloads%3C%2Fdt%3E%3Cdd%3E%28%5B0-9%2C%5D%2B%29%3C%2Fdd%3E&replace=%241&labelColor=f1f3f4&color=white&label=Opera%20Add-ons%20users%E2%A0%80%E2%A0%80%E2%A0%80&style=flat-square&logo=opera&logoColor=FF1B2D)

## How it works

YouTube only records a device-theme change for the next page load. This extension runs in the page's own context and
re-themes the open page the way YouTube would if it didn't reload: its theme attributes, the values its components
cached from them, its own theme action, live chat, palettes, and the text and panel content the server colored for the
old theme. The step-by-step reverse-engineering notes are in [CLAUDE.md](CLAUDE.md).

## Development

Requires [Bun](https://bun.com) 1.4.5 and, for the dev server, [Rust](https://rustup.rs).

```sh
bun install
bun run dev           # Chrome, hot swapping each rebuild into the open YouTube tabs
bun run dev:opera     # the same in Opera
bun run dev:firefox   # the same in Firefox
bun run build         # production build in build/ (build:firefox, build:opera for the others)
bun run zip           # store package and source archive (zip:firefox, zip:opera for the others)
```

Before sending a change, `bun run lint`, `bun run compile`, `bun run test` and `bunx fallow dead-code --root .` must all
report no findings.

The dev server is [ext-dev-server](https://github.com/avi12/ext-dev-server), pinned in `package.json` and configured
in `devserver.toml`; the first `bun run dev` compiles it. It runs the extension in a muted copy of your browser
profile under `user-profiles/`, so sign in to YouTube there once if you need a signed-in session.

## License

Copyright (C) 2026 Avi

This program is free software: you can redistribute it and/or modify it under the terms of the GNU General Public
License as published by the Free Software Foundation, version 3.

This program is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY; without even the implied
warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the [LICENSE](LICENSE) file for the full text.

The dev server crates are adapted from the same author's youtube-downloader (originally under Apache License 2.0).

The icon's contrast glyph is from [Material Symbols](https://fonts.google.com/icons) (Apache License 2.0).
