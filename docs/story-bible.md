# Mogumogu Story Bible

Continuity, cast, arcs, and dated plans for Mogumogu's serial pieces.
Established facts below come from the sixteen pieces
(2026-12-21 – 2027-01-02; the Jan 2 double is written and local, not
yet pushed — everything through Jan 1 is pushed); everything after
that is plan, not canon, until a piece is published.

## 1. Premise and how to use this bible

Mogumogu is a set of parallel serials on separate schedules (slate
below), not a pile of disconnected scenes. The same
characters live day to day: they remember past events, make plans with
actual dates, and those plans actually happen on schedule. Cameos cross
between storylines — it is one small world.

Rules of use:

- **Before writing a piece:** check the timeline (§4), the plans ledger
  (§6), and open threads (§7). If a dated plan falls on the piece's
  date, the piece must honour it (or explicitly reschedule it in-story).
- **After publishing a piece:** add its events to the timeline, tick off
  or add ledger entries, and update open threads. Canon beats this
  document — if a published piece contradicts a plan here, fix the plan.
- **Each piece is self-contained.** A reader who missed a week must still
  be able to read today's piece as a language exercise. Callbacks are
  seasoning, never prerequisites: re-ground who/where/what in the first
  two sentences, lightly.
- **Date = story date.** A piece's `date` field is the day it happens in
  the story (and its calendar day). Seasonal events land on their real
  dates: 大晦日 on Dec 31, 初詣 on Jan 1, and so on.
- **Stakes are real but small-scale.** No melodrama for its own sake:
  a possible move, a closing store, an unsaid feeling, a decision with a
  deadline. The tension is "what will they choose," not danger.
- **Don't force characters into existing stories.** Published pieces stay
  as written until reviewed; continuity is built forward from them.

### Publishing slate — several serials, separate schedules

Multiple serials run in parallel on their own schedules, so some days
publish more than one piece. Only the main serial is the daily streak
piece; everything else is optional depth — runway, not backlog. A
missed day means one main piece behind, never a pile.

| Serial (`serial` field) | Cadence | Lane |
|---|---|---|
| **ゆい＆れん** (`yui-ren`) | **Daily — the streak piece** | Slow-burn heart arc (§5.1). Casual dialogue, plans, feelings half-said — much slower romance, subtext over beats |
| **午前二時のコンビニ** (`konbini`) | Weekly chapter (Tuesdays) | Mystery (§5.2). Polite work register, narration, 田中店長's business-polite. Each chapter covers ~a week of nights, dated its final night, so 「明日の午前二時に」 stays true in-story |
| **喫茶つき** (`cafe`) | Every other week | Slow, sensory rest beats (§5.3). Literary narration, seasonal vocab |
| **Standalones & articles** (`article`) | Weekly | Articles and narrator one-offs, no plot cargo (§5.5). Explanatory register, vocab breadth |
| **Diary / monologue** (category 日記） | Event-driven | First-person pieces inside their arc's serial, after big beats and before decisions (§5.4). A diary's `serial` is its arc's; 日記 is the category |

**Category is format only** — Conversation （会話） / Story （物語） /
Article （記事） / Diary （日記）. It says how a piece is written, not its
topic or genre; strand/topic lives in the serial. (Yui & Ren pieces are
Conversation; konbini/café/narrative one-offs are Story; explanatory
standalones are Article.)

That is roughly **9–10 pieces a week, one of them required per day**
(a 10–15 minute session). Separate schedules give the main serial
runway: it never has to carry every register or grammar point, because
each serial is a register lane — business-polite lives in the konbini,
slang in 美咲 scenes, argumentative prose in articles, literary
narration in the café.

**Difficulty rule: at least one easier piece every day.** The daily
main piece normally satisfies this. A harder piece — especially an
article-register piece — may appear only on the same day as an easier
piece, never as the day's only piece. Harder pieces are optional
stretch reading alongside the day's accessible piece, not a replacement
for it.

**Cap: three serials + articles.** Continuity load is the constraint,
not writing speed. No new serial starts until an arc concludes — the
konbini ends Jan 31 (§5.2), which frees the first slot; decide then
what replaces it (葵's next chapter, a 美咲 strand, or nothing for a
while). The weekday slate: ゆいとれん daily, konbini Tuesdays,
葵の日記 Wednesdays, irregular (after big beats), café Thursdays,
every other week, 読みもの Sundays. The home もちスケジュール
(Mochi schedule) shows the week's actual pieces day by day.

## 2. Cast

Voices are VOICEVOX defaults from `src/data/characters.ts`; the learner
can reconfigure per character, so write to the personality, not the
voice. Register matters more than voice: each character should be
recognisable from their Japanese alone.

### ゆい (Yui) — `yui`, voice ずんだもん

- Bright, energetic, spontaneous. The friend who makes the plans.
- Speech: casual, warm, sentence-final の／なあ／ね, quick invitations
  （〜ない？, 〜しよう). Says ねえ、れん。 to open.
- Wants: a life that keeps moving — plans, people, small celebrations.
  Cries at films and jokes about getting 涙もろい with age.
- Fears: things quietly ending without anyone saying so. (This is the
  arc's engine: she would rather plan a party than have a conversation.)
- Established: saw a film set in a small town's cinema with a friend on
  Dec 20 and cried at the final scene; wants to see it again with れん.
  Had leftover Christmas cake and a room needing 大掃除 on Dec 26.
  Keeps last year's letter in a box (sender not yet revealed — see §7).

### れん (Ren) — `ren`, voice 玄野武宏

- Easygoing, dry, unhurried. Goes along with ゆい's energy, answers in
  fewer words, lands the quiet joke （楽しみだね。…大掃除以外は。).
- Speech: casual, short sentences, 僕 for himself, はいはい as a fond
  surrender. Conditions attached to yeses: 「大掃除の前にケーキね」.
- Wants: のんびり — an unhurried life, warm tea, walks. Shows care by
  doing (he reserves the café, he shows up with conditions that are
  really just cake).
- Fears: being the one who changes things. He will sit on news rather
  than disturb a good routine — which is why the spring move (§5.1)
  comes out late.
- Established: no particular plans most days, and content that way.
  Helped with the Dec 27 大掃除; promised 「ケーキがあれば、また手伝うよ」.

### ゆい＆れん — relationship status

Friends. Close, comfortable, in each other's rooms and routines — and
neither has said anything. **Romance is much slower / slow-burn**
(decided Dec 27): for a long stretch they are simply good friends
whose routines fit. The reader may be slightly ahead of both of them,
but scenes must work as friendship first — bags carried, plans kept,
tea shared, nothing named and nothing forced. No confession, no
dating, no third party, and no early teasing from friends to push the
pace. A possible spring move (§5.1) eventually raises the question;
it does not rush it.

### 葵 (Aoi) — `aoi`, voice 雨晴はう

- Composed, observant night owl. Night-shift clerk at the konbini.
- Speech: polite at work （ありがとうございます), plain and direct when
  startled （あなたは、誰ですか). Notices patterns long before she
  mentions them — she watched the regular for a month before it
  「さすがに気になる」.
- Wants: to understand the man, the photo, and her mother — in that
  order, at first. Underneath: a reason to stay or go when the store
  closes (§5.2).
- Established: one of only two people who knew about the closing
  （店長と葵しか知らないはずだった). Her mother looks exactly like the
  young woman in the man's 30-year-old photo, and lives in the same
  house as 葵 in town (Dec 29). 葵 has not yet asked her about
  「プリンさん」.

### 男 (the man) — `konbini-man`, voice 玄野武宏

- Reserved, quiet, routine-bound. Same time (2 a.m.), same single
  pudding, a small nod — for a month, until Dec 22.
- Speech: polite, few words, complete sentences when he finally talks.
  「三十年前、ここで働いていたんです。彼女と一緒に」
- Established: worked at this store 30 years ago with the woman in the
  photo. Knows about the closing before it is public. Returned as
  promised and talked a little each night Dec 23–29: staff called the
  woman 「プリンさん」 for the pudding she ate on breaks; not fond of
  sweets, he always got half of hers. Asked whether 葵's mother still
  lives in town; relieved she does. Name not yet given — 葵 still has
  not asked; the reveal is a planned beat (§5.2), do not name him early.

### 店主 (café owner) — `cafe-owner`, voice 雀松朱司

- Warm, unhurried, welcoming. Older woman who has run 喫茶つき in a
  Kyoto alley for forty years.
- Speech: gentle polite （〜なんですよ, 〜くださいね). 「常連さんが、家族
  みたいなものなんですよ」
- Established: handwritten menu that changes a little each season;
  matcha cake and warm tea; an old clock; rain outside. Her parting
  line is an open invitation: 「また、迷ったら寄ってくださいね」 —
  a promise the serial will keep (§5.3, §6).
- Note: the Dec 24 narrator is an unnamed traveller （僕）. Do not
  retroactively assign that trip to れん or anyone else without a
  deliberate reveal piece.

### 語り手 (narrator) — `narrator`, voice 四国めたん

- Calm, observant, dry warmth. Narration and articles. Notices small
  details （窓の外では…), lets scenes breathe, never over-explains.
- The Christmas-morning piece is first-person （僕）: last year alone by
  a Tokyo station tree, not lonely; this year a quiet morning, a
  friend's message, warm tea. Treat this narrator persona as its own
  quiet thread; do not merge it into the cast without intent.

### Cameo bench (not yet introduced — plan, not canon)

Invented for future pieces; introduce one at a time, with a register
the main cast doesn't cover. Mark introduced here once published.

- **美咲（みさき)** — ゆい's friend, the one from the Dec 20 film;
  introduced Dec 28 by message, inviting ゆい to tea over New Year.
  Fast, slangy （〜じゃん, 〜ってば), warm. **Friend-first:** her early
  scenes are about her friendship with ゆい, purely social — no
  teasing about れん, no noticing-what-ゆい-won't-admit. That
  function, if it ever comes, is earned months later. Connection: also
  knows 葵 from school — the bridge between strands 1 and 2.
- **田中店長（たなかてんちょう)** — konbini manager, the only other
  person who knows about the closing. Businesslike polite （〜ですね,
  〜の件）, tired, decent. Function: closing-date facts, pressure on
  葵's decision, a possible leak suspect who is innocent.
- **健太（けんた)** — れん's coworker/friend. Blunt masculine casual
  （〜だろ, 〜じゃね？), no filter. Function: carrier of the
  spring-transfer news at work. He does not say the quiet part about
  ゆい early — slow-burn means nobody names it for them.
- **雪乃（ゆきの)** — elderly regular at 喫茶つき, there every morning
  for decades. Slow, old-fashioned polite. Function: café history,
  knows things about the alley and the owner; possible link to the
  konbini man's generation.

## 3. Places

- **ゆい's room** — cake in the fridge, the box with last year's letter,
  warm tea after walks. The heart arc's home base.
- **駅前の新しいカフェ** — new café by the station, always crowded on
  weekends, needs a reservation. Promised in the Dec 21 piece, not yet
  visited (§6).
- **The konbini** — automatic door, fridge aisle, register. 2 a.m. is
  its true hour. Closing soon; exact date is a §5.2 reveal.
- **喫茶つき, Kyoto** — alley café, forty years, seasonal handwritten
  menu, old clock. 「また、迷ったら寄ってくださいね」.
- **The town in winter** — quiet streets, station-front lights, snow
  that turns the town white overnight. Recurring seasonal backdrop.

## 4. Timeline (established, from published pieces)

- **~30 years ago** — the man and the woman in the photo work together
  at the konbini. (Backstory; details are §5.2 reveals.)
- **~40 years ago** — 店主 opens/keeps 喫茶つき in the Kyoto alley.
- **Last year (2025)** — narrator alone by a big tree at a Tokyo
  station on Christmas Eve-ish; not lonely. ゆい receives/keeps a
  letter, now in a box in her room (sender unknown).
- **~Nov 22, 2026** — the man starts coming every night at 2 a.m.,
  one pudding, no words. (One month before Dec 22.)
- **Dec 20** — ゆい sees the small-town-cinema film with a friend;
  cries at the final scene.
- **Dec 21** — 週末、映画でもどう？ ゆい invites れん to see the film
  again on Sunday, then the new station café. れん agrees, will
  reserve the café; ゆい will check showtimes. *(Not yet depicted —
  see ledger. Note Dec 27, the Sunday in question, became 大掃除の日;
  the movie plan must be rescheduled in-story, not silently dropped.)*
- **Dec 22, 2 a.m.** — 午前二時のコンビニ 第1話. The man speaks for
  the first time: knows about the closing, shows the photo, worked
  here 30 years ago with a woman who looks exactly like 葵's mother.
  「続きは、明日の午前二時に」
- **Dec 23** — なぜ、人は忘れるのか (article; no story events).
- **Dec 24** — 路地の奥の喫茶店. Narrator finds 喫茶つき in Kyoto;
  matcha cake, warm tea, rain; owner's invitation to return.
- **Dec 25** — 十二月二十五日の朝. Snow overnight, no plans, friend's
  「メリークリスマス」 message, warm tea. Christmas in Japan is for
  friends/partners, not family.
- **Dec 26** — クリスマスの次の日. ゆい recruits れん: leftover cake,
  help with 大掃除， then a walk, warm tea, New Year shopping on the
  way back. れん: 「楽しみだね。…大掃除以外は。」
- **Dec 27** — 大掃除の日. The plan happens: cake first, cleaning, the
  box with last year's letter (read together, laughed a little), walk,
  mikan bought for New Year, warm tea. れん: 「ケーキがあれば、また
  手伝うよ」
- **Dec 28** — 年末の買い物. Year-end shopping by the station; movie
  rescheduled in dialogue to Jan 3 (れん books the café, ゆい checks
  showtimes). 美咲's first appearance: a message inviting ゆい to tea
  over New Year — purely social.
- **Dec 29** — 大晦日のリスト. ゆい's year-end list (そば、ねぎ、
  たまご…ケーキ); れん recruited to cook 大晦日 at her room from the
  evening (he cuts the ねぎ, she makes the そば), shopping together
  that morning. Cake on the list is what gets him to help.
- **Dec 23–29 (dated Dec 29)** — 午前二時のコンビニ 第2話. He returns
  as promised and talks a little each night: 葵's mother was
  「プリンさん」 to the staff, for the pudding she ate on breaks; he,
  not fond of sweets, always got half. His name still unasked. On the
  final night he asks whether her mother still lives in town — she
  does, in the same house as 葵. 葵 goes home, sees her mother's smile
  is そっくり to the photo, starts to ask 「プリンさんって、知って
  る？」 — and does not ask.
- **Dec 30** — 仕事納めの日. れん's last work day of the year; warm
  tea and mikan at ゆい's room, no particular plans for the break
  (relax, walks — that is enough). Dec 31 shopping/soba plan reminded
  in dialogue; れん repeats the cake condition for next year.
- **Dec 30 (diary)** — 葵の日記. Written before her shift: a week of
  2 a.m. visits, one pudding a night, his name still unasked. She
  guesses 「プリンさん」 was her mother's nickname — and guesses,
  wrongly (reader-side), that her mother has surely forgotten the
  old story. She still cannot ask her mother, and expects she may
  not be able to ask him his name tomorrow either.
- **Dec 31** — 大晦日の夜. Shopping together in the morning (cake
  last on the list, not forgotten); evening at ゆい's room — れん cuts
  the ねぎ, ゆい makes the 年越しそば, each calling the other's half
  their 仕事. 除夜の鐘 heard from outside the window; a quiet moment,
  no near-moment. ゆい invites him to 初詣 tomorrow morning; he accepts
  with a condition (朝はゆっくりね). Her wish for next year stays
  unsaid.
- **Jan 1** — 初詣の朝. Slow morning kept: hatsumode at the town's
  small shrine, New Year greetings exchanged （今年もよろしく; れん's
  cake condition renewed for the year). おみくじ: ゆい draws 大吉 and
  believes it （今年はきっといいことがあるよ); れん draws 末吉, calls
  it 悪くない, and keeps it in his wallet instead of throwing it
  away. Her wish still unsaid at the shrine. Warm 甘酒 from the
  屋台 in front of the shrine; Jan 3 movie looked forward to.
- **Jan 2** — 予定のない日. No plans, on purpose: leftover おせち and
  rice, warm tea, a slow walk past the quiet station shops under a
  bright sky. No cake in the house — so one is bought on the way
  back. Jan 3 movie/café reservation confirmed done in dialogue.
  ゆい: 予定がなくても、いい日になるね。 *(Written local, unpushed.)*
- **Jan 2 (diary)** — ゆいの日記. New Year resolutions argued with
  herself: get up earlier (but sleep in on days off), laugh a lot
  with friends, movies/books/unknown towns — too many, the list
  will get long. One line — walking a lot with れん again this
  year — she decides she does not need to write down, because even
  unsaid, she is sure they will. Wants to become able to say what
  she thinks, little by little. Her wish still unsaid; 大吉, so
  きっと大丈夫. *(Written local, unpushed.)*

## 5. Arcs and beat plans

Beat dates are targets. A beat may slip a few days for a seasonal piece,
but dated promises in §6 may not slip silently.

### 5.1 ゆい＆れん — the heart arc, slow-burn (late Dec → late spring)

**Pace (decided Dec 27): much slower.** Months of friendship first.
Romance lives in subtext — routines that fit, plans kept, small care
shown by doing — not in near-moments, teasing friends, or a deadline
forcing a confession. If a scene only works as romance, it is too
early; it must work as two good friends having a good day.

**Stakes, eventually:** れん's company may transfer him in spring
(April, the usual Japanese transfer season) — possibly to Kyoto,
which braids in §5.3. He learns of the possibility in February and
says nothing for a while. The question it raises — what are we, if
one of us leaves — is answered in late spring, on their own timing,
not by the deadline's gun.

Beats:

- **Dec 28–31** — 年末 rhythm: shopping, 年越しそば plans, who spends
  大晦日 with whom. 美咲 first appears as a short call/message,
  purely social, friend-first — no teasing about れん.
- **Dec 31** — 大晦日 together, quietly, as friends. 年越しそば,
  除夜の鐘 or first snow. They make a 初詣 plan for Jan 1 — a dated
  promise. No near-moment required.
- **Jan 1** — 初詣. おみくじ as characterisation: ゆい draws 大吉 and
  believes it; れん draws 末吉 and keeps it anyway.
- **Jan 3 (Sun)** — the rescheduled movie + station café (§6). A good
  film, a crowded warm café, a plan kept. It is a friends' outing;
  neither the piece nor anyone in it calls it almost-a-date.
- **Jan** — ordinary weeks: work, walks, small plans, 美咲 as ゆい's
  friend in her own right (her scenes are about the two of them).
  The routine deepening *is* the arc this month.
- **Feb** — 健太 cameo: at work drinks, transfer rumours. れん learns
  his name may be on a list for spring. He tells no one yet — not
  from drama, just れん being れん. Reader knows; ゆい doesn't.
- **Valentine's (Feb 14)** — chocolate between friends, 義理 and
  meant as 義理. Warm, uncomplicated. (White Day in March can mirror
  it, equally uncomplicated.)
- **Mar** — a small misunderstanding, handled like adults: a plan
  missed, a short quiet week, cake and an actual apology. It shows
  the friendship's strength, not romantic jealousy.
- **Apr** — the letter in the box pays off: sender revealed (plan:
  from ゆい to herself last year, or from a friend who moved away —
  decide before writing; either way it is about saying things before
  people leave). ゆい reads it again alone. 美咲, by now long
  established as a friend, may finally ask one gentle question —
  earned, not early.
- **Late Apr** — transfer confirmed or denied (decide by Mar; either
  outcome works). れん tells her, plainly, over tea — earlier and
  calmer than a deadline confession would allow.
- **May** — decision point, unhurried: they name what they are, or
  choose a long-distance/visit rhythm with actual dates in the
  ledger. End the arc on a plan made together for a specific future
  day — the serial's grammar of hope. Late-桜 / early-summer piece
  to close the season.

### 5.2 午前二時のコンビニ — the mystery (weekly chapters)

**Stakes:** the store closes (reveal: **end of January** — say Jan 31,
last night Jan 30→31). 葵 must decide what she does next — stay in
town, or leave — while the man parcels out a 30-year-old story a few
sentences a night. Why now: because the closing is the last chance;
he came back when he heard, and spent a month working up to speaking.
The pudding is the mother's favourite / what they ate on breaks
(reveal in stages; keep it small and human, not a twist machine).

Chapter beats (each covers ~a week of nights, dated its final night):

- **第2話 (nights of Dec 23–29, dated Dec 29)** — he returns as
  promised. Small facts: his name withheld still, but he knew 葵's
  mother by a nickname; the pudding detail; he asks whether 葵's
  mother still lives in town. 葵 goes home and looks at her mother
  differently. Ends on 葵 deciding to ask her mother something — and
  not asking.
- **第3話 (dated ~Jan 5)** — 田中店長 cameo: closing date confirmed
  (Jan 31), 葵's shifts end then; what will she do? The man misses a
  night for the first time — 葵 notices how much she minds. He returns
  the next night with a second photo or an object (a name tag, a
  receipt kept 30 years).
- **第4話 (dated ~Jan 12)** — the past opens: they were close, maybe
  engaged; she left / he left / a misunderstanding neither fixed
  (choose one clean version before writing). 美咲 cameo crosses over:
  she knows 葵 from school and hears half the story.
- **第5話 (dated ~Jan 19)** — 葵 finally asks her mother. Mother's
  side reframes the man's: not villain, not saint. A letter never
  sent / a meeting missed by one day (mirror ゆい's letter, §7).
- **第6話 (dated ~Jan 26)** — last week of the store. Regulars,
  small goodbyes. The man asks for one thing: to be there on the last
  night, or to meet her mother once. 葵 must choose whether to pass
  the message on.
- **最終話 (dated Jan 31, 2 a.m.)** — closing night. Resolution is
  葵's choice, not just the past explained: she decides her next step
  (stay and take a new job in town / leave with a plan), and the
  pudding ritual ends or transforms (two puddings, eaten together).
  Aftermath piece in February: the empty store, 葵's new routine,
  美咲 bridge keeps her in the wider cast.

### 5.3 喫茶つき — the café thread (light, braiding)

- **Jan** — a standalone return visit (narrator or a cameo): winter
  menu, 雪乃 introduced, the old clock's story.
- **Feb–Mar** — if れん's transfer (spring, §5.1) is to Kyoto, the café becomes the
  place he scouts / the place ゆい visits. 店主 remembers orders and
  people; she is the arc's quiet chorus: 「また、迷ったら寄って
  くださいね」 said to someone who is, in fact, lost.
- Keep café pieces slow and sensory; they are the serial's rest beats
  and its seasonal menu is a vocab engine （季節ごとに少しずつ変わる).

### 5.4 Diary entries and internal monologue

At certain points, a piece is one character's diary entry or internal
monologue — first person, thinking on the page. This is a distinct
format, not just narration with a name attached:

- **Register:** casual *written* Japanese, different from both dialogue
  and narration. Sentence fragments, trailing 〜けど／〜のに, thinking
  verbs and hedges: 〜と思う, 〜かもしれない, 〜んだろう, 〜気がする,
  rhetorical questions to oneself （どうしてだろう). Past tense for the
  day, present for the feeling. Nobody performs for an audience, so
  politeness drops and honesty rises — that contrast is the learning
  value, and the emotional value.
- **When to deploy:** after a big beat (the character processing what
  the reader just saw), before a decision (the options argued out
  privately), and for reveal-withholding — a diary can circle a secret
  without stating it, raising stakes while the plot stands still.
  Roughly one diary per arc phase, not a habit; scarcity keeps it
  feeling like a door opening.
- **What it must not do:** dump exposition or recap plot for the
  reader. A diary entry knows only what the character knows, including
  their wrong guesses. If it could be swapped between characters, it
  isn't finished.
- **Cast/audio:** single character voice, no narrator. Cast is just
  that character; every sentence is theirs. Category label 日記 (diary); the piece's `serial` is its arc's
  serial, so it colours with that arc in the weekly agenda.
- **Per-character diary voices:**
  - **葵** — terse, observational, lists facts then one honest line.
    Counts things (nights, puddings). Questions she would never ask
    aloud. First diary: after 第1話/第2話, wondering about the man,
    the photo, and why her mother never mentioned this store.
  - **ゆい** — fast, exclamatory, plans and feelings in the same
    breath; writes what she wants, then argues with herself. Natural
    slot: New Year, resolutions she half-believes.
  - **れん** — rare and short. Mostly observations, one sentence that
    gives everything away. Save his first diary for after the transfer
    news; its existence is the tell.
  - **男** — no diary. His interiority stays withheld; that is his
    character. (A single late-arc exception could be devastating —
    decide in January, not now.)

### 5.5 Standalones and articles

- Roughly one a week: articles (psychology, language, seasons),
  travel/culture. They may nod to the serial (a word, a place) but
  must not carry plot. Good slots: days when the serial characters
  would plausibly rest, and seasonal explainers （お正月, 節分, 桜）.
- Article voice is 語り手; keep the explanatory register distinct from
  dialogue pieces — it teaches a different Japanese.
- Articles count as harder pieces under the slate difficulty rule (§1):
  schedule one only alongside an easier piece that day, never alone.
  なぜ、人は忘れるのか stays as written — a stretch piece, not one to
  simplify after the fact.

## 6. Future plans ledger

Dated promises that must happen on schedule. Add a row when a piece
makes a promise; tick it when depicted; reschedule only in-story.

| Date | Promise | Made in | Status |
|---|---|---|---|
| Dec 23, 2 a.m. | Man returns: 「続きは、明日の午前二時に」 | Dec 22 konbini | Depicted in 第2話 (Dec 23–29) |
| Dec 31 | 大晦日 cooking at ゆい's room from the evening （そば; れん cuts ねぎ, cake on the list); shopping together that morning | Dec 29 year-end list | Depicted Dec 31 （大晦日の夜） |
| Jan 3 (Sun) | Movie again + 駅前 café; れん reserves, ゆい checks showtimes | Dec 21 weekend-movie, rescheduled Dec 28 | Promised; depict Jan 3 |
| Someday | Return to 喫茶つき: 「また、迷ったら寄ってくださいね」 | Dec 24 kyoto-cafe | Open; target Jan standalone |
| Ongoing | れん helps again if there's cake | Dec 27 big-cleaning | Running gag / motif, reuse freely |
| Jan 1 | 初詣 together in the morning, slowly （朝はゆっくり) | Dec 31 大晦日の夜 | Depicted Jan 1 （初詣の朝） |
| Jan 31 | Konbini closes; last night Jan 30→31 | planned reveal | Beat §5.2 |

Format for new entries: date, promise in one line, piece that made it,
status. If a plan is made in dialogue with a weekday but no date,
convert it to a calendar date here immediately.

## 7. Open threads, mysteries, motifs

Open threads (check before writing; close deliberately):

- [ ] Who sent last year's letter in ゆい's box? (Payoff early Mar.)
- [ ] れん's spring transfer: real or rumour, where, when decided?
- [ ] The man's name, and exactly what happened 30 years ago.
- [ ] Why the pudding — partly answered Dec 29: it was the mother's
      break-time pudding (hence 「プリンさん」), and he always got
      half. Why he now buys a whole one, alone, is still open.
- [ ] How did the man know about the closing before it was public?
      (Answer should be mundane: he still knows someone / overheard /
      the building owner. No conspiracy.)
- [ ] 葵's mother: lives in the same house as 葵 in town (Dec 29).
      What does she remember — and 葵 has not yet asked her about
      「プリンさん」? (Dec 30 diary: 葵 guesses her mother has surely
      forgotten — a wrong guess, reader-side; still unasked.)
- [ ] 葵's decision after Jan 31.
- [ ] Narrator's quiet thread: alone-but-not-lonely, words becoming
      「自分のもの」 — echo in future seasonal narrator pieces.

Motifs to reuse (recognition is the reward):

- **Cake** — leftover cake, cake before cleaning, cake as apology and
  as れん's condition for anything. 「ケーキがあれば」
- **Warm tea** — after walks, quiet mornings, difficult conversations.
- **窓の外では** — scene-setting weather; winter town, rain, snow.
- **Pudding, one only** — the man's ritual; transform at the end.
- **Letters** — ゆい's box, the unsent letter of 30 years ago. Things
  written and not said, vs. things said at 2 a.m.
- **Plans and 予定** — who has them, who makes them, who keeps them.
  The serial's central verb set.
- **少しずつ / 自分のものになっていく** — the learning theme, shared
  by the article, the narrator, and the learner.

## 8. Writing rules (pointers; README is authoritative)

- Annotation conventions live in README "Adding a piece": small chunks
  (~4–9 chars, phrase boundaries), grammar notes anchored to an exact
  phrase with the same pattern string reused for the tracker, vocab
  `usage` general and `contextMeaning` sentence-specific, names carry
  furigana until familiar, stable vocab/sentence ids, `date` set.
- **Vocab recycling first:** prefer words already in the dictionary,
  especially ones due for re-encounter; new vocab budget roughly
  8–15 entries per piece, themed (seasonal, place, feeling). A word
  introduced should recur within the next few pieces — plan the reuse
  when you introduce it.
- **Grammar coverage:** cover particle combinations and constructions
  a learner would stumble on （では, には, ても, たら…), anchored;
  one or two genuinely new patterns per piece, the rest reinforcement.
- **Cast voices:** reuse character ids so identity and configured
  voices persist; new cameo = registry entry + cast + speaker labels.
  Dialogue should sound like a conversation — distinct registers per
  character (§2), not everyone speaking narrator Japanese.
- **Self-contained openings:** first two sentences re-ground who, where,
  and what day it is, without recapping plot.
- **Endings:** slice-of-life pieces end on a small warm beat or a plan;
  konbini chapters end on a question or a promise. Never end on a
  vocabulary list feeling.
- After publishing: update §4 timeline, §6 ledger, §7 threads here.

## 9. Next seven days (Dec 28 – Jan 3)

Under the slate: a ゆい＆れん main piece every day, plus that day's
extra where scheduled. Two-piece days are marked with **+**.

| Date | Main (daily) | Extra | New vocab theme |
|---|---|---|---|
| Dec 28 (Mon) | 年末 shopping for New Year; movie rescheduled to Jan 3 in dialogue (ledger honoured); 美咲 short call/message at the end, purely social, no teasing | — | 年末, 買い物, お正月準備 |
| Dec 29 (Tue) | Short beat: ゆい's year-end list, れん recruited for 大晦日 cooking | **+ Konbini 第2話** — nights of Dec 23–29: he returns as promised, nickname for 葵's mother, pudding hint; 葵 almost asks her mother | 夜, 仕事, 家族 |
| Dec 30 (Wed) | れん's last work day of the year; small plans, warm tea. **Written** | **+ 葵の日記** — after a week of 2 a.m. conversations: the man, the photo, her mother's face, questions she can't ask aloud. Reveal-withholding — she guesses wrong about one thing (that her mother has surely forgotten). **Written** | 思う, かもしれない, 家族 (recycle) |
| Dec 31 (Thu) | 大晦日: cooking 年越しそば together, 除夜の鐘, 初詣 promised for tomorrow; a wish not said. **Written** | — | 年越しそば, 除夜の鐘, 初詣, 願い |
| Jan 1 (Fri) | 初詣: おみくじ (her 大吉, his 末吉 kept), shrine food, New Year greetings register. **Written** | — | 初詣, 神社, おみくじ, あけましておめでとう |
| Jan 2 (Sat) | Quiet New Year day: leftover おせち-ish food, a walk, no plans on purpose. **Written (local, unpushed)** | **+ ゆい's New Year diary** — resolutions, the year she wants, one line about れん she crosses out mentally. **Written (local, unpushed)** | お正月, 目標, 今年 |
| Jan 3 (Sun) | The movie, finally + 駅前 café reservation payoff; a friends' outing, plan kept | — (weekly article slides to Jan 4–5: お正月 explainer) | 映画館 (recycle), カフェ, 予約 (recycle) |

Then: konbini 第3話 ~Jan 5, café return in January, ordinary
friendship weeks, 健太 and the transfer rumour in February.

## 10. Possible ideas (not set in stone)

> **Status: tentative.** Everything in this section is a parked
> possibility, discussed 2026-12-26 — **not** part of the publishing
> slate (§1), the arc beats (§5), the plans ledger (§6), or canon.
> Nothing here obliges a future piece. Promote an idea only by
> explicitly moving it into the relevant section above; until then,
> treat names, timings, and premises below as sketches that can be
> changed or dropped without breaking anything.

### 10.1 Reporter / street-interview format （街頭インタビュー)

- **Premise:** a reporter interviews various people about a rotating
  theme — 「お正月はどう過ごしましたか」「今年の目標は？」— one-off
  interviewees each time (a grandmother, a salaryman, a high
  schooler, a foreign tourist…). Could live inside the 読みもの
  article lane as a recurring format, or grow into its own serial.
  Possible host: 雪乃 moonlighting, or a new reporter character —
  undecided.
- **Linguistic value:** formal question forms （〜についてどう思い
  ますか), opinions (〜だと思います), reported speech, and topic
  vocabulary that rotates weekly. Each interviewee is a fresh
  register without continuity cost. The theme gives the article lane
  coherence; the interviewees give variety.
- **Complexity / continuity load:** low — the lowest of the three
  ideas here. No plot to track; only the host recurs.
- **Earliest sensible slot:** immediately, inside the existing
  article lane, if wanted. No slot needs to free up.

### 10.2 Second love interest (Yui/Ren triangle)

- **Premise:** a third person who is interested in ゆい (or れん —
  undecided) and, unlike れん, actually says things out loud. The
  contrast is the point: directness against his silence. 美咲 might
  introduce them, innocently.
- **Linguistic value:** new emotional register — compliments,
  invitations, jealousy vocabulary, 〜に気づく / 〜が気になる in a
  romantic sense; diary material for ゆい. Reuses the existing cast,
  so new-vocab load stays on feelings rather than setting.
- **Complexity / continuity load:** medium. A triangle only works
  once the reader is invested in ゆい＆れん, and it must not
  derail the transfer-deadline arc (§5.1) — it should raise stakes
  on it, not replace it.
- **Earliest sensible slot:** spring at the earliest, if ever —
  romance is slow-burn (Dec 27 decision), and a triangle before the
  friendship itself is fully established would force the pace.

### 10.3 School serial (possible konbini successor)

- **Premise:** a new serial in a school setting, entered through a
  transfer student — possibly a foreign student learning Japanese,
  whose mistakes mirror the reader's and make explanations natural.
  Supporting cast could include a teacher and classmates; club
  activities, exams, and studying as recurring material. Serious
  arcs (bullying, cheating) are possible but would need care at
  this reading level; exam pressure and studying are writable
  sooner.
- **Linguistic value:** a whole new register world — classroom
  Japanese, teacher–student politeness gaps, club and exam
  vocabulary, school-life set phrases. High variety, but all of it
  new at once.
- **Complexity / continuity load:** high setup — new cast, new
  setting, new vocabulary domain — paying off over months. This is
  a serial commitment, not a format experiment, and the slate caps
  at three serials + articles (§1).
- **Earliest sensible slot:** February, in the slot freed when the
  konbini arc concludes Jan 31 — and only if a successor serial is
  wanted at all. Nothing is scheduled.
