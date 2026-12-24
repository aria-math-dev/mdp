# Vitalis

Simple records, serious privacy. A family health record that turns a lab report into three
groups (**maintain**, **improve**, **act now**), checks medicines for danger, and works with
no internet.

> **Prototype.** The medical content (test limits, medicine rules, translations) has not been
> reviewed by a doctor, pharmacist or native medical translator. Do not use it for real care
> until it has.

## Run it

```bash
npm install
npm run dev        # development
npm test           # unit tests
npm run build      # installable app in dist/
npm run preview    # serve dist/
```

Host `dist/` on any static HTTPS host, open it on a phone and choose "Add to Home Screen".
After the first visit it works offline. `npm run build:preview-page` makes a cut-down demo.

## What is where

| Slide | Code |
|---|---|
| Three-tier report | `src/core/labs.ts`: 27 tests, limits, advice, the `judge` rule |
| Photo / PDF reading and manual correction | `src/core/extract.ts`, `src/views/Reports.tsx` |
| Medicine information, age limits, interactions | `src/core/meds.ts`, `src/core/more.ts`: 114 medicines for 44 illnesses, main warnings compared with US labels (`src/core/labels.ts`), not reviewed by a clinician |
| How medicines work, moving pictures, age rows, study results (all 114 medicines) | `src/core/works.ts`, `src/views/Scene.tsx`, `src/core/studies.ts`, `src/core/studies-more.ts` |
| Body heatmap | `src/views/Body.tsx` |
| Health timeline | `src/views/Trend.tsx` |
| Immunization schedule | `src/core/vaccines.ts` |
| Offline emergency QR | `src/core/emergency.ts` |
| Encryption, biometric unlock, backup | `src/core/vault.ts` |
| Time-limited doctor access | `DoctorView` in `src/views/Settings.tsx` |
| Languages (English, Hindi, Tamil) | `src/i18n.ts` and the text beside each test and medicine |

## Rules the code keeps

- If our range and the range printed on the report disagree, the more cautious one wins.
- Under 18 or pregnant: no "healthy" verdict without the range printed on the report.
- A medicine not in the list is shown as **not checked**, never as safe.
- Numbers read from a file are never saved until a person confirms them.
- The browser blocks connections to every other server (Content-Security-Policy in `vite.config.ts`).

## Where it differs from the first version of the slides, and why

`Vitalis_corrected.pptx` already has these corrections.

| First slides said | App does | Why |
|---|---|---|
| XGBoost protects the database | AES-256-GCM, key wrapped with PBKDF2 | XGBoost predicts; it cannot encrypt or protect anything |
| AI-trained report simplifier | Fixed, readable limits | There is no labelled data to train on, and every verdict can be checked |
| Google login | Passphrase, fingerprint or face | A login needs a server and internet; the slides also promise neither |
| Face scan matched to Aadhaar | Not built | Needs UIDAI approval; it cannot be done by an app alone |
| ABHA linking | Stores the 14-digit number only | Real linking needs ABDM registration and certification |
| "Government verified" medicine data | Marked as not reviewed | No official source is connected |
| Reminders | Calendar file with daily alarms | A web app cannot ring reliably while closed without a server |

The emergency QR is readable by anyone who scans it. That is its purpose, and its cost.

## Sources

- [National Immunization Schedule, MoHFW](https://www.mohfw.gov.in/sites/default/files/National%20Immunization%20Schedule.pdf)
- [HPV campaign, PIB, February 2026](https://pib.gov.in/PressReleasePage.aspx?PRID=2234009)
- [2023 AGS Beers Criteria summary, AAFP](https://www.aafp.org/afp/2024/0400/practice-guidelines-inappropriate-medication-use-older-adults) (medicines to avoid after 65)
