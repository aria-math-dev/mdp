# Vitalis

**Simple records, serious privacy.**

**[Open the live app](https://vitalis-family.vercel.app/)** · [GitHub Pages mirror](https://aria-math-dev.github.io/mdp/) · [Deploy your own copy](#deployment-and-offline-use)

No sign-up is needed, and the demo with sample data lets you look around without entering real records.

Vitalis is an offline-first, multilingual family health-record application. It helps families organise medical reports, understand recorded laboratory results, keep track of medicines and vaccinations, and carry essential information for emergencies — without requiring a server or an account.

> [!IMPORTANT]
> **Academic / student prototype.** Vitalis is not a medical device or medical service. Its laboratory reference ranges, medicine rules and translations have not been independently reviewed by a clinician, pharmacist or native medical translator. Do not use it to make real treatment decisions, change medicines or substitute for professional medical care. Its encryption has not been independently security-audited.

## About

A lab report is hard to read if you are not a doctor, and a family's reports, medicines and vaccination dates usually end up scattered across paper and phones. Vitalis keeps them in one place and explains them in plain words, in English, Hindi or Tamil.

It is meant for families who look after each other's health, including older relatives who need larger text and a simpler screen. Add a report and each result is sorted into **maintain**, **improve** or **act now**. Add medicines and it warns about known interactions in its catalogue. For emergencies, it makes a card with a QR code that works offline.

The records are encrypted and stay on the device. There is no account, and no server that receives them.

## What Vitalis does

| Capability | Description |
| --- | --- |
| Laboratory reports | Organises results into three understandable groups: **maintain**, **improve** and **act now**. |
| Document capture | Reads photos, PDFs and text using local document processing and OCR; extracted values must be reviewed before saving. |
| Medicine information | Includes a catalogue of 114 medicines across 44 illnesses, with age considerations, interaction checks, educational explanations and study references. |
| Health history | Presents report trends over time and a visual body map of relevant results. |
| Family profiles | Supports up to four family members, with separate reports, medicines and vaccination records. |
| Medicine reminders | Tracks scheduled and recorded doses and can export calendar alarms for the device's calendar. |
| Immunisation | Includes a childhood vaccination schedule. |
| Emergency access | Generates an offline emergency card and QR code with selected essential information. |
| Record sharing | Supports encrypted backups and encrypted person-to-person record files. |
| Doctor view | Provides a temporary, read-only on-device view of selected records, which locks automatically when its timer ends. |
| Accessibility | Offers English, Hindi and Tamil, larger text, light/dark appearance and a simplified interface. |

## How it works

1. Open Vitalis in a supported browser or install it as a progressive web app (PWA).
2. Create a local vault and a family profile, or explore the sample-data demo.
3. Upload a laboratory report, enter results manually, or add medicine and vaccination records.
4. Review and correct extracted information before saving.
5. Explore report categories, trends and medicine information. Share or back up records only when needed.

Vitalis uses **deterministic, readable rules**, not a trained diagnostic machine-learning model. The implementation currently includes 27 laboratory tests.

## Privacy and security design

Vitalis processes and stores health records locally. It does not require Google login, a cloud database, a medical API or an internet connection for the core installed app.

- **Encrypted vault:** a random 256-bit data key protects records with AES-GCM; the key is wrapped using a passphrase-derived key (PBKDF2). Encrypted records are stored in IndexedDB when available.
- **Optional device unlock:** WebAuthn PRF can enable biometric/device-authenticator unlock on supported browsers and devices.
- **Automatic locking:** the app locks after five minutes of inactivity.
- **Local processing:** OCR and PDF processing are bundled with the application.
- **Network restrictions:** the full production build applies a Content Security Policy restricting outbound connections.
- **Data portability:** encrypted backup files can be exported, and individual family records can be shared as encrypted files with a separate code.

### Important privacy trade-offs

- A passphrase cannot be reset by a server. Keep encrypted backups in a safe location.
- A few non-identifying preferences and reminder times are kept outside the vault. Calendar alarms may sync through the user's calendar provider, but do not name a person or medicine.
- The emergency card and its QR code are intentionally **not encrypted** so a helper can read them. Anyone with access to the card or code can read its contents.
- Someone with the passphrase, or access to an unlocked device, can view records. Clearing browser data can remove the locally stored vault.
- Initial app downloads and updates use the internet; hosting providers may receive normal website-visit metadata. External source links open separate websites.

See the in-app privacy page and [privacy implementation](src/core/privacy.ts) for more detail.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, CSS |
| Build | Vite |
| Offline installation | Vite PWA plugin, service worker, Web App Manifest |
| Document processing | Tesseract.js, PDF.js |
| Local data | IndexedDB, Web Crypto API |
| Device authentication | WebAuthn PRF (where available) |
| QR generation | qrcode-generator |
| Testing | Vitest |
| Deployment | Vercel, GitHub Pages |

## Getting started

### Prerequisites

- Node.js 22 (the version used by the GitHub Actions workflow)
- npm
- A modern browser with Web Crypto support; HTTPS or localhost for secure-context browser features

### Local development

```bash
git clone https://github.com/aria-math-dev/mdp.git
cd mdp
npm ci
npm run dev
```

Open the local URL printed by Vite.

### Build and test

```bash
npm test           # run the automated tests
npm run build      # type-check and create the full production PWA in dist/
npm run preview    # serve the production build locally
```

For a smaller hosted demonstration without the full service worker and OCR asset bundle:

```bash
npm run build:preview-page
```

This creates the preview build in `dist-page/`.

### Deployment and offline use

| Live copy | Address |
| --- | --- |
| Vercel | <https://vitalis-family.vercel.app/> |
| GitHub Pages | <https://aria-math-dev.github.io/mdp/> |

Records stay in the browser, separately for each address. A vault created on one copy does not appear on the other; use an encrypted backup to move it.

To put your own copy online:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Faria-math-dev%2Fmdp)

No environment variables or database are needed. The build command is `npm run build` and the output folder is `dist`; [vercel.json](vercel.json) adds the security headers. Any other static HTTPS host works too: upload `dist/`.

On a supported mobile browser, use the install option or **Add to Home Screen**. After the first successful load and caching of the app, core features work offline.

The repository also includes a manually triggered [GitHub Pages workflow](.github/workflows/pages.yml) that installs dependencies, runs tests, builds the application and deploys the production output.

## Repository structure

```text
mdp/
├── src/
│   ├── core/                 # Domain rules, encryption and document processing
│   ├── views/                # App screens and interactive user interface
│   ├── App.tsx               # Application shell and navigation
│   ├── i18n.ts               # Interface translations
│   └── styles.css            # Application styling
├── tests/                    # Automated tests for core logic and safeguards
├── scripts/                  # OCR asset preparation
├── public/                   # Icons and static assets
├── docs/                     # Checked-in static site build
├── .github/workflows/        # GitHub Pages deployment
├── Vitalis_corrected.pptx    # Corrected project presentation
├── package.json              # Dependencies and scripts
└── vite.config.ts            # Build, PWA and test configuration
```

## Key implementation areas

| Component | Source |
| --- | --- |
| Report rules and laboratory ranges | [labs.ts](src/core/labs.ts) |
| Photo, PDF and text extraction | [extract.ts](src/core/extract.ts), [Reports.tsx](src/views/Reports.tsx) |
| Medicine catalogue and interaction rules | [meds.ts](src/core/meds.ts), [more.ts](src/core/more.ts), [labels.ts](src/core/labels.ts) |
| Medicine explanations and study references | [works.ts](src/core/works.ts), [Scene.tsx](src/views/Scene.tsx), [studies.ts](src/core/studies.ts), [studies-more.ts](src/core/studies-more.ts) |
| Body map and report trends | [Body.tsx](src/views/Body.tsx), [Trend.tsx](src/views/Trend.tsx) |
| Vaccination schedule | [vaccines.ts](src/core/vaccines.ts) |
| Emergency QR | [emergency.ts](src/core/emergency.ts) |
| Encryption and local storage | [vault.ts](src/core/vault.ts) |
| Record sharing and backup | [share.ts](src/core/share.ts), [backup.ts](src/core/backup.ts) |
| Reminders and calendar alarms | [remind.ts](src/core/remind.ts), [calendar.ts](src/core/calendar.ts) |
| Language support | [i18n.ts](src/i18n.ts) |
| Automated tests | [tests/](tests/) |

## Safety rules and limitations

The application is deliberately cautious about incomplete information:

- When its reference range and the range printed on a report disagree, the more cautious result takes priority.
- For people under 18 or who are pregnant, it does not give a healthy verdict without a printed reference range.
- Medicines absent from the catalogue are marked **not checked**, rather than automatically considered safe.
- Numbers extracted from documents are not saved until a person confirms them.
- Reminder notifications are not guaranteed when the web app is closed; calendar export is provided as an alternative.
- No government verification, Aadhaar identity matching or live ABHA integration is implemented. An ABHA number can be recorded locally.

These safeguards do not constitute clinical validation.

## Relationship to the project presentation

The [corrected Vitalis presentation](Vitalis_corrected.pptx) reflects the implemented prototype, rather than unsupported claims in the original concept.

| Original concept | Implemented approach |
| --- | --- |
| XGBoost database protection | AES-GCM encryption with a passphrase-derived key |
| AI-trained medical report simplifier | Transparent, deterministic report rules |
| Google login | Local passphrase and optional device-authenticator unlock |
| Face matching with Aadhaar | Not implemented |
| ABHA integration | Local storage of an ABHA number only |
| Government-verified medicine information | Educational catalogue with explicit review limitations |
| Always-on medicine alarms | In-app reminders and calendar export |

## Reference material

- [National Immunization Schedule — Ministry of Health and Family Welfare](https://www.mohfw.gov.in/sites/default/files/National%20Immunization%20Schedule.pdf)
- [HPV vaccination campaign — Press Information Bureau, February 2026](https://pib.gov.in/PressReleasePage.aspx?PRID=2234009)
- [2023 AGS Beers Criteria summary — American Family Physician](https://www.aafp.org/afp/2024/0400/practice-guidelines-inappropriate-medication-use-older-adults)

---

**Vitalis is a prototype for accessible, privacy-conscious family health-record management.** Clinical review, translation review, security auditing and real-world validation are necessary before use in medical care.
