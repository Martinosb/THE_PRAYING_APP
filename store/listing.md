# The Praying App: store listing

Everything to paste into App Store Connect and Google Play Console. Placeholders in [BRACKETS] need your input.

## Text

| Field | Where | Limit | Text |
| --- | --- | --- | --- |
| App name | Both | 30 | The Praying App |
| Subtitle | App Store | 30 | Your private prayer book |
| Short description | Google Play | 80 | A private prayer journal. Pray one request at a time and remember answers. |
| Promotional text | App Store | 170 | Your prayers stay on your phone. No account, no ads, no tracking. Pray one request at a time, keep a gentle daily rhythm, and remember how God answers. |
| Keywords | App Store | 100 | prayer,prayer journal,bible,devotion,christian,faith,prayer list,gratitude,quiet time,reminder |

### Full description (both stores)

```
A quiet place to carry your prayers, and nobody else can read them.

The Praying App keeps everything on your phone. There is no account to create, nothing is uploaded, and there are no ads or tracking. Your prayers are between you and God.

PRAY ONE AT A TIME
Today shows a deck of the prayers waiting for you. Pinned requests come first, then the ones you have not prayed for in the longest time. Swipe right when you have prayed, or left to skip it for today.

A FOCUSED PRAYER TIME
Pray mode is a calm, full-screen space with one request on each page, its scripture, and a gentle prompt. Begin with three slow breaths, add a note as you pray, and use the optional quiet timer. Your praying time is logged for you.

KEEP WHAT'S ON YOUR HEART
Organise requests into categories, pin the important ones, and attach scripture. Search by title, details or verse. Mark a request answered, and write the testimony while it is fresh.

A RHYTHM WITHOUT GUILT
Set a weekly goal and build a streak that gives you a grace day each week. Earn milestones, see a calendar of the days you prayed, and get a short look back at your week. Reminders name a request that is waiting, and a privacy option hides the title on your lock screen.

REMEMBER HOW GOD ANSWERS
Answered prayers become testimonies you can read again and share as image cards.

YOURS TO KEEP
Save a backup file and restore it on a new phone, with an optional password so only you can open it. Make a printable PDF prayer journal, or a spreadsheet of your requests and prayer history.

PRIVATE BY DESIGN
No account. No servers. No analytics. No advertising. Your prayers never leave your phone unless you choose to export them.
```

### What's new (version 1.0.0)

```
The first release. A private prayer book that lives entirely on your phone, with daily prayer, reminders, streaks, answered prayers, and backup and export tools.
```

## Store settings

| Setting | Suggested value |
| --- | --- |
| Category | Lifestyle (primary). App Store alternative: Reference. |
| Price | Free |
| Age rating | Everyone / 4+. No user-generated content shared with others, no ads, no purchases, no web access. Answer the questionnaires honestly. |
| Support URL | [YOUR SUPPORT PAGE OR CONTACT PAGE] |
| Privacy policy URL | [WHERE YOU HOST store/privacy-policy.md] |
| Copyright | [YEAR] [YOUR NAME OR ORGANISATION] |
| Bundle ID / package | com.connexional.stillhour (permanent once published) |

## Privacy declarations

**Apple, App Privacy:** choose **Data Not Collected**. The app has no accounts, servers, analytics or third-party SDKs that collect data.

**Google Play, Data safety:**
- Does your app collect or share any of the required user data types? **No.**
- Is all of the user data collected by your app encrypted in transit? Not applicable (no data collected or sent).
- Do you provide a way for users to request that their data be deleted? Not applicable. Deleting the app deletes all data, and none is held elsewhere.

**Export compliance (Apple):** the app encrypts user-chosen backup files with XChaCha20-Poly1305. Answer the encryption questions in App Store Connect carefully, and update `ITSAppUsesNonExemptEncryption` in `app.json` to match your answer. It is currently `false`, which may no longer be accurate. See Apple's export compliance documentation.

## Notifications

The app asks permission to send local reminders. No server sends notifications. Describe this as "Daily prayer reminders you set."

## Screenshots to prepare

Take these from a real device or simulator, not the web build. Suggested set: Today deck, Pray mode, Requests, a request's detail, Journey (streak and milestones), Answered and testimonies, Settings → Backup, dark mode.

| Store | Required sizes |
| --- | --- |
| App Store | iPhone 6.9-inch (for example 1320 × 2868) and 6.5-inch; iPad 13-inch if you keep `supportsTablet` on |
| Google Play | 2 to 8 phone screenshots (minimum 320 px, 16:9 or 9:16); feature graphic 1024 × 500; app icon 512 × 512 |

## Notes for the reviewer

```
No account or login is needed. Open the app, complete the short welcome, and everything works offline. To see the main features, add a request with the + button on Today and tap Pray. Reminders are local notifications; permission is requested when you add one in Settings.
```
