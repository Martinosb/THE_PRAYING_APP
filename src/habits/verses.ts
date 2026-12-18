import { localDate } from "../prayer-stats.ts";

// King James Version (public domain). Kept short enough to read in a breath.
export const verses = [
  {
    text: "Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.",
    reference: "Philippians 4:6",
  },
  { text: "Be still, and know that I am God.", reference: "Psalm 46:10" },
  {
    text: "Ask, and it shall be given you; seek, and ye shall find; knock, and it shall be opened unto you.",
    reference: "Matthew 7:7",
  },
  { text: "Pray without ceasing.", reference: "1 Thessalonians 5:17" },
  {
    text: "Call unto me, and I will answer thee, and shew thee great and mighty things, which thou knowest not.",
    reference: "Jeremiah 33:3",
  },
  {
    text: "The effectual fervent prayer of a righteous man availeth much.",
    reference: "James 5:16",
  },
  {
    text: "Casting all your care upon him; for he careth for you.",
    reference: "1 Peter 5:7",
  },
  {
    text: "The LORD is nigh unto all them that call upon him, to all that call upon him in truth.",
    reference: "Psalm 145:18",
  },
  {
    text: "What things soever ye desire, when ye pray, believe that ye receive them, and ye shall have them.",
    reference: "Mark 11:24",
  },
  {
    text: "Enter into thy closet, and when thou hast shut thy door, pray to thy Father which is in secret.",
    reference: "Matthew 6:6",
  },
  {
    text: "Rejoicing in hope; patient in tribulation; continuing instant in prayer.",
    reference: "Romans 12:12",
  },
  {
    text: "They that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles.",
    reference: "Isaiah 40:31",
  },
  {
    text: "My voice shalt thou hear in the morning, O LORD; in the morning will I direct my prayer unto thee, and will look up.",
    reference: "Psalm 5:3",
  },
  {
    text: "His compassions fail not. They are new every morning: great is thy faithfulness.",
    reference: "Lamentations 3:22–23",
  },
  {
    text: "Let us therefore come boldly unto the throne of grace, that we may obtain mercy, and find grace to help in time of need.",
    reference: "Hebrews 4:16",
  },
  {
    text: "If we ask any thing according to his will, he heareth us.",
    reference: "1 John 5:14",
  },
  {
    text: "I sought the LORD, and he heard me, and delivered me from all my fears.",
    reference: "Psalm 34:4",
  },
  {
    text: "Trust in the LORD with all thine heart; and lean not unto thine own understanding.",
    reference: "Proverbs 3:5",
  },
  {
    text: "Continue in prayer, and watch in the same with thanksgiving.",
    reference: "Colossians 4:2",
  },
  {
    text: "Cast thy burden upon the LORD, and he shall sustain thee.",
    reference: "Psalm 55:22",
  },
  {
    text: "Come unto me, all ye that labour and are heavy laden, and I will give you rest.",
    reference: "Matthew 11:28",
  },
  {
    text: "Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.",
    reference: "Isaiah 26:3",
  },
  {
    text: "All things work together for good to them that love God.",
    reference: "Romans 8:28",
  },
  {
    text: "My help cometh from the LORD, which made heaven and earth.",
    reference: "Psalm 121:2",
  },
  {
    text: "Peace I leave with you, my peace I give unto you. Let not your heart be troubled, neither let it be afraid.",
    reference: "John 14:27",
  },
  {
    text: "Praying always with all prayer and supplication in the Spirit.",
    reference: "Ephesians 6:18",
  },
  {
    text: "Trust in him at all times; ye people, pour out your heart before him: God is a refuge for us.",
    reference: "Psalm 62:8",
  },
  {
    text: "Men ought always to pray, and not to faint.",
    reference: "Luke 18:1",
  },
  {
    text: "Be strong and of a good courage; be not afraid: for the LORD thy God is with thee whithersoever thou goest.",
    reference: "Joshua 1:9",
  },
  {
    text: "The LORD is my shepherd; I shall not want.",
    reference: "Psalm 23:1",
  },
  {
    text: "The peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.",
    reference: "Philippians 4:7",
  },
  {
    text: "Where two or three are gathered together in my name, there am I in the midst of them.",
    reference: "Matthew 18:20",
  },
  {
    text: "Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee.",
    reference: "Isaiah 41:10",
  },
  {
    text: "If my people shall humble themselves, and pray, and seek my face, then will I hear from heaven.",
    reference: "2 Chronicles 7:14",
  },
  {
    text: "I love the LORD, because he hath heard my voice and my supplications.",
    reference: "Psalm 116:1",
  },
  {
    text: "Unto him that is able to do exceeding abundantly above all that we ask or think.",
    reference: "Ephesians 3:20",
  },
  {
    text: "The LORD bless thee, and keep thee: the LORD make his face shine upon thee.",
    reference: "Numbers 6:24–25",
  },
  {
    text: "Commit thy way unto the LORD; trust also in him; and he shall bring it to pass.",
    reference: "Psalm 37:5",
  },
  {
    text: "The LORD thy God in the midst of thee is mighty; he will rejoice over thee with joy.",
    reference: "Zephaniah 3:17",
  },
  {
    text: "The Spirit also helpeth our infirmities: for we know not what we should pray for as we ought.",
    reference: "Romans 8:26",
  },
];

// For the moment a prayer is answered.
export const answeredVerses = [
  {
    text: "The LORD hath done great things for us; whereof we are glad.",
    reference: "Psalm 126:3",
  },
  {
    text: "This is the LORD's doing; it is marvellous in our eyes.",
    reference: "Psalm 118:23",
  },
  {
    text: "Verily God hath heard me; he hath attended to the voice of my prayer.",
    reference: "Psalm 66:19",
  },
  {
    text: "The LORD is my strength and my shield; my heart trusted in him, and I am helped.",
    reference: "Psalm 28:7",
  },
  {
    text: "For this I prayed; and the LORD hath given me my petition which I asked of him.",
    reference: "1 Samuel 1:27",
  },
];

function dayNumber(date: string): number {
  return Math.floor(localDate(date).getTime() / 86400000);
}

/** The same verse all day, a new one tomorrow. */
export function verseOfDay(date: string) {
  return verses[
    ((dayNumber(date) % verses.length) + verses.length) % verses.length
  ];
}

export function answeredVerse(seed: string | number) {
  let hash = 0;
  for (const character of String(seed))
    hash = (hash * 31 + character.charCodeAt(0)) | 0;
  return answeredVerses[Math.abs(hash) % answeredVerses.length];
}
