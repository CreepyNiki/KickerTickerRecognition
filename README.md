# KickerTickerRecognition

Projekt von Niklas Halft im Rahmen des Seminar "Closed vs. Open LLMs: Status quo"

Erstellt mit Python 3.15

## Projektbeschreibung
Dieses Projekt im Rahmen des Seminars [Closed vs. Open LLMs: Status quo](https://lehre.idh.uni-koeln.de/lehrveranstaltungen/wintersemester-2026-2027/openllms-2026/) untersucht, inwiefern offene Modelle in der Lage sind Fussballtickersnippets einzuordnen. 

Konkret wird analysiert, ob LLMs anhand eines Fussball Ticker-Snippets von der Webseite [kicker.de](kicker.de) treffsicher bestimmen können, aus welcher historischen Epoche (Saison-Block) das Spiel stammt und darüber hinaus weitere Match- und Spieltagsmerkmale (**Jahr, MOTM, Tabellenstand, xGoals, Ballbesitz**) vorhersagen können.

---

<img width="537" height="885" alt="grafik" src="https://github.com/user-attachments/assets/2db1437f-ad14-4a34-b5d8-235cb43dd36f" />

---

Arbeitsschritte: 
1. Korpusbeschaffung und Bereinigung
2. Entwicklung von Prompt-Engineering-Strategien
3. Implementierung der Evaluiierungspipeline
4. System laufen lassen
5. Auswertung der Ergebnisse

## Korpus
Vielen Dank an [Fussballlinguistik.de](https://fussballlinguistik.de/korpora/korpusdokumentation/) für die Bereitstellung der Korpora!

Meier-Vieracker, Simon (Hg.) (2021): Korpora zur Fußballlinguistik (Release 2021-09), Professur für Angewandte Linguistik, TU Dresden, www.fussballlinguistik.de/korpora.

-> Umfang: 5325 Liveticker und 5329 Spielberichte aus den Bundesligasaisons der Männer und Frauen 2006–2023 von kicker.de

-> 86.683 Types und 11.661.402 Tokens

Zusätzlich werden Daten manuell von der Seite gescraped und als JSON-Datei gespeichert. Dafür habe ich die bestehenden Skripte des [Livetext Projekts](https://github.com/fussballlinguist/livetext) überarbeitet.

## VerwendeteModelle
- [gpt-oss-20b-GGUF Q4_K_M](https://huggingface.co/unsloth/gpt-oss-20b-GGUF)
- [Qwen3.8-27B-GGUF UD-IQ3_S](https://huggingface.co/unsloth/Qwen3.8-27B-GGUF)
- [gemma-4-12B](https://huggingface.co/google/gemma-4-12B)

Vergleich der verschiedenen Modelle bei der Evaluation.

## Prompts
Der Plan ist, multilinguale Prompts und verschiedene Promptsstrategien zu testen.

Stichprobenartiger Vergleich mit geschlossenen Modellen in kontrollierter Closed-Book-Umgebung geplant.

Konkrete Prompts folgen...

## Chats

## Ergebnisse


### Bewertungskriterien
Prediction: **Jahr, MOTM, Tabellenstand, xGoals, Ballbesitz**.

Einteilung gröber oder feiner je nachdem, wie gut die offenen Modelle predicten können. Nach Testläufen werden die Kategorien vorher festgelegt und anschließend nicht mehr verändert.
