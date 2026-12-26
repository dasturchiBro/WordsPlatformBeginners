export interface AchievementDef {
  id: string;
  titleUz: string;
  titleEn: string;
  descUz: string;
  descEn: string;
  xpBonus: number;
  icon: 'sparkles' | 'book' | 'target' | 'flame' | 'keyboard' | 'compass' | 'crown';
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_10',
    titleUz: 'Ilk 10 so‘z',
    titleEn: 'First 10 Words',
    descUz: '10 ta turli so‘zni mashq qiling.',
    descEn: 'Practice 10 unique vocabulary words.',
    xpBonus: 50,
    icon: 'book',
  },
  {
    id: 'explorer_50',
    titleUz: 'Lug‘at kashfiyotchisi',
    titleEn: 'Vocabulary Explorer',
    descUz: '50 ta so‘zni o‘rganish jarayoniga qo‘shing.',
    descEn: 'Review 50 unique words.',
    xpBonus: 120,
    icon: 'compass',
  },
  {
    id: 'perfect_match',
    titleUz: 'Mukammal juftlik',
    titleEn: 'Perfect Match',
    descUz: 'Word Match o‘yinini xatosiz tugating.',
    descEn: 'Complete Word Match with 100% accuracy.',
    xpBonus: 60,
    icon: 'target',
  },
  {
    id: 'streak_7',
    titleUz: '7 kunlik seriya',
    titleEn: 'Seven-Day Streak',
    descUz: 'Ketma-ket 7 kun mashq qiling.',
    descEn: 'Practice 7 days in a row.',
    xpBonus: 150,
    icon: 'flame',
  },
  {
    id: 'spelling_champ',
    titleUz: 'Imlo chempioni',
    titleEn: 'Spelling Champion',
    descUz: 'Active Recall o‘yinida 80%+ natija oling.',
    descEn: 'Score 80%+ in Active Recall.',
    xpBonus: 75,
    icon: 'keyboard',
  },
  {
    id: 'grammar_master',
    titleUz: 'Grammatika ustasi',
    titleEn: 'Grammar Master',
    descUz: 'Kamida 4 ta zamon darsini yakunlang.',
    descEn: 'Complete at least 4 grammar tense lessons.',
    xpBonus: 120,
    icon: 'sparkles',
  },
  {
    id: 'quest_champ',
    titleUz: 'Word Quest g‘olibi',
    titleEn: 'Word Quest Champion',
    descUz: 'Word Quest sarguzashtining barcha bosqichlarini oching.',
    descEn: 'Unlock every stage in Word Quest.',
    xpBonus: 140,
    icon: 'crown',
  },
];
