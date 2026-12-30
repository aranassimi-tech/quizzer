# Quizzer
Gör egna quiz, visa dem på teven och låt lagen svara från sina mobiler.

- `index.html`, `sajt.js`: inloggning, Mina quiz, papperskorg, versioner och konto
- `quiz.html`: quizmotorn med teve, fjärrkontroll och redigerare. `skarm.js` kopplar den till databasen
- `spela/`: spelarnas sida. Den når bara tre funktioner i databasen
- `bas.js`: kontakt med databas och filer
- `supabase/`: databasen och reglerna
- `final/`: den fristående decemberfinalen

Frågor, facit, bilder och ljud ligger bara i databasen, skyddade per konto.
