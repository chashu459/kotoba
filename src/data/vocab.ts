import type { Chunk, GrammarNote, Sentence, Token, VocabEntry } from '../types';

/**
 * Manually annotated original content for the MVP.
 *
 * Every sentence is tokenized by hand: tokens concatenate to the printed
 * sentence, kanji tokens carry furigana segments, content words link to the
 * vocabulary dictionary in this file, and chunks follow grammatical boundaries.
 * This is deliberately the same shape a Sudachi/MeCab + JMdict pipeline would
 * emit, so manual annotation can be replaced without touching the UI.
 * Vocabulary deliberately recurs across pieces (見る, 一緒, 話, 予定, 静か…)
 * so words are met again in new contexts.
 */

/* ---------------- authoring helpers ---------------- */

function V(
  id: string,
  word: string,
  reading: string,
  romaji: string,
  meaning: string,
  partOfSpeech: string,
  usage: string,
  example?: [string, string],
): VocabEntry {
  return {
    id,
    word,
    reading,
    romaji,
    meaning,
    partOfSpeech,
    usage,
    examples: example ? [{ jp: example[0], en: example[1] }] : undefined,
  };
}

/** Plain token: particle, punctuation, or unannotated kana. */
export const p = (surface: string): Token => ({ surface });

/**
 * Vocabulary token. `ruby` is a list of [base, reading?] segments, e.g.
 * [['食', 'た'], ['べる']] renders 食 with た above it.
 */
export function w(
  vocabId: string,
  surface: string,
  reading: string,
  romaji: string,
  ruby?: [string, string?][],
  contextMeaning?: string,
): Token {
  return {
    surface,
    reading,
    romaji,
    vocabId,
    ruby: ruby?.map(([base, r]) => ({ base, reading: r })),
    contextMeaning,
  };
}

export const c = (jp: string, romaji: string, meaning: string): Chunk => ({ jp, romaji, meaning });
// g(pattern, instance, explanation, anchor): short plain instance
// first (no jargon), general rule second — see GrammarNote.
export const g = (pattern: string, instance: string, explanation: string, anchor?: string): GrammarNote => ({
  pattern,
  instance,
  explanation,
  anchor,
});

export function s(
  id: string,
  tokens: Token[],
  romaji: string,
  translation: string,
  chunks: Chunk[],
  grammar?: GrammarNote[],
  speaker?: string,
  sideNote?: string,
): Sentence {
  return { id, tokens, romaji, translation, chunks, grammar, speaker, sideNote };
}

export function sentenceText(sentence: Sentence): string {
  return sentence.tokens.map((t) => t.surface).join('');
}

/* ---------------- vocabulary dictionary ---------------- */

const vocabList: VocabEntry[] = [
  // Conversation / everyday
  V('shuumatsu', '週末', 'しゅうまつ', 'shūmatsu', 'weekend', 'noun', '週 (week) + 末 (end). 今週末 = this weekend.', ['週末は家でゆっくりしたい。', 'I want to relax at home this weekend.']),
  V('yotei', '予定', 'よてい', 'yotei', 'plans; schedule', 'noun', '予定がある = to have plans. Also used for scheduled events: 明日、出発する予定です。', ['明日の予定はまだ決まっていない。', "Tomorrow's plans aren't decided yet."]),
  V('aru', 'ある', 'ある', 'aru', 'to exist; to have (inanimate)', 'godan verb (irregular negative ない)', 'Existence/possession for things: [place/person]に[thing]がある. 部屋に机がある = there is a desk in the room; 私には本がある = I have a book (literally "at me, a book exists"). 人には〜がある = a person has ~: 誰にでも悩みがある = everyone has worries. For living beings use いる instead. Negative is ない, not あらない.', ['冷蔵庫にケーキがある。', 'There is cake in the fridge.']),
  V('tokuni', '特に', 'とくに', 'toku ni', 'especially; in particular', 'adverb', '特にはない = "nothing in particular", a very common soft answer.', ['特に好きな食べ物はない。', "There's no food I especially like."]),
  V('kinou', '昨日', 'きのう', 'kinō', 'yesterday', 'noun', 'Read きのう, not さくじつ (that reading is formal/written).', ['昨日は雨だった。', 'It rained yesterday.']),
  V('tomodachi', '友達', 'ともだち', 'tomodachi', 'friend', 'noun', '友達と = with a friend. For one specific friend, 友達の〜 names whose friend.'),
  V('eiga', '映画', 'えいが', 'eiga', 'movie; film', 'noun', '映画を見る = watch a movie; 映画館 = movie theater.', ['この映画は二回見た。', "I've seen this movie twice."]),
  V('miru', '見る', 'みる', 'miru', 'to see; to watch; to look at', 'ichidan verb', 'Covers see/watch/look. 見に行く = go to see (purpose of going).', ['テレビを見ながらご飯を食べる。', 'I eat while watching TV.']),
  V('iku', '行く', 'いく', 'iku', 'to go', 'godan verb (irregular te-form)', 'Past is 行った (itta), te-form 行って — not いいた. One of the most common irregularities.'),
  V('sugoku', 'すごく', 'すごく', 'sugoku', 'very; incredibly', 'adverb', 'Casual intensifier, stronger than とても in speech. すごい alone = "wow/amazing".'),
  V('ikkai', '一回', 'いっかい', 'ikkai', 'once; one time', 'noun / counter', '回 counts occurrences. もう一回 = one more time.', ['もう一回言ってください。', 'Please say it one more time.']),
  V('donna', 'どんな', 'どんな', 'donna', 'what kind of', 'pre-noun adjective', 'Always followed by a noun: どんな映画？ = what kind of movie?'),
  V('chiisai', '小さい', 'ちいさい', 'chiisai', 'small', 'i-adjective', '小さな + noun is a slightly more written variant of 小さい.'),
  V('machi', '町', 'まち', 'machi', 'town; neighborhood', 'noun', '町 can be a whole town or just your local area/streets.'),
  V('eigakan', '映画館', 'えいがかん', 'eigakan', 'movie theater; cinema', 'noun', '館 = hall/building: 図書館 library, 美術館 art museum.'),
  V('butai', '舞台', 'ぶたい', 'butai', 'stage; setting (of a story)', 'noun', '舞台になる / が舞台 = to be set in (a place). 舞台 is also a literal theater stage.'),
  V('hanashi', '話', 'はなし', 'hanashi', 'story; talk; what someone says', 'noun', '話す = to speak. 〜の話 = the story/talk about ~. Very flexible word.', ['彼の話は面白かった。', 'His story was interesting.']),
  V('saigo', '最後', 'さいご', 'saigo', 'last; final; end', 'noun', '最後に = finally/at the end. 最後の場面 = the final scene.'),
  V('bamen', '場面', 'ばめん', 'bamen', 'scene; situation', 'noun', '場 (place) + 面 (surface). Used for scenes in films and moments in life.'),
  V('omowazu', '思わず', 'おもわず', 'omowazu', 'without thinking; involuntarily', 'adverb', '思う + ず (old negative): doing something before you realize it — laughing, crying, gasping.'),
  V('naku', '泣く', 'なく', 'naku', 'to cry', 'godan verb', '泣いちゃった = ended up crying (casual contraction of 泣いてしまった).'),
  V('mezurashii', '珍しい', 'めずらしい', 'mezurashii', 'rare; unusual', 'i-adjective', 'Often a soft "that is unusual for you!" rather than truly rare.'),
  V('saikin', '最近', 'さいきん', 'saikin', 'recently; lately', 'noun / adverb', '最近、〜 = "Lately, …" at the start of a sentence.', ['最近、忙しくて寝不足だ。', "Lately I've been busy and short on sleep."]),
  V('toshi', '年', 'とし', 'toshi', 'age; year', 'noun', '年のせい = because of (my) age. 年を取る = to get older.'),
  V('namidamoroi', '涙もろい', 'なみだもろい', 'namidamoroi', 'tearful; easily moved to tears', 'i-adjective', '涙 (tears) + もろい (fragile). A warm, slightly self-deprecating word.'),
  V('ki', '気がする', 'きがする', 'ki ga suru', 'to have a feeling that…', 'expression', '気 (feeling) + がする. Softer than stating a fact: 〜気がする = "I feel like ~". 気になる = to be on your mind.', ['何か忘れている気がする。', 'I feel like I forgot something.']),
  V('nichiyoubi', '日曜日', 'にちようび', 'nichiyōbi', 'Sunday', 'noun', '曜日 = day of the week. 日曜 alone is common in speech.'),
  V('issho', '一緒', 'いっしょ', 'issho', 'together', 'noun', '一緒に = together (with). 一緒に行こう = let\'s go together.', ['友達と一緒に勉強した。', 'I studied together with a friend.']),
  V('jouei', '上映', 'じょうえい', 'jōei', 'screening (of a film)', 'noun', '上映時間 = showtime. 上映中 = now showing.'),
  V('jikan', '時間', 'じかん', 'jikan', 'time; hour', 'noun', '時間がかかる = to take time. 時間がない = no time.'),
  V('wakaru', '分かる', 'わかる', 'wakaru', 'to understand; to know', 'godan verb', 'The person who understands is marked with に (like ある): 私にはわかる = I understand (it is clear to me); the thing understood takes が. 分からない can mean "I don\'t know" as much as "I don\'t understand".', ['日本語が少し分かる。', 'I understand a little Japanese.']),
  V('shiraberu', '調べる', 'しらべる', 'shiraberu', 'to look up; to check; to investigate', 'ichidan verb', 'The everyday word for googling/checking something.', ['電車の時間を調べる。', "I'll check the train times."]),
  V('ekimae', '駅前', 'えきまえ', 'ekimae', 'in front of the station; station area', 'noun', '駅前 is where shops and cafés cluster in Japanese towns.'),
  V('atarashii', '新しい', 'あたらしい', 'atarashii', 'new', 'i-adjective', '新しい店 = a new shop. Opposite: 古い (old).'),
  V('yoru', '寄る', 'よる', 'yoru', 'to stop by; to drop in', 'godan verb', 'カフェに寄る = stop by a café (on the way). Casual and very common.', ['帰りにコンビニに寄る。', "I'll stop by the convenience store on the way home."]),
  V('komu', '混む', 'こむ', 'komu', 'to be crowded', 'godan verb', '混んでいる = is crowded (state). 混んでる is the casual contraction.'),
  V('yoyaku', '予約する', 'よやくする', 'yoyaku suru', 'to reserve; to book', 'suru verb', '予約 (reservation) + する. 予約した = booked (past); 予約して = te-form; 予約しておく = book in advance (and have it done).', ['レストランを予約した。', 'I booked a restaurant.']),
  V('hou', '方', 'ほう', 'hō', 'side; direction; (better) option', 'noun', '方 = side/direction; also the option chosen. Pattern: [verb in past form] + 方（ほう）がいい = it is better to do ~, a gentle recommendation. The past-form verb is a separate word: 予約した方がいい = better to reserve. 〜の方が = the ~ side/option, used in comparisons.'),
  V('boku', '僕', 'ぼく', 'boku', 'I (male, casual-polite)', 'pronoun', 'Softer than 俺, less formal than 私. Common for men with friends.'),
  V('watashi', '私', 'わたし', 'watashi', 'I; me', 'pronoun', 'Neutral-polite I. 僕 is softer masculine, 俺 rougher; 私 works almost everywhere.'),
  V('tanoshimi', '楽しみ', 'たのしみ', 'tanoshimi', 'looking forward to it; pleasure', 'noun / na-adjective', '楽しみだなあ = "I\'m really looking forward to it." 楽しみにしている = I\'m looking forward to ~.'),
  V('tamani', 'たまに', 'たまに', 'tama ni', 'occasionally; once in a while', 'adverb', 'たまには〜もいい = once in a while, ~ is nice too.'),
  V('nonbiri', 'のんびり', 'のんびり', 'nonbiri', 'relaxed; leisurely; laid-back', 'adverb / suru verb', 'のんびりする = to take it easy. A beloved weekend word.'),

  // Mystery / story
  V('gozen', '午前', 'ごぜん', 'gozen', 'a.m.; morning (before noon)', 'noun', '午前二時 = 2 a.m. Opposite: 午後 (p.m.).'),
  V('niji', '二時', 'にじ', 'niji', "two o'clock", 'noun / counter', '〜時 counts hours on the clock: 一時 (ichiji) 1 o\'clock, 二時 2 o\'clock, 三時 (sanji) 3 o\'clock. 午前二時 = 2 a.m., 午後二時 = 2 p.m.', ['二時に会いましょう。', "Let's meet at two o'clock."]),
  V('konbini', 'コンビニ', 'こんびに', 'konbini', 'convenience store', 'noun', 'Short for コンビニエンスストア. A cultural institution in Japan.'),
  V('jidoudoa', '自動ドア', 'じどうどあ', 'jidō doa', 'automatic door', 'noun', '自動 = automatic (自動販売機 = vending machine).'),
  V('aku', '開く', 'あく', 'aku', 'to open (intransitive)', 'godan verb', 'ドアが開く = the door opens. 開ける = someone opens it. The pair matters.', ['窓が開いている。', 'The window is open.']),
  V('akeru', '開ける', 'あける', 'akeru', 'to open (something)', 'ichidan verb', 'ドアを開ける = open the door. The transitive partner of 開く (the door opens).', ['ドアを開けてください。', 'Please open the door.']),
  V('oto', '音', 'おと', 'oto', 'sound; noise', 'noun', '〜の音 = the sound of ~. 声 is a human voice; 音 is other sounds.'),
  V('kao', '顔', 'かお', 'kao', 'face', 'noun', '顔を上げる = raise one\'s face / look up.'),
  V('ageru', '上げる', 'あげる', 'ageru', 'to raise; to lift', 'ichidan verb', 'Raise/lift something; also to give (to someone else). 顔を上げる = raise one\'s face / look up; 値段を上げる = raise a price.'),
  V('itsumo', 'いつも', 'いつも', 'itsumo', 'always; usually', 'adverb', 'いつもの〜 = the usual ~ (いつもの客 = the regular customer).'),
  V('kyaku', '客', 'きゃく', 'kyaku', 'customer; guest', 'noun', 'お客さん is the polite everyday form in shops.'),
  V('kuroi', '黒い', 'くろい', 'kuroi', 'black', 'i-adjective', '黒いコート = a black coat.'),
  V('kooto', 'コート', 'こーと', 'kōto', 'coat', 'noun', 'Loanword from English "coat".'),
  V('otoko', '男', 'おとこ', 'otoko', 'man', 'noun', '男の人 is softer; 男 alone can sound blunt or narrative.'),
  V('massugu', 'まっすぐ', 'まっすぐ', 'massugu', 'straight (ahead); directly', 'adverb', 'まっすぐ歩く = walk straight. Also "honest/direct" for people.'),
  V('reizouko', '冷蔵庫', 'れいぞうこ', 'reizōko', 'refrigerator', 'noun', '冷 (cold) + 蔵 (store) + 庫 (storehouse).'),
  V('aruku', '歩く', 'あるく', 'aruku', 'to walk', 'godan verb', '歩いていく = walk (away/toward a goal).'),
  V('maiban', '毎晩', 'まいばん', 'maiban', 'every night', 'noun / adverb', '毎 = every: 毎日 every day, 毎週 every week.'),
  V('onaji', '同じ', 'おなじ', 'onaji', 'same', 'noun / na-adjective', '同じプリン = the same pudding. Note: 同じだ, not 同じな before nouns.'),
  V('purin', 'プリン', 'ぷりん', 'purin', 'pudding; custard flan', 'noun', 'Japanese プリン is usually caramel custard in a cup.'),
  V('hitotsu', '一つ', 'ひとつ', 'hitotsu', 'one (thing)', 'counter', 'Native counting: 一つ、二つ、三つ… for general objects.'),
  V('kau', '買う', 'かう', 'kau', 'to buy', 'godan verb', '買って帰る = buy and take home.'),
  V('nanimo', '何も', 'なにも', 'nani mo', 'nothing (with negative verb)', 'pronoun', '何も言わない = say nothing. 何も + negative = nothing at all.'),
  V('iu', '言う', 'いう', 'iu', 'to say', 'godan verb', '言わずに = without saying (ずに = without doing).'),
  V('kaeru', '帰る', 'かえる', 'kaeru', 'to go home; to return', 'godan verb', 'Looks like an ichidan verb but is godan: 帰って、帰らない.', ['もう帰りたい。', 'I want to go home already.']),
  V('ikkagetsu', '一か月', 'いっかげつ', 'ikkagetsu', 'one month', 'noun', 'か月 counts months: 二か月 = two months.'),
  V('tsuzuku', '続く', 'つづく', 'tsuzuku', 'to continue (intransitive)', 'godan verb', '続ける = someone continues something. 雨が続く = the rain continues.'),
  V('tsuzukeru', '続ける', 'つづける', 'tsuzukeru', 'to continue (something); to keep doing', 'ichidan verb', '店を続ける = keep running a shop. The transitive partner of 続く (something continues).', ['日本語の勉強を続けている。', 'I am continuing to study Japanese.']),
  V('sasugani', 'さすがに', 'さすがに', 'sasuga ni', 'as expected; even so; naturally', 'adverb', 'As expected / of course, often with a limit reached: さすがに疲れた = as you would expect, I am tired. Also praise: さすが！ = as expected of you!'),
  V('kininaru', '気になる', 'きになる', 'ki ni naru', 'to be on one\'s mind; to be curious/concerned', 'expression', '気 (feeling) + になる (become). Curiosity and worry in one phrase.', ['あの店、ずっと気になっている。', "That shop has been on my mind for ages."]),
  V('koe', '声', 'こえ', 'koe', 'voice', 'noun', '声をかける = to call out to / speak to someone.'),
  V('unazuku', 'うなずく', 'うなずく', 'unazuku', 'to nod', 'godan verb', 'A small nod instead of words — very Japanese non-answer.'),
  V('tokoroga', 'ところが', 'ところが', 'tokoro ga', 'however; but (unexpectedly)', 'conjunction', 'Signals a turn: "but tonight was different." Storytelling word.'),
  V('konya', '今夜', 'こんや', 'kon\'ya', 'tonight', 'noun', '今晩 (konban) also means tonight; 今夜 feels more narrative.'),
  V('chigau', '違う', 'ちがう', 'chigau', 'to differ; to be wrong/different', 'godan verb', '違った = was different. 違う！ also means "No, that\'s not it!"'),
  V('reji', 'レジ', 'れじ', 'reji', 'cash register; checkout', 'noun', 'Short for レジスター. レジの前 = in front of the register.'),
  V('mae', '前', 'まえ', 'mae', 'front; before', 'noun', '店の前 = in front of the shop. 前に = before (time).'),
  V('tatsu', '立つ', 'たつ', 'tatsu', 'to stand', 'godan verb', 'レジの前に立つ = stand at the register.'),
  V('hajimete', '初めて', 'はじめて', 'hajimete', 'for the first time', 'adverb', '初めて見た = saw for the first time.'),
  V('me', '目', 'め', 'me', 'eye', 'noun', '目を見る = look someone in the eye.'),
  V('mise', '店', 'みせ', 'mise', 'shop; store', 'noun', 'この店 = this shop. 店員 = shop staff.'),
  V('mousugu', 'もうすぐ', 'もうすぐ', 'mō sugu', 'soon; shortly', 'adverb', 'もうすぐ閉まる = will close soon.'),
  V('shimaru', '閉まる', 'しまる', 'shimaru', 'to close (intransitive)', 'godan verb', '店が閉まる = the shop closes. 閉める = someone closes it.'),
  V('hontou', '本当', 'ほんとう', 'hontō', 'true; real', 'noun / na-adjective', '本当ですか = "Is that true?" 本当に = really.'),
  V('odoroku', '驚く', 'おどろく', 'odoroku', 'to be surprised', 'godan verb', '驚いた = was surprised. びっくりする is the casual twin.'),
  V('heiten', '閉店', 'へいてん', 'heiten', 'closing of a shop (permanently or for the day)', 'noun', '閉店する can mean closing for the day or closing for good — context decides. 閉店の話 = talk of the shop closing.'),
  V('tenchou', '店長', 'てんちょう', 'tenchō', 'shop manager', 'noun', '店 (shop) + 長 (chief).'),
  V('shiru', '知る', 'しる', 'shiru', 'to know; to learn of', 'godan verb', '知っている = know (state). 知らない = don\'t know. 知る alone = come to know.'),
  V('hazu', 'はず', 'はず', 'hazu', 'should be; expected to', 'noun (grammar)', '[plain form] + はずだ = must be so, by reasoning (あるはずだ = there must be). 〜はずだった = was supposed to be; 〜はずがない = cannot possibly be. Not 〜べきだ (should do — obligation).'),
  V('furui', '古い', 'ふるい', 'furui', 'old (things)', 'i-adjective', 'For people\'s age use 年を取った, not 古い.'),
  V('shashin', '写真', 'しゃしん', 'shashin', 'photograph', 'noun', '写真を撮る = take a photo.'),
  V('toridasu', '取り出す', 'とりだす', 'toridasu', 'to take out', 'godan verb', '取る (take) + 出す (out) = take out of a pocket/bag.'),
  V('naka', '中', 'なか', 'naka', 'inside; middle; in', 'noun', '写真の中 = in the photo. 店の中 = inside the shop.'),
  V('wakai', '若い', 'わかい', 'wakai', 'young', 'i-adjective', '若い女性 = a young woman.'),
  V('josei', '女性', 'じょせい', 'josei', 'woman; female', 'noun', 'More formal/neutral than 女の人. 男性 = man/male.'),
  V('warau', '笑う', 'わらう', 'warau', 'to laugh; to smile', 'godan verb', 'Covers both laughing and smiling — context tells which.'),
  V('hataraku', '働く', 'はたらく', 'hataraku', 'to work', 'godan verb', 'ここで働く = work here. 仕事 is the noun "work/job".'),
  V('kanojo', '彼女', 'かのじょ', 'kanojo', 'she; her; girlfriend', 'pronoun', 'She/her; also girlfriend when context is romantic. In narrative it usually just means she.'),
  V('hahaoya', '母親', 'ははおや', 'hahaoya', 'mother', 'noun', '母 is "my mother" (humble); 母親 is neutral/narrative.'),
  V('sokkuri', 'そっくり', 'そっくり', 'sokkuri', 'exactly alike; spitting image', 'adverb / na-adjective', '〜にそっくり = looks exactly like ~.'),
  V('shinzou', '心臓', 'しんぞう', 'shinzō', 'heart (organ)', 'noun', '心臓が鳴る = heart pounding. 心 is the emotional heart.'),
  V('urusai', 'うるさい', 'うるさい', 'urusai', 'noisy; loud', 'i-adjective', 'Noisy; also annoying/fussy. 〜ほど with うるさい works as an intensifier: うるさいほど = so much it is almost noisy.'),
  V('naru', '鳴る', 'なる', 'naru', 'to ring; to sound', 'godan verb', '電話が鳴る = the phone rings. 心臓が鳴る = heart thumps.'),
  V('dare', '誰', 'だれ', 'dare', 'who', 'pronoun', '誰ですか = who is it? あなたは誰ですか can sound blunt/dramatic; in everyday speech people soften or omit あなた.'),
  V('sukoshi', '少し', 'すこし', 'sukoshi', 'a little', 'adverb', '少し笑う = smile a little. ちょっと is the casual version.'),
  V('fukuro', '袋', 'ふくろ', 'fukuro', 'bag', 'noun', '袋に入れる = put into a bag.'),
  V('ireru', '入れる', 'いれる', 'ireru', 'to put in', 'ichidan verb', '入る (hairu) = to enter; 入れる = to put something in.'),
  V('tsuzuki', '続き', 'つづき', 'tsuzuki', 'continuation; the rest (of a story)', 'noun', 'The continuation/rest of a story or task. 続きを読む = read the rest; 続きは明日 = the rest tomorrow.'),
  V('ashita', '明日', 'あした', 'ashita', 'tomorrow', 'noun', '明日の午前二時 = tomorrow at 2 a.m.'),
  V('shizuka', '静か', 'しずか', 'shizuka', 'quiet', 'na-adjective', '静かな店 = a quiet shop. 静かに = quietly.'),
  V('nokoru', '残る', 'のこる', 'nokoru', 'to remain; to be left', 'godan verb', 'Remain/be left. 音が残る = a sound lingers; 記憶に残る = stay in memory.'),

  // Article / psychology
  V('shiken', '試験', 'しけん', 'shiken', 'exam; test', 'noun', '試験の前 = before an exam. 試験に受かる = pass an exam.'),
  V('isshoukenmei', '一生懸命', 'いっしょうけんめい', 'isshōkenmei', 'with all one\'s effort; desperately hard', 'adverb / na-adjective', '一生懸命覚える = memorize with everything you have.'),
  V('oboeru', '覚える', 'おぼえる', 'oboeru', 'to memorize; to remember; to learn', 'ichidan verb', '覚えている = remember (state). 思い出す = recall after forgetting.'),
  V('tango', '単語', 'たんご', 'tango', 'word; vocabulary item', 'noun', '単語を覚える = memorize vocabulary. 単語帳 = vocabulary notebook/flashcard book.'),
  V('yokujitsu', '翌日', 'よくじつ', 'yokujitsu', 'the next day', 'noun', 'Written/formal for 次の日. Articles love 翌日.'),
  V('omoidasu', '思い出す', 'おもいだす', 'omoidasu', 'to recall; to remember (again)', 'godan verb', '思い (thought) + 出す (bring out). 思い出せない = can\'t recall.'),
  V('keiken', '経験', 'けいけん', 'keiken', 'experience', 'noun', 'そんな経験 = an experience like that.'),
  V('jitsuwa', '実は', 'じつは', 'jitsu wa', 'actually; in fact', 'adverb', 'Opens a reveal: "The truth is…" Very common in speech too.'),
  V('wasureru', '忘れる', 'わすれる', 'wasureru', 'to forget', 'ichidan verb', '忘れてしまう = end up forgetting (regrettably).'),
  V('nou', '脳', 'のう', 'nō', 'brain', 'noun', '脳の欠点 = a flaw of the brain.'),
  V('ketten', '欠点', 'けってん', 'ketten', 'flaw; shortcoming', 'noun', '欠 (lack) + 点 (point). Opposite: 長所 (strength).'),
  V('mainichi', '毎日', 'まいにち', 'mainichi', 'every day', 'noun / adverb', '毎日、〜 = every day, …'),
  V('boudai', '膨大', 'ぼうだい', 'bōdai', 'enormous; vast (amount)', 'na-adjective', '膨大な情報 = a vast amount of information.'),
  V('jouhou', '情報', 'じょうほう', 'jōhō', 'information', 'noun', '情報の中から選ぶ = choose from among information.'),
  V('taisetsu', '大切', 'たいせつ', 'taisetsu', 'important; precious', 'na-adjective', '大切なもの = something important/precious. 大切にする = cherish.'),
  V('erabu', '選ぶ', 'えらぶ', 'erabu', 'to choose; to select', 'godan verb', '〜の中から選ぶ = choose from among ~.'),
  V('nokosu', '残す', 'のこす', 'nokosu', 'to leave (behind); to keep', 'godan verb', '残る = remain (intransitive); 残す = someone keeps/leaves something.'),
  V('zenbu', '全部', 'ぜんぶ', 'zenbu', 'all; everything', 'noun / adverb', '全部覚える = memorize everything.'),
  V('kangaeru', '考える', 'かんがえる', 'kangaeru', 'to think; to consider', 'ichidan verb', '思う is feeling/opinion; 考える is deliberate thinking.'),
  V('yoyuu', '余裕', 'よゆう', 'yoyū', 'room to spare; leeway; composure', 'noun', '余裕がない = no room (time/energy/money) to spare.'),
  V('shinrigaku', '心理学', 'しんりがく', 'shinrigaku', 'psychology', 'noun', '心理 (mind) + 学 (study of).'),
  V('kenkyuu', '研究', 'けんきゅう', 'kenkyū', 'research; study', 'noun / suru verb', '研究では = in research / according to studies.'),
  V('chokugo', '直後', 'ちょくご', 'chokugo', 'immediately after', 'noun', '覚えた直後 = right after memorizing.'),
  V('kioku', '記憶', 'きおく', 'kioku', 'memory', 'noun', '記憶が薄れる = a memory fades.'),
  V('sukoshizutsu', '少しずつ', 'すこしずつ', 'sukoshi zutsu', 'little by little', 'adverb', '少しずつ上手になる = get better little by little.'),
  V('usureru', '薄れる', 'うすれる', 'usureru', 'to fade; to thin out', 'ichidan verb', 'Used for memories, colors, feelings fading.'),
  V('shikashi', 'しかし', 'しかし', 'shikashi', 'however; but', 'conjunction', 'Written version of でも/だけど. Articles and stories use しかし.'),
  V('koro', 'ころ', 'ころ', 'koro', 'around the time when', 'noun', '忘れかけたころ = around when you\'ve almost forgotten.'),
  V('ichido', '一度', 'いちど', 'ichido', 'once; one time', 'noun / adverb', '一度見ただけ = only seen once. 度 counts times, like 回.'),
  V('tsuyoi', '強い', 'つよい', 'tsuyoi', 'strong', 'i-adjective', '記憶が強くなる = the memory becomes stronger.'),
  V('souki', '想起', 'そうき', 'sōki', 'recall; retrieval (of memory)', 'noun', 'Technical term: pulling a memory back up. 想起練習 = retrieval practice.'),
  V('renshuu', '練習', 'れんしゅう', 'renshū', 'practice', 'noun / suru verb', '練習する = to practice.'),
  V('yobu', '呼ぶ', 'よぶ', 'yobu', 'to call; to name', 'godan verb', '〜と呼ぶ = call (something) ~. Also "to invite/summon".'),
  V('kyoukasho', '教科書', 'きょうかしょ', 'kyōkasho', 'textbook', 'noun', '教科書を読み返す = reread a textbook.'),
  V('nandomo', '何度も', 'なんども', 'nando mo', 'many times; again and again', 'adverb', '何度も + verb = do something over and over.'),
  V('yomikaesu', '読み返す', 'よみかえす', 'yomikaesu', 'to reread', 'godan verb', '読む (read) + 返す (return/repeat).'),
  V('kouka', '効果', 'こうか', 'kōka', 'effect; effectiveness', 'noun', '効果が高い = highly effective.'),
  V('takai', '高い', 'たかい', 'takai', 'high; tall; expensive', 'i-adjective', 'High: price, height, level, effect. 効果が高い = highly effective; 値段が高い = expensive; 背が高い = tall.'),
  V('tsumari', 'つまり', 'つまり', 'tsumari', 'in other words; that is to say', 'adverb', 'Signals a summary — a signpost word in articles.'),
  V('kurou', '苦労する', 'くろうする', 'kurō suru', 'to struggle; to go through hardship/effort', 'suru verb', '苦労 (hardship/effort) + する = struggle / go through hardship. 苦労して〜 = doing ~ with effort; the effort is the point.'),
  V('gakushuu', '学習', 'がくしゅう', 'gakushū', 'learning; study', 'noun / suru verb', '勉強 is everyday "studying"; 学習 is the formal/technical word.'),
  V('ichibu', '一部', 'いちぶ', 'ichibu', 'a part; one part', 'noun', '学習の一部 = part of learning.'),
  V('kotoba', '言葉', 'ことば', 'kotoba', 'word; language; words', 'noun', 'Word/language. 言葉を覚える = learn words; 言葉も同じ = words are the same way.'),
  V('minitsuku', '身につく', 'みにつく', 'mi ni tsuku', 'to become part of you; to master (a skill)', 'expression', '身 (body/self) + つく (attach). Knowledge that sticks to you.'),
  V('bun', '文', 'ぶん', 'bun', 'sentence; text', 'noun', '違う文の中で = inside different sentences.'),
  V('deau', '出会う', 'であう', 'deau', 'to encounter; to come across', 'godan verb', '出会い = an encounter/meeting. For words, people, places.'),
  V('tabi', 'たび', 'たび', 'tabi', 'each time; whenever', 'noun', 'そのたびに = each time that happens. Not 旅 (trip) — same sound!'),
  V('imi', '意味', 'いみ', 'imi', 'meaning', 'noun', '意味を思い出す = recall the meaning. どういう意味？ = What do you mean?'),
  V('jibun', '自分', 'じぶん', 'jibun', 'oneself; my own', 'noun', '自分のものになる = become your own (thing).'),
  V('osoreru', '恐れる', 'おそれる', 'osoreru', 'to fear', 'ichidan verb', 'More written than 怖い. 恐れる必要はない = no need to fear.'),
  V('hitsuyou', '必要', 'ひつよう', 'hitsuyō', 'necessary; need', 'noun / na-adjective', 'Pattern: [verb in dictionary form] + 必要はない = there is no need to do ~.'),

  // Travel / slice of life
  V('kyouto', '京都', 'きょうと', 'Kyōto', 'Kyoto', 'noun (place)', '京 (capital) + 都 (capital). The old capital, twice over.'),
  V('aoi', '葵', 'あおい', 'Aoi', 'Aoi (name); also hollyhock', 'proper noun', 'A given name (Aoi). As a common noun 葵 is the hollyhock flower. Name readings are not always guessable from the kanji, so names carry furigana until familiar.'),
  V('nihon', '日本', 'にほん', 'Nihon', 'Japan', 'proper noun (place)', '日 (sun) + 本 (origin) — land of the rising sun. Also read にっぽん (Nippon), more formal/emphatic.'),
  V('toukyou', '東京', 'とうきょう', 'Tōkyō', 'Tokyo', 'proper noun (place)', '東 (east) + 京 (capital) — the eastern capital, as opposed to 京都 in the west.'),
  V('kissatsuki', '喫茶つき', 'きっさつき', 'kissa Tsuki', 'Café Tsuki (shop name)', 'proper noun', '喫茶 = café/teahouse (as in 喫茶店); つき is the shop\'s name, written in kana.'),
  V('roji', '路地', 'ろじ', 'roji', 'alley; narrow lane', 'noun', '路地の奥 = deep in / at the back of an alley.'),
  V('kaori', '香り', 'かおり', 'kaori', 'fragrance; scent', 'noun', 'いい香り = a lovely smell. 匂い is neutral; 香り is pleasant.'),
  V('kanban', '看板', 'かんばん', 'kanban', 'sign; signboard', 'noun', '小さな看板 = a small sign; 看板を出す = put up a sign. Also the same word as the kanban method.'),
  V('kaku', '書く', 'かく', 'kaku', 'to write', 'godan verb', '書いてある = is written (and left there to read).'),
  V('nenpai', '年配', 'ねんぱい', 'nenpai', 'elderly; older (person)', 'noun', '年配の女性 = an older woman. Polite way to say it.'),
  V('egao', '笑顔', 'えがお', 'egao', 'smiling face; smile', 'noun', '笑 (laugh) + 顔 (face). 笑顔で迎える = greet with a smile.'),
  V('mukaeru', '迎える', 'むかえる', 'mukaeru', 'to welcome; to greet; to go to meet', 'ichidan verb', '迎えてくれた = welcomed me (kindly, for me).'),
  V('tokei', '時計', 'とけい', 'tokei', 'clock; watch', 'noun', '古い時計の音 = the sound of an old clock.'),
  V('kikoeru', '聞こえる', 'きこえる', 'kikoeru', 'to be audible; to hear (naturally)', 'ichidan verb', '聞く = listen deliberately; 聞こえる = sound reaches you.'),
  V('tegaki', '手書き', 'てがき', 'tegaki', 'handwritten', 'noun', '手 (hand) + 書き (writing).'),
  V('kisetsu', '季節', 'きせつ', 'kisetsu', 'season', 'noun', '季節ごとに = with each season.'),
  V('kawaru', '変わる', 'かわる', 'kawaru', 'to change (intransitive)', 'godan verb', 'メニューが変わる = the menu changes. 変える = change something.'),
  V('mayou', '迷う', 'まよう', 'mayou', 'to be lost; to hesitate / be torn', 'godan verb', '道に迷う = lose your way. メニューに迷う = can\'t decide. Same verb!'),
  V('sue', '末', 'すえ', 'sue', 'end; after (a long process)', 'noun', '迷った末に = after much deliberation. 週末の末 is the same kanji.'),
  V('matcha', '抹茶', 'まっちゃ', 'matcha', 'matcha (powdered green tea)', 'noun', '抹茶のケーキ = matcha cake.'),
  V('atatakai', '温かい', 'あたたかい', 'atatakai', 'warm (things, drinks)', 'i-adjective', '温かいお茶 = warm tea. 暖かい is warm weather/rooms.'),
  V('tanomu', '頼む', 'たのむ', 'tanomu', 'to order; to ask (a favor)', 'godan verb', 'In cafés: ケーキを頼む = order cake. 頼んだ = I ordered.'),
  V('ryokou', '旅行', 'りょこう', 'ryokō', 'travel; trip', 'noun / suru verb', '旅行ですか = Are you traveling?'),
  V('kiku', '聞く', 'きく', 'kiku', 'to listen; to ask', 'godan verb', '聞かれる = be asked (passive). 聞く covers both listen and ask.'),
  V('hazumu', '弾む', 'はずむ', 'hazumu', 'to bounce; (conversation) to liven up', 'godan verb', '話が弾む = conversation flows lively. A lovely idiom.'),
  V('jouren', '常連', 'じょうれん', 'jōren', 'regular customer', 'noun', '常連さん = a regular (at a shop/bar).'),
  V('kazoku', '家族', 'かぞく', 'kazoku', 'family', 'noun', '家族みたい = like family.'),
  V('mado', '窓', 'まど', 'mado', 'window', 'noun', '窓の外 = outside the window.'),
  V('ame', '雨', 'あめ', 'ame', 'rain', 'noun', '雨が降る = rain falls. 飴 (candy) is the same sound.'),
  V('furu', '降る', 'ふる', 'furu', 'to fall (rain/snow)', 'godan verb', '雨が降り始める = rain begins to fall.'),
  V('hajimeru', '始める', 'はじめる', 'hajimeru', 'to begin (something)', 'ichidan verb', '降り始める = begin to fall. 始まる = something begins on its own.'),
  V('ichiban', '一番', 'いちばん', 'ichiban', 'number one; most', 'noun / adverb', '一番贅沢 = the most luxurious.'),
  V('zeitaku', '贅沢', 'ぜいたく', 'zeitaku', 'luxury; extravagant', 'noun / na-adjective', '贅沢な時間 = a luxurious (rich, unhurried) time.'),
  V('kanjiru', '感じる', 'かんじる', 'kanjiru', 'to feel', 'ichidan verb', '贅沢に感じられる = it felt luxurious (spontaneous feeling).'),
  V('soto', '外', 'そと', 'soto', 'outside', 'noun', '窓の外 = outside the window. Opposite: 中 (inside).'),
  // Christmas morning (added Dec 25)
  V('kurisumasu', 'クリスマス', 'くりすます', 'kurisumasu', 'Christmas', 'noun', 'In Japan, Christmas is more a friends/couples day than a family holiday; cake is a big part of it.'),
  V('asa', '朝', 'あさ', 'asa', 'morning', 'noun', '今朝 (kesa) = this morning. 朝ごはん = breakfast.'),
  V('yuki', '雪', 'ゆき', 'yuki', 'snow', 'noun', '雪が降る = snow falls, same verb as rain.'),
  V('shiroi', '白い', 'しろい', 'shiroi', 'white', 'i-adjective', '白くなる = become white. Opposite: 黒い (black).'),
  V('todoku', '届く', 'とどく', 'todoku', 'to arrive; to be delivered', 'godan verb', 'メッセージが届く = a message arrives. 届ける = someone delivers it.'),
  V('koibito', '恋人', 'こいびと', 'koibito', 'lover; boyfriend/girlfriend', 'noun', '恋 (romantic love) + 人 (person). Gender-neutral.'),
  V('sugosu', '過ごす', 'すごす', 'sugosu', 'to spend (time)', 'godan verb', '友達と過ごす = spend time with friends. 時間を過ごす = pass the time.'),
  V('keeki', 'ケーキ', 'けーき', 'kēki', 'cake', 'noun', 'クリスマスケーキ is usually a strawberry shortcake in Japan.'),
  V('akari', '明かり', 'あかり', 'akari', 'light; glow', 'noun', 'Softer than 電気: the glow of lamps, windows, a tree.'),
  V('juubun', '十分', 'じゅうぶん', 'jūbun', 'enough; sufficient', 'na-adjective / adverb', 'それで十分 = that is enough. Also read じゅっぷん for ten minutes — context decides.'),
  V('kyonen', '去年', 'きょねん', 'kyonen', 'last year', 'noun', '今年 (kotoshi) = this year, 来年 (rainen) = next year.'),
  V('hitori', '一人', 'ひとり', 'hitori', 'one person; alone', 'noun', '一人で = by oneself. Read ひとり, not いちにん.'),
  V('sabishii', '寂しい', 'さびしい', 'sabishii', 'lonely', 'i-adjective', '寂しくはない = not lonely (the は adds a gentle contrast).'),
  V('fuyu', '冬', 'ふゆ', 'fuyu', 'winter', 'noun', '冬の夜 = a winter night. 春・夏・秋・冬 are the four seasons.'),
  V('kotoshi', '今年', 'ことし', 'kotoshi', 'this year', 'noun', 'Read ことし, not こんねん. Pair with 去年 (last year).'),
  V('kaerigiwa', '帰り際', 'かえりぎわ', 'kaerigiwa', 'on the way out; as one is leaving', 'noun', '帰り (return) + 際 (moment). The moment of leaving.'),
  // Day after Christmas (added Dec 26)
  V('tsuginohi', '次の日', 'つぎのひ', 'tsugi no hi', 'the next day; the day after', 'noun', '次 (next) + 日 (day). 翌日 is the written/formal version of the same idea.', ['試験の次の日、よく寝た。', 'The day after the exam, I slept well.']),
  V('kyou', '今日', 'きょう', 'kyō', 'today', 'noun', 'Read きょう in everyday speech. Pair with 昨日 (yesterday) and 明日 (tomorrow).', ['今日は予定がない。', 'I have no plans today.']),
  V('kuru', '来る', 'くる', 'kuru', 'to come', 'irregular verb', '来ない？ = "Won\'t you come?" — a soft invitation. Past is 来た (kita).', ['友達がうちに来た。', 'A friend came over to my place.']),
  V('nokori', '残り', 'のこり', 'nokori', 'leftovers; the rest; what remains', 'noun', 'From 残る (to remain): ケーキの残り = the leftover cake.', ['残りは明日食べる。', "I'll eat the rest tomorrow."]),
  V('nenmatsu', '年末', 'ねんまつ', 'nenmatsu', 'end of the year', 'noun', '年 (year) + 末 (end) — the same 末 as 週末 (weekend).', ['年末は忙しい。', 'The end of the year is busy.']),
  V('oosouji', '大掃除', 'おおそうじ', 'ōsōji', 'big cleaning (esp. before New Year)', 'noun', '大 (big) + 掃除 (cleaning). Many households do it at 年末 to start お正月 clean.', ['年末に大掃除をする。', 'We do a big clean at the end of the year.']),
  V('tetsudau', '手伝う', 'てつだう', 'tetsudau', 'to help (with a task)', 'godan verb', '手伝ってほしい = I want you to help. 助ける is helping/rescuing a person; 手伝う is helping with work.', ['掃除を手伝ってください。', 'Please help with the cleaning.']),
  V('heya', '部屋', 'へや', 'heya', 'room', 'noun', '部屋を片付ける = tidy up a room.', ['私の部屋は小さい。', 'My room is small.']),
  V('katazukeru', '片付ける', 'かたづける', 'katazukeru', 'to tidy up; to put away', 'ichidan verb', '部屋を片付ける = tidy the room. 片付けたら = once/when it is tidied up.', ['本を片付けた。', 'I put the books away.']),
  V('sanpo', '散歩', 'さんぽ', 'sanpo', 'a walk; a stroll', 'noun / suru verb', '散歩に行く = go for a walk; 散歩する = take a walk.', ['朝、町を散歩した。', 'In the morning, I walked around the town.']),
  V('oshougatsu', 'お正月', 'おしょうがつ', 'oshōgatsu', 'New Year (holiday period)', 'noun', 'Japan\'s biggest holiday: families gather, eat special food, visit shrines. The お makes it polite and festive.', ['お正月は家族と過ごす。', 'I spend New Year with my family.']),
  V('junbi', '準備', 'じゅんび', 'junbi', 'preparation; preparations', 'noun / suru verb', '準備する = to prepare; 〜の準備 = preparations for ~.', ['旅行の準備をした。', 'I prepared for the trip.']),
  V('kaimono', '買い物', 'かいもの', 'kaimono', 'shopping', 'noun / suru verb', '買う (buy) + 物 (thing). 買い物する = go shopping.', ['駅前で買い物をした。', 'I did some shopping by the station.']),
  V('futari', '二人', 'ふたり', 'futari', 'two people', 'noun', 'Read ふたり, not ににん. 一人 (hitori) one person, 二人 two, then 三人 (sannin).', ['二人で映画を見た。', 'The two of us watched a movie.']),
  // Big cleaning day (added Dec 27)
  V('yakusoku', '約束', 'やくそく', 'yakusoku', 'promise', 'noun / suru verb', '約束する = make a promise. 約束どおり = as promised, just as agreed.', ['約束どおり、ケーキを買った。', 'As promised, I bought a cake.']),
  V('taberu', '食べる', 'たべる', 'taberu', 'to eat', 'ichidan verb', '食べてもいい = you may eat (it). 食べ物 = food.', ['ケーキを全部食べた。', 'I ate all the cake.']),
  V('hako', '箱', 'はこ', 'hako', 'box', 'noun', '箱を開ける = open a box. 箱の中 = inside the box.', ['箱の中に手紙があった。', 'There was a letter inside the box.']),
  V('tegami', '手紙', 'てがみ', 'tegami', 'letter', 'noun', '手 (hand) + 紙 (paper). 手紙を書く = write a letter; 手紙を読む = read one.', ['友達から手紙が届いた。', 'A letter arrived from a friend.']),
  V('natsukashii', '懐かしい', 'なつかしい', 'natsukashii', 'nostalgic; fondly remembered', 'i-adjective', '懐かしいなあ = "that takes me back" — said on meeting something from the past.', ['この歌、懐かしいなあ。', 'This song really takes me back.']),
  V('suwaru', '座る', 'すわる', 'suwaru', 'to sit; to sit down', 'godan verb', '座って = sit down and… (te-form). 椅子に座る = sit on a chair.', ['窓の前に座った。', 'I sat down in front of the window.']),
  V('yomu', '読む', 'よむ', 'yomu', 'to read', 'godan verb', 'Te-form is 読んで (yonde), past 読んだ — the む becomes ん. 本を読む = read a book.', ['手紙を全部読んだ。', 'I read the whole letter.']),
  V('mitsukeru', '見つける', 'みつける', 'mitsukeru', 'to find', 'ichidan verb', '見つかる = to be found (intransitive). 忘れたものを見つける = find something you had forgotten.', ['駅前で新しい店を見つけた。', 'I found a new shop by the station.']),
  V('owaru', '終わる', 'おわる', 'owaru', 'to end; to finish', 'godan verb', '終わったら = once it is finished. 大掃除が終わる = the big clean ends.', ['映画が終わったら、帰る。', 'When the movie ends, I will go home.']),
  V('kirei', 'きれい', 'きれい', 'kirei', 'clean; pretty; beautiful', 'na-adjective', '部屋がきれいになる = the room becomes clean. Ends in い but is a na-adjective: きれいな部屋.', ['部屋がきれいになった。', 'The room became clean.']),
  V('mikan', 'みかん', 'みかん', 'mikan', 'mandarin orange', 'noun', 'A winter and New Year staple in Japan, eaten at home in the cold months.', ['お正月にみかんを食べる。', 'We eat mikan at New Year.']),
  V('ocha', 'お茶', 'おちゃ', 'ocha', 'tea', 'noun', 'お茶を飲む = drink tea; お茶を入れる = make/brew tea. The お is polite and standard here.', ['温かいお茶を飲んだ。', 'I drank warm tea.']),
  V('nomu', '飲む', 'のむ', 'nomu', 'to drink', 'godan verb', 'Te-form is 飲んで (nonde), past 飲んだ — the む becomes ん, like 読む.', ['お茶を全部飲んだ。', 'I drank all the tea.']),
  // Year-end shopping (added Dec 28)
  V('misaki', '美咲', 'みさき', 'Misaki', 'Misaki (name)', 'proper noun (name)', 'A woman\'s name: 美 (beautiful) + 咲 (bloom). Name readings are unpredictable, so it carries furigana until familiar.'),
  V('risuto', 'リスト', 'りすと', 'risuto', 'list', 'noun', 'From English. リストを見る = look at a list; 買い物リスト = shopping list.'),
  V('motsu', '持つ', 'もつ', 'motsu', 'to hold; to carry', 'godan verb', '袋を持つ = carry a bag. 持っている = have / be holding.'),
  V('omoi', '重い', 'おもい', 'omoi', 'heavy', 'i-adjective', 'Opposite: 軽い (light). Also for serious topics: 重い話.'),
  V('ichigatsu', '一月', 'いちがつ', 'ichigatsu', 'January', 'noun', 'Months are number + 月 (がつ): 一月 January, 二月 February. 一月三日 = January 3.'),
  V('mikka', '三日', 'みっか', 'mikka', 'the 3rd (day of the month); three days', 'noun', 'Native counting for days: 一日（ついたち） the 1st, 二日（ふつか） the 2nd, 三日（みっか） the 3rd.'),
  V('message', 'メッセージ', 'めっせーじ', 'messēji', 'message', 'noun', 'メッセージが届く = a message arrives; メッセージを送る = send a message.'),
  V('tanoshimi', '楽しみ', 'たのしみ', 'tanoshimi', 'something to look forward to; anticipation', 'noun / na-adjective', '楽しみだ = I am looking forward to it. From 楽しい (fun).'),
  V('warui', '悪い', 'わるい', 'warui', 'bad', 'i-adjective', '悪くない = not bad — often quiet praise. 悪くなかった = it was not bad.', ['大掃除も悪くなかった。', 'The big clean was not bad either.']),
  // Year-end list (added Dec 29)
  V('yoru', '夜', 'よる', 'yoru', 'night; evening', 'noun', '年末の夜 = a year-end night. 今夜 (kon’ya) = tonight; 毎晩 = every night.', ['夜、部屋でお茶を飲んだ。', 'At night, I drank tea in my room.']),
  V('oomisoka', '大晦日', 'おおみそか', 'ōmisoka', 'New Year’s Eve (December 31)', 'noun', 'The last day of the year. Many people eat 年越しそば (toshikoshi soba) and hear temple bells at midnight.', ['大晦日にそばを食べる。', 'We eat soba on New Year’s Eve.']),
  V('ryouri', '料理', 'りょうり', 'ryōri', 'cooking; a dish', 'noun / suru verb', '料理を作る = cook / make a dish. 料理する = to cook.', ['一緒に料理を作った。', 'We cooked together.']),
  V('tsukuru', '作る', 'つくる', 'tsukuru', 'to make', 'godan verb', '料理を作る = make a dish; リストを作る = make a list. Past is 作った.', ['そばを作るつもりだ。', 'I plan to make soba.']),
  V('soba', 'そば', 'そば', 'soba', 'soba (buckwheat noodles)', 'noun', '年越しそば is eaten on 大晦日 for a long life, like the long noodles.', ['大晦日の夜、そばを食べた。', 'On New Year’s Eve night, we ate soba.']),
  V('negi', 'ねぎ', 'ねぎ', 'negi', 'spring onion; green onion', 'noun', 'ねぎを切る = cut spring onions. A common topping for soba and soup.', ['そばにねぎを入れた。', 'I put spring onions in the soba.']),
  V('tamago', 'たまご', 'たまご', 'tamago', 'egg', 'noun', 'Also written 卵. たまごを食べる = eat an egg.', ['朝ごはんにたまごを食べた。', 'I ate an egg for breakfast.']),
  V('tsumori', 'つもり', 'つもり', 'tsumori', 'intention; plan (to do)', 'noun (grammar)', '[dictionary-form verb] + つもりだ = intend / plan to ~. つもりだった = that was the plan. Softer and more personal than a fixed 予定.', ['明日、買い物に行くつもりだ。', 'I plan to go shopping tomorrow.']),
  V('kiru', '切る', 'きる', 'kiru', 'to cut', 'godan verb', 'ねぎを切る = cut spring onions. Looks like 着る (to wear) — same sound, different kanji and pitch.', ['たまごを切った。', 'I cut the egg.']),
  V('kantan', '簡単', 'かんたん', 'kantan', 'easy; simple', 'na-adjective', '簡単な料理 = an easy dish. Opposite: 難しい (difficult).', ['この料理は簡単だ。', 'This dish is easy.']),
  V('yuugata', '夕方', 'ゆうがた', 'yūgata', 'evening; late afternoon', 'noun', '夕方から = from the evening. The time around sunset, before 夜 (night).', ['夕方、町を散歩した。', 'In the evening, I walked around town.']),
  V('kimaru', '決まる', 'きまる', 'kimaru', 'to be decided; to be settled', 'godan verb', '予定が決まる = plans are settled. 決める = someone decides something.', ['大晦日の予定が決まった。', 'The New Year’s Eve plans are settled.']),
  // Konbini chapter 2 (added Dec 29)
  V('matsu', '待つ', 'まつ', 'matsu', 'to wait', 'godan verb', 'レジの前で待つ = wait at the register. 待っていた = was waiting.', ['駅前で友達を待った。', 'I waited for a friend by the station.']),
  V('isshuukan', '一週間', 'いっしゅうかん', 'isshūkan', 'one week', 'noun', '一週間のあいだ = for a week; 一週間後 = a week later. 週間 counts weeks.', ['一週間、毎日散歩した。', 'For a week, I walked every day.']),
  V('hanasu', '話す', 'はなす', 'hanasu', 'to speak; to talk', 'godan verb', '話 (story/talk) is the noun; 話す is the verb. 少しずつ話すようになった = gradually came to talk.', ['友達と話した。', 'I talked with a friend.']),
  V('adana', 'あだ名', 'あだな', 'adana', 'nickname', 'noun', 'あだ名で呼ぶ = call someone by a nickname. 名前 is the real name; あだ名 is the name people actually use.', ['友達のあだ名はプリンさんだ。', "My friend's nickname is Purin-san."]),
  V('kyuukei', '休憩', 'きゅうけい', 'kyūkei', 'a break; rest', 'noun / suru verb', '休憩の時間 = break time. 休憩する = take a break.', ['休憩の時間にお茶を飲んだ。', 'I drank tea on my break.']),
  V('amai', '甘い', 'あまい', 'amai', 'sweet', 'i-adjective', '甘いもの = sweet things. Opposite taste: 苦い (bitter).', ['甘いケーキが好きだ。', 'I like sweet cake.']),
  V('nigate', '苦手', 'にがて', 'nigate', 'not fond of; weak at', 'na-adjective', '甘いものが苦手 = not fond of sweet things. The thing you are weak at takes が, like 好き.', ['朝が苦手だ。', 'I am not a morning person.']),
  V('hanbun', '半分', 'はんぶん', 'hanbun', 'half', 'noun', '半分もらう = get half. 半分のプリン = half a pudding.', ['ケーキを半分食べた。', 'I ate half the cake.']),
  V('morau', 'もらう', 'もらう', 'morau', 'to receive', 'godan verb', '半分もらう = receive half. あげる = give (to others); くれる = give (to me).', ['友達から手紙をもらった。', 'I received a letter from a friend.']),
  V('namae', '名前', 'なまえ', 'namae', 'name', 'noun', '名前を聞く = ask someone\'s name. あだ名 is a nickname.', ['男の名前はまだ聞いていない。', 'I still have not asked the man\'s name.']),
  V('okaasan', 'お母さん', 'おかあさん', 'okāsan', 'mother (polite / someone else\'s)', 'noun', 'お母さん is polite, and how you refer to someone else\'s mother. Your own mother, humbly: 母. Narrative: 母親.', ['お母さんはこの町に住んでいますか。', 'Does your mother live in this town?']),
  V('ie', '家', 'いえ', 'ie', 'house; home', 'noun', '家に帰る = go home. 同じ家に住む = live in the same house.', ['家でお茶を飲んだ。', 'I drank tea at home.']),
  V('sumu', '住む', 'すむ', 'sumu', 'to live (in a place)', 'godan verb', '町に住む = live in a town. 住んでいる = lives there now (state).', ['この町に住んでいる。', 'I live in this town.']),
  V('shigoto', '仕事', 'しごと', 'shigoto', 'work; job', 'noun', '仕事のあと = after work. 働く is the verb "to work".', ['仕事のあと、家に帰った。', 'After work, I went home.']),
  V('yameru', 'やめる', 'やめる', 'yameru', 'to stop; to give up (doing)', 'ichidan verb', '聞こうとしてやめた = started to ask, then stopped. Also written 止める for stopping a thing.', ['話すのをやめた。', 'I stopped talking.']),
  // Last work day + Aoi diary (added Dec 30)
  V('shigotoosame', '仕事納め', 'しごとおさめ', 'shigotoosame', 'last work day of the year', 'noun', '仕事 (work) + 納め (finishing/putting away). The day work wraps up for the year, usually around Dec 28–30; 仕事始め is the first work day of the new year.', ['今日は仕事納めだ。', 'Today is the last work day of the year.']),
  V('otsukaresama', 'お疲れ様', 'おつかれさま', 'otsukaresama', 'good work; thanks for your effort', 'expression', 'Said to someone who has worked: at the end of a workday, after a task, or as a greeting among coworkers. Roughly "you must be tired — good work." Casual form: お疲れ.', ['仕事のあと、「お疲れ様」と言った。', 'After work, I said "good work."']),
  V('tsukareru', '疲れる', 'つかれる', 'tsukareru', 'to get tired', 'ichidan verb', '疲れた = I am tired (the change has happened). お疲れ様 is the set phrase said to someone who has worked.', ['今日は少し疲れた。', 'I am a little tired today.']),
  V('yasumi', '休み', 'やすみ', 'yasumi', 'a day off; break; holiday', 'noun', '明日から休み = off from tomorrow. 休む is the verb "to rest / take time off"; 休憩 is a short break during work.', ['明日は休みだ。', 'Tomorrow is a day off.']),
  V('yukkuri', 'ゆっくり', 'ゆっくり', 'yukkuri', 'slowly; taking it easy', 'adverb', 'ゆっくりする = take it easy / relax. Also "slowly": ゆっくり話す = speak slowly. A close cousin of のんびり.', ['休みの日はゆっくりしたい。', 'On my day off, I want to take it easy.']),
  V('rainen', '来年', 'らいねん', 'rainen', 'next year', 'noun', 'Pair with 今年 (kotoshi, this year) and 去年 (kyonen, last year).', ['来年もケーキを食べたい。', 'I want to eat cake next year, too.']),
  V('omou', '思う', 'おもう', 'omou', 'to think; to feel', 'godan verb', '[plain form] + と思う = I think that ~. 思う is opinion/feeling; 考える is deliberate thinking something through.', ['明日は休みだと思う。', 'I think tomorrow is a day off.']),
  V('kamoshirenai', 'かもしれない', 'かもしれない', 'kamo shirenai', 'might; maybe', 'expression', '[plain form] + かもしれない = might / maybe ~. Casual speech shortens it to 〜かも: 行くかも = I might go.', ['明日、雨かもしれない。', 'It might rain tomorrow.']),
  V('naze', 'なぜ', 'なぜ', 'naze', 'why', 'adverb', 'なぜだろう = why, I wonder. どうして is the more casual everyday "why"; なぜ is a little more written.', ['なぜだろう、気になる。', 'Why, I wonder — it is on my mind.']),
  V('mukashi', '昔', 'むかし', 'mukashi', 'long ago; the old days', 'noun', '昔の話 = stories of the old days. 昔々 (mukashi mukashi) = "once upon a time" in folktales.', ['母親は昔の話をしない。', 'My mother never talks about the old days.']),
  V('kitto', 'きっと', 'きっと', 'kitto', 'surely; certainly', 'adverb', 'Strong expectation: きっと〜と思う = I am sure ~. It says how certain the speaker feels, which is not the same as being right.', ['きっと明日も来ると思う。', 'I am sure he will come tomorrow, too.']),

  // New Year's Eve night (added Dec 31)
  V('toshikoshisoba', '年越しそば', 'としこしそば', 'toshikoshi soba', 'New Year\'s Eve soba', 'noun', '年越し = crossing into the new year. The long noodles are eaten on 大晦日 as a wish for a long life.', ['大晦日の夜、年越しそばを食べた。', 'On New Year\'s Eve night, we ate toshikoshi soba.']),
  V('oishii', 'おいしい', 'おいしい', 'oishii', 'delicious; tasty', 'i-adjective', 'Past is おいしかった = it was delicious. 温かくて、おいしかった = warm and delicious.', ['そばがおいしかった。', 'The soba was delicious.']),
  V('joyanokane', '除夜の鐘', 'じょやのかね', 'joya no kane', 'New Year\'s Eve temple bell', 'noun', 'Temple bells rung on 大晦日 night, traditionally 108 times around midnight. 鐘 (kane) is a large bell; 除夜 is the night of the last day of the year.', ['除夜の鐘の音が聞こえた。', 'The sound of the New Year\'s Eve bell could be heard.']),
  V('hatsumode', '初詣', 'はつもうで', 'hatsumōde', 'first shrine or temple visit of the new year', 'noun / suru verb', '初 = first, 詣 = visit to a shrine or temple. 初詣に行く = go for the first visit of the year, usually Jan 1–3.', ['明日、初詣に行こう。', 'Let\'s go to hatsumode tomorrow.']),
  V('negai', '願い', 'ねがい', 'negai', 'a wish', 'noun', 'From 願う (to wish for). 来年の願い = a wish for next year; 願いを言う = say a wish aloud.', ['願いを言わなかった。', 'I did not say my wish.']),

  // Hatsumode morning (added Jan 1)
  V('jinja', '神社', 'じんじゃ', 'jinja', 'shrine (Shinto)', 'noun', '神 (god/spirit) + 社 (shrine). 神社でお参りする = pay respects at a shrine. A Buddhist temple is お寺 (otera) — 初詣 can be either.', ['町の小さな神社へ行った。', 'We went to the town’s small shrine.']),
  V('akemashiteomedetou', 'あけましておめでとう', 'あけましておめでとう', 'akemashite omedetō', 'Happy New Year', 'expression', 'The New Year greeting, said from Jan 1. Often paired with 今年もよろしく (let’s have a good year again). Polite form adds ございます.', ['あけましておめでとう！今年もよろしくね。', 'Happy New Year! Let’s have a good year again.']),
  V('yoroshiku', 'よろしく', 'よろしく', 'yoroshiku', 'please treat me well; let’s get along', 'expression', '今年もよろしく = let’s have a good year again / I’m in your care this year too. Also ends self-introductions: よろしくお願いします.', ['今年もよろしくね。', 'Let’s have a good year again.']),
  V('omari', 'お参り', 'おまいり', 'omairi', 'visiting a shrine or temple to pray', 'noun / suru verb', 'お参りをする = pay one’s respects / pray at a shrine. The お is polite and standard here.', ['神社でお参りをした。', 'We paid our respects at the shrine.']),
  V('omikuji', 'おみくじ', 'おみくじ', 'omikuji', 'fortune slip (at a shrine or temple)', 'noun', 'おみくじを引く = draw a fortune slip. Results run from 大吉 (best luck) down to 凶 (bad luck).', ['おみくじを引いてみない？', 'Want to try drawing a fortune slip?']),
  V('hiku', '引く', 'ひく', 'hiku', 'to pull; to draw (a fortune, a lot)', 'godan verb', 'おみくじを引く = draw a fortune slip. Also 風邪を引く = catch a cold — the same verb, pulled in.', ['二人はおみくじを引いた。', 'The two of them drew fortune slips.']),
  V('daikichi', '大吉', 'だいきち', 'daikichi', 'best luck (top omikuji result)', 'noun', '大 (big) + 吉 (luck). The scale runs 大吉 → 吉 → 中吉 → 小吉 → 末吉 → 凶, though shrines vary.', ['ゆいのおみくじは大吉だった。', 'Yui’s fortune slip was daikichi.']),
  V('suekichi', '末吉', 'すえきち', 'suekichi', 'slight luck (low omikuji result)', 'noun', '末 (end/future) + 吉 (luck): near the bottom of the scale, but still 吉 — luck that comes later, if you read it kindly.', ['末吉か。悪くない。', 'Suekichi, huh. Not bad.']),
  V('suteru', '捨てる', 'すてる', 'suteru', 'to throw away', 'ichidan verb', '捨てないで = without throwing (it) away. ごみを捨てる = throw out the trash.', ['おみくじを捨てなかった。', 'I did not throw the fortune slip away.']),
  V('saifu', '財布', 'さいふ', 'saifu', 'wallet; purse', 'noun', '財布に入れる = put (something) in one’s wallet. 財布を忘れる = forget one’s wallet.', ['おみくじを財布に入れた。', 'I put the fortune slip in my wallet.']),
  V('yatai', '屋台', 'やたい', 'yatai', 'food stall; street stall', 'noun', '屋台が並ぶ = stalls line up. Common at shrines and festivals (お祭り), selling warm food and drinks.', ['神社の前に屋台があった。', 'There were food stalls in front of the shrine.']),
  V('amazake', '甘酒', 'あまざけ', 'amazake', 'amazake (sweet, warm rice drink)', 'noun', '甘い (sweet) + 酒 (sake), but usually low- or non-alcoholic. Drunk warm at shrines in winter, especially at お正月.', ['甘酒をゆっくり飲んだ。', 'We drank amazake slowly.']),

  // A day with no plans (added Jan 2)
  V('tabemono', '食べ物', 'たべもの', 'tabemono', 'food', 'noun', '食べる (to eat) + 物 (thing). お正月の食べ物 = New Year food.', ['お正月の食べ物が少し残っていた。', 'A little of the New Year food was still left.']),
  V('osechi', 'おせち', 'おせち', 'osechi', 'osechi (New Year dishes)', 'noun', 'The set of New Year dishes, made ahead and eaten over the first days of January, traditionally from stacked boxes. 残りのおせち = leftover osechi.', ['残りのおせちを食べた。', 'We ate the leftover osechi.']),
  V('gohan', 'ご飯', 'ごはん', 'gohan', 'cooked rice; a meal', 'noun', 'ご飯を食べる can mean eat rice, or simply have a meal. 朝ご飯 = breakfast, 晩ご飯 = dinner.', ['おせちとご飯を食べた。', 'We ate osechi and rice.']),
  V('hi', '日', 'ひ', 'hi', 'day', 'noun', 'いい日 = a good day; 予定がない日 = a day with no plans. Also read にち in dates: 一月二日.', ['予定がない日も、悪くない。', 'A day with no plans isn’t bad, either.']),
  V('ato', 'あと', 'あと', 'ato', 'after; later', 'noun', 'Noun + のあとで = after (an event): 散歩のあとで = after the walk. Opposite: 前 (mae, before).', ['散歩のあとで買わない？', 'Want to buy some after a walk?']),
  V('sora', '空', 'そら', 'sora', 'sky', 'noun', '空が明るい = the sky is bright. Also read くう in compounds like 空気 (air).', ['空は明るかった。', 'The sky was bright.']),
  V('akarui', '明るい', 'あかるい', 'akarui', 'bright; cheerful', 'i-adjective', 'For light and for people: 明るい空 = a bright sky, 明るい人 = a cheerful person. Opposite: 暗い (kurai, dark).', ['空は明るくて、風は冷たかった。', 'The sky was bright, and the wind was cold.']),
  V('kaze', '風', 'かぜ', 'kaze', 'wind', 'noun', '風が冷たい = the wind is cold. Careful: 風邪 (also kaze) is a cold you catch — 風邪を引く.', ['風は少し冷たかった。', 'The wind was a little cold.']),
  V('tsumetai', '冷たい', 'つめたい', 'tsumetai', 'cold (to the touch); chilly', 'i-adjective', 'Cold things and air on skin: 冷たい風 = a cold wind, 冷たいお茶 = cold tea. Weather being cold is 寒い (samui).', ['風は少し冷たかった。', 'The wind was a little cold.']),
  V('tooru', '通る', 'とおる', 'tōru', 'to pass by; to go through', 'godan verb', '店の前を通る = pass in front of the shops. The route takes を: この道を通る = go along this road.', ['駅前の店の前を通った。', 'We passed in front of the shops by the station.']),
  V('kafe', 'カフェ', 'かふぇ', 'kafe', 'café', 'noun', '駅前のカフェ = the café by the station. An older, more traditional coffee shop is 喫茶店 (kissaten).', ['カフェの予約も、もうしてある？', 'And the café reservation — is it already done?']),
  V('kaeri', '帰り', 'かえり', 'kaeri', 'the way back; return', 'noun', '帰りに = on the way back. Pair with 行きに = on the way there. From 帰る (to go home).', ['帰りに、ケーキを一つ買った。', 'On the way back, we bought a cake.']),

  // Yui's diary (added Jan 2)
  V('mokuhyou', '目標', 'もくひょう', 'mokuhyō', 'goal; target', 'noun', '今年の目標 = this year’s goals. 目標を立てる = set a goal.', ['今年の目標を書いてみる！', 'I’ll try writing down this year’s goals!']),
  V('hayaku', '早く', 'はやく', 'hayaku', 'early; quickly', 'adverb', 'Adverb form of 早い (early/fast). 朝、早く起きる = get up early in the morning.', ['朝、少し早く起きること。', 'Get up a little earlier in the morning.']),
  V('okiru', '起きる', 'おきる', 'okiru', 'to get up; to wake up', 'ichidan verb', '朝起きる = get up in the morning. Opposite: 寝る (neru, go to bed / sleep).', ['明日は早く起きる。', 'Tomorrow I’ll get up early.']),
  V('neru', '寝る', 'ねる', 'neru', 'to sleep; to go to bed', 'ichidan verb', 'ゆっくり寝る = sleep in / sleep without hurrying. Opposite: 起きる (okiru, get up).', ['休みの日はゆっくり寝たい。', 'On days off, I want to sleep in.']),
  V('tsugi', '次', 'つぎ', 'tsugi', 'next', 'noun', '次は = next (in a list or plan). 次の日 = the next day.', ['次は、友達とたくさん笑うこと。', 'Next: laugh a lot with my friends.']),
  V('takusan', 'たくさん', 'たくさん', 'takusan', 'a lot; many', 'adverb / noun', 'たくさん笑う = laugh a lot; たくさんの本 = many books (with の before a noun).', ['今年もたくさん歩きたい。', 'This year too, I want to walk a lot.']),
  V('hon', '本', 'ほん', 'hon', 'book', 'noun', '本を読む = read a book. Also a counter for long thin things, read the same way.', ['映画も、本も。', 'Movies, and books.']),
  V('ooi', '多い', 'おおい', 'ōi', 'many; much', 'i-adjective', '人が多い = there are many people. 多すぎる = too many. Opposite: 少ない (sukunai, few).', ['やりたいことが多すぎて。', 'There are too many things I want to do.']),
  V('nagai', '長い', 'ながい', 'nagai', 'long', 'i-adjective', '長いリスト = a long list. Opposite: 短い (mijikai, short).', ['リストが長くなりそう。', 'The list looks like it’ll get long.']),
  V('yaru', 'やる', 'やる', 'yaru', 'to do', 'godan verb', 'Casual counterpart of する. やりたいこと = things I want to do.', ['やりたいことが多い。', 'There are many things I want to do.']),
  V('naru-become', 'なる', 'なる', 'naru', 'to become', 'godan verb', '〜になる = become ~ (nouns/na-adjectives); 〜くなる for i-adjectives; 〜ようになる = become able to ~. Written in kanji as 成る, but usually kana.', ['言えるようになりたい。', 'I want to become able to say it.']),
  V('daijoubu', '大丈夫', 'だいじょうぶ', 'daijōbu', 'all right; fine; okay', 'na-adjective', 'きっと大丈夫 = I’m sure it’ll be fine. Also a soft refusal: 大丈夫です = no thank you, I’m fine.', ['きっと大丈夫！', 'I’m sure it’ll be fine!']),

];

/**
 * Slang/expression tags, clear cases only (see VocabEntry.kind):
 * set phrases whose meaning isn't compositional, and casual spoken
 * forms/abbreviations. Everything else stays untagged rather than
 * guessing at register.
 */
const KIND_TAGS: Record<string, VocabEntry['kind']> = {
  ki: 'expression', // 気がする
  kininaru: 'expression', // 気になる
  minitsuku: 'expression', // 身につく
  otsukaresama: 'expression', // お疲れ様 — set phrase
  akemashiteomedetou: 'expression', // あけましておめでとう — set greeting
  yoroshiku: 'expression', // よろしく — set phrase
  kamoshirenai: 'expression', // かもしれない — set phrase
  sugoku: 'slang', // すごく — casual intensifier
  konbini: 'slang', // コンビニ — spoken abbreviation
  reji: 'slang', // レジ — spoken abbreviation
  aoi: 'name', nihon: 'name', toukyou: 'name', kissatsuki: 'name', misaki: 'name',
};

export const VOCAB: Record<string, VocabEntry> = Object.fromEntries(
  vocabList.map((entry) => [
    entry.id,
    KIND_TAGS[entry.id] ? { ...entry, kind: KIND_TAGS[entry.id] } : entry,
  ]),
);
