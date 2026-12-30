# Chrome Web Store listing

Copy these answers into the Chrome Web Store Developer Dashboard.

## Before you submit

- Enable billing for the Gemini API key. Under the free plan, Google may let human reviewers read submitted text, which conflicts with the store's Limited Use policy.
- Then set `USES_PAID_GEMINI` to `true` in `app/(landing)/privacy/page.tsx`, update the date in that file and deploy it. This changes the Gemini paragraph and adds the Limited Use statement the store asks for.
- Check that https://rezzyt.vercel.app/privacy opens without signing in.

## Package

Run this in Windows PowerShell from the project folder:

```powershell
tar.exe -a -cf chrome-store/resumeai-extension.zip -C extension manifest.json background.js panel.css panel.html panel.js site.js icons
```

For each later update, increase `version` in `extension/manifest.json` first.

## Store listing

**Description**

Tailor your résumé to a job without switching back and forth between tabs.

Open the side panel on any job post, highlight the job description and click "Use selected text". Choose your résumé, and ResumeAI opens with everything filled in.

- Add the job description by selecting it on the page or pasting it
- Save the link to the job post automatically
- Remember your résumé on your computer, if you want to
- Send several jobs in a row without choosing your résumé again

On the ResumeAI website you can then see how well your résumé fits the job. With a free account you also get a tailored résumé, a cover letter and a tracker for your applications. The website uses AI, so check every draft before you send it.

The extension reads a page only after you click its icon there.

**Category:** Workflow & Planning (or the closest one offered)

**Language:** English

**Images:** `screenshot-1.png`, `screenshot-2.png` and `screenshot-3.png` (1280 x 800), and `promo-tile.png` (440 x 280). The store icon is `extension/icons/128.png`.

## Privacy tab

**Single purpose**

Send a job description and the user's résumé from a job post to the ResumeAI website, so the user can tailor the résumé to that job.

**Permission justifications**

| Permission | Justification |
| --- | --- |
| `activeTab` | Gives access to the current tab only after the user clicks the extension's icon. It is used to read the text the user selected and the address of the job post. |
| `scripting` | Reads the text the user has selected on the page when they click "Use selected text". It runs one short function that is included in the extension. |
| `sidePanel` | Shows the form beside the job post, so the user does not have to switch tabs. |
| `storage` | Holds the job description, link and résumé until the website has used them, keeps unfinished text, and remembers the résumé if the user ticks that option. |
| Host access to `https://rezzyt.vercel.app/*` | A content script on the ResumeAI website passes the job description, link and résumé to the form there. It does not run on any other site. |

**Remote code:** No, I am not using remote code.

**Data usage:** Tick these, then the three certifications if they are true:
- Personally identifiable information (a résumé contains a name and contact details)
- Website content (the selected text and the job link)

**Privacy policy:** https://rezzyt.vercel.app/privacy
