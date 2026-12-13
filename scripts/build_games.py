"""Build data/games.json from the compact list below. Edit the list, re-run, commit.
Columns: name | players | minutes | age | genre | tags | photo | notes"""
import json, re, os, unicodedata
RAW = r"""
Dominion: Dark Ages|2-4|30|13|Strategy|deck-building,expansion|123|Expansion: needs a base Dominion set
Dominion|2-4|30|13|Strategy|deck-building|126|Unsure which Dominion set this is
Captain Sonar|2-8|45-60|14|Strategy|team,real-time,submarines|123|
Harry Potter Labyrinth|2-4|20-30|7|Family|maze,tile-sliding,Harry Potter|123|
Ticket to Ride|2-5|30-60|8|Family|trains,route-building,gateway|129|
Ticket to Ride: Europe|2-5|30-60|8|Family|trains,route-building|123|
Risk: The Lord of the Rings Trilogy Edition|2-4|120-180|10|Strategy|war,area control,Lord of the Rings,long|125|
Risk: Dune|2-5|60-120|10|Strategy|war,area control,Dune,long|125|
Lionheart|2|60|10|Strategy|war,medieval,two-player|132|From the makers of Risk
Axis & Allies 1942 (Second Edition)|2-5|180-240|12|Strategy|war,WWII,long|125|
Axis & Allies (Milton Bradley Gamemaster)|2-5|240-360|12|Strategy|war,WWII,classic,long|125|
Pandemic|2-4|45|8|Cooperative|co-op,disease fighting|125|
Castle Panic|1-6|60|10|Cooperative|co-op,tower defense|127|
Harry Potter: Hogwarts Battle|2-4|30-60|11|Cooperative|co-op,deck-building,Harry Potter,campaign|132|
Exit: The Lord of the Rings – Shadows over Middle-earth|1-4|45-90|10|Puzzle|escape room,co-op,one-time play,Lord of the Rings|132|
Escape Room: The Game|3-5|60|16|Puzzle|escape room,co-op,timer|125|
Munchkin Deluxe|3-6|60-120|10|Card|take-that,dungeon crawl,humor|131|
Munchkin Legends Deluxe|3-6|60-120|10|Card|take-that,mythology,humor|125|
7 Wonders|3-7|30|10|Strategy|card drafting,civilization,big group|131|Expansions owned: Cities, Leaders, Armada
Kingdomino|2-4|15|8|Family|tile-laying,quick,gateway|128|
Summer Camp|2-4|30-45|10|Family|deck-building,racing|127|
Carcassonne: The Ark of the Covenant|2-5|45|10|Family|tile-laying|129|
Catan: Cities & Knights|3-4|90-120|12|Strategy|trading,expansion,long|128|Expansion: needs base Catan
Blockers!|2-5|20|8|Family|abstract,blocking|131|
Dynasty|2-6|30|8|Card|card & board game|131|
Mastermind|2|20|8|Classic|code-breaking,two-player,deduction|128|
Connect 4|2|10|6|Classic|two-player,quick,abstract|127|Two copies
Monopoly Builder|2-4|60|8|Family|trading,Monopoly|129|
Star Wars Monopoly|2-6|60-120|8|Family|Monopoly,Star Wars,long|123|
Anti-Monopoly|2-6|60-120|8|Family|Monopoly,long|123|
The Princess Bride-opoly|2-6|60-120|8|Family|Monopoly,Princess Bride,long|123|
Monopoly Grab & Go|2-4|60|8|Family|Monopoly,travel|123|
Codenames|2-8|15|14|Party|word,teams,deduction|136|
Qwirkle|2-4|45|6|Family|abstract,tile-laying,matching|138|
Secret Hitler|5-10|45|13|Party|social deduction,hidden roles,teams|126|
One Night Ultimate Werewolf|3-10|10|9|Party|social deduction,hidden roles,quick|129|
Werewords|4-10|10|8|Party|word,social deduction,app|129|
I'm a Little Crabby|3-8|15|8|Party|hidden roles,hand signals,teams|128|
The Oregon Trail Card Game|2-6|30|12|Card|co-op,humor|133|
Story War|2-12|30|10|Party|storytelling,arguing|133|
Dungeons & Dragons Starter Set|2-6|120+|12|RPG|role-playing,storytelling,campaign|123|Plus D&D books on the shelf
Magic: The Gathering|2|20-60|13|Card|trading card game,two-player,deck-building|135|
Pokémon Trading Card Game|2|20|6|Card|trading card game,two-player,Pokémon|136|
Hedbanz: Pokémon|2-6|20|7|Kids|guessing,Pokémon|123|
Cards Against Humanity: Family Edition|4-20|30-90|8|Party|fill-in-the-blank,humor,big group|123|
Cards Against Humanity: Fourth Expansion|4-20|30-90|17|Party|adults only,expansion,fill-in-the-blank|135|Expansion for the original adult game
Cards Christians Like|3-20|30|13|Party|fill-in-the-blank,humor,big group|123|
Bad People|3-10|30-60|17|Party|adults only,voting,humor|135|
Let's Hit Each Other With Fake Swords|3-6|15|7|Party|active,silly,quick|127|
Poetry for Neanderthals|2-12|15|7|Party|word,teams,silly|126|
Exploding Kittens|2-5|15|7|Card|take-that,quick,humor|133|
Zombie Kittens|2-5|15|7|Card|take-that,quick,humor|138|
Cranium|4-16|60|16|Party|teams,drawing,acting,trivia|127|
Guesstures|4-10|30|12|Party|charades,teams,acting|125|Classic teal box
Guesstures (newer edition)|4-10|30|8|Party|charades,teams,acting|127|
Taboo|4-10|20|13|Party|word,teams|129|
Speak Out|4-10|30|16|Party|mouthpiece,silly,teams|129|
Speak Out: Kids vs Parents|4-10|30|8|Party|mouthpiece,silly,teams,kids vs adults|131|
The Buzzer|3-8|20|8|Party|buzzer,quick-thinking|129|
Quelf|3-8|60|14|Party|silly,stunts,trivia|129|
Twister|2-4|15|6|Active|active,classic|131|
The Box of Absurd Obstacles|3-10|20|6|Party|stunts,silly,active|129|
Christmas Scavenger Hunt|2-20|30|6|Kids|holiday,active|129|
Kids Create Absurdity|3-20|20|6|Party|fill-in-the-blank,kid-friendly,humor|131|
Stupid Deaths|2-6|30|12|Party|trivia,dark humor|131|
What Do You Meme?: The Office Edition|3-20|30|17|Party|captions,humor,The Office|131|
Sriracha: The Game|3-8|20|10|Party|card game|132|
Pencil Nose|3-8|30|8|Party|drawing,silly|130|
Face It Challenge (The Tonight Show)|3-10|20|8|Party|faces,silly,Jimmy Fallon|131|
Rapidoodle|3-8|20|8|Party|drawing,speed|131|
Scattergories|2-6|30|12|Party|word,categories,classic|132|
Catch Phrase|4-10|20|12|Party|word,teams,electronic timer|123|
Word Teasers: Riddles|1-10|15|8|Trivia|riddles,brain teasers,travel|123|
Relative Insanity|4-12|30|14|Party|family,humor|138|
The Couples Game That's Actually Fun|4-8|30|17|Party|couples,know each other|138|
Family Night! Coaster Game|2-10|15|8|Party|conversation,coasters|138|
Do You Really Know Your Family?|2-10|20|8|Trivia|family,know each other|136|
Hot Ones: Truth or Dab|2-10|30|18|Party|adults only,hot sauce,truth or dare|136|
Who Killed Mia?|2-8|60-120|14|Puzzle|murder mystery,co-op,digital|137|
The Princess Bride: Prepare to Die!|2-6|30|13|Card|Princess Bride,take-that|135|
Trivial Pursuit|2-6|90|12|Trivia|classic,trivia|130|
The Trivia Game: Old School vs New School|2-12|30|12|Trivia|teams,generations|128|
Are You Smarter Than a 5th Grader?|1-6|30|8|Trivia|kids vs adults,TV show|127|
Beat the Parents|2-8|30|6|Trivia|kids vs adults,teams|126|
Bananagrams|1-8|15|7|Word|word,quick,travel|138|
Scrabble|2-4|60-90|8|Word|word,classic|132|Three regular copies
Scrabble Deluxe Edition|2-4|60-90|8|Word|word,classic,turntable board|132|
Scrabble Junior|2-4|30|5|Kids|word,early reader|132|
Scrabble Slam|2-4|10|8|Word|word,card game,quick|127|
ION: Card & Dice Game|2-4|20|10|Card|dice|127|
Farkle|2-8|20|8|Classic|dice,push your luck,travel|128|
Uno|2-10|20|7|Card|classic,quick,travel|129|
Uno Go!|2-10|20|7|Card|classic,quick,travel|135|
Phase 10|2-6|45|7|Card|rummy,classic|129|
Mahjong|4|60-120|12|Classic|tiles,classic|137|
Double Fifteen Dominoes (Mexican Train)|2-8|45-90|8|Classic|dominoes,trains|123|Cardinal color-dot set
Professional Dominoes|2-4|30|8|Classic|dominoes|123|Puremco extra thick
Chess & Checkers|2|30|6|Classic|two-player,abstract|126|Wooden board set
Poker (500-chip set)|2-10|60-180|12|Classic|poker,chips,casino|134|
Roulette Set|2-8|30|12|Classic|casino|127|
Playing Cards (Bicycle & others)|1-10|10-120|5|Classic|card games,travel|129|Lots of decks: Bicycle, Club Casino, Theory11
Go Fish|2-6|15|4|Kids|card game,early learner|135|
The Very Hungry Caterpillar Game|2-4|15|3|Kids|preschool|124|
Cootie|2-4|20|3|Kids|preschool,dice,building|124|
Pop the Pig|2-6|15|4|Kids|preschool,silly|124|
Operation|1-6|15|6|Kids|dexterity,classic|127|
Pie Face|2-6|15|5|Kids|silly,messy,push your luck|128|
Richard Scarry's Busytown|2-4|30|3|Kids|co-op,seek and find,preschool|127|
Guess Who? Superhero Squad|2|20|6|Kids|deduction,two-player,Marvel|131|
Mini Frisbee Golf|2-8|20|6|Active|outdoor,active|123|Wham-O
"""
def rng(s):
    s=s.replace('+','')
    a=[int(x) for x in s.split('-')] if s else []
    return (a[0], a[-1]) if a else (None,None)
def slug(n):
    n=unicodedata.normalize('NFKD',n).encode('ascii','ignore').decode()
    return re.sub(r'[^a-z0-9]+','-',n.lower().replace('&','and').replace("'",'')).strip('-')
games=[]
for line in RAW.strip().splitlines():
    name,pl,mins,age,genre,tags,photo,notes=line.split('|')
    p=rng(pl); t=rng(mins)
    games.append({"id":slug(name),"name":name,"minPlayers":p[0],"maxPlayers":p[1],
        "minTime":t[0],"maxTime":t[1],"minAge":int(age),"genre":genre,
        "tags":[x for x in tags.split(',') if x],"photo":"IMG_10000141%s"%photo if photo else "","notes":notes})
ids=[g['id'] for g in games]; assert len(ids)==len(set(ids)), "duplicate ids"
out=os.path.join(os.path.dirname(__file__),'..','data','games.json')
json.dump(games,open(out,'w'),indent=1,ensure_ascii=False)
print(len(games),"games")
