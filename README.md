# Strategic Data Fusion

Strategic Data Fusion is a fully local document and entity analysis application. The React interface, Node.js API, SQLite database, uploaded files, authentication, and optional AI model all run on the same computer.

## Current download for an offline Windows PC

**What is available now:** the latest published release is a Windows x64 two-file package.
Download the installer and the `.gguf` model, keep them in the same folder, and run
the installer from that folder to enable AI offline. The installer alone does not
include the model. The planned single-file installer is not published.

Use an internet-connected Windows PC to download the installer and local AI model.
The destination PC needs Windows 10/11 **x64**, at least **32 GB RAM** for the supplied
model, and preferably **30 GB free disk space** during installation. It does not
need Node.js, npm, Git, an AI service account, or internet access.

On an internet-connected Windows PC, open **Command Prompt (CMD)**. Run each
step in order. Each step has its own command; do not combine them.

1. Create the download folder:

   ```bat
   mkdir "%USERPROFILE%\Downloads\StrategicDataFusion-Offline"
   ```

2. Move into that folder:

   ```bat
   cd /d "%USERPROFILE%\Downloads\StrategicDataFusion-Offline"
   ```

3. Download the latest installer (this command always fetches the newest
   published release; no version number is needed):

   ```bat
   curl --fail --location --retry 5 --output "Strategic.Data.Fusion-Setup-x64.exe" "https://github.com/aimanaltoubi/Analytics-Platform/releases/latest/download/Strategic.Data.Fusion-Setup-x64.exe"
   ```

4. Download the AI model. This is approximately 9 GB and may take a while:

   ```bat
   curl --fail --location --retry 5 --continue-at - --output "Qwen2.5-14B-Instruct-Q4_K_M.gguf" "https://huggingface.co/bartowski/Qwen2.5-14B-Instruct-GGUF/resolve/05244aa5d871c661c80082a15d3bce44714d068d/Qwen2.5-14B-Instruct-Q4_K_M.gguf"
   ```

   If this download is interrupted, run the same command again to resume it.

5. Confirm both downloaded files are present and the model download is complete:

   ```bat
   dir "Strategic.Data.Fusion-Setup-x64.exe"
   dir "Qwen2.5-14B-Instruct-Q4_K_M.gguf"
   ```

6. Record the installer checksum and verify the model remains locally available:

   ```bat
   certutil -hashfile "Strategic.Data.Fusion-Setup-x64.exe" SHA256
   certutil -hashfile "Qwen2.5-14B-Instruct-Q4_K_M.gguf" SHA256
   ```

   Compare the installer SHA-256 against the checksum on the
   [latest release page](https://github.com/aimanaltoubi/Analytics-Platform/releases/latest).
   Download the model again if its checksum or file size differs from the trusted
   release source. Do not install if the installer checksum does not match.

7. Copy the entire folder to a USB drive formatted as **exFAT or NTFS**, not
   FAT32 (the model exceeds FAT32's 4 GB file limit). Keep the installer and
   model together, with their exact filenames.

8. On the offline PC, copy the folder onto its local disk. Open that folder and
   double-click `Strategic.Data.Fusion-Setup-x64.exe`. The installer reads
   the model beside itself and copies it into the application; it does not
   download the model. If setup warns that the model is missing, close setup,
   put the `.gguf` beside the installer, and run the installer again.

9. Launch Strategic Data Fusion, register the first local administrator, and
    save the recovery key securely. Test a document upload and AI analysis while
    the PC remains disconnected.

## Local data tools

- **قاعدة البيانات:** browse, add, and edit people, companies, and organizations. Profiles support passport/identity, date of birth, registration, contact, and custom fields.
- **مراجعة التكرارات:** scan exact normalized names and aliases. Suggestions never merge automatically; confirmed merges can be undone unless related records have changed.
- **مساعد الأدلة:** ask questions about processed documents and entity profiles. Answers show verified quotes and open the cited record or extracted PDF page. Common Arabic/English count questions read directly from SQLite; document questions normalize common Arabic spelling variants. If evidence cannot be verified, the assistant abstains. Chat history stays in the current window.
- **Investigation Blackboard — the core investigative workspace:** create a reviewable investigation from 2–10 entities and 1–10 processed documents. A controller running on the local model reads the shared board each round and chooses which specialist acts next; procedural specialists retrieve passages, stored relationships, recorded events, and duplicate names, while model-backed specialists draft cited claims, critique them, and re-evaluate the hypothesis using what others posted. Findings remain tentative until an analyst accepts or rejects them; accepted findings can be filtered and exported to CSV. The Blackboard keeps source passages, claim type, confidence, review history, controller decisions, and existing database records separate. Investigations, their controller log, and review history persist locally and are included in backups.
- **Sourced events:** in a workspace's timeline, analysts can record a dated event with selected entities and a matching quotation from a processed workspace document. These records persist locally and in backups; the quotation match does not prove the event or date. Events must be removed before deleting their referenced entity, document, or workspace, or merging a referenced entity as the duplicate.
- **CSV import:** matches entity names and aliases within the same type, preserves existing conflicting attributes, and reports unresolved relationships. Ambiguous matches stop the import without partially changing entities or relationships; name matching is not proof of identity.
- **Workspace Data Health:** show how complete and reviewable a workspace is, including processing status, evidence coverage, missing location coordinates, recent processing, entity-source links, and unresolved issues.
- **Drill-down:** dashboard and yearly-statistics cards, chart slices, and bar rows open the matching entity, document, relationship, or alert list. Entity links include a direct route to edit the local profile.
- **Field provenance:** extracted profile values link to the exact supporting document page and quote; changed or manually entered values are marked as manual. Reprocessing preserves manually edited values.
- **ترجمة المستندات:** translate processed documents locally into Arabic, English, Simplified Chinese, Russian, Spanish, French, German, Portuguese, Italian, or Japanese. Original pages remain intact; each saved translation links back to its source page. See [the translation model decision and evaluation limits](docs/LOCAL_TRANSLATION_MODEL_EVALUATION.md).

The installer is not code-signed. Windows may display an unknown-publisher warning;
verify the release source and checksums before deciding whether to run it.
The Windows installer has been cross-built; a native Windows installation and AI
smoke test are still required on the destination hardware.

The installer creates a new local database. To transfer existing records and
uploads too, export a backup from **Settings** on the source installation and
restore it through **Settings** on the destination. Backups do not transfer accounts,
passwords, sessions, or recovery keys.

## Developer requirements (not needed to install the release)

Node.js and npm are only for developers building or running the application from
source. End users do not need to install or download them: the published Windows
installer includes the application runtime, and the offline PC needs no Node.js,
npm, or internet connection. The CMD download steps above only download the
installer, model, and checksums.

- Node.js 22.13 or newer
- npm
- Windows 10/11 for producing and testing the Windows installer

Install dependencies:

```bash
npm install
```

Run the translation plumbing harness with deterministic mock responses:

```bash
npm run evaluate:translation:mock
```

For live local-model output, start llama.cpp on loopback and run `npm run evaluate:translation -- --ai-url http://127.0.0.1:8081 --output /tmp/translation-evaluation.json`. The harness checks script and identifier preservation and reports chrF against short references; it does not certify semantic quality. Human bilingual review remains required.

## Local browser development

Start the local API in one terminal:

```bash
npm start
```

Start Vite in a second terminal:

```bash
npm run dev
```

Open the loopback URL printed by Vite. Vite proxies `/api` and `/files` to the local API at `127.0.0.1:3001`.

The first account registered becomes the local administrator. Save the recovery key displayed during registration; it is required to reset that account's password.

## Desktop development

Build the frontend and launch Electron:

```bash
npm run desktop
```

Electron starts the API on a random loopback port and stores persistent data under the operating system's per-user application-data directory. Browser APIs do not receive Node.js or Electron privileges.

## Optional local AI

Database, authentication, upload, backup, CSV, text, and PDF features work without an AI model. AI extraction and analysis require a local llama.cpp server bundle.

On the supplied 14B model, local analysis can take several minutes, especially on first use. Keep the application open while it runs. The app waits for the local model server to finish loading, then allows up to 10 minutes for each analysis request.

Long documents are not limited by the model's context window: document analysis splits the extracted text into context-sized chunks, analyzes each chunk, and merges the extracted entities, relationships, and summaries. A 100+ page PDF therefore processes completely, but takes proportionally longer (each chunk is a separate model request).

The desktop app starts the bundled model server with a 32768-token context window. If the server exits during startup (for example when the machine cannot allocate the larger context's memory), the app automatically relaunches it with 16384 and then 8192 tokens before reporting the AI as unavailable. Smaller contexts still analyze complete documents; they only produce more chunks.

For Windows packaging, extract the complete official llama.cpp CPU x64 release into `resources/ai/`, then add one GGUF instruct model. The directory must include at least:

```text
resources/ai/
├── llama-server.exe
├── llama-server-impl.dll
├── llama-common.dll
├── llama.dll
├── ggml*.dll
├── libomp.dll
└── your-instruct-model.gguf
```

Use a llama.cpp build and a GGUF instruct model whose licenses permit redistribution. Runtime binaries and model files are intentionally not stored in git; their license and attribution files are. At runtime the desktop app launches the bundled server on a random loopback port; it never configures a remote AI endpoint.

For desktop development on Linux or macOS, use a platform-native executable named `llama-server` in the same directory. You can alternatively set `LOCAL_AI_DIR` to an external bundle directory.

## Validation

```bash
npm test
npm run lint
npm run build
npm run check:offline
npm run evaluate:translation:mock
```

The translation harness checks the local API, ten target routes, page mapping, target-script presence, and preservation of IDs/dates/emails. Mock mode does not measure linguistic quality. To evaluate the real local model, run `node scripts/evaluate-translation.js --ai-url http://127.0.0.1:8081 --output /tmp/translation-evaluation.json`, then have qualified bilingual reviewers assess the saved results. Do not treat script/token checks as proof of accurate translation.

`check:offline` scans the complete repository, including hidden files and path names, for prohibited platform references and known remote asset hosts.

## Evaluation before deployment

Run these commands from a source checkout with dependencies installed:

```bat
npm test
node scripts/evaluate.js --mock --output "%TEMP%\strategic-mock-evaluation.json"
```

The mock runner starts a disposable loopback AI server and the actual local API,
uses isolated temporary SQLite data, and removes that data afterward. Six English,
Arabic, bilingual, contact, negation, and empty-template fixtures are scored against
known entity types and directed relationships. Additional probes cover search,
graph paths, reprocessing, restart, backup, failure handling, hallucinated output,
type collisions, long documents, and a 1000-record bulk operation.

**Mock accuracy is pipeline preservation, not model accuracy.** The JSON report
retains inputs, extracted records, summaries, precision/recall/F1, timings, and
individual failures. A failed probe returns a nonzero exit code; it is not silently
treated as success. Choose a new output filename for each run because the runner
does not overwrite reports.

The initial evaluation identified pipeline issues with invented entities,
reprocessing mention counts, same-name entities of different types, long-document
truncation, and fuzzy-search candidate limits. The current pipeline rejects names
not grounded in document text, does not recount a document's entities on reprocessing,
keeps entity identity type-aware, passes full document text to the model, and searches
beyond the first 1000 entities. The mock checks exercise these regressions, but do
not establish real-model accuracy or production readiness.

For a **real-model** smoke benchmark, use the intended Windows x64 test PC with
at least 32 GB RAM and the supplied runtime/model in `resources/ai/`. In one CMD
window start the model:

```bat
resources\ai\llama-server.exe --model resources\ai\Qwen2.5-14B-Instruct-Q4_K_M.gguf --host 127.0.0.1 --port 8081 --ctx-size 32768 --jinja
```

Wait until the server has loaded the model, then in a second CMD window:

```bat
curl --fail http://127.0.0.1:8081/health
node scripts/evaluate.js --ai-url http://127.0.0.1:8081 --output "%TEMP%\strategic-real-evaluation.json"
```

The real mode does not substitute mock completions. Review all summaries and
unmatched entities/relationships manually: label paraphrases can fail the strict
scorer even when reasonable, and a verbatim evidence snippet is not proof that a
relationship is true. Six short synthetic documents are not a production accuracy
estimate. Use a larger independently annotated, representative corpus and agreed
acceptance thresholds before deployment; measure actual model latency and memory
on the destination hardware.

Also install the released executable on a clean, disconnected Windows PC and
check registration, uploads, AI analysis, search, alerts, backup/restore, restart,
and installation with the sidecar present and missing. Scanned PDFs/images require
OCR, which is not bundled. This source-level evaluation does not certify native
Windows installation, GUI behavior, or real-model performance.

## For maintainers: build and publish the Windows installer

On a Windows build PC, first add the complete Windows llama.cpp runtime and one
GGUF model to `resources/ai/`. Then, from the repository folder, run:

```bash
npm run package:win
```

The build creates `release/Strategic.Data.Fusion-Setup-x64.exe`. It includes the
local runtime, but not the GGUF model; the installer copies the model from beside
itself during setup. Test the installer and AI on a clean Windows PC before
deployment.

Every release marked as latest must include the installer under that exact
filename, or the latest download link above will fail. Upload the installer and
its SHA-256 in the release notes before publishing a release as latest. The
version is still recorded in the application and release tag. Version-specific
URLs deliberately continue to serve their original versions.

A portable executable can be built with:

```bash
npm run package:portable
```

Keep the model sidecar beside the portable executable. The desktop runtime discovers it there without copying it. Packaging deliberately stops when the complete llama.cpp runtime, license files, or a real `.gguf` model is missing.

The provided Qwen2.5 14B Q4_K_M model targets computers with at least 32 GB RAM. Lower-memory deployments should substitute a smaller model and update `build/installer.nsh` to use its exact filename.

## Local data and backups

The desktop database and uploads remain in the current user's application-data directory and are not removed during a normal uninstall. Administrators can export and restore backups from **Settings**.

Backups contain local records and uploaded files. They do not contain passwords, sessions, recovery keys, or the AI model. Backup files can still contain sensitive application data and should be protected accordingly.

## Investigation Blackboard

The Investigation Blackboard is the core evidence-review workflow of Strategic
Data Fusion. Open a workspace, add the records to investigate, and choose
**لوحة التحقيق**. Select 2–10 entities and 1–10 processed documents, enter a
question, and start the local investigation.

The Blackboard is a shared board plus a controller and specialists ("knowledge
sources"). Nothing runs in a fixed sequence after the first step: each round the
controller looks at what is on the board, lists the specialists whose trigger
conditions are satisfied by it, and asks the local model to choose which one acts
next — or to stop. A specialist becomes eligible again only when the findings it
reads have changed, so the loop always terminates (at most 12 rounds). Every
decision is recorded in the board's controller log with the options offered, the
reason given, and whether the model or a rule made the choice.

Procedural specialists retrieve and check; they do not reason with the model:

- **evidence** scans selected documents for passages where two or more selected
  entities appear together and warns when the scan was truncated;
- **relationship** loads stored relationships for the selected entities and
  documents and verifies their supporting quotations;
- **event** loads analyst-recorded sourced events whose entities and documents
  are all in scope and re-checks their quotations;
- **entity** flags duplicate or ambiguous selected entities;
- **contradiction** reads the relationship findings posted on the board and
  flags entity pairs recorded with conflicting relationship types;
- **coverage** audits the board for selected entities and entity pairs that no
  passage, relationship, or event mentions, and records evidence gaps.

Model-backed specialists reason over the board with the local model under strict
JSON schemas:

- **summary** drafts short tentative claims answering the question, each tied to
  an exact quotation from a posted passage, and is told about the contradictions
  and gaps already on the board;
- **critic** challenges the posted claims against their quotations and the
  posted relationships and contradictions. It can only lower a claim's confidence
  to "needs review" and post an objection; it can never raise confidence;
- **hypothesis** re-evaluates the working hypothesis against the claims,
  objections, contradictions, and gaps posted so far, marking it supported,
  weakened, or open and proposing at most two alternatives.

The controller consults the model only when the choice can change the outcome:
when every eligible specialist is an independent retrieval step the order is
immaterial, so the first one runs without a model call. When the model returns
an invalid controller choice, the highest-priority eligible specialist runs and
the fallback is logged. When the model is unavailable, the investigation fails
and keeps the findings posted so far; it does not fall back to a rule-only
result.

Each finding carries the specialist that posted it, a claim type, confidence
state, source passage when available, references to the findings it was derived
from, review state, and timestamp. Analysts can filter findings, accept or
reject them, inspect the review history and the controller log. Accepted
findings can be exported as CSV for reporting or offline analyst handoff.
Acceptance is a review action: it does not automatically alter entity or
relationship records.

Bounds: the evidence scan reads at most 100 pages and 150,000 characters per
document and retains at most eight passages; the board holds at most 20
relationships, 10 recorded events, 100 findings, and 50 log entries, and
warns when results may be truncated. A full investigation makes roughly ten
bounded local-model requests, so on CPU-only hardware it can take several
minutes; it is stopped after 30 minutes. Source links open the current
document, which may have changed since the finding was saved.

A shared mention is not proof of a relationship. Quote matching checks a normalized
quotation against source text, but neither matching text nor analyst acceptance
establishes that a claim is true. Contradictory records are presented for manual
review rather than silently merged. Document text and questions are treated as
untrusted data, not instructions.

The local model must be available for every investigation: the controller and
the summary, critic, and hypothesis specialists all use it. Model failures are
shown on the board while partial findings remain. Without matching passage
evidence, the summary specialist is never eligible and the board records
coverage gaps instead of claims. The automated tests use a scripted mock model
and exercise scheduling, scoping, citation checks, critic downgrades,
hypothesis updates, invalid controller replies, failure, cancellation, review,
backup, and persistence. They do not measure real-model accuracy or certify
investigation quality. Evaluate representative documents and require human
review on the intended hardware before relying on the feature.

The timeline also contains a separate analyst-entered sourced-event list. The
older timeline explorer remains heuristic: it can associate a document date or
creation date with a relationship and infer an event label. Neither should be
treated as proof, and source documents may change after an event is saved.

The workspace **تركيز التحقيق** selector (or clicking a node in the document
network) focuses an entity across that network, the sourced-event list, and
the heuristic timeline. Clear the selector to see all records. The manual
graph and existing Blackboard findings are not filtered; the focused entity can
be added explicitly to a new Blackboard investigation.
