# News pickup rules (agreed 2026-11-30)

## Skip
- Old, pinned or already handled posts
- Photo galleries, wishes, promos, show clips, memes
- Captions too vague to tell what happened
- Sensitive topics: deaths, suicide, crime accusations, children, religion or caste conflict, elections (including results)

## What makes a story worth posting
Every story gets an appeal rating. Only 2 and 3 are posted (urgent alerts always qualify). Higher appeal goes first.

| Appeal | Meaning | Examples |
|---|---|---|
| 3 | Makes people stop and tap: hits their day or wallet, surprises them, or gives local pride | Rain or school holiday, price change, new Chennai service, big sports win, major film news, a remarkable local feat |
| 2 | Clearly interesting to many | A decision with real effects, a record, a first, a big upcoming vote or release |
| 1 | Routine | Statements, reactions, meetings, one leader criticising another |
| 0 | Dull or procedural | Notices, minor events |

- Ask: would someone in Chennai send this to a friend?
- Interest never overrides the skip rules, and the headline never promises more than the source says

## Score (minimum 2 points, highest first)
| Signal | Points |
|---|---|
| Appeal rating | +3 per step |
| Chennai news (top priority) | +5 |
| Affects daily life in Tamil Nadu (weather, school holidays, power, transport, government orders) | +3 |
| Two or more channels report it | +3 |
| Politics (all politics is allowed unless it hits a skip rule) | +2 |
| Likes and comments rising faster than usual for the channel | +2 |
| Tagged breaking, such as #JUSTIN | +1 |
| Major national, sports, cinema or price news | +1 |

## Timing and balance
- Up to 50 posts per rolling 24 hours (Instagram's limit), about 3 per hour
- Ordinary news waits 30 minutes; urgent weather or transport alerts go at the next check
- No politics cap; at most 8 cinema posts a day
- Nothing 11 pm to 6 am IST except urgent alerts
- Same story from several channels is posted once

## Headline and caption detail
- Put the most recognisable names in the headline: people, party, place or team. Prefer "Modi Meets Kanimozhi" to "PM Modi Meets Women MPs".
- If not every name fits, use the one or two readers know best and list the rest in the caption
- The caption adds the other names, the place and what happened
- Use only names stated in that post's caption; never add names from memory or guesswork
- Names do not override the skip rules

## Caption style
- Opens with a one-line hook that makes people stop scrolling (a striking fact or a question), with an emoji
- Then explains the story in full for someone who knows nothing about it: what happened, where (area, city, district), when, who is involved, how it happened, and what happens next, in short paragraphs with an emoji at the start of each
- Uses only facts from that post's caption; if something (when, how) is not stated, it is left out, never guessed
- Ends with one short question that invites comments, for example "Have you seen this in your area? 👇"
- At most 1000 characters before the tags; restrained emojis for serious news
- Use only facts from that post's caption, and attribute claims to who made them
- Never name the source channel; the source goes only in the log sheet
- No exaggeration or bait
- The script adds the five tags and ends the caption with a follow line and emojis

## Headline and sub-text on the card
- Headline: punchy, ONE line of at most 26 characters, with an active verb and the key name; shown in black on a yellow box
- Sub-text: at most 2 short lines (50 characters) that add context, using only facts from that post's caption
- Photo: a free stock photo of the story's place, object, animal or scene is found by a short English search phrase; never a person's face, so the wrong person can never appear
- No teaser that the card or caption cannot back up

## Follow line on the card
- Every card ends with a short, light follow line from `follow-lines.json`, in turn, as small plain black text
- Urgent alerts use the plain line, not a joke
- Humour never targets a person, group, religion, party or the news itself

## SEO tags
- Exactly 5 per post, shown as `[tag, tag, tag, tag, tag]` above the follow line
- Phrases people in Chennai and Tamil Nadu would search, such as "Chennai news today" or "Tamil Nadu politics"
- At least 2 local (Chennai or Tamil Nadu); the rest name the people, place or topic in that post's source
- Locally engineered: the exact area or district, the city, the topic, and how people in Tamil Nadu search for it (Tamil words in English letters are fine, for example "Chennai seithigal")
- No names or places the story does not involve

## Sources and rotation
- The 20 channels in `sources.json`, 4 fetched per run in turn (each about every 100 minutes)
- Channels behind the last 5 posts wait while another channel has an eligible story
- A post is used only if Instagram lists that channel as its owner; the source is re-checked on Instagram and screenshotted before posting
- Every post is logged to the Google Sheet

## Accuracy
- Report only what the caption says; attribute claims and allegations ("X says")
- An allegation is never stated as fact: the headline itself says who alleges it, for example "Ramesh Alleges Shah Block"
