export type TourChapterId = 'sightline' | 'nakshatras' | 'tithi' | 'chase' | 'adhika';

export interface TourChapter {
  id: TourChapterId;
  number: number;
  durationSec: number;
  icon: string;
  badgeHi: string;
  badgeEn: string;
  titleHi: string;
  titleEn: string;
  kidStoryHi: string;
  kidStoryEn: string;
  mathTagHi: string;
  mathTagEn: string;
}

export const TOUR_CHAPTERS: TourChapter[] = [
  {
    id: 'sightline',
    number: 1,
    durationSec: 11,
    icon: '🛰️',
    badgeHi: 'अध्याय 1 • दृष्टि रेखा',
    badgeEn: 'Chapter 1 • The Star Pointer',
    titleHi: 'पृथ्वी से चन्द्रमा होते हुए तारों का निशाना',
    titleEn: 'Point a Laser From Earth Through the Moon',
    kidStoryHi:
      'कल्पना कीजिए आप हमारे स्वर्ण विमान में पृथ्वी के ऊपर उड़ रहे हैं। पृथ्वी से चन्द्रमा की सीध में एक जादुई किरण खींचिए — आकाश के जिस तारा-घर (नक्षत्र) पर यह आज टिकती है, वही आज का नक्षत्र है!',
    kidStoryEn:
      'Imagine flying above Earth in our Golden Vimana. Shoot a magic laser straight from Earth through the Moon — whichever star house it hits tonight is today’s Nakshatra!',
    mathTagHi: 'पृथ्वी ➔ चन्द्र ➔ नक्षत्र',
    mathTagEn: 'Earth ➔ Moon ➔ Star House',
  },
  {
    id: 'nakshatras',
    number: 2,
    durationSec: 12,
    icon: '✨',
    badgeHi: 'अध्याय 2 • 27 नक्षत्र',
    badgeEn: 'Chapter 2 • 27 Star Houses',
    titleHi: 'हर रात एक नया तारा-घर: 27 रातें, 27 नक्षत्र',
    titleEn: '27 Nights, 27 Equal Star Neighborhoods',
    kidStoryHi:
      'चन्द्रमा हर रात लगभग एक नए तारा-घर में ठहरता है और 27.3 दिनों में पूरा चक्कर लगा लेता है। इसलिए प्राचीन ऋषियों ने 360° आकाश को 27 बराबर घरों (प्रत्येक 13°20′) में बांट दिया!',
    kidStoryEn:
      'The Moon visits about one new star neighborhood each night and finishes a full star lap in 27.3 days. That’s why ancient astronomers split the 360° sky into 27 equal houses of 13°20′ each!',
    mathTagHi: '360° ÷ 27 = 13°20′ प्रति दिन',
    mathTagEn: '360° ÷ 27 = 13°20′ per night',
  },
  {
    id: 'tithi',
    number: 3,
    durationSec: 12,
    icon: '🍕',
    badgeHi: 'अध्याय 3 • तिथि चक्र',
    badgeEn: 'Chapter 3 • Pizza-Slice Clock',
    titleHi: 'सूर्य और चन्द्रमा के बीच 12° के कोण की घड़ी',
    titleEn: 'Tithis Are 12° Pizza Slices Between Sun & Moon',
    kidStoryHi:
      'तिथि किसी तारे पर नहीं, बल्कि सूर्य और चन्द्रमा के बीच बने कोण के पिज़्ज़ा स्लाइस जैसी है! हर 12° बढ़ने पर 1 नई तिथि आती है — 15 स्लाइस में पूर्णिमा (🌕) और अगले 15 में अमावस्या (🌑)।',
    kidStoryEn:
      'A Tithi isn’t a star house — it’s like a pizza slice of angle between the Sun and Moon! Every 12° slice is one lunar day: 15 slices to Full Moon (🌕), and 15 back to New Moon (🌑).',
    mathTagHi: '360° ÷ 30 = 12° प्रति तिथि',
    mathTagEn: '360° ÷ 30 = 12° per Tithi',
  },
  {
    id: 'chase',
    number: 4,
    durationSec: 14,
    icon: '🏁',
    badgeHi: 'अध्याय 4 • महान दौड़',
    badgeEn: 'Chapter 4 • The Cosmic Chase',
    titleHi: 'चन्द्रमा को 27.3 नहीं, 29.5 दिन क्यों लगते हैं?',
    titleEn: 'Why a Moon Month Takes 29.5 Days Instead of 27.3',
    kidStoryHi:
      'देखिए! 27.3 दिनों में चन्द्रमा अपने झंडे पर वापस आ गया — पर सूर्य वहीं रुका नहीं, वह ~27° आगे खिसक गया! अब सूर्य को दोबारा पकड़ने के लिए चन्द्रमा को 2.2 दिन अतिरिक्त दौड़ना पड़ता है।',
    kidStoryEn:
      'Watch! After 27.3 days the Moon is back at its Start Flag — but the Sun didn’t wait, it walked ~27° ahead! So the Moon must sprint 2.2 extra days (29.5 total) to catch up!',
    mathTagHi: '27.3 दिन + 2.2 दिन = 29.5 दिन',
    mathTagEn: '27.3d lap + 2.2d catch-up = 29.5d',
  },
  {
    id: 'adhika',
    number: 5,
    durationSec: 11,
    icon: '🗓️',
    badgeHi: 'अध्याय 5 • अधिक मास',
    badgeEn: 'Chapter 5 • The Bonus Leap Month',
    titleHi: 'हर ~32.5 माह में ऋतुओं से तालमेल (अधिक मास)',
    titleEn: 'How a 13th Bonus Month Keeps Seasons Aligned',
    kidStoryHi:
      '12 चांद्र मास = 354 दिन, जो सौर वर्ष (365 दिन) से 11 दिन छोटे हैं। करीब हर 32.5 महीनों में ये बचे दिन 1 पूरा महीना बन जाते हैं — तब पंचांग एक 13वां “अधिक मास” जोड़कर त्योहारों को ऋतुओं से जोड़ देता है!',
    kidStoryEn:
      '12 Moon months = 354 days, which is 11 days shorter than Earth’s 365-day solar year. Every ~32.5 months those missing days fill a whole month — so a 13th Bonus Month (Adhika Masa) syncs the seasons!',
    mathTagHi: '365 − 354 = 11 दिन/वर्ष अंतर',
    mathTagEn: '365 − 354 = 11d/yr drift → Leap Month',
  },
];

export const TOTAL_TOUR_DURATION_SEC = TOUR_CHAPTERS.reduce((acc, ch) => acc + ch.durationSec, 0);
