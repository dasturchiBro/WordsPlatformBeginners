import type { GrammarTenseId } from '../types/vocabverse';

export interface GrammarExample {
  en: string;
  uz: string;
  breakdownUz: string;
}

export interface GrammarExercise {
  id: string;
  type: 'multiple_choice' | 'error_correction' | 'transformation' | 'translation';
  promptUz: string;
  promptEn: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanationUz: string;
  explanationEn: string;
}

export interface ConjugationRow {
  pronoun: string;
  affirmative: string;
  negative: string;
  question: string;
}

export interface CommonMistake {
  wrong: string;
  right: string;
  noteUz: string;
  noteEn: string;
}

export interface TimelineSpec {
  /** Percentage positions on 0 (Past) .. 50 (Now) .. 100 (Future) axis */
  startPct: number;
  endPct: number;
  markerPct?: number;
  style: 'dots' | 'wave' | 'point' | 'span' | 'before_point';
  labelUz: string;
  labelEn: string;
}

export interface GrammarTenseLesson {
  id: GrammarTenseId;
  order: number;
  tier: 'foundation' | 'intermediate' | 'mastery';
  tierLabelUz: string;
  tierLabelEn: string;
  name: string;
  nameUz: string;
  shortDescUz: string;
  shortDescEn: string;
  meaningUz: string;
  meaningEn: string;
  simpleAnalogyUz: string;
  simpleAnalogyEn: string;
  timeline: TimelineSpec;
  whenUsedUz: string[];
  whenUsedEn: string[];
  signalWords: string[];
  structure: {
    affirmative: string;
    negative: string;
    interrogative: string;
  };
  conjugationTable: ConjugationRow[];
  spellingRulesUz: string[];
  spellingRulesEn: string[];
  commonMistakes: CommonMistake[];
  examples: GrammarExample[];
  exercises: GrammarExercise[];
}

export const GRAMMAR_TENSES: GrammarTenseLesson[] = [
  // FOUNDATION TIER (1-4)
  {
    id: 'present_simple',
    order: 1,
    tier: 'foundation',
    tierLabelUz: '1-bosqich: Asosiy zamonlar',
    tierLabelEn: 'Tier 1: Foundation',
    name: 'Present Simple',
    nameUz: 'Hozirgi oddiy zamon',
    shortDescUz: 'Odatlar, takrorlanadigan ishlar va umumiy haqiqatlar.',
    shortDescEn: 'Habits, routines, and general facts.',
    meaningUz: 'Doimiy takrorlanadigan harakatlar, kundalik odatlar, kasb-hunar va o‘zgarmas haqiqatlarni ifodalaydi.',
    meaningEn: 'Used for repeated actions, daily habits, and timeless truths.',
    simpleAnalogyUz: 'Tasavvur qiling: hayotingizning kundalik jadvali — ertalab uyg‘onasiz, choy ichasiz, maktabga borasiz. Bu ishlar ayni soniyada bo‘lishi shart emas, ular odatda takrorlanadi.',
    simpleAnalogyEn: 'Think of your life schedule — things you do regularly, not necessarily this exact second.',
    timeline: {
      startPct: 14,
      endPct: 86,
      style: 'dots',
      labelUz: 'Har doim takrorlanadigan ishlar',
      labelEn: 'Repeated habits across time',
    },
    whenUsedUz: [
      'Kundalik odatlar: men har kuni ertalab dars qilaman.',
      'Umumiy haqiqatlar: quyosh sharqdan chiqadi.',
      'Jadval va doimiy holatlar: poyezd soat 8 da jo‘naydi.',
      'Hissiyot va fikr fe’llari (like, love, know, want) odatda shu zamonda keladi.',
    ],
    whenUsedEn: [
      'Daily habits and routines.',
      'General truths and scientific facts.',
      'Schedules and permanent states.',
      'Stative verbs like love, know, want, and believe.',
    ],
    signalWords: ['always', 'usually', 'often', 'sometimes', 'rarely', 'never', 'every day', 'on Mondays'],
    structure: {
      affirmative: 'Subject + V1 (he/she/it → +s/es) + Object',
      negative: 'Subject + do/does + not + V1 + Object',
      interrogative: 'Do/Does + Subject + V1 + Object?',
    },
    conjugationTable: [
      { pronoun: 'I', affirmative: 'I work', negative: "I don't work", question: 'Do I work?' },
      { pronoun: 'You / We / They', affirmative: 'They work', negative: "They don't work", question: 'Do they work?' },
      { pronoun: 'He / She / It', affirmative: 'She works', negative: "She doesn't work", question: 'Does she work?' },
    ],
    spellingRulesUz: [
      'Ko‘pchilik fe’llarga -s qo‘shiladi: play → plays, read → reads.',
      '-s, -ss, -sh, -ch, -x, -o bilan tugagan fe’llarga -es qo‘shiladi: go → goes, watch → watches, wash → washes.',
      'Undosh + y bilan tugasa, y tushib -ies qo‘shiladi: study → studies, try → tries.',
      'Unli + y bilan tugasa, shunchaki -s qo‘shiladi: play → plays, buy → buys.',
    ],
    spellingRulesEn: [
      'Most verbs take -s: play → plays, read → reads.',
      'Verbs ending in -s, -sh, -ch, -x, -o take -es: go → goes, watch → watches.',
      'Consonant + y changes to -ies: study → studies.',
      'Vowel + y simply takes -s: play → plays.',
    ],
    commonMistakes: [
      {
        wrong: 'She do not work.',
        right: 'She does not work.',
        noteUz: 'He/She/It bilan "do" emas, "does" ishlatiladi.',
        noteEn: 'Use "does" with he, she, and it.',
      },
      {
        wrong: 'He does not likes tea.',
        right: 'He does not like tea.',
        noteUz: '"does" qo‘shilgach, fe’ldagi -s tushib qoladi.',
        noteEn: 'Drop the -s after "does".',
      },
    ],
    examples: [
      {
        en: 'She reads English books every evening.',
        uz: 'U har oqshom inglizcha kitoblar o‘qiydi.',
        breakdownUz: 'She (ega) + reads (fe’l + s, chunki uchinchi shaxs birlik) + every evening.',
      },
      {
        en: 'They do not work on Sundays.',
        uz: 'Ular yakshanba kunlari ishlamaydilar.',
        breakdownUz: 'They + do not + work (V1 asosiy shakl).',
      },
      {
        en: 'Do you live in Tashkent?',
        uz: 'Siz Toshkentda yashaysizmi?',
        breakdownUz: 'Do + you + live (V1)?',
      },
    ],
    exercises: [
      {
        id: 'ps_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri fe’l shaklini tanlang.',
        promptEn: 'Choose the correct verb form.',
        question: 'My brother ___ to school every morning.',
        options: ['go', 'goes', 'going', 'is go'],
        correctAnswer: 'goes',
        explanationUz: '“My brother” (he) bilan Present Simple da fe’l -o bilan tugagani uchun -es qo‘shiladi: goes.',
        explanationEn: 'With third-person singular subjects (he/she/it), add -s/-es to the verb.',
      },
      {
        id: 'ps_2',
        type: 'error_correction',
        promptUz: 'Gapdagi xatoni tuzating.',
        promptEn: 'Correct the error in the sentence.',
        question: 'She does not likes cold weather.',
        options: ['She does not like cold weather.', 'She do not likes cold weather.', 'She not like cold weather.', 'She does likes cold weather.'],
        correctAnswer: 'She does not like cold weather.',
        explanationUz: '“does not” dan keyin fe’l asosiy (V1) shaklda qoladi: like (likes emas).',
        explanationEn: 'After "does not", use the base form of the verb (like).',
      },
      {
        id: 'ps_3',
        type: 'translation',
        promptUz: 'O‘zbekcha gapni ingliz tiliga to‘g‘ri tarjima qiling.',
        promptEn: 'Choose the correct English translation.',
        question: '“Biz har kuni ingliz tilini o‘rganamiz.”',
        options: ['We learn English every day.', 'We learning English every day.', 'We learns English every day.', 'We are learn English every day.'],
        correctAnswer: 'We learn English every day.',
        explanationUz: '“We” bilan fe’lga -s qo‘shilmaydi va doimiy odat uchun Present Simple ishlatiladi.',
        explanationEn: 'With "we", use the base verb "learn" for a daily habit.',
      },
    ],
  },
  {
    id: 'present_continuous',
    order: 2,
    tier: 'foundation',
    tierLabelUz: '1-bosqich: Asosiy zamonlar',
    tierLabelEn: 'Tier 1: Foundation',
    name: 'Present Continuous',
    nameUz: 'Hozirgi davomiy zamon',
    shortDescUz: 'Ayni shu paytda sodir bo‘layotgan harakatlar.',
    shortDescEn: 'Actions happening right now.',
    meaningUz: 'Gapirayotgan ayni daqiqada davom etayotgan harakat, vaqtinchalik holat yoki yaqin kelajakdagi aniq rejani bildiradi.',
    meaningEn: 'Used for actions happening at the moment of speaking or temporary situations.',
    simpleAnalogyUz: 'Kameraga olingan jonli efirni tasavvur qiling: “Qara, ayni hozir u yuguryapti!” O‘zbekchadagi “-yapman / -yapti” qo‘shimchasining eng yaqin ko‘rinishi.',
    simpleAnalogyEn: 'Think of a live video right now — action unfolding before your eyes.',
    timeline: {
      startPct: 38,
      endPct: 62,
      markerPct: 50,
      style: 'wave',
      labelUz: 'Ayni hozir davom etmoqda',
      labelEn: 'Happening right now',
    },
    whenUsedUz: [
      'Ayni hozir bajarilayotgan ish: men hozir kitob o‘qiyapman.',
      'Vaqtinchalik holatlar: bu hafta mehmonxonada yashayapmiz.',
      'Aniq rejalashtirilgan yaqin kelajak: ertaga soat 9 da uchayapmiz.',
    ],
    whenUsedEn: [
      'Actions in progress right now.',
      'Temporary actions around the present.',
      'Fixed near-future arrangements.',
    ],
    signalWords: ['now', 'right now', 'at the moment', 'look!', 'listen!', 'today', 'this week'],
    structure: {
      affirmative: 'Subject + am/is/are + V-ing + Object',
      negative: 'Subject + am/is/are + not + V-ing + Object',
      interrogative: 'Am/Is/Are + Subject + V-ing + Object?',
    },
    conjugationTable: [
      { pronoun: 'I', affirmative: 'I am reading', negative: "I'm not reading", question: 'Am I reading?' },
      { pronoun: 'You / We / They', affirmative: 'They are reading', negative: "They aren't reading", question: 'Are they reading?' },
      { pronoun: 'He / She / It', affirmative: 'He is reading', negative: "He isn't reading", question: 'Is he reading?' },
    ],
    spellingRulesUz: [
      'Ko‘p fe’llarga to‘g‘ridan-to‘g‘ri -ing qo‘shiladi: read → reading.',
      'Oxiri -e harfi bilan tugasa, -e tushib -ing qo‘shiladi: write → writing, make → making.',
      'Qisqa unli + bitta undosh bilan tugasa, oxirgi undosh ikkilanadi: run → running, sit → sitting.',
      '-ie bilan tugasa, -ie → -y + ing bo‘ladi: lie → lying, die → dying.',
    ],
    spellingRulesEn: [
      'Add -ing directly to most verbs: read → reading.',
      'Drop silent -e before -ing: write → writing.',
      'Double final consonant after a short vowel: run → running.',
      'Change -ie to -ying: lie → lying.',
    ],
    commonMistakes: [
      {
        wrong: 'I reading a book now.',
        right: 'I am reading a book now.',
        noteUz: '“am / is / are” yordamchi fe’lini tushirib qoldirish mumkin emas.',
        noteEn: 'Never drop the "am / is / are" auxiliary verb.',
      },
      {
        wrong: 'I am knowing the answer.',
        right: 'I know the answer.',
        noteUz: 'know, like, love, want kabi holat fe’llari odatda -ing olmaydi.',
        noteEn: 'Stative verbs like "know" are normally not used in continuous form.',
      },
    ],
    examples: [
      {
        en: 'Look! It is raining outside right now.',
        uz: 'Qara! Hozir tashqarida yomg‘ir yog‘ayapti.',
        breakdownUz: 'It + is + raining (V-ing) + right now.',
      },
      {
        en: 'We are not watching television at the moment.',
        uz: 'Biz ayni paytda televizor ko‘rmayapmiz.',
        breakdownUz: 'We + are not + watching (V-ing).',
      },
      {
        en: 'Are they playing in the garden?',
        uz: 'Ular bog‘da o‘ynashyaptimi?',
        breakdownUz: 'Are + they + playing (V-ing)?',
      },
    ],
    exercises: [
      {
        id: 'pc_1',
        type: 'multiple_choice',
        promptUz: 'Bo‘sh joyni to‘ldiring.',
        promptEn: 'Fill in the blank.',
        question: 'Listen! Somebody ___ the piano.',
        options: ['plays', 'is playing', 'played', 'play'],
        correctAnswer: 'is playing',
        explanationUz: '“Listen!” signali harakat hozir sodir bo‘layotganini bildiradi → is playing.',
        explanationEn: '"Listen!" signals an action happening right now: is playing.',
      },
      {
        id: 'pc_2',
        type: 'transformation',
        promptUz: 'Gapni so‘roq shaklga aylantiring.',
        promptEn: 'Transform into a question.',
        question: 'She is cooking dinner.',
        options: ['Is she cooking dinner?', 'Does she cooking dinner?', 'Are she cooking dinner?', 'She is cook dinner?'],
        correctAnswer: 'Is she cooking dinner?',
        explanationUz: 'So‘roq shaklida “is” egadan oldinga chiqadi: Is she cooking dinner?',
        explanationEn: 'Move "is" before the subject to form the question.',
      },
      {
        id: 'pc_3',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Fix the mistake.',
        question: 'My friends running in the park now.',
        options: ['My friends are running in the park now.', 'My friends is running in the park now.', 'My friends runing in the park now.', 'My friends do running in the park now.'],
        correctAnswer: 'My friends are running in the park now.',
        explanationUz: '“My friends” ko‘plik bo‘lgani uchun “are” kerak, va run → running.',
        explanationEn: 'Use "are" for plural subject "my friends" and double the "n" in running.',
      },
    ],
  },
  {
    id: 'past_simple',
    order: 3,
    tier: 'foundation',
    tierLabelUz: '1-bosqich: Asosiy zamonlar',
    tierLabelEn: 'Tier 1: Foundation',
    name: 'Past Simple',
    nameUz: 'O‘tgan oddiy zamon',
    shortDescUz: 'O‘tmishda tugallangan aniq harakatlar.',
    shortDescEn: 'Completed actions at a specific past time.',
    meaningUz: 'O‘tmishda ma’lum bir vaqtda boshlanib, o‘sha paytda to‘liq tugagan harakatlarni ifodalaydi.',
    meaningEn: 'Used for actions that started and finished at a specific time in the past.',
    simpleAnalogyUz: 'Fotoalbomdagi eski rasmga o‘xshaydi: voqea kecha yoki o‘tgan yili bo‘lib o‘tgan va tugagan.',
    simpleAnalogyEn: 'Like an old photo in an album — done, finished, and tied to a past time.',
    timeline: {
      startPct: 24,
      endPct: 24,
      markerPct: 24,
      style: 'point',
      labelUz: 'O‘tmishda tugagan aniq nuqta',
      labelEn: 'Completed past event',
    },
    whenUsedUz: [
      'Aniq o‘tgan vaqt bilan: kecha, o‘tgan hafta, 2020-yilda.',
      'Ketma-ket sodir bo‘lgan voqealar hikoyasida.',
      'O‘tmishdagi odatlar: bolaligimda tez-tez suzardim.',
    ],
    whenUsedEn: [
      'Finished actions with a specific past time.',
      'Sequences of events in stories.',
      'Past habits and routines.',
    ],
    signalWords: ['yesterday', 'last week', 'last year', 'two days ago', 'in 2022', 'when I was young'],
    structure: {
      affirmative: 'Subject + V2 (-ed / noto‘g‘ri fe’l) + Object',
      negative: 'Subject + did + not + V1 + Object',
      interrogative: 'Did + Subject + V1 + Object?',
    },
    conjugationTable: [
      { pronoun: 'I', affirmative: 'I went / walked', negative: "I didn't go / walk", question: 'Did I go / walk?' },
      { pronoun: 'You / We / They', affirmative: 'They went / walked', negative: "They didn't go / walk", question: 'Did they go / walk?' },
      { pronoun: 'He / She / It', affirmative: 'She went / walked', negative: "She didn't go / walk", question: 'Did she go / walk?' },
    ],
    spellingRulesUz: [
      'To‘g‘ri fe’llarga -ed qo‘shiladi: work → worked, play → played.',
      '-e bilan tugasa, faqat -d qo‘shiladi: love → loved, close → closed.',
      'Undosh + y bilan tugasa: study → studied, carry → carried.',
      'Noto‘g‘ri fe’llar yodlanadi: go → went, buy → bought, see → saw, eat → ate.',
    ],
    spellingRulesEn: [
      'Regular verbs add -ed: work → worked.',
      'Verbs ending in -e add -d: love → loved.',
      'Consonant + y changes to -ied: study → studied.',
      'Irregular verbs have unique V2 forms: go → went, see → saw.',
    ],
    commonMistakes: [
      {
        wrong: 'Did you went there?',
        right: 'Did you go there?',
        noteUz: '“Did” kelganida asosiy fe’l V1 (asl) shaklida bo‘ladi!',
        noteEn: 'After "did", always use the base verb (V1).',
      },
      {
        wrong: 'I did not saw him.',
        right: 'I did not see him.',
        noteUz: 'Inkor gapda ham “did not” dan keyin V1 ishlatiladi.',
        noteEn: 'In negatives, use "did not" + base verb.',
      },
    ],
    examples: [
      {
        en: 'I walked to the park yesterday.',
        uz: 'Men kecha bog‘ga piyoda bordim.',
        breakdownUz: 'I + walked (to‘g‘ri fe’l + ed) + yesterday.',
      },
      {
        en: 'He did not buy a new coat last week.',
        uz: 'U o‘tgan hafta yangi palto sotib olmadi.',
        breakdownUz: 'He + did not + buy (V1 asosiy shakl).',
      },
      {
        en: 'Did you see my friend at work?',
        uz: 'Ishda do‘stimni ko‘rdingizmi?',
        breakdownUz: 'Did + you + see (V1)?',
      },
    ],
    exercises: [
      {
        id: 'past_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct form.',
        question: 'They ___ a delicious meal yesterday.',
        options: ['cook', 'cooked', 'are cooking', 'cooks'],
        correctAnswer: 'cooked',
        explanationUz: '“Yesterday” o‘tgan zamonni bildiradi → cooked (V2).',
        explanationEn: '"Yesterday" requires the past simple form: cooked.',
      },
      {
        id: 'past_2',
        type: 'error_correction',
        promptUz: 'Xatoni toping va tuzating.',
        promptEn: 'Fix the grammatical mistake.',
        question: 'Did she went to school yesterday?',
        options: ['Did she go to school yesterday?', 'Did she goes to school yesterday?', 'Does she went to school yesterday?', 'Did she going to school yesterday?'],
        correctAnswer: 'Did she go to school yesterday?',
        explanationUz: '“Did” ishlatilganda asosiy fe’l V1 shaklida bo‘ladi: go (went emas).',
        explanationEn: 'After "did", always use the base verb "go".',
      },
      {
        id: 'past_3',
        type: 'translation',
        promptUz: 'O‘zbekcha gapni tarjima qiling.',
        promptEn: 'Translate into English.',
        question: '“Men o‘tgan hafta yangi kitob sotib oldim.”',
        options: ['I bought a new book last week.', 'I buy a new book last week.', 'I was buy a new book last week.', 'I buyed a new book last week.'],
        correctAnswer: 'I bought a new book last week.',
        explanationUz: '“buy” noto‘g‘ri fe’l, uning V2 shakli “bought”.',
        explanationEn: '"Buy" is irregular; its past simple form is "bought".',
      },
    ],
  },
  {
    id: 'future_simple',
    order: 4,
    tier: 'foundation',
    tierLabelUz: '1-bosqich: Asosiy zamonlar',
    tierLabelEn: 'Tier 1: Foundation',
    name: 'Future Simple',
    nameUz: 'Kelasi oddiy zamon',
    shortDescUz: 'Kelajakdagi qarorlar, va’dalar va taxminlar.',
    shortDescEn: 'Promises, instant decisions, and predictions.',
    meaningUz: 'Hozir qabul qilingan qarorlar, va’dalar, takliflar va kelajak haqidagi taxminlarni bildiradi.',
    meaningEn: 'Used for spontaneous decisions, promises, offers, and predictions.',
    simpleAnalogyUz: 'Telefon jiringladi va darhol “Men olaman!” dedingiz — shu tezkor qaror “will” bilan aytiladi. Yaxshi tomoni: hamma ega uchun faqat bitta so‘z — will!',
    simpleAnalogyEn: 'One simple word — "will" — works for every single subject without changes.',
    timeline: {
      startPct: 76,
      endPct: 76,
      markerPct: 76,
      style: 'point',
      labelUz: 'Kelajakdagi qaror yoki taxmin',
      labelEn: 'Future decision or prediction',
    },
    whenUsedUz: [
      'Ayni paytda qabul qilingan qaror: men eshikni ochaman.',
      'Va’da va taklif: ertaga senga yordam beraman.',
      'Kelajak taxmini: ertaga quyoshli bo‘ladi.',
    ],
    whenUsedEn: [
      'Spontaneous decisions made while speaking.',
      'Promises and polite offers.',
      'Predictions about the future.',
    ],
    signalWords: ['tomorrow', 'next week', 'next year', 'soon', 'later', 'I think', 'probably'],
    structure: {
      affirmative: 'Subject + will + V1 + Object',
      negative: 'Subject + will + not (won’t) + V1 + Object',
      interrogative: 'Will + Subject + V1 + Object?',
    },
    conjugationTable: [
      { pronoun: 'I', affirmative: "I will (I'll) help", negative: "I won't help", question: 'Will I help?' },
      { pronoun: 'You / We / They', affirmative: "They will help", negative: "They won't help", question: 'Will they help?' },
      { pronoun: 'He / She / It', affirmative: 'She will help', negative: "She won't help", question: 'Will she help?' },
    ],
    spellingRulesUz: [
      'Barcha shaxslar (I, he, she, it, we, they) bilan bir xil “will + V1” ishlatiladi.',
      'Fe’lga hech qachon -s, -ed yoki -ing qo‘shilmaydi.',
      'Qisqa shakllar: will → ’ll (I’ll, she’ll), will not → won’t.',
    ],
    spellingRulesEn: [
      'Use "will + base verb" for every subject.',
      'Never add -s, -ed, or -ing to the verb after will.',
      'Common contractions: will → ’ll, will not → won’t.',
    ],
    commonMistakes: [
      {
        wrong: 'She will goes tomorrow.',
        right: 'She will go tomorrow.',
        noteUz: '“will” dan keyin fe’l doim asl (V1) shaklda turadi.',
        noteEn: 'Always use the base verb after "will".',
      },
      {
        wrong: 'I will not to be late.',
        right: 'I will not be late.',
        noteUz: '“will” dan keyin “to” ishlatilmaydi.',
        noteEn: 'Do not put "to" between "will" and the verb.',
      },
    ],
    examples: [
      {
        en: 'It will be sunny tomorrow.',
        uz: 'Ertaga havo quyoshli bo‘ladi.',
        breakdownUz: 'It + will + be (V1) + tomorrow.',
      },
      {
        en: 'I will not forget your kindness.',
        uz: 'Sening mehribonligingni unutmayman.',
        breakdownUz: 'I + will not (won’t) + forget (V1).',
      },
      {
        en: 'Will you help me with my homework?',
        uz: 'Uyga vazifamga yordam berasizmi?',
        breakdownUz: 'Will + you + help (V1)?',
      },
    ],
    exercises: [
      {
        id: 'fs_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri javobni tanlang.',
        promptEn: 'Choose the correct answer.',
        question: 'I promise I ___ late tomorrow.',
        options: ['am not', 'will not be', 'did not be', 'not will be'],
        correctAnswer: 'will not be',
        explanationUz: 'Va’da (promise) va “tomorrow” uchun Future Simple: will not be.',
        explanationEn: 'Use "will not be" (won’t be) for promises about tomorrow.',
      },
      {
        id: 'fs_2',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Correct the sentence.',
        question: 'He will comes to our party next Friday.',
        options: ['He will come to our party next Friday.', 'He will coming to our party next Friday.', 'He is will come next Friday.', 'He will to come next Friday.'],
        correctAnswer: 'He will come to our party next Friday.',
        explanationUz: '“will” dan keyin fe’lga -s qo‘shilmaydi: come.',
        explanationEn: 'After "will", use the bare infinitive "come".',
      },
      {
        id: 'fs_3',
        type: 'transformation',
        promptUz: 'So‘roq gapga aylantiring.',
        promptEn: 'Turn into a question.',
        question: 'They will visit Samarkand.',
        options: ['Will they visit Samarkand?', 'Do they will visit Samarkand?', 'Are they will visit Samarkand?', 'Will they visited Samarkand?'],
        correctAnswer: 'Will they visit Samarkand?',
        explanationUz: '“Will” so‘roq gapda egadan oldinga chiqadi.',
        explanationEn: 'Place "Will" before the subject to form a question.',
      },
    ],
  },

  // INTERMEDIATE TIER (5-8)
  {
    id: 'present_perfect',
    order: 5,
    tier: 'intermediate',
    tierLabelUz: '2-bosqich: O‘rta daraja',
    tierLabelEn: 'Tier 2: Intermediate',
    name: 'Present Perfect',
    nameUz: 'Hozirgi tugallangan zamon',
    shortDescUz: 'Natijasi hozir muhim bo‘lgan tugallangan ish.',
    shortDescEn: 'Past actions with a present result.',
    meaningUz: 'O‘tmishda sodir bo‘lgan, lekin aniq vaqti aytilmagan yoki natijasi ayni hozir ko‘rinib turgan harakatlar.',
    meaningEn: 'Connects the past to the present: life experiences or recent actions with results now.',
    simpleAnalogyUz: 'O‘tmish bilan hozirni bog‘lovchi ko‘prik: “Men kalitimni yo‘qotib qo‘ydim” — qachonligi emas, hozir eshikni ocha olmayotganingiz muhim!',
    simpleAnalogyEn: 'A bridge from the past to right now — the current result matters more than the exact date.',
    timeline: {
      startPct: 26,
      endPct: 50,
      markerPct: 50,
      style: 'span',
      labelUz: 'O‘tmishdan hozirgacha → natija hozir!',
      labelEn: 'Past action → present result',
    },
    whenUsedUz: [
      'Hayotiy tajriba: men bu shaharni ko‘rganman.',
      'Hozirgina tugagan ish: men kalitimni topdim.',
      'Natijasi hozirgi zamonga ta’sir qilgan ishlar.',
    ],
    whenUsedEn: [
      'Life experiences without a specific date.',
      'Recently finished actions with current results.',
      'Ongoing states with since/for (e.g., I have lived here for 5 years).',
    ],
    signalWords: ['already', 'yet', 'just', 'ever', 'never', 'recently', 'since', 'for'],
    structure: {
      affirmative: 'Subject + have/has + V3 + Object',
      negative: 'Subject + have/has + not + V3 + Object',
      interrogative: 'Have/Has + Subject + V3 + Object?',
    },
    conjugationTable: [
      { pronoun: 'I', affirmative: 'I have finished', negative: "I haven't finished", question: 'Have I finished?' },
      { pronoun: 'You / We / They', affirmative: 'They have finished', negative: "They haven't finished", question: 'Have they finished?' },
      { pronoun: 'He / She / It', affirmative: 'She has finished', negative: "She hasn't finished", question: 'Has she finished?' },
    ],
    spellingRulesUz: [
      'To‘g‘ri fe’llarda V3 = V2 (-ed): finish → finished, play → played.',
      'Noto‘g‘ri fe’llarning 3-ustun (V3) shakli olinadi: eat → eaten, write → written, go → gone.',
      '“already / just / ever / never” odatda have/has bilan V3 orasiga qo‘yiladi.',
      '“yet” (hali) inkor va so‘roq gaplarning eng oxirida keladi.',
    ],
    spellingRulesEn: [
      'Regular verbs use -ed for V3: finish → finished.',
      'Irregular verbs use the past participle (V3): write → written, see → seen.',
      'Place already/just/ever/never between have/has and V3.',
      'Place "yet" at the end of negatives and questions.',
    ],
    commonMistakes: [
      {
        wrong: 'I have seen him yesterday.',
        right: 'I saw him yesterday.',
        noteUz: '“yesterday / last week” kabi aniq o‘tgan vaqt bo‘lsa, Past Simple ishlatiladi.',
        noteEn: 'Do not use Present Perfect with finished past time words like "yesterday".',
      },
      {
        wrong: 'She has ate breakfast.',
        right: 'She has eaten breakfast.',
        noteUz: 'V2 (ate) emas, V3 (eaten) ishlatish shart.',
        noteEn: 'Always use the third form (V3: eaten), not V2 (ate).',
      },
    ],
    examples: [
      {
        en: 'I have already finished my homework.',
        uz: 'Men uyga vazifamni allaqachon tugatib bo‘ldim.',
        breakdownUz: 'I + have + already + finished (V3).',
      },
      {
        en: 'She has not visited London yet.',
        uz: 'U hali Londonga bormagan.',
        breakdownUz: 'She + has not + visited (V3) + yet.',
      },
      {
        en: 'Have you ever eaten Italian food?',
        uz: 'Hech italyan taomini yeb ko‘rganmisiz?',
        breakdownUz: 'Have + you + ever + eaten (V3)?',
      },
    ],
    exercises: [
      {
        id: 'pp_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct form.',
        question: 'He ___ his bike. It works great now!',
        options: ['repairs', 'has repaired', 'is repair', 'repaired now'],
        correctAnswer: 'has repaired',
        explanationUz: 'Natijasi hozir ko‘rinib turibdi (It works great now) → has repaired.',
        explanationEn: 'Present result ("It works great now") calls for Present Perfect: has repaired.',
      },
      {
        id: 'pp_2',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Fix the sentence.',
        question: 'I have went to Bukhara twice.',
        options: ['I have gone to Bukhara twice.', 'I have go to Bukhara twice.', 'I has gone to Bukhara twice.', 'I went have to Bukhara twice.'],
        correctAnswer: 'I have gone to Bukhara twice.',
        explanationUz: '“go” fe’lining V3 shakli — “gone” (went bu V2).',
        explanationEn: 'Use V3 "gone" after "have", not V2 "went".',
      },
      {
        id: 'pp_3',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri signal so‘zini tanlang.',
        promptEn: 'Pick the correct signal word.',
        question: 'Have you finished the book ___?',
        options: ['just', 'yet', 'already ago', 'yesterday'],
        correctAnswer: 'yet',
        explanationUz: 'So‘roq gap oxirida “hali” ma’nosida “yet” ishlatiladi.',
        explanationEn: '"Yet" goes at the end of questions and negative sentences.',
      },
    ],
  },
  {
    id: 'past_continuous',
    order: 6,
    tier: 'intermediate',
    tierLabelUz: '2-bosqich: O‘rta daraja',
    tierLabelEn: 'Tier 2: Intermediate',
    name: 'Past Continuous',
    nameUz: 'O‘tgan davomiy zamon',
    shortDescUz: 'O‘tmishdagi ma’lum paytda davom etayotgan ish.',
    shortDescEn: 'Actions in progress at a past moment.',
    meaningUz: 'O‘tmishda aniq bir daqiqada yoki boshqa qisqa voqea yuz berganda davom etib turgan fon harakat.',
    meaningEn: 'Describes an action happening at a specific time in the past or interrupted by another event.',
    simpleAnalogyUz: 'Kino kadriga o‘xshaydi: “Men kecha soat 8 da kino ko‘rayotgan edim.” O‘sha payt harakat to‘xtamagan, davom etayotgan edi.',
    simpleAnalogyEn: 'Like pausing a movie from yesterday — the action was right in the middle of happening.',
    timeline: {
      startPct: 16,
      endPct: 38,
      markerPct: 27,
      style: 'wave',
      labelUz: 'O‘tmishdagi paytda davom etgan',
      labelEn: 'In progress at a past time',
    },
    whenUsedUz: [
      'O‘tmishdagi aniq vaqtda: kecha soat 8 da o‘qiyotgan edim.',
      'Boshqa qisqa ish sodir bo‘lganda davom etayotgan fon harakat (while / when).',
    ],
    whenUsedEn: [
      'Actions in progress at a stated past time.',
      'Background actions interrupted by a Past Simple event.',
    ],
    signalWords: ['while', 'when', 'at 7 PM yesterday', 'all day yesterday', 'at that moment'],
    structure: {
      affirmative: 'Subject + was/were + V-ing + Object',
      negative: 'Subject + was/were + not + V-ing + Object',
      interrogative: 'Was/Were + Subject + V-ing + Object?',
    },
    conjugationTable: [
      { pronoun: 'I / He / She / It', affirmative: 'She was sleeping', negative: "She wasn't sleeping", question: 'Was she sleeping?' },
      { pronoun: 'You / We / They', affirmative: 'We were sleeping', negative: "We weren't sleeping", question: 'Were we sleeping?' },
    ],
    spellingRulesUz: [
      'I, he, she, it bilan “was” ishlatiladi.',
      'You, we, they bilan “were” ishlatiladi.',
      'V-ing qoidasi Present Continuous bilan bir xil: write → writing, run → running.',
    ],
    spellingRulesEn: [
      'Use "was" with I, he, she, it.',
      'Use "were" with you, we, they.',
      'Follow the same -ing spelling rules as Present Continuous.',
    ],
    commonMistakes: [
      {
        wrong: 'They was playing football.',
        right: 'They were playing football.',
        noteUz: 'Ko‘plik (they / we / you) bilan “was” emas, “were” ishlatiladi.',
        noteEn: 'Use "were" with plural subjects like "they".',
      },
      {
        wrong: 'While I walked, it was raining.',
        right: 'While I was walking, it was raining.',
        noteUz: '“While” odatda davomiy zamon (was/were + V-ing) bilan keladi.',
        noteEn: 'Use Past Continuous after "while" for ongoing background actions.',
      },
    ],
    examples: [
      {
        en: 'I was reading when the doorbell rang.',
        uz: 'Eshik qo‘ng‘irog‘i chalinganda men kitob o‘qiyotgan edim.',
        breakdownUz: 'I + was + reading (davomiy) + when + rang (qisqa ish).',
      },
      {
        en: 'They were not sleeping at midnight.',
        uz: 'Ular yarim tunda uxlamayotgan edilar.',
        breakdownUz: 'They + were not + sleeping.',
      },
      {
        en: 'Were you running in the park?',
        uz: 'Bog‘da yugurayotgan edingizmi?',
        breakdownUz: 'Were + you + running?',
      },
    ],
    exercises: [
      {
        id: 'pastc_1',
        type: 'multiple_choice',
        promptUz: 'Bo‘sh joyni to‘ldiring.',
        promptEn: 'Fill in the blank.',
        question: 'While we ___ dinner, my friend called.',
        options: ['have', 'were having', 'had', 'are having'],
        correctAnswer: 'were having',
        explanationUz: '“While” bilan davom etayotgan o‘tgan harakat ishlatiladi: were having.',
        explanationEn: 'Use Past Continuous ("were having") after "while" for the longer action.',
      },
      {
        id: 'pastc_2',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Correct the error.',
        question: 'She were cooking when I arrived.',
        options: ['She was cooking when I arrived.', 'She is cooking when I arrived.', 'She did cooking when I arrived.', 'She were cook when I arrived.'],
        correctAnswer: 'She was cooking when I arrived.',
        explanationUz: '“She” birlik bo‘lgani uchun “was” ishlatiladi.',
        explanationEn: 'Use "was" with singular subject "she".',
      },
      {
        id: 'pastc_3',
        type: 'transformation',
        promptUz: 'So‘roq gapga aylantiring.',
        promptEn: 'Transform into a question.',
        question: 'You were studying at 9 PM.',
        options: ['Were you studying at 9 PM?', 'Did you studying at 9 PM?', 'Was you studying at 9 PM?', 'Are you studying at 9 PM?'],
        correctAnswer: 'Were you studying at 9 PM?',
        explanationUz: '“Were” egadan oldinga chiqadi.',
        explanationEn: 'Move "were" before "you" to form the question.',
      },
    ],
  },
  {
    id: 'future_continuous',
    order: 7,
    tier: 'intermediate',
    tierLabelUz: '2-bosqich: O‘rta daraja',
    tierLabelEn: 'Tier 2: Intermediate',
    name: 'Future Continuous',
    nameUz: 'Kelasi davomiy zamon',
    shortDescUz: 'Kelajakdagi ma’lum paytda davom etayotgan harakat.',
    shortDescEn: 'Actions in progress at a future time.',
    meaningUz: 'Kelajakda aniq bir soat yoki paytda davom etib turgan bo‘ladigan harakatni bildiradi.',
    meaningEn: 'Used for actions that will be happening at a specific time in the future.',
    simpleAnalogyUz: 'Ertaga shu paytda sizni ko‘rsak, nima qilayotgan bo‘lasiz? “Ertaga soat 10 da samolyotda uchayotgan bo‘laman.”',
    simpleAnalogyEn: 'Imagine checking in on yourself tomorrow at a specific hour — what will be in progress?',
    timeline: {
      startPct: 64,
      endPct: 86,
      markerPct: 75,
      style: 'wave',
      labelUz: 'Kelajakdagi paytda davom etadi',
      labelEn: 'In progress at a future moment',
    },
    whenUsedUz: [
      'Ertaga aniq bir soatda davom etadigan ish: soat 5 da ishlayotgan bo‘laman.',
      'Kelajakda tabiiy ravishda davom etadigan rejalar.',
    ],
    whenUsedEn: [
      'Actions in progress at a particular moment in the future.',
      'Polite questions about someone’s plans.',
    ],
    signalWords: ['at this time tomorrow', 'at 6 PM tomorrow', 'this time next week', 'all afternoon'],
    structure: {
      affirmative: 'Subject + will + be + V-ing + Object',
      negative: 'Subject + will + not + be + V-ing + Object',
      interrogative: 'Will + Subject + be + V-ing + Object?',
    },
    conjugationTable: [
      { pronoun: 'I', affirmative: 'I will be working', negative: "I won't be working", question: 'Will I be working?' },
      { pronoun: 'You / We / They', affirmative: 'They will be working', negative: "They won't be working", question: 'Will they be working?' },
      { pronoun: 'He / She / It', affirmative: 'She will be working', negative: "She won't be working", question: 'Will she be working?' },
    ],
    spellingRulesUz: [
      'Hamma shaxslar bilan o‘zgarmas “will be + V-ing” ishlatiladi.',
      '“be” so‘zini tushirib qoldirmang (will working ❌ → will be working ✅).',
    ],
    spellingRulesEn: [
      'Use "will be + V-ing" for all subjects.',
      'Never omit "be" between "will" and the -ing verb.',
    ],
    commonMistakes: [
      {
        wrong: 'Tomorrow I will flying to Paris.',
        right: 'Tomorrow I will be flying to Paris.',
        noteUz: '“be” yordamchi so‘zi shart.',
        noteEn: 'Include "be" before the -ing form.',
      },
      {
        wrong: 'She will be work at 8 PM.',
        right: 'She will be working at 8 PM.',
        noteUz: '“will be” dan keyin fe’lga -ing qo‘shiladi.',
        noteEn: 'Add -ing after "will be".',
      },
    ],
    examples: [
      {
        en: 'At this time tomorrow, I will be flying to Samarkand.',
        uz: 'Ertaga ayni shu paytda men Samarqandga uchayotgan bo‘laman.',
        breakdownUz: 'I + will be + flying (V-ing).',
      },
      {
        en: 'She will not be working tomorrow evening.',
        uz: 'U ertaga oqshom ishlamayotgan bo‘ladi.',
        breakdownUz: 'She + will not be + working.',
      },
      {
        en: 'Will they be studying at 8 PM?',
        uz: 'Ular soat 8 da dars qilayotgan bo‘lishadimi?',
        breakdownUz: 'Will + they + be + studying?',
      },
    ],
    exercises: [
      {
        id: 'fc_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct form.',
        question: 'This time next week, we ___ by the sea.',
        options: ['will walk', 'will be walking', 'are walking', 'walked'],
        correctAnswer: 'will be walking',
        explanationUz: '“This time next week” kelajakdagi davomiy paytni bildiradi → will be walking.',
        explanationEn: 'Use "will be walking" for an action in progress at a future time.',
      },
      {
        id: 'fc_2',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Fix the error.',
        question: 'Don’t call at 10 PM; I will sleeping.',
        options: ['I will be sleeping.', 'I will sleeped.', 'I am will sleeping.', 'I will be sleep.'],
        correctAnswer: 'I will be sleeping.',
        explanationUz: '“will” dan keyin “be” tushib qolmasligi kerak.',
        explanationEn: 'Future Continuous requires "will + be + V-ing".',
      },
      {
        id: 'fc_3',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri inkor shaklini tanlang.',
        promptEn: 'Choose the correct negative form.',
        question: 'He ___ tomorrow afternoon because he is on holiday.',
        options: ["won't be working", "won't working", "not will be work", "isn't will work"],
        correctAnswer: "won't be working",
        explanationUz: 'Inkor shakl: won’t be + V-ing.',
        explanationEn: 'Negative Future Continuous is "won’t be + V-ing".',
      },
    ],
  },
  {
    id: 'present_perfect_continuous',
    order: 8,
    tier: 'intermediate',
    tierLabelUz: '2-bosqich: O‘rta daraja',
    tierLabelEn: 'Tier 2: Intermediate',
    name: 'Present Perfect Continuous',
    nameUz: 'Hozirgi tugallangan davomiy zamon',
    shortDescUz: 'O‘tmishdan boshlanib, hozir ham davom etayotgan ish.',
    shortDescEn: 'Actions started in the past and still continuing.',
    meaningUz: 'O‘tmishda boshlanib, ma’lum muddatdan beri hozirgacha davom etayotgan harakatning DAVOMIYLIGINI ko‘rsatadi.',
    meaningEn: 'Emphasizes the duration of an activity that began in the past and continues now.',
    simpleAnalogyUz: 'Soatga qarab aytamiz: “Men ikki soatdan beri o‘qiyapman!” Ya’ni boshlanish o‘tmishda, jarayon hali ham davom etmoqda.',
    simpleAnalogyEn: 'Focuses on "how long" — started earlier, still going on right now.',
    timeline: {
      startPct: 20,
      endPct: 50,
      markerPct: 50,
      style: 'wave',
      labelUz: 'O‘tmishdan beri hozirgacha davom etmoqda',
      labelEn: 'Started in past, still going now',
    },
    whenUsedUz: [
      'Davomiylikni ta’kidlash uchun: men ikki soatdan beri o‘qiyapman.',
      'Yangi tugagan, lekin belgisi ko‘rinib turgan ish: qo‘llaring kir, bog‘da ishladingmi?',
    ],
    whenUsedEn: [
      'Duration from the past up to now (with for/since).',
      'Recent continuous activities with visible evidence now.',
    ],
    signalWords: ['for', 'since', 'all morning', 'all day', 'how long', 'lately'],
    structure: {
      affirmative: 'Subject + have/has + been + V-ing + Object',
      negative: 'Subject + have/has + not + been + V-ing + Object',
      interrogative: 'Have/Has + Subject + been + V-ing + Object?',
    },
    conjugationTable: [
      { pronoun: 'I', affirmative: 'I have been waiting', negative: "I haven't been waiting", question: 'Have I been waiting?' },
      { pronoun: 'You / We / They', affirmative: 'They have been waiting', negative: "They haven't been waiting", question: 'Have they been waiting?' },
      { pronoun: 'He / She / It', affirmative: 'She has been waiting', negative: "She hasn't been waiting", question: 'Has she been waiting?' },
    ],
    spellingRulesUz: [
      '“for” = muddat uzunligi uchun: for 2 hours, for 3 years.',
      '“since” = boshlanish nuqtasi uchun: since morning, since 2021.',
      '“been” so‘zi barcha shaxslar uchun bir xil qoladi.',
    ],
    spellingRulesEn: [
      'Use "for" with a length of time (for 2 hours).',
      'Use "since" with a starting point (since 2021).',
      '"been" stays the same for every subject.',
    ],
    commonMistakes: [
      {
        wrong: 'I am learning English for 2 years.',
        right: 'I have been learning English for 2 years.',
        noteUz: '“for 2 years / since morning” bo‘lsa, “am” emas, “have been” ishlatiladi.',
        noteEn: 'Use Present Perfect Continuous with "for/since" durations up to now.',
      },
      {
        wrong: 'She has been wait since 9 AM.',
        right: 'She has been waiting since 9 AM.',
        noteUz: '“been” dan keyin fe’lga -ing qo‘shish shart.',
        noteEn: 'Add -ing after "have/has been".',
      },
    ],
    examples: [
      {
        en: 'She has been learning English for two years.',
        uz: 'U ikki yildan beri ingliz tilini o‘rganmoqda.',
        breakdownUz: 'She + has been + learning + for two years.',
      },
      {
        en: 'I have not been sleeping well lately.',
        uz: 'Oxirgi paytlarda yaxshi uxlay olmayapman.',
        breakdownUz: 'I + have not been + sleeping.',
      },
      {
        en: 'How long have you been waiting here?',
        uz: 'Bu yerda qanchadan beri kutyapsiz?',
        breakdownUz: 'Have + you + been + waiting?',
      },
    ],
    exercises: [
      {
        id: 'ppc_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct form.',
        question: 'It ___ since morning.',
        options: ['rains', 'has been raining', 'rained', 'will rain'],
        correctAnswer: 'has been raining',
        explanationUz: '“Since morning” (ertalabdan beri) davomiylikni bildiradi → has been raining.',
        explanationEn: '"Since morning" highlights ongoing duration up to now: has been raining.',
      },
      {
        id: 'ppc_2',
        type: 'multiple_choice',
        promptUz: 'for yoki since ni tanlang.',
        promptEn: 'Choose for or since.',
        question: 'They have been playing chess ___ three hours.',
        options: ['since', 'for', 'ago', 'last'],
        correctAnswer: 'for',
        explanationUz: '“three hours” muddat uzunligi bo‘lgani uchun “for” ishlatiladi.',
        explanationEn: 'Use "for" with a duration ("three hours").',
      },
      {
        id: 'ppc_3',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Fix the sentence.',
        question: 'He have been working here since 2020.',
        options: ['He has been working here since 2020.', 'He is working here since 2020.', 'He has working here since 2020.', 'He been working here since 2020.'],
        correctAnswer: 'He has been working here since 2020.',
        explanationUz: '“He” bilan “have” emas, “has” ishlatiladi.',
        explanationEn: 'Use "has" with third-person singular "he".',
      },
    ],
  },

  // MASTERY TIER (9-12)
  {
    id: 'past_perfect',
    order: 9,
    tier: 'mastery',
    tierLabelUz: '3-bosqich: Yuqori daraja',
    tierLabelEn: 'Tier 3: Mastery',
    name: 'Past Perfect',
    nameUz: 'O‘tgan tugallangan zamon',
    shortDescUz: 'O‘tmishdagi boshqa voqeadan OLDIN tugagan ish.',
    shortDescEn: 'An action finished before another past event.',
    meaningUz: 'O‘tmishda ikkita voqea bo‘lsa, ulardan birinchi bo‘lib tugaganini ko‘rsatish uchun ishlatiladi (“o‘tmishdan ham oldingi o‘tmish”).',
    meaningEn: 'Shows which of two past actions happened earlier.',
    simpleAnalogyUz: 'Ikki voqeani solishtiring: avval poyezd ketdi (had left), keyin men keldim (arrived). Oldinroq tugagani — Past Perfect!',
    simpleAnalogyEn: 'The "earlier past" — when two things happened in the past, the first one gets "had + V3".',
    timeline: {
      startPct: 16,
      endPct: 36,
      markerPct: 16,
      style: 'before_point',
      labelUz: '1-ish (had + V3) → 2-ish (V2)',
      labelEn: 'Earlier past before another past event',
    },
    whenUsedUz: [
      'Men yetib kelgunimcha poyezd ketib bo‘lgan edi.',
      'Hikoyada vaqt tartibini aniq ko‘rsatish uchun.',
    ],
    whenUsedEn: [
      'An event completed before a second event in the past.',
      'Clarifying sequence in stories and reported speech.',
    ],
    signalWords: ['before', 'after', 'already', 'by the time', 'when', 'just'],
    structure: {
      affirmative: 'Subject + had + V3 + Object',
      negative: 'Subject + had + not + V3 + Object',
      interrogative: 'Had + Subject + V3 + Object?',
    },
    conjugationTable: [
      { pronoun: 'I / You / We / They', affirmative: 'We had left', negative: "We hadn't left", question: 'Had we left?' },
      { pronoun: 'He / She / It', affirmative: 'She had left', negative: "She hadn't left", question: 'Had she left?' },
    ],
    spellingRulesUz: [
      'Barcha shaxslar bilan o‘zgarmas “had + V3” ishlatiladi.',
      'Qisqa shakl: I had → I’d, had not → hadn’t.',
      'Noto‘g‘ri fe’llardan doim V3 olinadi: left, written, eaten, seen.',
    ],
    spellingRulesEn: [
      'Use "had + V3" for every subject.',
      'Contractions: had → ’d, had not → hadn’t.',
      'Always use the past participle (V3).',
    ],
    commonMistakes: [
      {
        wrong: 'When I arrived, he already left.',
        right: 'When I arrived, he had already left.',
        noteUz: 'Oldinroq sodir bo‘lgan ish uchun “had + V3” ishlatish aniqroq.',
        noteEn: 'Use "had + V3" for the action that finished first.',
      },
      {
        wrong: 'She had ate before I came.',
        right: 'She had eaten before I came.',
        noteUz: '“had” dan keyin V2 (ate) emas, V3 (eaten) keladi.',
        noteEn: 'Use V3 "eaten" after "had".',
      },
    ],
    examples: [
      {
        en: 'When I arrived, the bus had already left.',
        uz: 'Men yetib kelganimda, avtobus allaqachon ketib bo‘lgan edi.',
        breakdownUz: 'Avtobusning ketishi (had left) kelishdan oldin sodir bo‘lgan.',
      },
      {
        en: 'She had not read the letter before the meeting.',
        uz: 'U uchrashuvdan oldin xatni o‘qimagan edi.',
        breakdownUz: 'She + had not + read (V3).',
      },
      {
        en: 'Had they finished dinner when you called?',
        uz: 'Sen qo‘ng‘iroq qilganingda ular ovqatlanib bo‘lishganmidi?',
        breakdownUz: 'Had + they + finished (V3)?',
      },
    ],
    exercises: [
      {
        id: 'pperf_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct form.',
        question: 'By the time we got to the airport, the plane ___.',
        options: ['leaves', 'had left', 'has left', 'is leaving'],
        correctAnswer: 'had left',
        explanationUz: '“By the time” + o‘tgan zamon bilan birinchi tugagan harakat → had left.',
        explanationEn: 'The plane left earlier than our arrival, so use Past Perfect: had left.',
      },
      {
        id: 'pperf_2',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Fix the sentence.',
        question: 'They had wrote the report before noon.',
        options: ['They had written the report before noon.', 'They had write the report before noon.', 'They have wrote the report before noon.', 'They had writing the report before noon.'],
        correctAnswer: 'They had written the report before noon.',
        explanationUz: '“write” fe’lining V3 shakli — “written”.',
        explanationEn: 'After "had", use V3: "written".',
      },
      {
        id: 'pperf_3',
        type: 'multiple_choice',
        promptUz: 'Bo‘sh joyni to‘ldiring.',
        promptEn: 'Fill in the blank.',
        question: 'She was happy because she ___ the exam.',
        options: ['had passed', 'has pass', 'passing', 'passes'],
        correctAnswer: 'had passed',
        explanationUz: 'Imtihondan o‘tishi xursand bo‘lishidan oldin sodir bo‘lgan → had passed.',
        explanationEn: 'Passing the exam happened before she felt happy: had passed.',
      },
    ],
  },
  {
    id: 'future_perfect',
    order: 10,
    tier: 'mastery',
    tierLabelUz: '3-bosqich: Yuqori daraja',
    tierLabelEn: 'Tier 3: Mastery',
    name: 'Future Perfect',
    nameUz: 'Kelasi tugallangan zamon',
    shortDescUz: 'Kelajakdagi ma’lum vaqtgacha tugab bo‘ladigan ish.',
    shortDescEn: 'Actions completed before a future deadline.',
    meaningUz: 'Kelajakda belgilangan vaqt yoki muddatgacha to‘liq tugab bo‘ladigan harakatni bildiradi.',
    meaningEn: 'Indicates that an action will be completed before a specific point in the future.',
    simpleAnalogyUz: 'Deadline (muddat) zamoni: “Soat 6 gacha hamma vazifani tugatib bo‘laman!” Ya’ni kelajakda orqaga qarab natijani aytasiz.',
    simpleAnalogyEn: 'The deadline tense — looking back from a future point at a finished job.',
    timeline: {
      startPct: 58,
      endPct: 80,
      markerPct: 80,
      style: 'span',
      labelUz: 'Kelajakdagi muddatgacha tugab bo‘ladi',
      labelEn: 'Completed before a future deadline',
    },
    whenUsedUz: [
      'Soat 6 gacha barcha mashqlarni tugatib bo‘laman.',
      'Kelasi yilgacha bu loyiha yakunlangan bo‘ladi.',
    ],
    whenUsedEn: [
      'Deadlines and achievements expected by a future date or time.',
    ],
    signalWords: ['by tomorrow', 'by next year', 'by 6 PM', 'before', 'by the end of the week'],
    structure: {
      affirmative: 'Subject + will + have + V3 + Object',
      negative: 'Subject + will + not + have + V3 + Object',
      interrogative: 'Will + Subject + have + V3 + Object?',
    },
    conjugationTable: [
      { pronoun: 'I / You / We / They', affirmative: 'I will have finished', negative: "I won't have finished", question: 'Will I have finished?' },
      { pronoun: 'He / She / It', affirmative: 'She will have finished', negative: "She won't have finished", question: 'Will she have finished?' },
    ],
    spellingRulesUz: [
      'Hamma shaxslar bilan “will have + V3” (hatto he/she/it da ham “has” emas, “have”!) ishlatiladi.',
      '“by” so‘zi bu zamonning eng asosiy belgisidir (by tomorrow = ertagacha).',
    ],
    spellingRulesEn: [
      'Always use "will have + V3" — never "will has".',
      'Look for "by + future time" deadline phrases.',
    ],
    commonMistakes: [
      {
        wrong: 'By 5 PM she will has finished.',
        right: 'By 5 PM she will have finished.',
        noteUz: '“will” dan keyin har doim “have” keladi, “has” emas!',
        noteEn: 'Always use "have" (not "has") after "will".',
      },
      {
        wrong: 'I will have finish by noon.',
        right: 'I will have finished by noon.',
        noteUz: '“will have” dan keyin V3 (finished) qo‘yiladi.',
        noteEn: 'Use the past participle (V3) after "will have".',
      },
    ],
    examples: [
      {
        en: 'By next month, I will have learned 300 words.',
        uz: 'Kelasi oygacha men 300 ta so‘zni o‘rganib bo‘laman.',
        breakdownUz: 'I + will have + learned (V3).',
      },
      {
        en: 'They will not have built the house by winter.',
        uz: 'Ular qishgacha uyni qurib bo‘lishmaydi.',
        breakdownUz: 'They + will not have + built (V3).',
      },
      {
        en: 'Will you have finished the test by noon?',
        uz: 'Tushgacha testni tugatib bo‘lasizmi?',
        breakdownUz: 'Will + you + have + finished (V3)?',
      },
    ],
    exercises: [
      {
        id: 'fp_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct form.',
        question: 'By tomorrow morning, she ___ the story.',
        options: ['will write', 'will have written', 'wrote', 'has written'],
        correctAnswer: 'will have written',
        explanationUz: '“By tomorrow morning” muddatgacha tugashni bildiradi → will have written.',
        explanationEn: '"By tomorrow morning" signals completion before a future time.',
      },
      {
        id: 'fp_2',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Fix the sentence.',
        question: 'He will has read the book by Friday.',
        options: ['He will have read the book by Friday.', 'He will had read the book by Friday.', 'He will have reads the book by Friday.', 'He has will read by Friday.'],
        correctAnswer: 'He will have read the book by Friday.',
        explanationUz: '“will” dan keyin doim “have” ishlatiladi.',
        explanationEn: 'Always say "will have", even with he/she/it.',
      },
      {
        id: 'fp_3',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct answer.',
        question: 'By 2030, they ___ a new school.',
        options: ['will have built', 'built', 'are building', 'will builded'],
        correctAnswer: 'will have built',
        explanationUz: 'Kelajakdagi muddatgacha (by 2030) yakunlanish → will have built.',
        explanationEn: 'Use Future Perfect ("will have built") for completion by 2030.',
      },
    ],
  },
  {
    id: 'past_perfect_continuous',
    order: 11,
    tier: 'mastery',
    tierLabelUz: '3-bosqich: Yuqori daraja',
    tierLabelEn: 'Tier 3: Mastery',
    name: 'Past Perfect Continuous',
    nameUz: 'O‘tgan tugallangan davomiy zamon',
    shortDescUz: 'O‘tmishdagi voqeadan oldin qanchadir davom etgan ish.',
    shortDescEn: 'Duration of an action before another past event.',
    meaningUz: 'O‘tmishdagi biror voqea sodir bo‘lishidan oldin qanchadir vaqt davom etib kelgan harakatni ko‘rsatadi.',
    meaningEn: 'Emphasizes how long an action had been happening before another past event.',
    simpleAnalogyUz: 'Avtobus kelganida siz allaqachon 1 soatdan beri kutayotgan edingiz — o‘tgan nuqtagacha bo‘lgan davomiylik!',
    simpleAnalogyEn: 'How long something had already been going on when another past event happened.',
    timeline: {
      startPct: 10,
      endPct: 32,
      markerPct: 32,
      style: 'wave',
      labelUz: 'O‘tgan voqeadan oldin davom etgan vaqt',
      labelEn: 'Duration leading up to a past event',
    },
    whenUsedUz: [
      'Men yetib kelganimda u bir soatdan beri kutayotgan edi.',
      'O‘tmishdagi natijaning sababini tushuntirish: u charchagan edi, chunki uzoq yugurgandi.',
    ],
    whenUsedEn: [
      'Ongoing duration leading up to a past moment.',
      'Explaining the visible cause of a past state.',
    ],
    signalWords: ['for', 'since', 'before', 'how long', 'all morning'],
    structure: {
      affirmative: 'Subject + had + been + V-ing + Object',
      negative: 'Subject + had + not + been + V-ing + Object',
      interrogative: 'Had + Subject + been + V-ing + Object?',
    },
    conjugationTable: [
      { pronoun: 'I / You / We / They', affirmative: 'We had been waiting', negative: "We hadn't been waiting", question: 'Had we been waiting?' },
      { pronoun: 'He / She / It', affirmative: 'He had been waiting', negative: "He hadn't been waiting", question: 'Had he been waiting?' },
    ],
    spellingRulesUz: [
      'Barcha shaxslar uchun formula bitta: had been + V-ing.',
      'Vaqt davomiyligini ko‘rsatish uchun odatda “for” yoki “since” bilan keladi.',
    ],
    spellingRulesEn: [
      'Same form for all subjects: had been + V-ing.',
      'Usually paired with "for" or "since" plus a past event.',
    ],
    commonMistakes: [
      {
        wrong: 'She was tired because she had ran for an hour.',
        right: 'She was tired because she had been running for an hour.',
        noteUz: 'Davomiylikni (“for an hour”) ta’kidlash uchun had been + V-ing ishlatiladi.',
        noteEn: 'Use "had been + V-ing" to highlight duration before a past state.',
      },
      {
        wrong: 'He had been wait before the bus came.',
        right: 'He had been waiting before the bus came.',
        noteUz: '“been” dan keyin V-ing qo‘shish shart.',
        noteEn: 'Always add -ing after "had been".',
      },
    ],
    examples: [
      {
        en: 'He was tired because he had been running for an hour.',
        uz: 'U charchagan edi, chunki bir soatdan beri yugurayotgan edi.',
        breakdownUz: 'He + had been + running + for an hour.',
      },
      {
        en: 'We had not been waiting long before the bus came.',
        uz: 'Avtobus kelishidan oldin biz uzoq kutmagan edik.',
        breakdownUz: 'We + had not been + waiting.',
      },
      {
        en: 'Had it been snowing all night?',
        uz: 'Tun bo‘yi qor yog‘ayotgan edimi?',
        breakdownUz: 'Had + it + been + snowing?',
      },
    ],
    exercises: [
      {
        id: 'pastpc_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct form.',
        question: 'They ___ for two hours when the storm started.',
        options: ['were walk', 'had been walking', 'have walked', 'walk'],
        correctAnswer: 'had been walking',
        explanationUz: 'O‘tgan voqeadan (started) oldin davom etgan vaqt → had been walking.',
        explanationEn: 'Use "had been walking" to show duration prior to "started".',
      },
      {
        id: 'pastpc_2',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Fix the sentence.',
        question: 'I had working all day when she called.',
        options: ['I had been working all day when she called.', 'I have working all day when she called.', 'I had worked being when she called.', 'I was been working all day when she called.'],
        correctAnswer: 'I had been working all day when she called.',
        explanationUz: '“had” dan keyin “been” tushib qolmasligi kerak.',
        explanationEn: 'Always include "been" between "had" and the -ing verb.',
      },
      {
        id: 'pastpc_3',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct option.',
        question: 'The ground was wet because it ___.',
        options: ['had been raining', 'will rain', 'is raining', 'rains'],
        correctAnswer: 'had been raining',
        explanationUz: 'Yer ho‘l edi (was wet) — undan oldin davom etgan sabab: had been raining.',
        explanationEn: 'Past cause with continuous action: had been raining.',
      },
    ],
  },
  {
    id: 'future_perfect_continuous',
    order: 12,
    tier: 'mastery',
    tierLabelUz: '3-bosqich: Yuqori daraja',
    tierLabelEn: 'Tier 3: Mastery',
    name: 'Future Perfect Continuous',
    nameUz: 'Kelasi tugallangan davomiy zamon',
    shortDescUz: 'Kelajakdagi nuqtagacha qancha vaqt davom etishini bildiradi.',
    shortDescEn: 'How long an action will have continued by a future time.',
    meaningUz: 'Kelajakdagi ma’lum vaqtga kelib biror harakatning qancha muddat davom etgan bo‘lishini ta’kidlaydi.',
    meaningEn: 'Highlights the duration of an ongoing action measured at a future moment.',
    simpleAnalogyUz: 'Kelajakdagi yubileyni tasavvur qiling: “Kelasi yili bu maktabda o‘qiyotganimga roppa-rosa 5 yil bo‘ladi!”',
    simpleAnalogyEn: 'Like counting an anniversary in the future — how long by that upcoming date.',
    timeline: {
      startPct: 45,
      endPct: 84,
      markerPct: 84,
      style: 'wave',
      labelUz: 'Kelajakdagi nuqtagacha qancha vaqt davom etadi',
      labelEn: 'Duration measured at a future milestone',
    },
    whenUsedUz: [
      'Kelasi yili bu yerda ishlaganimizga besh yil bo‘ladi.',
      'Soat 5 ga kelib 4 soatdan beri dars qilayotgan bo‘laman.',
    ],
    whenUsedEn: [
      'Measuring ongoing length of time at a future milestone.',
    ],
    signalWords: ['by next year ... for', 'by 5 PM ... for', 'by June ... for'],
    structure: {
      affirmative: 'Subject + will + have + been + V-ing + Object',
      negative: 'Subject + will + not + have + been + V-ing + Object',
      interrogative: 'Will + Subject + have + been + V-ing + Object?',
    },
    conjugationTable: [
      { pronoun: 'I / You / We / They', affirmative: 'I will have been studying', negative: "I won't have been studying", question: 'Will I have been studying?' },
      { pronoun: 'He / She / It', affirmative: 'She will have been studying', negative: "She won't have been studying", question: 'Will she have been studying?' },
    ],
    spellingRulesUz: [
      'Formula barcha shaxslar uchun bir xil: will have been + V-ing.',
      'Odatda gapda IKKITA signal bo‘ladi: “by ...” (nuqta) + “for ...” (muddat).',
    ],
    spellingRulesEn: [
      'Same formula for all subjects: will have been + V-ing.',
      'Look for the pair: "by + milestone" and "for + duration".',
    ],
    commonMistakes: [
      {
        wrong: 'By 5 PM I will have be working for 6 hours.',
        right: 'By 5 PM I will have been working for 6 hours.',
        noteUz: '“have” dan keyin “be” emas, “been” ishlatiladi.',
        noteEn: 'Use "been" (not "be") after "will have".',
      },
      {
        wrong: 'She will has been living here for 3 years.',
        right: 'She will have been living here for 3 years.',
        noteUz: '“will” dan keyin hech qachon “has” kelmaydi.',
        noteEn: 'Always use "have" after "will".',
      },
    ],
    examples: [
      {
        en: 'By June, I will have been studying English for three years.',
        uz: 'Iyun oyiga kelib men ingliz tilini uch yildan beri o‘rganayotgan bo‘laman.',
        breakdownUz: 'I + will have been + studying + for three years.',
      },
      {
        en: 'He will not have been working here long by May.',
        uz: 'May oyiga kelib u bu yerda hali uzoq ishlamagan bo‘ladi.',
        breakdownUz: 'He + will not have been + working.',
      },
      {
        en: 'Will she have been living there for ten years?',
        uz: 'U o‘sha yerda o‘n yildan beri yashayotgan bo‘ladimi?',
        breakdownUz: 'Will + she + have been + living?',
      },
    ],
    exercises: [
      {
        id: 'fpc_1',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri shaklni tanlang.',
        promptEn: 'Choose the correct form.',
        question: 'By 5 PM, I ___ for four hours.',
        options: ['will study', 'will have been studying', 'studied', 'am studying'],
        correctAnswer: 'will have been studying',
        explanationUz: '“By 5 PM” + “for four hours” davomiylikni bildiradi → will have been studying.',
        explanationEn: 'Combining a future milestone with duration ("for four hours") uses Future Perfect Continuous.',
      },
      {
        id: 'fpc_2',
        type: 'error_correction',
        promptUz: 'Xatoni tuzating.',
        promptEn: 'Fix the sentence.',
        question: 'By next year, she will has been teaching for 10 years.',
        options: ['she will have been teaching for 10 years.', 'she will have be teaching for 10 years.', 'she has been will teaching for 10 years.', 'she will been teaching for 10 years.'],
        correctAnswer: 'she will have been teaching for 10 years.',
        explanationUz: '“will” dan keyin doim “have” ishlatiladi.',
        explanationEn: 'Always say "will have been + V-ing".',
      },
      {
        id: 'fpc_3',
        type: 'multiple_choice',
        promptUz: 'To‘g‘ri javobni tanlang.',
        promptEn: 'Choose the correct answer.',
        question: 'By midnight, they ___ for eight hours straight.',
        options: ['will have been driving', 'are driving', 'have driven', 'drove'],
        correctAnswer: 'will have been driving',
        explanationUz: '“By midnight” + “for eight hours” kelasi tugallangan davomiy zamonni bildiradi.',
        explanationEn: 'Use Future Perfect Continuous for duration measured at a future moment.',
      },
    ],
  },
];

export const ALL_MIXED_GRAMMAR_EXERCISES: Array<
  GrammarExercise & { tenseId: GrammarTenseId; tenseName: string }
> = GRAMMAR_TENSES.flatMap((tense) =>
  tense.exercises.map((ex) => ({
    ...ex,
    tenseId: tense.id,
    tenseName: tense.name,
  }))
);
