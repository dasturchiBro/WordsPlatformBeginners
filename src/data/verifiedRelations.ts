/**
 * Verified synonym/antonym pairs and natural contextual sentence completions.
 * Every target word is verified to exist in the extracted 26-image vocabulary dataset.
 * Unmapped words remain marked as unavailable rather than invented.
 */

export type RelationType = 'synonym' | 'antonym' | 'neither';

export interface VerifiedRelationItem {
  wordA: string;
  wordB: string;
  relation: RelationType;
  explanationUz: string;
  explanationEn: string;
  difficulty: 'beginner' | 'elementary' | 'intermediate';
}

export interface SentenceCompletionItem {
  id: string;
  targetWord: string;
  sentence: string;
  options: [string, string, string, string];
  correctAnswer: string;
  explanationUz: string;
  explanationEn: string;
  difficulty: 'beginner' | 'elementary' | 'intermediate';
}

export const VERIFIED_RELATIONS: VerifiedRelationItem[] = [
  // Antonyms
  {
    wordA: 'HOT',
    wordB: 'COLD',
    relation: 'antonym',
    explanationUz: '“HOT” (issiq) va “COLD” (sovuq) — qarama-qarshi ma’noli so‘zlar.',
    explanationEn: '"HOT" and "COLD" have opposite meanings.',
    difficulty: 'beginner',
  },
  {
    wordA: 'GOOD',
    wordB: 'BAD',
    relation: 'antonym',
    explanationUz: '“GOOD” (yaxshi) va “BAD” (yomon) — antonimlar.',
    explanationEn: '"GOOD" and "BAD" are antonyms.',
    difficulty: 'beginner',
  },
  {
    wordA: 'TALL',
    wordB: 'SHORT',
    relation: 'antonym',
    explanationUz: '“TALL” (uzun bo‘yli) va “SHORT” (qisqa/past) — qarama-qarshi ma’noda.',
    explanationEn: '"TALL" and "SHORT" express opposite heights or lengths.',
    difficulty: 'beginner',
  },
  {
    wordA: 'EASY',
    wordB: 'DIFFICULT',
    relation: 'antonym',
    explanationUz: '“EASY” (oson) va “DIFFICULT” (qiyin) — antonimlar.',
    explanationEn: '"EASY" is the opposite of "DIFFICULT".',
    difficulty: 'beginner',
  },
  {
    wordA: 'BIG',
    wordB: 'SMALL',
    relation: 'antonym',
    explanationUz: '“BIG” (katta) va “SMALL” (kichik) — qarama-qarshi so‘zlar.',
    explanationEn: '"BIG" and "SMALL" describe opposite sizes.',
    difficulty: 'beginner',
  },
  {
    wordA: 'OLD',
    wordB: 'NEW',
    relation: 'antonym',
    explanationUz: '“OLD” (eski) va “NEW” (yangi) — antonimlar.',
    explanationEn: '"OLD" and "NEW" are opposites.',
    difficulty: 'beginner',
  },
  {
    wordA: 'OLD',
    wordB: 'YOUNG',
    relation: 'antonym',
    explanationUz: 'Yosh haqida gapirganda “OLD” (qari) va “YOUNG” (yosh) antonim bo‘ladi.',
    explanationEn: 'When describing age, "OLD" and "YOUNG" are antonyms.',
    difficulty: 'beginner',
  },
  {
    wordA: 'EMPTY',
    wordB: 'FULL',
    relation: 'antonym',
    explanationUz: '“EMPTY” (bo‘sh) va “FULL” (to‘la) — qarama-qarshi ma’noda.',
    explanationEn: '"EMPTY" and "FULL" are opposites.',
    difficulty: 'beginner',
  },
  {
    wordA: 'TO OPEN',
    wordB: 'TO CLOSE',
    relation: 'antonym',
    explanationUz: '“TO OPEN” (ochmoq) va “TO CLOSE” (yopmoq) — qarama-qarshi harakatlar.',
    explanationEn: '"TO OPEN" and "TO CLOSE" are opposite actions.',
    difficulty: 'beginner',
  },
  {
    wordA: 'EXPENSIVE',
    wordB: 'CHEAP',
    relation: 'antonym',
    explanationUz: '“EXPENSIVE” (qimmat) va “CHEAP” (arzon) — antonimlar.',
    explanationEn: '"EXPENSIVE" and "CHEAP" describe opposite prices.',
    difficulty: 'elementary',
  },
  {
    wordA: 'HEAVY',
    wordB: 'LIGHT',
    relation: 'antonym',
    explanationUz: '“HEAVY” (og‘ir) va “LIGHT” (yengil) — qarama-qarshi so‘zlar.',
    explanationEn: '"HEAVY" and "LIGHT" are opposite weights.',
    difficulty: 'elementary',
  },
  {
    wordA: 'TO BUY',
    wordB: 'TO SELL',
    relation: 'antonym',
    explanationUz: '“TO BUY” (sotib olmoq) va “TO SELL” (sotmoq) — antonimlar.',
    explanationEn: '"TO BUY" and "TO SELL" are opposite actions.',
    difficulty: 'elementary',
  },
  {
    wordA: 'TO START',
    wordB: 'TO FINISH',
    relation: 'antonym',
    explanationUz: '“TO START” (boshlamoq) va “TO FINISH” (tugatmoq) — antonimlar.',
    explanationEn: '"TO START" and "TO FINISH" are opposites.',
    difficulty: 'elementary',
  },
  {
    wordA: 'ALWAYS',
    wordB: 'NEVER',
    relation: 'antonym',
    explanationUz: '“ALWAYS” (har doim) va “NEVER” (hech qachon) — qarama-qarshi ravishlar.',
    explanationEn: '"ALWAYS" and "NEVER" are opposite adverbs of frequency.',
    difficulty: 'elementary',
  },
  {
    wordA: 'FIRST',
    wordB: 'LAST',
    relation: 'antonym',
    explanationUz: '“FIRST” (birinchi) va “LAST” (oxirgi) — qarama-qarshi tartib.',
    explanationEn: '"FIRST" and "LAST" are opposite positions in order.',
    difficulty: 'elementary',
  },
  {
    wordA: 'YES',
    wordB: 'NO',
    relation: 'antonym',
    explanationUz: '“YES” (ha) va “NO” (yo‘q) — tasdiq va inkor.',
    explanationEn: '"YES" and "NO" are opposite responses.',
    difficulty: 'beginner',
  },
  {
    wordA: 'TO GO',
    wordB: 'TO COME',
    relation: 'antonym',
    explanationUz: '“TO GO” (bormoq) va “TO COME” (kelmoq) — qarama-qarshi yo‘nalish.',
    explanationEn: '"TO GO" and "TO COME" describe opposite directions.',
    difficulty: 'beginner',
  },
  // Synonyms
  {
    wordA: 'FAST',
    wordB: 'QUICK',
    relation: 'synonym',
    explanationUz: '“FAST” va “QUICK” — ikkalasi ham “tez” degan ma’noni anglatadi.',
    explanationEn: 'Both "FAST" and "QUICK" mean moving with high speed.',
    difficulty: 'beginner',
  },
  {
    wordA: 'BIG',
    wordB: 'LARGE',
    relation: 'synonym',
    explanationUz: '“BIG” va “LARGE” — ikkalasi ham “katta” ma’nosidagi sinonimlar.',
    explanationEn: 'Both "BIG" and "LARGE" describe great size.',
    difficulty: 'beginner',
  },
  {
    wordA: 'TO CLOSE',
    wordB: 'TO SHUT',
    relation: 'synonym',
    explanationUz: '“TO CLOSE” va “TO SHUT” — ikkalasi ham “yopmoq” degan sinonimlar.',
    explanationEn: 'Both "TO CLOSE" and "TO SHUT" mean to close something.',
    difficulty: 'elementary',
  },
  {
    wordA: 'FINE',
    wordB: 'GOOD',
    relation: 'synonym',
    explanationUz: '“FINE” va “GOOD” — “yaxshi” ma’nosida bir-biriga yaqin.',
    explanationEn: '"FINE" and "GOOD" share a similar positive meaning.',
    difficulty: 'beginner',
  },
  {
    wordA: 'BEAUTIFUL',
    wordB: 'NICE',
    relation: 'synonym',
    explanationUz: '“BEAUTIFUL” (chiroyli) va “NICE” (yoqimli/chiroyli) — yaqin ma’noli so‘zlar.',
    explanationEn: '"BEAUTIFUL" and "NICE" are positive near-synonyms.',
    difficulty: 'elementary',
  },
  {
    wordA: 'END',
    wordB: 'ENDING',
    relation: 'synonym',
    explanationUz: '“END” va “ENDING” — ikkalasi ham “yakun, nihoya” ma’nosida ishlatiladi.',
    explanationEn: 'Both "END" and "ENDING" refer to the final part.',
    difficulty: 'intermediate',
  },
  {
    wordA: 'USUALLY',
    wordB: 'NORMALLY',
    relation: 'synonym',
    explanationUz: '“USUALLY” va “NORMALLY” — ikkalasi ham “odatda” degan ma’noni beradi.',
    explanationEn: 'Both "USUALLY" and "NORMALLY" mean in most cases.',
    difficulty: 'intermediate',
  },
  {
    wordA: 'OKAY',
    wordB: 'ALL RIGHT',
    relation: 'synonym',
    explanationUz: '“OKAY” va “ALL RIGHT” — ikkalasi ham “hammasi joyida / yaxshi” degan ma’noda.',
    explanationEn: '"OKAY" and "ALL RIGHT" are synonymous everyday expressions.',
    difficulty: 'elementary',
  },
  {
    wordA: 'HOT',
    wordB: 'WARM',
    relation: 'synonym',
    explanationUz: '“HOT” (issiq) va “WARM” (iliq) — issiqlikni bildiruvchi yaqin ma’noli so‘zlar.',
    explanationEn: '"HOT" and "WARM" both relate to heat (near-synonyms).',
    difficulty: 'elementary',
  },
  // Neither (to test real comprehension rather than guessing!)
  {
    wordA: 'WINDOW',
    wordB: 'KITCHEN',
    relation: 'neither',
    explanationUz: '“WINDOW” (deraza) va “KITCHEN” (oshxona) — na sinonim, na antonim.',
    explanationEn: '"WINDOW" and "KITCHEN" are related to a house, not synonyms or antonyms.',
    difficulty: 'beginner',
  },
  {
    wordA: 'TEACHER',
    wordB: 'NEWSPAPER',
    relation: 'neither',
    explanationUz: '“TEACHER” (o‘qituvchi) va “NEWSPAPER” (gazeta) — butunlay boshqa tushunchalar.',
    explanationEn: '"TEACHER" and "NEWSPAPER" have completely unrelated meanings.',
    difficulty: 'beginner',
  },
  {
    wordA: 'DOG',
    wordB: 'ORANGE',
    relation: 'neither',
    explanationUz: '“DOG” (it) va “ORANGE” (apelsin / olov rang) — na sinonim, na antonim.',
    explanationEn: '"DOG" and "ORANGE" are unrelated words.',
    difficulty: 'beginner',
  },
  {
    wordA: 'AIRPORT',
    wordB: 'POTATO',
    relation: 'neither',
    explanationUz: '“AIRPORT” (aeroport) va “POTATO” (kartoshka) — ma’nolari bog‘liq emas.',
    explanationEn: '"AIRPORT" and "POTATO" are unrelated nouns.',
    difficulty: 'elementary',
  },
  {
    wordA: 'UMBRELLA',
    wordB: 'FUNNY',
    relation: 'neither',
    explanationUz: '“UMBRELLA” (soyabon) va “FUNNY” (kulguli) — turli so‘z turkumlari va ma’nolar.',
    explanationEn: '"UMBRELLA" and "FUNNY" are neither synonyms nor antonyms.',
    difficulty: 'elementary',
  },
  {
    wordA: 'FLOWER',
    wordB: 'QUIET',
    relation: 'neither',
    explanationUz: '“FLOWER” (gul) va “QUIET” (tinch) — na sinonim, na antonim.',
    explanationEn: '"FLOWER" and "QUIET" do not share or oppose each other in meaning.',
    difficulty: 'intermediate',
  },
  {
    wordA: 'LETTER',
    wordB: 'SALTY',
    relation: 'neither',
    explanationUz: '“LETTER” (xat) va “SALTY” (sho‘r) — ma’nolari o‘zaro bog‘liq emas.',
    explanationEn: '"LETTER" and "SALTY" are unrelated words.',
    difficulty: 'intermediate',
  },
];

export const VERIFIED_WORD_RELATIONS_MAP: Record<
  string,
  { synonyms: string[]; antonyms: string[] }
> = (() => {
  const map: Record<string, { synonyms: Set<string>; antonyms: Set<string> }> = {};
  const ensure = (w: string) => {
    const key = w.trim().toUpperCase();
    if (!map[key]) map[key] = { synonyms: new Set(), antonyms: new Set() };
    return map[key];
  };
  for (const item of VERIFIED_RELATIONS) {
    if (item.relation === 'synonym') {
      ensure(item.wordA).synonyms.add(item.wordB);
      ensure(item.wordB).synonyms.add(item.wordA);
    } else if (item.relation === 'antonym') {
      ensure(item.wordA).antonyms.add(item.wordB);
      ensure(item.wordB).antonyms.add(item.wordA);
    }
  }
  const result: Record<string, { synonyms: string[]; antonyms: string[] }> = {};
  for (const [k, v] of Object.entries(map)) {
    result[k] = {
      synonyms: Array.from(v.synonyms),
      antonyms: Array.from(v.antonyms),
    };
  }
  return result;
})();

export const SENTENCE_COMPLETIONS: SentenceCompletionItem[] = [
  {
    id: 'sc_01',
    targetWord: 'WINDOW',
    sentence: 'It is very hot in this room. Please open the ___.',
    options: ['window', 'shoes', 'dog', 'letter'],
    correctAnswer: 'window',
    explanationUz: 'Xona juda issiq bo‘lsa, havo kirishi uchun “window” (deraza) ochiladi.',
    explanationEn: 'When a room is hot, you open the window to let fresh air in.',
    difficulty: 'beginner',
  },
  {
    id: 'sc_02',
    targetWord: 'UMBRELLA',
    sentence: 'It is starting to rain. Take your ___.',
    options: ['umbrella', 'knife', 'carpet', 'mirror'],
    correctAnswer: 'umbrella',
    explanationUz: 'Yomg‘ir yog‘a boshlaganda “umbrella” (soyabon) olish kerak.',
    explanationEn: 'You take an umbrella to stay dry when it rains.',
    difficulty: 'beginner',
  },
  {
    id: 'sc_03',
    targetWord: 'KITCHEN',
    sentence: 'My mother is cooking dinner in the ___.',
    options: ['kitchen', 'airport', 'river', 'wall'],
    correctAnswer: 'kitchen',
    explanationUz: 'Ovqat pishiriladigan joy “kitchen” (oshxona) deyiladi.',
    explanationEn: 'Meals are cooked in the kitchen.',
    difficulty: 'beginner',
  },
  {
    id: 'sc_04',
    targetWord: 'DICTIONARY',
    sentence: 'If you do not know this word, check your ___.',
    options: ['dictionary', 'potato', 'sofa', 'towel'],
    correctAnswer: 'dictionary',
    explanationUz: 'Notanish so‘zning ma’nosini “dictionary” (lug‘at kitob)dan qidiramiz.',
    explanationEn: 'A dictionary helps you find word meanings and spellings.',
    difficulty: 'beginner',
  },
  {
    id: 'sc_05',
    targetWord: 'FRIEND',
    sentence: 'Ali is my best ___. We study together every day.',
    options: ['friend', 'problem', 'corner', 'field'],
    correctAnswer: 'friend',
    explanationUz: 'Birga o‘qiydigan yaqin inson “friend” (do‘st) deyiladi.',
    explanationEn: 'Someone you know well and study with is your friend.',
    difficulty: 'beginner',
  },
  {
    id: 'sc_06',
    targetWord: 'NURSE',
    sentence: 'The ___ helped the doctor take care of the patients.',
    options: ['nurse', 'rabbit', 'artist', 'painter'],
    correctAnswer: 'nurse',
    explanationUz: 'Shifokorga bemorlarni parvarishlashda “nurse” (hamshira) yordam beradi.',
    explanationEn: 'A nurse cares for patients alongside a doctor.',
    difficulty: 'beginner',
  },
  {
    id: 'sc_07',
    targetWord: 'EMPTY',
    sentence: 'There is no water in the glass. It is completely ___.',
    options: ['empty', 'salty', 'tall', 'modern'],
    correctAnswer: 'empty',
    explanationUz: 'Stakanda suv bo‘lmasa, u “empty” (bo‘sh) bo‘ladi.',
    explanationEn: 'A glass with nothing inside is empty.',
    difficulty: 'beginner',
  },
  {
    id: 'sc_08',
    targetWord: 'EXPENSIVE',
    sentence: 'This new car is too ___ for me. I cannot buy it.',
    options: ['expensive', 'quiet', 'young', 'fresh'],
    correctAnswer: 'expensive',
    explanationUz: 'Sotib olishga qurbi yetmasa, narxi “expensive” (qimmat) bo‘ladi.',
    explanationEn: 'Something you cannot afford is expensive.',
    difficulty: 'elementary',
  },
  {
    id: 'sc_09',
    targetWord: 'TO REPAIR',
    sentence: 'My bike is broken, so I need to ___ it today.',
    options: ['repair', 'laugh', 'dream', 'cook'],
    correctAnswer: 'repair',
    explanationUz: 'Buzilgan narsani “repair” (tuzatmoq) kerak.',
    explanationEn: 'To fix something broken means to repair it.',
    difficulty: 'elementary',
  },
  {
    id: 'sc_10',
    targetWord: 'SUNNY',
    sentence: 'The sky is blue and warm. It is a ___ day.',
    options: ['sunny', 'dark', 'dirty', 'nervous'],
    correctAnswer: 'sunny',
    explanationUz: 'Osmon musaffo va iliq bo‘lsa, kun “sunny” (quyoshli) deyiladi.',
    explanationEn: 'Bright warm weather with a clear sky is sunny.',
    difficulty: 'beginner',
  },
  {
    id: 'sc_11',
    targetWord: 'SOUP',
    sentence: 'Would you like a hot bowl of vegetable ___?',
    options: ['soup', 'sand', 'shirt', 'soap'],
    correctAnswer: 'soup',
    explanationUz: 'Issiq kosada sabzavotli “soup” (sho‘rva) taklif qilinadi.',
    explanationEn: 'You serve vegetable soup hot in a bowl.',
    difficulty: 'elementary',
  },
  {
    id: 'sc_12',
    targetWord: 'AIRPORT',
    sentence: 'We must arrive at the ___ two hours before our flight.',
    options: ['airport', 'bedroom', 'garden', 'shelf'],
    correctAnswer: 'airport',
    explanationUz: 'Parvozdan oldin “airport” (aeroport)ga boriladi.',
    explanationEn: 'Flights depart from an airport.',
    difficulty: 'elementary',
  },
  {
    id: 'sc_13',
    targetWord: 'TO EXPLAIN',
    sentence: 'Could you please ___ this grammar rule again?',
    options: ['explain', 'throw', 'jump', 'hurt'],
    correctAnswer: 'explain',
    explanationUz: 'Qoidani tushunmasangiz, ustozdan “explain” (tushuntirmoq)ni so‘raysiz.',
    explanationEn: 'To make a rule clear is to explain it.',
    difficulty: 'intermediate',
  },
  {
    id: 'sc_14',
    targetWord: 'SAFE',
    sentence: 'Wear your helmet so that you stay ___ while riding a bike.',
    options: ['safe', 'salty', 'heavy', 'alone'],
    correctAnswer: 'safe',
    explanationUz: 'Dubulg‘a kiyish sizni “safe” (xavfsiz) saqlaydi.',
    explanationEn: 'A helmet keeps you safe from injury.',
    difficulty: 'elementary',
  },
  {
    id: 'sc_15',
    targetWord: 'QUICK',
    sentence: 'The train is very ___. We will arrive in ten minutes.',
    options: ['quick', 'empty', 'old', 'wet'],
    correctAnswer: 'quick',
    explanationUz: 'O‘n daqiqada yetib borsa, poyezd juda “quick” (tez).',
    explanationEn: 'Arriving soon means the train is quick.',
    difficulty: 'elementary',
  },
  {
    id: 'sc_16',
    targetWord: 'NORMALLY',
    sentence: 'I ___ wake up at 7 AM, except on Sundays.',
    options: ['normally', 'never', 'later', 'outside'],
    correctAnswer: 'normally',
    explanationUz: 'Yakshanbadan tashqari har kuni shunday bo‘lsa, “normally” (odatda) ishlatiladi.',
    explanationEn: '"Normally" describes what usually happens.',
    difficulty: 'intermediate',
  },
  {
    id: 'sc_17',
    targetWord: 'DIFFERENCE',
    sentence: 'What is the ___ between Present Simple and Present Continuous?',
    options: ['difference', 'battery', 'wallet', 'rose'],
    correctAnswer: 'difference',
    explanationUz: 'Ikki zamon orasidagi “difference” (farq) haqida so‘ralmoqda.',
    explanationEn: 'We ask for the difference when comparing two grammar tenses.',
    difficulty: 'intermediate',
  },
  {
    id: 'sc_18',
    targetWord: 'QUIET',
    sentence: 'Please be ___ in the library while others are reading.',
    options: ['quiet', 'dirty', 'salty', 'funny'],
    correctAnswer: 'quiet',
    explanationUz: 'Kutubxonada boshqalar o‘qiyotganda “quiet” (tinch) bo‘lish kerak.',
    explanationEn: 'You stay quiet so others can read peacefully.',
    difficulty: 'beginner',
  },
];
