# Acevia content inventory

## Verified catalog

MongoDB inventory verified after the latest stable-ID upsert. The bundled source validates the same 3,174 resources.

| Type | Stored |
| --- | ---: |
| Technical | 463 |
| HR | 24 |
| Communication | 16 |
| Quantitative aptitude | 1,058 |
| Logical reasoning | 1,086 |
| Verbal | 527 |
| Total | 3,174 |

Difficulty distribution is 213 beginner, 2,929 intermediate and 32 advanced. Technical recall variants are included in the technical count. These are not 850 independent flashcards. Quantitative, reasoning and verbal expansion includes generated variations of original templates and requires editorial review.

## Other definitions

| Resource | Count | Storage |
| --- | ---: | --- |
| Assessment configurations | 61 | Bundled definitions in server/content/assessments.js |
| Full-length campus mock | 1 | 100 distinct questions, 120 minutes |
| Learning roadmaps | 25 | Bundled definitions in server/content/preparation.js |
| Company guides | 18 | Bundled definitions, transferable topics and official career links |
| Placement topic lessons | 58 | Bundled concept, rule, shortcut and worked example |

Assessment configurations reuse question banks. They are not 61 independent banks. Attempts, personal decks, review schedules, career workspaces and progress are stored in MongoDB. Lesson counts refer to definitions, not separate MongoDB documents.

## Validate and seed

From the repository root in PowerShell

~~~powershell
npm --prefix server run check:content
npm --prefix server run seed:content
npm --prefix server run inventory:content -- --database
~~~

Seeding upserts by stable ID and does not delete learner history. Configure MONGO_URI in server/.env and allow the server's network address in MongoDB Atlas. Never commit credentials.

## Quality and remaining work

The validator checks unique IDs and exact titles, required fields, and answer-option consistency. Tests check assessment composition, roadmap resource links and placement lesson coverage. These checks do not establish the factual accuracy of every explanation. Further editorial review and original, varied question writing are needed to reach the requested targets. No paid AI generation was run.

See CONTENT_SOURCES.md for attribution notes.


