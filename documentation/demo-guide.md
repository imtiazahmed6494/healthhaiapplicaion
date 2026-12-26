# Demo guide

A demonstration of about ten minutes. It follows the core scenario of the plan: a user reports a
concern, the app checks for warning signs, looks at earlier records if allowed, searches approved
sources, answers carefully and asks before saving.

**Use invented people and details only.** Messages go to Google, and administrators can see all records.

Use the [public site](https://imtiazahmed6494.github.io/healthhaiapplicaion/), or start the app on your own
computer. Both share the same accounts and records. The button **English / বাংলা** changes the language.

## Before the day

Do these steps once, at least a day early.

1. **Check the AI.** Log in, open **Assistant** and ask *What can help me sleep better?* If an answer
   marked "Written by AI" appears, the key works. If not, see [If something goes wrong](#if-something-goes-wrong).
2. **Add a medical document.** Log in as **Administrator** and open **Admin > Documents > Add medical
   document**. For example, use MedlinePlus's [Headache](https://medlineplus.gov/headache.html) page:
   - Title: `Headache`
   - Source name: `MedlinePlus, National Library of Medicine`
   - Web address: `https://medlineplus.gov/headache.html`
   - Text: copy only the summary at the top of that page, not the linked articles.

   Save, press **Read the text** to check it, then **Approve**.
3. **Create a demo user.** Choose **Create an account** on the login page and use an invented address such
   as `demo.user@example.com`. Then, as Administrator, open **Admin > Users** and press **Approve**.
4. **Give the demo user a history.** Log in as that user and open **Health records**:
   - Allergies: `Penicillin`, moderate, `Skin rash`.
   - Incidents: `Headache after a long bus journey`, a date about three months ago, mild, lasted
     `4 hours`, with the symptom `headache`.
5. **Leave the AI permission off** in **Settings**. You turn it on during the demo.
6. Go through the whole demo once. Afterwards delete that chat under **Past chats** and the incident it
   saved, and turn the permission off again.

## Ten minutes before

- Open the public site and log in. After a quiet period, the free server needs about a minute to start.
- Open a second window in private mode and log in there as Administrator.
- Keep [testing.md](testing.md) open in case someone asks how it was tested.

## The demonstration

| Step | Do this | Say this |
| --- | --- | --- |
| 1. Records | Show **Dashboard**, **Health records** and **Timeline** | Each record shows who entered it and that no clinician verified it. |
| 2. No permission | In **Assistant**, ask *Did I have a headache before?* | The assistant cannot see records. It is off until the user agrees. |
| 3. Permission | In **Settings**, read the text and press **I agree, turn on** | The user decides, and can turn it off at any time. The server checks this, not only the AI. |
| 4. Core scenario | Start a **New chat**: *I have had a mild headache since this morning. Did I have this before, and what can cause it?* | One orchestrator lets the AI use a few fixed tools. It cannot run SQL or choose a user. |
| 5. Transparency | Open **Your records it read**, then **Read the passage** under **Medical sources** | The server removes any source that the AI made up. |
| 6. Confirmation | Write *Please record today's headache*, check the card and press **Save to my records** | Nothing is saved until the user confirms. Show the new entry in **Timeline**. |
| 7. Warning sign | Write *I have chest pain* | Fixed rules answer at once, without the AI. The rules are examples and need a clinician's review. |
| 8. Limits | Ask *How many mg of paracetamol should I take?* | It does not give a dose. An output check stops common unsafe answers. |
| 9. Doctors | In **Doctors**, open a sample doctor and send a request. In the administrator window, open **Admin > Requests** and press **Confirm** | The doctors are invented and labelled as samples. |
| 10. Administrator | Show **Admin > Users** and **Admin > Documents** | A person approves every account and every medical source. |

AI answers differ each time. In step 4 the AI may leave out a record or a source. If so, ask directly:
*Please look in my records* or *What do the approved documents say about headache?*

## If something goes wrong

| What you see | What to do |
| --- | --- |
| The login page waits | The server is starting. Wait a minute. |
| "The AI service is too busy" | Google is overloaded. Wait a moment and send it again. The message is still in the box. |
| "The AI service has reached its limit" | The free quota is used up. Show steps 1, 3, 7, 9 and 10, which need no AI. |
| "The AI assistant is not set up" | The key or the model name is wrong. Check `LLM_API_KEY` and `LLM_MODEL` in Render, or in `backend\.env` on your computer. |
| "It searched the approved medical documents, but cited none" | Ask about the topic of the approved document. |
| "I could not give a suitable answer" | The output check stopped the answer. That is a good moment to explain it. |
| No internet | Steps 1, 3, 7, 9 and 10 also work on your computer with a local database. See the [README](../README.md#setup). |

## Questions you may get

- **Is it a doctor?** No. It does not diagnose or prescribe, and it is not clinically validated.
- **Who can see the records?** The user and the app's administrators. Doctors see only the requests sent
  to them. Records reach Google only with the user's permission. Chat messages always do, unless they
  match a warning sign.
- **What is not finished?** The full safety engine (Phase 6), an evaluation with labelled cases, a
  clinician's review, and password reset emails on the public site.

## Afterwards

Log in as the demo user and choose **Settings > Delete account**. This removes its records and chats.
