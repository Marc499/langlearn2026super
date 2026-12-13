# langlearn2026super

Startseite (`/`): Übersicht aller Sprachen. Jede Sprache liegt in einem eigenen Ordner,
damit sie per Cloudflare Access einzeln freigegeben werden kann (siehe unten).
Thai-Lern-App (Deutsch/Englisch → Thai): `thai/` (lag früher direkt auf `/`).

Sprachtrainer als eigene Unterordner, jeweils eine einzelne `index.html` mit geführter Übung
(deutscher Satz → Denkpause → Zielsprache Wort für Wort → Nachsprechen mit Spracherkennung, am besten in Chrome):

| Ordner | Sprache | Stand |
|---|---|---|
| `chinesisch/` | Mandarin | fertig |
| `portugiesisch-brasilien/` | Portugiesisch (Brasilien, pt-BR) | fertig |
| `italienisch/` | Italienisch (it-IT), mit Kapitel Puccini „Un bel dì vedremo“ Satz für Satz | fertig |
| `russisch/` | Russisch (ru-RU), mit Kapitel Gedicht „Чудить“ Zeile für Zeile, Knopf „Nur anhören“ | fertig |
| `spanisch-argentinien/` | Spanisch (Argentinien, es-AR), Tango-Unterricht: Abrazo, Base, Ocho, Molinete, Gancho, Corte … mit Hinweisen „typisch argentinisch“ | fertig |
| `portugiesisch-video/` | Portugiesisch (Portugal, pt-PT): `index.html` = YouTube-Video mit Satzliste PT + Deutsch; `grundlagen.html` = Trainer mit Grundlagen, Begrüßen & Kennenlernen, Café & Bar, Flughafen. Beide im selben Ordner, damit eine Cloudflare-Access-Anwendung reicht | fertig |
| `ukrainisch/` | Ukrainisch (uk-UA): Begrüßen, Hund, ins Gespräch kommen (Begegnungen beim Spazierengehen). Cloudflare: eigene Access-Anwendung `/ukrainisch` nötig | fertig |
| `weitergeben/` | Lerndateien zum Herunterladen und Weiterschicken: je Thema EINE eigenständige HTML-Datei (Vorlage `vorlage.html`, nur Block INHALT tauschen), Lernstand sichern/laden als .json, Spendenhinweis (Objekt SPENDE) | Vorlage |
| `thai/` | Thai-Lern-App: Übersetzen, Wortliste, Lernkarten, Audio-Lernen, Aussprache prüfen | fertig |

Neue Sprache: `portugiesisch-brasilien/index.html` kopieren und dort nur das Objekt `LANG`,
`CHAPTERS` und `phrases` austauschen. Der Lernstand wird je Sprache getrennt im Browser gespeichert
(`LANG.key`).

## Veröffentlichen

**Jetzt: GitHub Pages** (Branch `main`, Ordner `/`), Repository öffentlich:
`https://marc499.github.io/langlearn2026super/` – von dort zu jeder Sprache.

**Ziel: Cloudflare + Zugang per E-Mail, Repository privat.**

### 1. Auf Cloudflare bringen

1. Cloudflare-Dashboard → Workers & Pages → Create → *Import a repository* → `langlearn2026super`, Branch `main`.
   Build-Befehl leer, Deploy-Befehl `npx wrangler deploy`. `wrangler.jsonc` liegt schon im Repo
   (Vorschau-Adressen sind dort ausgeschaltet, sie würden den Schutz umgehen).
2. Adresse merken: `https://langlearn2026super.<dein-konto>.workers.dev/` – Startseite und alle Sprachen kurz öffnen.

### 2. Zugang per E-Mail (Cloudflare Access, One-time PIN)

Wer rein darf, gibt nur seine E-Mail ein und bekommt einen 6-stelligen Code. Kein Passwort, kein Konto.
Kostenlos bis 50 Personen.

**a) Login-Methode:** Zero Trust → Integrations → Identity providers → *Add* → **One-time PIN**.

**b) Eine Gruppe je Sprache** (Zero Trust → Access controls → *Rule groups*), jeweils *Include → Emails*:

| Gruppe | gibt frei |
|---|---|
| `Sprache Thai` | `/thai` |
| `Sprache Chinesisch` | `/chinesisch` |
| `Sprache Portugiesisch BR` | `/portugiesisch-brasilien` |
| `Sprache Portugiesisch PT` | `/portugiesisch-video` |
| `Sprache Italienisch` | `/italienisch` |
| `Sprache Russisch` | `/russisch` |
| `Sprache Spanisch AR` | `/spanisch-argentinien` |
| `Admin` | alles (nur deine eigene Adresse) |

**c) Anwendungen** (Zero Trust → Access controls → Applications → *Add* → **Self-hosted**),
Domain jeweils die workers.dev-Adresse von oben, Login-Methode nur *One-time PIN*, *Instant authentication* an:

| Anwendung | Pfad | Policy *Allow*, Include |
|---|---|---|
| `Sprachen – Start` | *(leer = ganze Seite)* | alle sieben Sprach-Gruppen + `Admin` |
| `Sprachen – Thai` | `thai` | `Sprache Thai` + `Admin` |
| `Sprachen – Chinesisch` | `chinesisch` | `Sprache Chinesisch` + `Admin` |
| … | je Sprachordner | die passende Gruppe + `Admin` |

Der genauere Pfad gewinnt: wer nur in `Sprache Chinesisch` steht, kommt auf die Startseite (und an Bilder/Skripte
unter `/img`, `/js`), aber nur in `/chinesisch`. Andere Sprachen zeigen ihm die Cloudflare-Meldung „kein Zugang“.

**Jemanden freischalten:** E-Mail-Adresse in die Gruppe der Sprache eintragen, speichern – fertig, sofort wirksam.
**Wieder sperren:** Adresse aus der Gruppe nehmen; laufende Anmeldungen beendet Zero Trust → Team & Resources → Users → *Revoke*.
**Aussehen der Login-Seite:** Zero Trust → Settings → Custom pages → Login page (Name „Sprachen lernen“, Logo, Farben).

Nie verwenden: Include *Everyone* oder Include *Login Methods: One-time PIN* – damit käme jede beliebige Adresse rein.

### 3. Erst danach: Repository privat

GitHub → Settings → General → *Change visibility* → Private. GitHub Pages geht dabei aus (kostenloses Konto),
Cloudflare baut über seine GitHub-App weiter aus dem privaten Repository.
