# Spanish I Study Hub

A professional, mobile-friendly learning app built for GitHub Pages. It currently supports Spanish I and is structured so future courses such as Geometry, Biology, English, and History can be added later.

## Included features

- Home dashboard
- Flashcards
- Adaptive Learn Mode
- Random multiple-choice and typing quizzes
- Matching game
- 60-second Speed Challenge
- Progress and mastery tracking
- Achievement badges
- Parent dashboard
- Dark mode
- Local browser storage
- Exportable progress
- Separate course/vocabulary data

## Deploy to GitHub Pages

1. Sign in to GitHub as **brande777**.
2. Open the repository **spanish-study-hub**.
3. Choose **Add file → Upload files**.
4. Upload the *contents* of this folder, including `index.html`, `assets`, `data`, and `src`.
5. Commit the files to the `main` branch.
6. Open **Settings → Pages**.
7. Under **Build and deployment**, choose **Deploy from a branch**.
8. Select branch `main` and folder `/ (root)`, then click **Save**.
9. After a few minutes, the site will be available at:
   `https://brande777.github.io/spanish-study-hub/`

## Run locally

Because the app loads JSON data, it must run through a web server.

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Add a new vocabulary unit

Open `data/courses.json`. Inside the Spanish I course, add another object to the `units` array:

```json
{
  "id": "u2-classroom",
  "title": "Unit 2 — Classroom",
  "subtitle": "Classroom objects and phrases",
  "source": "Uploaded vocabulary sheet",
  "items": [
    { "en": "book", "es": "libro", "tags": ["classroom"] },
    { "en": "pencil", "es": "lápiz", "tags": ["classroom"] }
  ]
}
```

No application code needs to change. Flashcards, quizzes, games, progress tracking, and the parent dashboard automatically use the new unit.

## Add a future subject

Add a new course object to the `courses` array in `data/courses.json`:

```json
{
  "id": "geometry",
  "title": "Geometry",
  "icon": "📐",
  "description": "Definitions, formulas, and practice",
  "accent": "#2563eb",
  "units": []
}
```

The current interface begins with Spanish I. A future release can add a course picker to the home screen without changing the underlying data model.

## Data notes

The vocabulary was transcribed from the three uploaded sheets. Review spelling and teacher-specific wording before a graded assessment. In particular, adjective gender endings are stored using forms such as `artístico/a`.

## Privacy

Progress is stored only in the browser using `localStorage`. There is no login, analytics, server, or cloud database.
