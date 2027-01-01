# Where the Falcons Nest

![Static site](https://img.shields.io/badge/site-static-334155)
![HTML5](https://img.shields.io/badge/HTML5-semantic-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-responsive-1572B6?logo=css3&logoColor=white)
![Vanilla JavaScript](https://img.shields.io/badge/JavaScript-vanilla-F7DF1E?logo=javascript&logoColor=111111)

**Where the Falcons Nest** is a responsive, vertical scrollytelling companion and book-launch site by **A. A. Cadiz**. It introduces the world, characters, and themes of a 729-page epic science-fantasy novel for curious readers ages 9–14 and their families.

The site combines an eight-slide, scroll-snapping presentation with artwork, three video interludes, story copy, book links, media coverage, and contact dialogs.

---

## Reader experience

- **Eight full-screen slides:** CSS scroll snapping presents one `100dvh` frame at a time. Layouts adapt to desktop and phone-sized screens.
- **Story and world introduction:** Slide 2 pairs the Anto`niene aerial artwork with the story overview.
- **Cinema interludes:** Embedded MP4s show Frederick and Muffy in the lab, Muffy and William, and Cameron the Great facing General Blackthorn.
- **Magic and science:** Feature cards introduce Holo-Ikehu energy and Type IV quantum technology.
- **Persistent navigation:** A fixed header provides the book and sample actions; a slide counter tracks the active frame.
- **Developer slide navigator:** Clicking the persistent slide counter reveals a dropdown for jumping directly to any of the eight slides.
- **Media coverage:** Slide 8 opens a native media dialog containing a scrollable list of interview entries. Each entry uses a media logo and opens its destination in a new tab.
- **Responsive interaction:** Wheel input, keyboard navigation, touch swipes, and in-page buttons move through the presentation.
- **Reader support:** Video controls provide replay. The contact action opens a dialog with an email link.

### Slide outline

1. Book introduction
2. The world of Anto`niene
3. Secret intel and singularity math
4. Fellowship
5. The clash of two empires
6. Elemental magic and quantum physics
7. The author
8. Media coverage and contact links

---

## How it works

This is a static site built with semantic HTML, CSS, and browser-native JavaScript APIs. It has no package manager, framework, or build step.

- **Presentation layout:** `.scroll-container` uses `scroll-snap-type: y mandatory`; each `.slide-frame` fills the viewport and snaps into place.
- **Slide tracking:** `IntersectionObserver` updates the active slide counter when a frame is at least 60% visible.
- **Navigation:** JavaScript handles wheel gestures, touch swipes, arrow/Page keys, Home/End, and explicit scroll buttons. Lock timing and swipe threshold are configured in `dependencies.json`.
- **Developer navigation:** The persistent counter is a native `<details>` control whose dynamically generated buttons call the existing slide transition logic.
- **Video lifecycle:** Videos start muted when their slide becomes active, pause and reset when it exits, and pause when the document is hidden. Only one slide video is kept active. Replay controls restart a video; browser autoplay restrictions are handled by keeping initial playback muted.
- **Media modal:** The media dialog renders entries from `copy.media_modal.media` into rounded, scrollable containers with media logos and external links.
- **Content and settings:** `dependencies.json` supplies site metadata, Amazon and contact details, scroll settings, video paths, and editable copy. HTML `data-copy` values provide visible defaults if the JSON cannot be loaded.
- **Reduced motion:** The stylesheet respects `prefers-reduced-motion` for supported animations and smooth scrolling.

### Repository layout

```text
.
├── index.html                 # Semantic markup for the eight slides, HUD, dialogs, and media entries
├── style.css                  # Theme, scroll-snap layout, modal media list, developer navigator, and responsive rules
├── script.js                  # Copy/config loading, slide tracking, navigation, and video controls
├── dependencies.json          # Site settings, editable copy, media manifest, and video manifest
├── favicon.svg                # Browser tab icon
└── assets/
    ├── fotos/
    │   ├── icons_media/
    │   │   └── telemundo_logo.png
    │   ├── antoniene_aereal.jpg
    │   ├── Cameron_vs_Blackthorn.png
    │   ├── Frederick_and_Muffy.png
    │   └── Muffy_and_William.png
    └── videos/
        ├── Cameron_vs_Blackthorn.mp4
        ├── Frederick_and_Muffy.mp4
        └── Muffy_and_William.mp4
```

The current repository does not include an `assets/icons/` directory or `magic-rune.svg` / `quantum-atom.svg`. Slide 6 currently uses styled H and Q glyphs.

---

## Run locally

No dependencies need to be installed. Serve the project over HTTP so the browser can fetch `dependencies.json`; opening `index.html` directly with a `file://` URL may prevent that request.

From the project directory, run:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Alternatively, open the folder in VS Code and use the Live Server extension.

---

## Site configuration

Edit `dependencies.json` to change common content and asset references:

- `site`: document title, canonical URL, and description
- `amazon`: book destination
- `contact`: email address and subject
- `scroll`: transition-lock duration and minimum touch-swipe distance
- `videos`: video source, accessible label, and poster for each video
- `copy`: text keyed to the `data-copy` attributes in `index.html`, including `media_modal.media` entries with title, URL, icon path, and icon alternative text

When editing copy, keep each `data-copy` key in sync with the corresponding value under `copy`. Keep asset paths relative to the project root and preserve filename capitalization for case-sensitive hosting.

To add or remove a slide, update its `section.slide-frame` markup and `data-slide` value. Also update `hud.totalSlides` in `dependencies.json`; the active counter value is generated from the visible slide.

---

## Accessibility and browser notes

- Slides use section headings and `aria-labelledby`; videos have accessible labels and replay buttons.
- The world illustration has alternative text.
- The contact and media dialogs use the native `<dialog>` element when available, with appropriate external-link behavior.
- The media list is scrollable and keyboard-focusable links preserve accessible target names.
- The developer slide navigator supports outside-click and Escape-key dismissal.
- Keyboard controls support Arrow Up/Down, Page Up/Down, Space, Home, and End. While the contact dialog is open, slide keyboard navigation is suspended.
- The layout uses modern browser features including `100dvh`, CSS scroll snapping, `IntersectionObserver`, and native dialog support. Test on the target browsers and devices when deploying.

---

## Validation

There is no automated test runner configured in this repository. Basic source checks can be run with:

```bash
node --check script.js
python3 -m json.tool dependencies.json
```

For a release check, serve the site over HTTP and verify slide navigation, developer slide jumping, video playback and replay controls, responsive layouts, media links, and dialogs in the browsers you support.

---

## License

No license file is currently included in this repository.
