# BLACK LOTUS / NOIR — Manual Playtest Guide

**Purpose:** Final human QA for the Early Access build. This guide is a test plan, not a claim that the tests have passed.

## Test environment

- Live URL: https://black-lotus-noir.onrender.com
- Repository: https://github.com/tanvirsparklegifts/black-lotus-noir
- Expected no-key mode: scripted offline dialogue in English and Bangla, plus browser-native speech where the device supports the selected locale.
- Authenticated active case progression is stored in the Supabase session; the local archive and preferences remain in browser storage. Do not clear site data until the archive, sign-out/re-login, and refresh checks are complete.

## Case sequence

The client has a local starter case, **The Black Lotus Smuggling Ring** (Julian Vance). The New Case endpoint rotates between two server fallback cases:

1. **The Ashes of Pier 9** — Evelyn Cross.
2. **The Last Train at Blackwater** — Mara Voss.

If an earlier save exists, the game resumes it. Record the case title shown in the header before starting. Use **New Case** to move to the fallback cases.

## Core success path — each case

1. Confirm the case title and suspect name are visible.
2. Ask for the suspect's timeline / alibi.
3. Open **OPEN DOSSIER** and confirm only the first two exhibits are recoverable.
4. Present one recovered exhibit and ask the suspect to explain it.
5. Confirm the third exhibit becomes available only after a valid exhibit is presented.
6. Present the third exhibit and ask a specific contradiction question.
7. Confirm the dossier shows all three exhibits as recovered and presented.
8. Ask for the truth / confession in the selected language. In Bangla, try **সব খুলে বলুন**.
9. Confirm the success dossier appears and the verdict text is shown.
10. Select **REVIEW EVIDENCE**, then **FINISH CASE**.
11. Open the archive and confirm the file appears under **Completed**.

## Additional regression checks

- **Evidence gate:** Before all three exhibits are discovered, a confession request must not end the case successfully.
- **Multilingual text:** Test each selected language with a detective question and verify the suspect response stays in that language. Gemini text quality can vary by language; do not assume the 132-language TTS list guarantees identical text-model quality.
- **Multilingual TTS:** Test representative scripts/locales across the 132-language Gemini 3.8 Flash TTS catalogue, including Bangla, English, Hindi, Arabic, Chinese, Japanese, Spanish, French, and an additional regional/minority language. Confirm audio starts, matches the transcript language, and does not silently use another locale.
- **Offline fallback:** Confirm scripted dialogue remains in Bangla or English. Other languages require Gemini AI; do not silently accept an English fallback as multilingual success.
- **Second case:** Use **New Case** and repeat the core success path for the other server fallback case.
- **Replay:** Choose **REPLAY CASE** and confirm evidence discovery / presentation state resets.
- **Refresh persistence:** Refresh the page during an active case; confirm the same case, transcript, and evidence state return.
- **Archive resume:** Resume an active archived case and confirm the transcript and evidence state are restored.
- **Failure state:** In a separate run, deliberately exhaust patience or raise suspicion; confirm the failure dossier appears and the case can be replayed.
- **Voice fallback:** Enable voice. If the browser/device has a matching speech voice, confirm it speaks in the selected language; if no matching voice is installed, confirm the app reports the limitation and text gameplay remains available.
- **Mobile layout:** Test on a narrow phone viewport; confirm controls, dossier drawer, evidence cards, and archive remain usable.
- **Desktop layout:** Test a wide viewport; confirm no overlap, clipped controls, or horizontal scrolling.

## Defect report template

For each defect, record:
- Case title and suspect
- Device / browser / viewport
- Language and voice settings
- Steps to reproduce
- Expected result
- Actual result
- Screenshot or short screen recording, if available

## Pass criteria

A case passes only if the player can discover all three exhibits, present them, reach the evidence-gated ending, close the case, find it in the completed archive, and resume/replay without losing the expected state.

Do not label the game Public Beta or Production Ready until these human checks and the separate release blockers in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) are complete.
