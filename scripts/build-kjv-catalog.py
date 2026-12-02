"""Build a small, curated KJV catalog for AI scripture suggestions.

Reads the full public-domain KJV JSON given as argv[1] and writes the
catalog JSON to argv[2]. Every verse text comes from the source file, so the
model never supplies scripture text itself.
"""
import json
import re
import sys

# reference: topics
PICKS = """
Philippians 4:6-7 | anxiety, worry, peace, prayer
Philippians 4:19 | provision, finances, needs
Philippians 4:13 | strength, ability, exams, work
Philippians 1:6 | faithfulness, growth, perseverance
Matthew 6:33-34 | worry, provision, priorities, future
Matthew 11:28-29 | rest, weariness, burnout, burden
Matthew 7:7-8 | asking, prayer, seeking
Matthew 18:20 | church, unity, praying together
Matthew 19:26 | impossible situations, faith, miracles
Matthew 21:22 | faith, asking, prayer
Matthew 5:4 | grief, mourning, comfort
Matthew 5:44 | enemies, conflict, forgiveness, persecution
Matthew 6:14 | forgiveness, relationships
Matthew 28:20 | presence, loneliness, mission
Mark 11:24 | faith, asking, prayer
Mark 9:23 | faith, belief, impossible situations
Mark 10:27 | impossible situations, salvation
Luke 1:37 | impossible situations, miracles, waiting, children
Luke 18:1 | persistence, prayer, waiting
Luke 12:32 | fear, provision, kingdom
John 14:27 | peace, fear, anxiety, trouble
John 14:1 | troubled heart, worry, grief
John 14:13-14 | asking, prayer
John 16:33 | trouble, peace, persecution, hardship
John 15:7 | abiding, prayer, asking
John 10:10 | abundant life, purpose
John 3:16 | salvation, love, unbelievers
John 11:25 | death, grief, resurrection, hope
John 8:36 | freedom, addiction, bondage
John 15:13 | love, friendship, sacrifice
Acts 16:31 | salvation, family, household
Acts 1:8 | power, mission, witness
Romans 8:28 | hardship, purpose, trust
Romans 8:38-39 | love of God, security, fear
Romans 8:26 | prayer, weakness, not knowing what to pray
Romans 8:31 | opposition, confidence, protection
Romans 8:18 | suffering, hope
Romans 12:12 | hope, patience, tribulation, prayer
Romans 15:13 | hope, joy, peace
Romans 5:3-5 | suffering, perseverance, hope
Romans 10:9 | salvation, unbelievers
Romans 12:2 | renewal, mind, guidance, will of God
Romans 12:18 | conflict, peace, relationships
1 Corinthians 10:13 | temptation, addiction, escape
1 Corinthians 13:4-7 | love, marriage, relationships
1 Corinthians 15:58 | work, ministry, perseverance
1 Corinthians 16:14 | love, conduct
2 Corinthians 12:9 | weakness, grace, sickness, strength
2 Corinthians 4:16-18 | suffering, renewal, hope, ageing
2 Corinthians 1:3-4 | comfort, grief, affliction
2 Corinthians 5:17 | new beginnings, salvation, change
2 Corinthians 9:8 | provision, generosity, sufficiency
Galatians 6:9 | weariness, perseverance, doing good
Galatians 5:22-23 | character, fruit of the Spirit
Galatians 6:2 | burdens, community, helping others
Ephesians 3:20 | expectation, provision, miracles
Ephesians 6:10-11 | spiritual battle, strength, protection
Ephesians 4:32 | forgiveness, kindness, relationships
Ephesians 2:8-9 | salvation, grace
Ephesians 1:17-18 | wisdom, revelation, hope, calling
Ephesians 6:18 | prayer, intercession, church
Ephesians 5:25 | marriage, husbands, love
Ephesians 6:1-3 | children, parents, family
Colossians 3:23-24 | work, job, diligence
Colossians 3:15 | peace, thankfulness, decisions
Colossians 4:2 | prayer, thanksgiving, watchfulness
Colossians 1:9-11 | wisdom, will of God, strength, patience
1 Thessalonians 5:16-18 | joy, thanksgiving, prayer
1 Thessalonians 5:11 | encouragement, community
2 Thessalonians 3:3 | protection, evil, faithfulness
1 Timothy 2:1-2 | leaders, government, nation, peace
1 Timothy 6:6-8 | contentment, finances
2 Timothy 1:7 | fear, courage, sound mind, anxiety
2 Timothy 4:7 | perseverance, faithfulness, end of life
Titus 3:5 | mercy, salvation, renewal
Hebrews 4:15-16 | mercy, help, grace, weakness
Hebrews 11:1 | faith, hope, waiting
Hebrews 11:6 | faith, seeking God
Hebrews 13:5 | loneliness, contentment, finances, presence
Hebrews 13:6 | fear, help, courage
Hebrews 12:1-2 | perseverance, endurance, focus
Hebrews 10:23 | faithfulness, promises, hope
Hebrews 10:24-25 | church, community, encouragement
James 1:5 | wisdom, decisions, guidance, exams
James 1:2-4 | trials, patience, perseverance
James 1:12 | temptation, trials, endurance
James 5:14-15 | healing, sickness, elders, prayer
James 5:16 | prayer, healing, confession
James 4:7-8 | temptation, spiritual battle, drawing near
James 4:6 | humility, grace
1 Peter 5:7 | anxiety, worry, burden, care
1 Peter 5:10 | suffering, restoration, strength
1 Peter 3:12 | prayer, righteousness, being heard
1 Peter 2:24 | healing, forgiveness, salvation
1 Peter 4:8 | love, forgiveness, relationships
2 Peter 3:9 | salvation, patience, unbelievers
1 John 1:9 | forgiveness, confession, guilt
1 John 4:18 | fear, love
1 John 5:14-15 | prayer, confidence, being heard
1 John 4:4 | spiritual battle, victory, fear
3 John 1:2 | health, prosperity, wellbeing
Jude 1:24 | protection, faithfulness, temptation
Revelation 21:4 | grief, death, hope, heaven
Revelation 3:20 | salvation, fellowship, unbelievers
Genesis 28:15 | presence, travel, protection, promises
Genesis 50:20 | hardship, purpose, betrayal
Genesis 18:14 | impossible situations, children, waiting
Exodus 14:14 | battles, stillness, trust, conflict
Exodus 15:26 | healing, sickness
Exodus 33:14 | presence, rest, travel
Numbers 6:24-26 | blessing, peace, family
Numbers 23:19 | promises, faithfulness
Deuteronomy 31:6 | courage, fear, presence
Deuteronomy 31:8 | fear, new beginnings, guidance
Deuteronomy 28:12 | provision, work, finances
Deuteronomy 8:18 | finances, work, provision
Deuteronomy 33:27 | refuge, security
Joshua 1:9 | courage, fear, new beginnings, travel
Joshua 24:15 | family, household, commitment
Ruth 1:16 | loyalty, family, friendship
1 Samuel 1:27 | children, answered prayer, waiting
1 Samuel 16:7 | identity, worth, character
1 Samuel 30:6 | discouragement, strength, distress
2 Samuel 22:31 | protection, trust
1 Kings 8:56 | promises, faithfulness, rest
2 Kings 6:16 | fear, protection, spiritual battle
1 Chronicles 4:10 | blessing, increase, protection
1 Chronicles 16:11 | seeking God, strength
1 Chronicles 16:34 | thanksgiving, mercy, praise
2 Chronicles 7:14 | nation, revival, healing of the land, repentance
2 Chronicles 20:15 | battles, fear, conflict
Nehemiah 8:10 | joy, strength, grief
Esther 4:14 | purpose, calling, courage
Job 19:25 | hope, suffering, resurrection
Job 42:10 | restoration, friends, prayer
Job 23:10 | trials, refinement
Psalm 23:1-4 | provision, guidance, fear, death, comfort
Psalm 27:1 | fear, courage, protection
Psalm 27:14 | waiting, courage, patience
Psalm 30:5 | grief, joy, hope
Psalm 31:24 | courage, hope
Psalm 32:8 | guidance, decisions, direction
Psalm 34:4 | fear, answered prayer, deliverance
Psalm 34:17-18 | broken heart, grief, depression, deliverance
Psalm 34:10 | provision, needs
Psalm 37:4-5 | desires, trust, plans, marriage
Psalm 37:7 | waiting, patience, stillness
Psalm 37:25 | provision, children, old age
Psalm 40:1-3 | waiting, answered prayer, deliverance, despair
Psalm 42:11 | depression, discouragement, hope
Psalm 46:1-2 | refuge, trouble, fear, disaster
Psalm 46:10 | stillness, peace, anxiety
Psalm 55:22 | burden, anxiety, stability
Psalm 56:3 | fear, trust
Psalm 61:2 | overwhelmed, refuge
Psalm 62:8 | trust, prayer, refuge
Psalm 66:19-20 | answered prayer, thanksgiving
Psalm 68:6 | loneliness, family
Psalm 73:26 | weakness, sickness, strength
Psalm 84:11 | provision, favour, protection
Psalm 86:5 | forgiveness, mercy
Psalm 90:12 | wisdom, time, purpose
Psalm 90:17 | work, favour, success
Psalm 91:1-2 | protection, refuge, safety
Psalm 91:11 | protection, travel, angels, safety
Psalm 103:2-3 | healing, forgiveness, thanksgiving
Psalm 107:1 | thanksgiving, mercy
Psalm 107:20 | healing, deliverance
Psalm 112:7 | bad news, fear, trust
Psalm 116:1-2 | answered prayer, love
Psalm 118:24 | joy, today
Psalm 119:105 | guidance, direction, scripture
Psalm 121:1-2 | help, protection
Psalm 121:7-8 | protection, travel, safety
Psalm 126:5 | grief, hope, harvest
Psalm 127:1 | home, family, work, building
Psalm 127:3 | children, family
Psalm 138:8 | purpose, completion, faithfulness
Psalm 139:13-14 | identity, worth, pregnancy, children
Psalm 139:23-24 | heart, searching, repentance
Psalm 145:18 | prayer, nearness
Psalm 147:3 | broken heart, healing, grief
Proverbs 3:5-6 | trust, guidance, decisions, direction
Proverbs 16:3 | plans, work, business, success
Proverbs 16:9 | plans, guidance, future
Proverbs 18:10 | protection, refuge
Proverbs 18:22 | marriage, finding a spouse
Proverbs 22:6 | children, parenting
Proverbs 2:6 | wisdom, exams, study, knowledge
Proverbs 4:23 | heart, guarding, temptation
Proverbs 15:1 | conflict, words, relationships
Proverbs 17:17 | friendship, loyalty
Proverbs 19:21 | plans, will of God
Proverbs 31:10-11 | marriage, wife
Ecclesiastes 3:1 | seasons, timing, waiting
Ecclesiastes 4:9-10 | friendship, companionship, marriage
Isaiah 26:3 | peace, mind, trust, anxiety
Isaiah 40:29-31 | weariness, strength, waiting, renewal
Isaiah 41:10 | fear, strength, help, sickness
Isaiah 41:13 | fear, help
Isaiah 43:2 | trials, protection, hardship
Isaiah 43:18-19 | new beginnings, change, past
Isaiah 53:5 | healing, salvation
Isaiah 54:17 | protection, opposition, spiritual battle
Isaiah 55:8-9 | understanding, trust, waiting
Isaiah 58:11 | guidance, provision, satisfaction
Isaiah 59:1 | salvation, being heard, prayer
Isaiah 61:1 | brokenhearted, freedom, addiction
Isaiah 61:3 | grief, mourning, joy
Isaiah 65:24 | answered prayer, prayer
Isaiah 30:21 | guidance, decisions, direction
Isaiah 49:15-16 | remembered, love, loneliness
Isaiah 46:4 | old age, care, faithfulness
Jeremiah 29:11-13 | future, hope, plans, seeking God
Jeremiah 33:3 | prayer, revelation, answers
Jeremiah 17:7-8 | trust, drought, provision
Jeremiah 17:14 | healing, salvation
Jeremiah 30:17 | healing, restoration
Jeremiah 32:27 | impossible situations, power
Lamentations 3:22-23 | mercy, faithfulness, new mornings, grief
Lamentations 3:25-26 | waiting, seeking God, patience
Ezekiel 36:26 | renewal, heart, change
Daniel 2:21-22 | wisdom, leaders, knowledge, exams
Daniel 1:17 | exams, study, knowledge, skill
Joel 2:25 | restoration, lost years
Micah 6:8 | justice, mercy, humility
Micah 7:7 | waiting, prayer, hope
Nahum 1:7 | trouble, refuge, trust
Habakkuk 2:3 | waiting, vision, timing
Habakkuk 3:17-18 | hardship, joy, finances, crops
Zephaniah 3:17 | love, joy, presence
Haggai 2:9 | peace, house, future
Zechariah 4:6 | spirit, power, ministry
Malachi 3:10 | giving, provision, finances
"""

SINGULAR = {"Psalms": "Psalm"}


def main(source, target):
    bible = json.load(open(source, encoding="utf-8-sig"))
    books = {SINGULAR.get(b["name"], b["name"]): b for b in bible}
    catalog = []
    seen = set()
    for line in PICKS.strip().splitlines():
        reference, topics = [part.strip() for part in line.split("|")]
        if reference in seen:
            raise SystemExit("duplicate " + reference)
        seen.add(reference)
        match = re.fullmatch(r"(.+) (\d+):(\d+)(?:-(\d+))?", reference)
        if not match:
            raise SystemExit("bad reference " + reference)
        name, chapter, start, end = match.groups()
        book = books[name]
        verses = book["chapters"][int(chapter) - 1]
        first, last = int(start), int(end or start)
        if last > len(verses):
            raise SystemExit("out of range " + reference)
        text = " ".join(verses[first - 1 : last])
        text = re.sub(r"\s+", " ", text).strip()
        catalog.append(
            {
                "reference": reference,
                "topics": [t.strip() for t in topics.split(",")],
                "text": text,
            }
        )
    with open(target, "w", encoding="utf-8") as out:
        json.dump(catalog, out, ensure_ascii=False, indent=0)
        out.write("\n")
    print(len(catalog), "verses written to", target)


main(sys.argv[1], sys.argv[2])
