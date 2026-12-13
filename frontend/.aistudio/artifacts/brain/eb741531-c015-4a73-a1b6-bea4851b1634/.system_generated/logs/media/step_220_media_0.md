# Genius.com — Color Palette & Design Language

> Compiled from live headless-browser DOM & computed-style inspection of `genius.com` (Homepage & Song/Lyrics pages).

---

## 1. Design Philosophy & Visual Identity

Genius pairs **Swiss-style editorial minimalism** with **brutalist high-contrast accents** built around music journalism, dense tabular charts, and interactive lyric annotation.

- **Stark Contrast, Zero Fluff:** Pure white (`#FFFFFF`) and near-black (`#121212` / `#000000`) full-bleed bands alternate down the page, punctuated by signature Genius Yellow (`#FFFF64`) and Hot Magenta (`#FF1464`).
- **Razor-Sharp Geometry:** Almost every UI element—buttons, dropdowns, search inputs, album covers, video frames, and editorial cards—uses **`border-radius: 0px`**. The sole exception is circular contributor avatars (`border-radius: 100%`).
- **Flat Structural Hierarchy:** No drop shadows (`box-shadow: none`) or glassmorphism. Depth and grouping are communicated strictly through **2px structural rules** (`#000000`, `#E9E9E9`, `#FFFFFF`), generous whitespace, and extreme typographic scale shifts (`12px` metadata vs. `80px` section titles).
- **Content-Adaptive Color on Song Pages:** While editorial pages lead with the iconic `#FFFF64` navbar, song/lyrics pages replace the header with a **dynamically sampled album-art gradient** and use `mix-blend-mode: luminosity` on secondary metadata to preserve legibility over any artwork palette.

---

## 2. Color Palette

### 2.1 Signature Brand & Accent Colors

| Token | Name | Hex | RGB | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--genius-yellow` | **Genius Yellow** | `#FFFF64` | `255, 255, 100` | Editorial top navigation bar, dark-section uppercase kickers (`GENIUS ORIGINAL SERIES`), active/hover lyric annotation highlight |
| `--genius-pink` | **Hot Magenta** | `#FF1464` | `255, 20, 100` | Light-section uppercase kickers (`MOST RECENT NEWS`), trending flame badges, destructive/danger menu items (and hover fill with `#FFFFFF` text) |
| `--genius-periwinkle` | **Scholar Blue** | `#7D8FE8` | `125, 143, 232` | Interactive links, community IQ scores, contributor & annotation accents |
| `--genius-blue-icon` | **Badge Blue** | `#7689E8` | `118, 137, 232` | Icon fills and secondary scholar accents |
| `--genius-mint` | **Verified Mint** | `#99F2A5` | `153, 242, 165` | Verified Artist annotation highlight & verification accents |
| `--genius-lavender` | **Editor Lavender** | `#D4AAFF` | `212, 170, 255` | Editor / Moderator contributor role icons & badges |
| `--genius-amber` | **Transcriber Amber** | `#FFA335` | `255, 163, 53` | Transcriber / Community role badges |

### 2.2 Neutrals, Surfaces & Borders

| Token | Name | Hex | RGB | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | **Pure White** | `#FFFFFF` | `255, 255, 255` | Primary page canvas (Editorial, Charts, Latest, Community, Lyrics body), navbar search input |
| `--bg-surface-muted` | **Highlight Gray** | `#E9E9E9` | `233, 233, 233` | Resting annotated lyric highlight blocks, image/skeleton placeholders, horizontal dividers (`hr`), chart & leaderboard row borders (`2px solid #E9E9E9`) |
| `--bg-surface-subtle` | **Off-White** | `#F7F7F7` | `247, 247, 247` | Subtle hover surfaces & secondary panels |
| `--bg-dark-band` | **Charcoal Black** | `#121212` | `18, 18, 18` | Dark editorial sections (`VIDEOS` band), global site footer |
| `--bg-dark-surface` | **Elevated Dark** | `#1A1A1A` | `26, 26, 26` | Embedded video player frames & dark cards inside `#121212` bands |
| `--bg-pure-black` | **Pure Black** | `#000000` | `0, 0, 0` | High-contrast top ad/utility chrome, solid borders, primary ink |

### 2.3 Text & Border Hierarchy

| Token | Name | Hex / Value | Usage |
| :--- | :--- | :--- | :--- |
| `--text-primary` | **Ink Black** | `#000000` | Headlines, body copy, lyrics, chart titles, nav links on `#FFFF64`, outlined light buttons |
| `--text-muted` | **Editorial Gray** | `#9A9A9A` | Bylines, dates (`Dec. 11, 2026`), `LYRICS` sub-tags, `PART OF` labels, chart rank secondary copy |
| `--text-inverse` | **Pure White** | `#FFFFFF` | Display headings & copy on `#121212` dark bands, song page titles over album-art banners, footer links |
| `--text-banner-muted` | **Blended Light Gray** | `#E9E9E9` + `mix-blend-mode: luminosity` | Metadata labels (`Producers`, release date, viewer count) inside dynamic album-art song headers |
| `--border-strong` | **Editorial Rule** | `2px solid #000000` | News category top bars, vertical column dividers, outlined buttons (`LOAD MORE`), chart filter dropdowns |
| `--border-subtle` | **Row Divider** | `2px solid #E9E9E9` | Horizontal dividers between chart rows and community leaderboard entries |
| `--border-inverse` | **Dark-Band Rule** | `2px solid #FFFFFF` | Dark-section feature accents (`VERIFIED` top rule) & dark-band outlined buttons |
| `--border-footer` | **Footer Hairline** | `1px solid rgba(255, 255, 255, 0.25)` | Subtle horizontal divider separating main footer links from the artist index |

### 2.4 Lyric Annotation States

| State | Background | Text Color | Padding & Behavior |
| :--- | :--- | :--- | :--- |
| **Unannotated Lyric** | `transparent` (`#FFFFFF`) | `#000000` | Plain inline text; section tags like `[Intro]`, `[Verse 1]` |
| **Annotated (Resting)** | `#E9E9E9` | `#000000` | Tight inline highlight wrapping exact text width (`padding: 2.75px 0 3.25px`) |
| **Annotated (Hover / Active)** | `#FFFF64` | `#000000` | Instant snap to Genius Yellow, linking focus to the right-side annotation pane |
| **Verified Artist Annotation** | `#99F2A5` | `#000000` | Highlights lyrics explained directly by the verified artist |

---

## 3. CSS Design Tokens (Ready to Copy)

```css
:root {
  /* Brand & Accents */
  --genius-yellow: #ffff64;
  --genius-pink: #ff1464;
  --genius-blue: #7d8fe8;
  --genius-blue-icon: #7689e8;
  --genius-mint: #99f2a5;
  --genius-lavender: #d4aaff;
  --genius-amber: #ffa335;

  /* Surfaces */
  --genius-white: #ffffff;
  --genius-surface-subtle: #f7f7f7;
  --genius-gray-highlight: #e9e9e9;
  --genius-dark: #121212;
  --genius-dark-elevated: #1a1a1a;
  --genius-black: #000000;

  /* Text */
  --genius-text-primary: #000000;
  --genius-text-muted: #9a9a9a;
  --genius-text-inverse: #ffffff;

  /* Borders */
  --genius-border-strong: 2px solid #000000;
  --genius-border-subtle: 2px solid #e9e9e9;
  --genius-border-inverse: 2px solid #ffffff;
  --genius-border-footer: 1px solid rgba(255, 255, 255, 0.25);

  /* Typography */
  --font-genius-sans: "Programme", "Programme Pan", Arial, sans-serif;
  --font-genius-alt: "Programme Alt", "Programme Pan Alt", Arial, sans-serif;

  /* Geometry & Elevation */
  --radius-sharp: 0px;
  --radius-avatar: 100%;
  --shadow-none: none;
}
```

---

## 4. Typography System

### 4.1 Typeface Families
Genius's visual identity is anchored almost exclusively by **Programme** (designed by Maximage / Optimo), a neo-grotesque / geometric sans-serif constructed with programmatic modular proportions and distinctive stylistic alternates.

- **Primary Stack:** `Programme, "Programme Pan", Arial, sans-serif`
  - Loaded weights: **`100` (Thin/Light)**, **`400` (Regular)**, and **`700` (Bold)**.
  - *Signature move:* Genius uses **`weight: 100`** extensively for editorial headlines, artist names, navigation links, lyrics, and footer statements—creating crisp contrast against **`weight: 700`** monolithic section banners.
- **Alternate Stack:** `"Programme Alt", "Programme Pan Alt", Arial, sans-serif`
  - Used for **song page H1 titles** (`32px`, `weight: 400`) and the **site search input** (`12px`, `weight: 100`).
- **Open-Source Web Substitutes** (if Programme is unavailable): `Space Grotesk`, `Plus Jakarta Sans`, `Inter`, or `DM Sans` paired with crisp geometric weights (`300`, `400`, `700`).

### 4.2 Type Scale (Measured from Live DOM)

| Role | Font Family | Size | Weight | Line Height | Tracking | Transform | Example |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Section Display** | `Programme` | `80px` | `700` | `80px` (`1.0`) | `2px` | `uppercase` | `CHARTS`, `VIDEOS`, `LATEST`, `COMMUNITY` |
| **Hero / Editorial Lead** | `Programme` | `36px` | `100` | `40.5px` (`1.125`) | `normal` | `none` | Hero article headline, Footer mission statement |
| **Song Title (H1)** | `Programme Alt` | `32px` | `400` | `36px` (`1.125`) | `normal` | `none` | `Not Like Us` |
| **Chart Song Title** | `Programme` | `24px` | `400` | `34.8px` (`1.45`) | `normal` | `none` | `Last Christmas` |
| **Chart Artist / Card H2** | `Programme` | `24px` | `100` | `34.8px` / `27px` | `normal` | `none` | `Wham!`, Secondary news headlines |
| **Compact News Card H3** | `Programme` | `21px` | `100` | `23.6px` (`1.125`) | `normal` | `none` | 4-column Latest news grid titles |
| **Lyrics Body** | `Programme` | `18px` | `100` | `27px` (`1.5`) | `normal` | `none` | Main song lyrics & highlighted spans |
| **Section Kicker / CTA** | `Programme` | `14px` | `400` | `20.3px` / `14px` | `1px` | `uppercase` | `GENIUS ORIGINAL SERIES`, `MOST RECENT NEWS`, `LOAD MORE` |
| **Navigation & Search** | `Programme` / `Alt` | `12px` | `100` | `17.4px` (`1.45`) | `normal` / `1px` | `none` / `capitalize` | `Get Verified`, `Charts`, `Videos`, `Sign Up` |
| **Micro Tag / Metadata** | `Programme` | `12px` | `300`–`400` | `16px` | `0.4px`–`1px` | `uppercase` | `NEWS`, `LYRICS`, `PART OF`, bylines |

---

## 5. Layout, Grid & Rhythm

- **Full-Bleed Alternating Bands:** The homepage alternates cleanly between crisp white sections (Editorial, Charts, Latest, Community) and deep charcoal-black sections (`#121212` Videos showcase and Footer).
- **Centered Editorial Container:** Desktop content centers inside a ~`1188px`–`1200px` max-width column on `1440px` viewports with generous outer gutters.
- **Asymmetric Editorial Hero:** Featured lead story pairs a narrow left-aligned editorial column (kicker + hairline rule + `36px` light headline + dek + byline) with a large right-aligned 16:9 collage/photo (`0px` corners).
- **4-Column Newspaper Grid:** Beneath the lead story, 4 equal-width columns are separated by crisp vertical `2px solid #000000` left/right dividers rather than card boxes or drop shadows.
- **Two-Column Lyrics Reader:** Song pages place a `540px`-wide lyrics column on the left (`padding-right: 24px`) paired with a contextual annotation rail on the right, keeping line length optimal for reading lyrics and side-by-side commentary.

---

## 6. Core Component Patterns

### 6.1 Primary Navigation Bar
- **Height:** `48px`, full width, `border-radius: 0px`.
- **Homepage / Editorial Variant:** `#FFFF64` background, `#000000` wordmark & nav links (`12px`, `weight: 100`, `padding: 4px 12px`).
- **Song Page Variant:** Transparent/blended over the dynamically colored album-art header with `#FFFFFF` logo and links.
- **Search Input:** Right-aligned white square box (`#FFFFFF`, `0px` radius, `"Programme Alt"`, `12px`, placeholder `Search lyrics & more`) with inline black magnifier icon.

### 6.2 Outlined Action Buttons (`LOAD MORE`, Filter Dropdown)
- **Light Canvas:** `background: transparent`, `color: #000000`, `border: 2px solid #000000`, `border-radius: 0px`, `padding: 12px 21px`, `14px` uppercase `Programme` (`letter-spacing: 1px`).
- **Dark Canvas:** Identical structure inverted to `color: #FFFFFF` and `border: 2px solid #FFFFFF`.
- **Chart Filter Control (`SONGS / ALL GENRES / TODAY ⌄`):** Crisp `2px solid #000000` rectangular dropdown container aligned flush-right with the `80px` `CHARTS` heading.

### 6.3 Tabular Charts & Community Leaderboards
- Full-width horizontal rows separated by **`2px solid #E9E9E9`** bottom borders (no card borders, no zebra striping).
- **Charts Row Anatomy:** Rank number → Square `48px–60px` album thumbnail (`0px` radius, `#E9E9E9` placeholder) → Song title (`24px`, `400`) + muted `LYRICS` micro-tag (`#9A9A9A`) → Artist name (`24px`, `100`) → Trending flame badge (`#FF1464`) → Total views with eye icon.
- **Community Leaderboard:** Circular user avatar (`100%` radius), username + role badge (`Editor`, `Transcriber`, `Moderator`, `Verified Artist`), and right-aligned IQ score in `#7D8FE8`.

### 6.4 Editorial Section Headers
- **News Category Rule:** Small uppercase `NEWS` label followed immediately by a full-column `2px solid #000000` horizontal line extending to the right edge.
- **Major Band Header:** Centered `80px` bold uppercase title (`VIDEOS`, `LATEST`, `COMMUNITY`) stacked tightly over a `14px` uppercase accent sub-kicker (`#FFFF64` on dark, `#FF1464` on light).

### 6.5 Dynamic Song Page Header
- Full-bleed banner tinted with a 2-stop gradient extracted from the track's cover art (e.g., `#5E688D` → `#596D6C`).
- Square cover art (`0px` radius) aligned beside `#FFFFFF` `32px` `Programme Alt` song title, underlined artist/producer links, and `mix-blend-mode: luminosity` `#E9E9E9` release & view metadata.

---

## 7. Interaction & Motion Principles

- **Instantaneous Highlight Snap:** Lyric lines shift cleanly between `#E9E9E9` (annotated resting) and `#FFFF64` (active/hover) without heavy blur or spring bounce—prioritizing reading speed and editorial clarity.
- **Underline-Driven Affordance:** On song headers and dense editorial copy, clickable metadata (artists, producers, albums, "Read More", "Translations", "Contributors") uses crisp bottom underlines rather than pill badges.
- **Semantic Danger Hover:** Destructive actions in menus display `#FF1464` text at rest and invert to a solid `#FF1464` background with `#FFFFFF` text on hover.

---

## 8. Quick Reference: Do's & Don'ts

| Do | Don't |
| :--- | :--- |
| Use `0px` corners on buttons, inputs, cards, and covers | Don't use rounded pill buttons or soft `12px+` card radii |
| Rely on `2px` black/gray rules and whitespace for hierarchy | Don't add drop shadows, gradients on cards, or glassmorphism |
| Pair ultra-light (`100`) editorial titles with massive `700` uppercase display headers | Don't use uniform medium weights across all headings |
| Reserve `#FFFF64` and `#FF1464` for intentional high-impact anchors (nav, kickers, active lyric highlights, trending icons) | Don't flood entire page backgrounds with yellow or magenta |
| Use `#E9E9E9` inline highlights that wrap exact text lines for annotatable text | Don't wrap entire paragraphs in full-width muted boxes |
