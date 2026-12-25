"""What the museum's boards and labels say, once, for the walls and for the
game. furnish.py and the gallery modules set these on the boards; run

    python3 art/second_copy/words.py

to write assets/js/second_copy/words.js, which the game shows (and reads
aloud) when a player examines one. `more` is only in the game's version.

Every line on Dakota and Anishinaabe history, every quotation and every
Dakota or Ojibwe word here needs approval before students see it (DESIGN.md
section 9). What stands here was approved on Dec 24, 2026; a new line needs
the same. Sources are in DESIGN.md.
"""

import json
from pathlib import Path

GALLERY = {1: "GALLERY I", 2: "GALLERY II", 3: "GALLERY III", 4: "GALLERY IV", 5: "GALLERY V", 6: "GALLERY VI"}


def _b(g, title, body, kicker=None, note="", more=""):
    return dict(g=g, title=title, body=body, kicker=kicker or (GALLERY[g] if g else ""), note=note, more=more)


BOARDS = {
    # ---- Hall and rotunda
    "hall-wing": _b(0, "The historic wing", "Built of Kasota limestone and oak, this wing opened to the public with six galleries round a domed rotunda.\n\nGalleries I, II and III are to the west, IV, V and VI to the east.", "WELCOME"),
    "hall-collect": _b(0, "Collecting a state", "Families across Minnesota gave the letters, maps, tools and clothes in these rooms. Most of the collection rests in storage, behind the rotunda.", "THE COLLECTION"),
    "hall-whose": _b(0, "Whose history?", "Dakota and Anishinaabe people, fur traders, farmers, workers and new arrivals all made Minnesota. In every gallery, ask whose voice you hear, and whose is missing.", "START HERE"),
    "hall-care": _b(0, "Handle with care", "Light fades paper, cloth and leather. We keep the cases dim, and documents take turns: some months on display, some months resting in the dark.", "BEHIND THE GLASS"),
    "rot-time": _b(0, "Minnesota through time", "This timeline runs from the first people on this land to today. Each bay marks a turning point. An object tag from every gallery hangs under its moment.", "THE TIMELINE"),
    "rot-read": _b(0, "Reading the timeline", "Oldest on the left, newest on the right. Each object tag names an event and an object number. The dates are on the bays, not on the tags.", "THE TIMELINE"),
    "rot-today": _b(0, "Today in the historic wing", "We close early today, at 2:00, while staff change the displays for the museum\u2019s anniversary. The guard checks every case before the wing is locked at 2:45.\n\nThank you for visiting.", "NOTICE"),
    "rot-guide": _b(0, "Gallery guide", "I     Land & First Peoples\nII    Fur Trade & Fort Snelling\nIII   Treaties, Territory & Statehood\nIV   1862 & the Civil War\nV    Railroads, Immigrants & Industry\nVI   20th Century to Today", "SIX GALLERIES"),
    # ---- Gallery I
    "g1-sign": _b(1, "Land & First Peoples", "How ice made this land, and the Dakota and Anishinaabe peoples who have lived on it from long ago to today."),
    "g1-bdote": _b(1, "Bdote", "In Dakota, bdote means a place where two waters come together. Where the Minnesota River meets the Mississippi is, for many Dakota people, the place of their beginning.", "DAKOTA HOMELAND"),
    "g1-mni": _b(1, "Mni S\u00f3ta Makoce", "The Dakota homeland: the land where the waters reflect the skies. Dakota people have lived here for thousands of years, and live here today.", "DAKOTA HOMELAND"),
    "g1-migration": _b(1, "The great migration", "Anishinaabe teachings tell of a journey west from the Atlantic shore, over many generations, to the place where food grows on the water: manoomin, wild rice.", "ANISHINAABE HOMELAND"),
    "g1-seasons": _b(1, "The seasonal round", "Spring: the sugar bush, tapping maples.\nSummer: fishing, gardens, birchbark.\nLate summer: ricing on the lakes.\nWinter: hunting, trapping, stories.", "ANISHINAABE HOMELAND"),
    "g1-waters": _b(1, "Three waters", "Rain that falls on Minnesota leaves for three seas, and near Hibbing one hill sheds it all three ways.\n\nWater that reaches Gichigami goes on through the Great Lakes to the Atlantic. Water that joins Misi-ziibi ends in the Gulf of Mexico. The rest runs to Hudson Bay.", "WATER"),
    "g1-words": _b(1, "Words for the land", "DAKOTA\nMni S\u00f3ta Makoce: land where the waters reflect the skies\nBdote: where two waters come together\nw\u00e9tu, spring \u00b7 bdok\u00e9tu, summer \u00b7 pta\u014by\u00e9tu, fall \u00b7 wan\u00edyetu, winter\n\nOJIBWE\nGichigami: Lake Superior, the great sea\nMisi-ziibi: the Mississippi, the great river\nziigwan, spring \u00b7 niibin, summer \u00b7 dagwaagin, fall \u00b7 biboon, winter", "TWO LANGUAGES"),
    # ---- Gallery II
    "g2-sign": _b(2, "Fur Trade & Fort Snelling", "From the 1700s to the 1840s: the traders, the families they traded with and married into, and the fort the United States built at Bdote."),
    "g2-kinship": _b(2, "Kinship and trade", "Trade ran on relationships. Traders married into Dakota and Ojibwe families. Goods passed between relatives and partners as gifts, and as credit until the next season\u2019s furs. A trader who broke faith soon had no one to trade with.", "HOW IT WORKED"),
    "g2-voyageurs": _b(2, "The voyageurs", "Paddlers from Montreal carried trade goods west and furs east, singing to keep the stroke. Where rapids or land blocked the way, they carried every load on their backs, in packs of about 90 pounds.", "ON THE WATER"),
    "g2-scott": _b(2, "Dred and Harriet Scott", "In the 1830s Dred Scott and Harriet Robinson were enslaved at Fort Snelling, where federal law banned slavery. They married at the fort. Years later they sued for their freedom. In 1857 the U.S. Supreme Court ruled against them, and its decision helped bring on the Civil War.", "ENSLAVED ON FREE SOIL", "Engravings: Frank Leslie\u2019s Illustrated Newspaper, June 27, 1857. Library of Congress."),
    "g2-fort": _b(2, "The fort at Bdote", "Soldiers began the stone fort in 1820, on the bluff where the rivers meet: Bdote, a sacred place for Dakota people. The fort guarded the fur trade and the United States\u2019 claim to the land.", "FORT SNELLING", "Photograph, about 1870. Library of Congress."),
    "g2-portage": _b(2, "Grand Portage", "About 8\u00bd miles of trail round the falls of the Pigeon River, from Lake Superior to the canoe routes west.", "", ""),
    # ---- Gallery III
    "g3-sign": _b(3, "Treaties, Territory & Statehood", "Between 1837 and 1863, treaties opened this land to settlers. Minnesota became a territory in 1849 and a state in 1858."),
    "g3-conventions": _b(3, "Two conventions, two copies", "In the summer of 1857, delegates met in St. Paul to write a state constitution. Republicans and Democrats refused to sit together. They worked in separate rooms, agreed on one text, and on August 29 each party signed its own copy.", "STATEHOOD"),
    "g3-which": _b(3, "Which copy counts?", "Both. The Democrats\u2019 copy was sent to the U.S. Senate. When the statehood bill came back, the Republicans\u2019 copy was attached. On May 11, 1858, Minnesota became the 32nd state, with two original constitutions.", "STATEHOOD"),
    "g3-treaties": _b(3, "Five treaties", "The first opened the pine country between the St. Croix and the Mississippi, twelve years before Minnesota was a territory.\n\nTwo years after Minnesota became a territory, Dakota leaders signed at Traverse des Sioux and Mendota for most of the southern half.\n\nThree years later, at La Pointe, Ojibwe leaders signed for Lake Superior\u2019s north shore.\n\nThe very next year, others signed in Washington for the lakes where the Mississippi begins.\n\nThe last, at Old Crossing, covered the Red River Valley, five years after statehood.", "LAND"),
    "g3-promises": _b(3, "Promises", "In return the United States promised money, goods, schools and land to keep. Payments often came late, or went to traders first. The Senate changed the 1851 treaties after Dakota leaders had signed them.\n\nThese five weren\u2019t the only ones. Other treaties were signed in 1847, 1858, 1864, 1866 and 1867.", "LAND"),
    "g3-rights": _b(3, "Treaty rights today", "Treaties are still law. In several of them Ojibwe leaders kept the right to hunt, fish and gather on the land they ceded. In 1999 the U.S. Supreme Court upheld that right for the Mille Lacs Band, under the treaty of 1837.", "TODAY"),
    "g3-nations": _b(3, "Eleven Tribal Nations", "Seven Anishinaabe and four Dakota nations share geography with Minnesota. Each has its own government, laws and lands.", "TODAY", more="The Anishinaabe nations are Bois Forte, Fond du Lac, Grand Portage, Leech Lake, Mille Lacs, Red Lake and White Earth. The Dakota nations are Lower Sioux, Prairie Island, Shakopee Mdewakanton and Upper Sioux."),
    # ---- Gallery IV
    "g4-sign": _b(4, "1862 & the Civil War", "Two wars reached Minnesota in the 1860s. One was fought in the South. The other was fought here, on Dakota land.\n\nThis is a quiet room. Take the time you need."),
    "g4-bigeagle": _b(4, "Big Eagle", "In 1851, he said, the Dakota \u201csold all of their lands in Minnesota, except a strip ten miles wide on each side of the Minnesota river.\u201d In 1858 the strip north of the river was sold too:\n\n\u201cIt caused us all to move to the south side of the river, where there was but very little game.\u201d\n\nHe remembered traders\u2019 books that said the Dakota \u201cowed so much and so much,\u201d and in 1862, a payment that never came: \u201cweek after week went by and still he did not come.\u201d", "1   A DAKOTA LEADER", "Wamditanka (Big Eagle), \u201cA Sioux Story of the War,\u201d 1894. Minnesota Historical Society Collections, vol. 6."),
    "g4-littlecrow": _b(4, "Little Crow", "Three weeks into the war, Taoyateduta (Little Crow) sent a letter to Henry Sibley, who led the soldiers. It told him why the war had begun:\n\n\u201cwe made a treaty with the Government \u2026 and beg for what little we do get and then cant get it till our children was dieing with hunger\u201d", "2   A DAKOTA LEADER", "Letter of September 7, 1862, in the spelling of the man who wrote it down for him."),
    "g4-endreson": _b(4, "Guri Endreson", "She and her family had come from Norway to farm in Kandiyohi County. Her husband and a son were killed. Four years later she wrote home:\n\n\u201cTo be an eyewitness to these things and to see many others wounded and killed was almost too much for a poor woman, but, God be thanked, I kept my life and my sanity.\u201d", "3   A SETTLER", "Letter of December 2, 1866, translated by Theodore C. Blegen. Minnesota History, December 1929."),
    "g4-lincoln": _b(4, "Abraham Lincoln", "A military court had sentenced 303 Dakota men to die. Lincoln told the Senate he was \u201canxious to not act with so much clemency as to encourage another outbreak on the one hand, nor with so much severity as to be real cruelty on the other.\u201d\n\n\u201cI caused a careful examination of the records of trials to be made.\u201d", "4   THE PRESIDENT", "Message to the Senate, December 11, 1862."),
    "g4-renville": _b(4, "Gabriel Renville", "A Dakota man who had opposed the war, he was sent with his family to the camp at Fort Snelling:\n\n\u201cThen a fence was built on the south side of the fort and close to it \u2026 we were so crowded and confined that an epidemic broke out among us and children were dying day and night.\u201d\n\n\u201cWe had no land, no homes, no means of support.\u201d", "5   IN THE CAMP", "\u201cA Sioux Narrative of the Outbreak in 1862,\u201d Minnesota Historical Society Collections, vol. 10, 1905."),
    "g4-summer": _b(4, "The summer of 1862", "The yearly payment owed under the treaties was due in June. It didn\u2019t come. Many traders stopped giving credit, and families at the agencies ran out of food.\n\nThe gold reached Fort Ridgely on August 18, 1862. The war had begun that morning. It lasted six weeks. Hundreds of settlers and soldiers were killed, and an unknown number of Dakota people. Many Dakota people did not want the war, and some protected settlers.", "WHAT HAPPENED"),
    "g4-after": _b(4, "After the war", "A military court tried 392 Dakota men, some for only a few minutes each. President Lincoln approved 39 of the 303 death sentences. One man was spared. On December 26, 1862, at Mankato, 38 Dakota men were hanged in the largest mass execution in U.S. history.\n\nAbout 1,650 Dakota people, mostly women, children and elders, spent that winter in a fenced camp below Fort Snelling. Between 130 and 300 died. In 1863 Congress cancelled the treaties and forced most Dakota people out of Minnesota.", "WHAT HAPPENED"),
    "g4-voices": _b(4, "Who is missing?", "Settlers and soldiers wrote most early histories of this war. Dakota accounts were printed later, often in translation. The women and children in the camp are hardly quoted at all.\n\nWhen you read an account, ask who is speaking, to whom, and who isn\u2019t in the room.", "WHOSE VOICE?"),
    "g4-today": _b(4, "Dakota people today", "Four Dakota communities govern themselves in Minnesota: Lower Sioux, Prairie Island, Shakopee Mdewakanton and Upper Sioux. Many Dakota families still live where theirs were sent, in the Dakotas, Nebraska, Montana and Canada.\n\nIn 2021 about 114 acres went back to the Lower Sioux community. In 2024 the state returned the park at the Upper Sioux Agency.", "TODAY"),
    "g4-first": _b(4, "The First Minnesota", "In April 1861 Minnesota was the first state to offer soldiers to the Union. More than 100 Black men from Minnesota served too, in regiments the army kept apart from white soldiers.\n\nOn the second day at Gettysburg, 262 men of the First Minnesota were sent against a far larger force, to win a few minutes. \u201cEvery man realized in an instant what that order meant,\u201d wrote Lieutenant William Lochren.", "THE CIVIL WAR", "Minnesota in the Civil and Indian Wars, vol. 1, 1890."),
    "g4-roll": _b(4, "Evening roll call", "First Regiment, Minnesota Volunteers\nCemetery Ridge, second day of the battle\n\nSent forward: 262\nKilled or wounded: 215\nStill in line at dusk: 47", "MUSTER ROLL", "Reading copy, set from the regiment\u2019s history of 1890. The battle map beside it has the dates."),
    # ---- Gallery V
    "g5-sign": _b(5, "Railroads, Immigrants & Industry", "In 1860 Minnesota had 172,000 people. In 1920 it had almost 2.4 million. Railroads carried them in, and carried wheat, lumber and iron out."),
    "g5-letters": _b(5, "Letters home", "Six people, six letters. None of them says the name of the town. Find it from the work, the land and the trains.\n\nPin each letter to the map where it was written.", "TRY IT", "Reading copies written for this exhibit from published letters and histories of the time."),
    "g5-homestead": _b(5, "160 acres", "The Homestead Act of 1862 gave a settler 160 acres for living on it and farming it for five years. Railroads were given land as well, and sold it to newcomers through offices in Europe.\n\nOnly a few years earlier it had all been Dakota and Anishinaabe land.", "LAND"),
    "g5-pine": _b(5, "The pineries", "Loggers cut all winter, when sleds could run on iced roads. In spring the logs rode the rivers to the mills.\n\nThe branches they left dried into fuel. On September 1, 1894, fire took the town of Hinckley and at least 418 lives, not counting Native people in the woods, whose deaths no one recorded. Trains carried hundreds out through the flames.", "WORK"),
    "g5-iron": _b(5, "Red iron", "In November 1890 a crew led by the Merritt brothers of Duluth found soft red ore near Mountain Iron, on the Mesabi Range. It lay so near the top that steam shovels could dig it from open pits.\n\nMiners came from Finland, Slovenia, Italy, Croatia and dozens of other places. Trains took the ore to Duluth, and ships took it east to become steel.", "WORK"),
    "g5-flour": _b(5, "Mill City", "The falls of the Mississippi, Ow\u00e1mniyomni in Dakota, turned the machines of Minneapolis. For fifty years from about 1880 the city milled more flour than any other in the country. The wheat came in by rail from the prairie, and the flour went out by rail to the world.", "WORK"),
    "g5-progress": _b(5, "Their own newspaper", "Railroads and settlers pressed in on Anishinaabe land too, and Anishinaabe people wrote about it. In 1886 Gus and Theodore Beaulieu began The Progress on the White Earth Reservation. The government\u2019s agent seized the press. A judge and jury said they had every right to publish, and in 1887 the paper came back.", "WHITE EARTH"),
    # ---- Gallery VI
    "g6-sign": _b(6, "20th Century to Today", "Radio and television brought far-off voices into living rooms all over the state. Listen for who gets to speak, and who had to fight to be heard."),
    "g6-log": _b(6, "Tune the decades", "Six broadcasts are caught in these two sets. Turn the radio\u2019s dial and the television\u2019s channel knob, listen, and work out which came first.\n\nWrite them on the log at the desk, oldest at the top.", "TRY IT", "Scripts written for this exhibit from the public record."),
    "g6-vote": _b(6, "Votes for women", "Minnesota women campaigned for more than forty years. In 1917 this group carried its banner to the White House. The Nineteenth Amendment became law in August 1920. Most Native women could not vote until 1924 or later.", "1920", "\u201cMinnesota Day\u201d on the picket line, 1917. Records of the National Woman\u2019s Party, Library of Congress."),
    "g6-home": _b(6, "The home front", "In the Second World War families saved scrap metal, lived on ration books and dug up lawns to grow food. Women took jobs in Minnesota\u2019s war plants that had been closed to them before.", "1941\u20131945", "Posters: Work Projects Administration and Office of War Information. Library of Congress."),
    "g6-rights": _b(6, "Speaking up", "In 1948 Hubert Humphrey, mayor of Minneapolis, asked his party to \u201cwalk forthrightly into the bright sunshine of human rights.\u201d\n\nIn 1968 Dennis Banks, Clyde Bellecourt, George Mitchell and others founded the American Indian Movement in Minneapolis. It watched the streets for police abuse, started schools, and pressed the government to keep its treaties.", "1948 \u00b7 1968"),
    "g6-new": _b(6, "New Minnesotans", "Families from Mexico have worked and settled here for more than a hundred years. Hmong refugees from Laos began to arrive late in 1975. Somali families came from the early 1990s, leaving a civil war.\n\nMinnesota now has the largest Somali community in the United States and one of the largest Hmong communities.", "1975 AND AFTER"),
    "g6-capitol": _b(6, "Three branches, one roof", "Cass Gilbert\u2019s State Capitol opened in 1905.\n\nThe legislative branch, the House and Senate, writes the laws. The executive branch, led by the governor, carries them out. The judicial branch, the courts, decides what they mean.", "GOVERNMENT"),
}

# Lectern labels beside the exhibits.
LABELS = {
    "case-card": _b(3, "The Minnesota Constitution, 1857", "Two parties, two copies. The Democrats\u2019 copy is on blue-tinted paper, the Republicans\u2019 on white. They differ in more than 300 small ways. The two take turns on display.\n\nOn display now: the Democrats\u2019 copy."),
    "label-model": _b(3, "The convention of 1857", "Republicans met in one chamber, with John W. North and then St. A. D. Balcombe in the chair. Fifty-three signed.\n\nDemocrats met in the other, with Henry H. Sibley in the chair. Fifty-one signed."),
    "label-map": _b(3, "Lay the land back down", "Each glass plate shows the land in one treaty. Find where it belongs on the map, and when it was signed. The board on the east wall will help."),
    "label-relief": _b(1, "The Hill of Three Waters", "A plaster relief of Minnesota. Set the dial where each river leaves the map to the sea its water reaches. Then pour a drop on the hill."),
    "label-canoe": _b(1, "Birchbark canoe", "Bark sewn with spruce root over cedar ribs, the seams sealed with spruce gum. One person can carry it between lakes."),
    "label-fort": _b(2, "Fort Snelling at Bdote, about 1825", "A model of the stone fort on its bluff above the meeting of the Minnesota and Mississippi rivers. Soldiers laid its cornerstone in 1820."),
    "label-voyageur": _b(2, "North canoe", "Smaller than the great Montreal canoes, north canoes carried trade goods and furs on the rivers west of Grand Portage."),
    "label-counter": _b(2, "A trading post", "Cloth, blankets, kettles, tools and silver came by canoe from Montreal. Families brought furs, and the trader kept each account in his ledger."),
    "label-causes": _b(4, "How did it come to war?", "Eight cards, each from an account in this room. Hang them in order, from the first cause to the last effect."),
    "label-kit": _b(4, "A soldier\u2019s kit", "Drum, cap, canteen, haversack, tin cup and a square of hardtack: what a Minnesota volunteer wore, carried and ate. Replicas."),
    "label-flag": _b(4, "A flag like theirs", "A replica of the flag the First Minnesota carried. Thirty-four stars, one for each state in 1862. Minnesota\u2019s star had been there for four years."),
    "label-trunks": _b(5, "What would you bring?", "Six trunks and bags, each with a letter on its lid. Everything their owners could carry came in these."),
    "label-mill": _b(5, "Inside a flour mill", "Water falls to the turbines in the cellar. Belts carry its power up to rollers and sifters on every floor. Wheat goes in at the top and comes out as flour at the bottom."),
    "label-ore": _b(5, "Mine car", "Loaded with hematite, the soft red ore of the Mesabi. Go ahead and look closely: it stains everything it touches."),
    "label-capitol": _b(6, "The State Capitol", "A model of the building in St. Paul, with its white marble dome and golden horses."),
    "label-book": _b(6, "How did you get here?", "Everyone in Minnesota has an arrival story, whether it began last year or ten thousand years ago. Write yours in the book."),
}


def main():
    root = Path(__file__).resolve().parents[2]
    out = root / "assets/js/second_copy/words.js"

    def entry(v):
        return {k: v[k] for k in ("g", "title", "body", "note", "more") if v[k]}

    text = (
        "// Written by art/second_copy/words.py: what the museum's boards and\n"
        "// labels say. Edit it there, so the walls and the game agree.\n"
        "export const BOARDS = " + json.dumps({k: entry(v) for k, v in BOARDS.items()}, ensure_ascii=False, indent=2) + ";\n"
        "export const LABELS = " + json.dumps({k: entry(v) for k, v in LABELS.items()}, ensure_ascii=False, indent=2) + ";\n"
    )
    out.write_text(text)
    print("wrote", out, len(BOARDS), "boards,", len(LABELS), "labels")


if __name__ == "__main__":
    main()
