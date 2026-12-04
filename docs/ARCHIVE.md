# 奥拉星 live CDN archive

Everything the live game server (`http://aola.100bt.com/play/`) still served
from 2010–2013 when the archive was made, saved byte for byte, plus a dated list of
every path that was asked.

## Layout

| Path | What |
| --- | --- |
| `aola.100bt.com/play/…` | 18,403 files whose upload date (`Last-Modified`) is 2010–2013: 377 from 2010, 4,293 from 2011, 7,854 from 2012, 5,879 from 2013. 1,719 MB. Same paths as on the server. |
| `index.jsonl` | One line per file: path, upload date, ETag, size, SHA-1, SWF format, the SWF's own embedded (XMP) date. |
| `_later/aola.100bt.com/play/…` | 7,213 files that 2012/13 code, manifests or configs refer to, but whose live copy was uploaded in 2014 or later (651 MB). Of the first 5,843, by their own embedded dates: 62 still hold 2012/13 content (re-uploaded unchanged, mostly on 17 Oct 2024), 4,448 are later versions, 1,333 carry no date (503 of them in the old Flash format). A later pass added the battle sprites `fightassets/pet<n>.swf` of every 亚比 of the era (1,483 files, 91 MB): all were re-exported and uploaded again in December 2015 – January 2016, so no 2012/13 copy of a battle sprite survives on the server. |
| `_later/index.jsonl` | Same fields for those. Two lines added later (field `added`): `tasknpc/npc11.swf` (贝鲁特博士, uploaded 30 Nov 2017) and `peticon/peticon1.swf` (兔小子's icon, 5 Mar 2020), which the newbie quest needs and the first pass had missed. |
| `_site/aola.100bt.com/…`, `_site/index.jsonl` | Added later: files of the live server outside `/play/`, with paths from the host: the two 奥拉星 films the 百田大剧场 plays (`shipin/img/1343327424744_.flv`, 奥拉星2周年, uploaded 26 July 2012; `gwActivity/20121227/aola.flv`, the 战队 film, 16 May 2013). 42 MB. |
| `_wayback/…`, `_wayback/index.jsonl` | Added later: pictures of the January 2013 official site from the Wayback Machine (`url` is the raw capture, `…id_/…`): the 奥拉星官方专区 title, the 亚比 panel's background, 百田's games strip and the favicon, which the revival's page uses. |
| `_meta/live-cdn-inventory.jsonl` | All 130,892 paths asked, with status, upload date, size and ETag: 71,073 exist on the server, 59,819 do not. |
| `_meta/live-versiondata.swf`, `live-config.xml`, `start.xml`, `play.html` | The live manifest, config and page of the time, for comparison later. |
| `_meta/report-before-2014.md` | Files and sizes per folder. |

The four indexes (`index.jsonl`, `_later/`, `_site/`, `_wayback/`) are also
kept with the code in `tools/data/archive/`, so `tools/make_aola_archive.py`
can rebuild the archive from a checkout alone.

## Additions

The revival's curation tools took more files from the live server into
`game/` after the archive was made. Each has its CDN path, upload date and
SHA-1 in `game/FILES.jsonl`, and `tools/archive_additions.py` wrote a line
for each into the archive's indexes (field `added`: the date and the
reason). Files of 2010–2013 go to `index.jsonl`, later uploads to
`_later/index.jsonl`, the films to `_site/index.jsonl` and the Wayback
pictures to `_wayback/index.jsonl`.

| Run | Files |
| --- | --- |
| 1 | the 2012 story quests' rooms, music, films and scripts (`tools/story_files.py`); shop book pages and the `plant/y000001–8` trees (`tools/add_later.py`); the theatre films (`tools/theatre.py`); 4 Wayback pictures. 247 lines in `index.jsonl` (48 MB), 332 in `_later` (49 MB) |
| 2 | the 奥拉周刊 from issue 1 (`tools/weeklies.py`: 1,660 pages of 113 issues), the zoo animals' pictures, `zooitem/zooitem1–10`, the later zoo house `furniture/b020000`. 184 lines (77 MB) and 1,604 (168 MB) |
| 3 | the 守护者's pictures `dailyactivity/dailyboss<race>` (27 files, 16 of 2011–12), `music/fightBgMusic1.mp3`. 16 and 12 lines |
| 4 | the 保卫战 games' pictures (`pvzres/`, `guardnutres/`, `seadefendres/`), small pictures of 12 亚比, 舞动全星's songs, two entrance panels, `bumpbilliards/bumpbilliards` (2015), 时空隧道's pictures and panel, the 幻龙星系 quests' scripts and resources. 193 and 28 lines |
| 5 | the 奥拉周刊 issues whole in one file (`weekly/aolaweekly1–20, 22.swf`), pictures of 2011–12 event bosses and 友人契约书's egg film, `petlearning/petlearning192` and `230`, the later 副本 choose panels, `fightassets/pet999`. 33 and 3 lines |
| 6 | battle and 亚比蛋 pictures of 亚比 1–1426 the archive lacked, 斑比向前冲 (2017), 酷跑星世界 (2014–15), `bookfriendclub/seestory` (2011), `library_res/common_res_bubble`, an entrance panel. 1 and 67 lines |
| 7 | 蓝羽灵者's picture and panel (10 January 2013), `stonebosspanel`, the planets' activities (`momekaevolution/*`, `activityres/yalunevolution*`, `bringupres/fishbringuppanel`, `rarepets/raredaheihei`), two 道馆 panels, `tasknpc/npc324` and `npc342`, `scene/aolatreefb` (2021). 7 and 7 lines |
| 8 | modules the 2013 client's code names that `game/` lacked: the 在线孵化 and 离线孵化 panels `pet/peteggonlinenew` and `pet/peteggofflinenew` (7 March 2013), `singleattributearena`, `virtualfight`, `ptower/ptowerpanel`, `giftres/librarypanel`, `weapontower/weapontoweroutsidemanager`, `gameentrancepanel/gameentrance17`, `bariconpanels/zodiacpanel`, `dresstutorial/dresstutorial`, `scene/zodiac/transdoor` (February–December 2013); files asked for in play: `petattribute/attribute28` and `30`, `fightassets/effect31009`, `effect29050`, `effect31029`, `shoot/shoot_effect_2004` (2014–15). Fetched from the live server with `tools/add_later.py`; their index lines are still to be written (`tools/archive_additions.py`) |
| 9 | the 超进化手册's pages `catalog/superevolution1–5` (1–2 of January 2011, 3–4 of 31 January 2013, 5 of 21 February 2013; 3 and 5 from the archive) and the 超进化机 `pet/superevolution` (2015, from `_later`). Added with `tools/add_later.py`; their index lines are still to be written |
| 10 | 天启七星's seven stars (July–September 2014): the panels, films and games of `activityres/activity140704/greedwolfstar` … `activity140926/sevenstar6` beside their code files, and the icons of their 星之力, 魂晶 and 技能石 (`item/view1400`–`view1639`). 0 and 113 lines |
| 11 | 天启四皇's (August–September 2014): 白皇挑战's win films `activityres/activity140808/whitekingchallenge/wkc_winmovie0–3`, 雀皇紫辰's `undeadbird_winmovie_0–3`, 红莲羽朱雀's panels, films and battle titles (`activityres/activity140912/rosefinchsuperevolutionfight/*_fla`), the 星辉雀皇 金装's pictures (`petcard/view801`, `805`, `809`, `813`). 0 and 22 lines |
| 12 | 玄皇挑战's 封印 films (`activityres/activity140926/xhtz/sealmovie0–3`, uploads of 2024). 0 and 4 lines |
| 13 | 龙魂经验迷宫's panels, games and films (`activityres/activity140815/dragonsoulexpmaze/*_fla`, August 2014), 复活神力之月's (`activityres/activity140829/relivegodforcemoon/*_fla`) and 升级果's icon `item/view815` (July 2013, which the archive has). 0 and 8 lines |
| 14 | 凌天霸青龙's stage panels and battle tips (`activityres/activity140822/ultimatebluedragon/ultimatebluedragon_challenge`, `_fighttips`) and its win films (`winmovie0–3`), August 2014. 0 and 6 lines |
| 15 | the 御天四皇 套装 (clothes 3329–3334) and 神武复活纪念翅膀 (3420) of August 2014: `skin/`, `skinicon/`, `skinview/a00<id>` (the views of 2015); 复活神武月's six task films (`activityres/activity140829/relivegodforcemoon/relivegodforcemoon_taskmovie5–10_fla`). 0 and 27 lines |
| 16 | 深海秘境's 手办 `furniture/b000739`, `b000740` and the 球球小黑进化石's icon `item/view1342` (June 2014); 辉刃艾恩's films `activityres/activity140523/hrae/movie0–2`, `movie4` (May 2014; `movie3` is lost, and no code plays it); the icons `petegg/egg<id>` of 37 亚比蛋 the server gives that the January 2013 egg table lacks (LaterEggs: 2013–14; `egg1683` and `egg2085` are lost; 21 of them the archive has, game/ had not taken them). 0 and 23 lines |
| 17 | 天极之岛's 圣域剑地 and 圣域大乱斗 (May 2014): 修纳's and 君芒艾恩's egg icons (`petegg/egg2081`, `egg2099`), the 圣域大乱斗 items' icons `item/view1322–1325`, and 君芒艾恩's 装扮 (clothes 3155, 3156, 3158: `skin/`, `skinicon/`, `skinview/a00<id>`; the view of 3158 of 2015). 0 and 15 lines |
| 18 | 黑翼社's 轰鸣道馆 (November 2013): 莫奈向前冲's game `activityres/activity131128/monaigame/monaigo` (3 December 2013), 鸣之封印's icon `item/view924`, 雷霆's and 万钧's egg icons `petegg/egg1829`, `egg1831` (28 November 2013). All four are in the archive's `index.jsonl` already: no new lines |
| 19 | 双生王国's 双生机甲 (January 2014): 源之烙印's icon `item/view1042` (16 January 2014) and 炽天亚比蛋's `petegg/egg1901` (21 January 2014, in `_later` already). 0 and 1 lines |
| 20 | 密语魔法教室's 魔法脆脆多 `game/magicccd` and 卡夫's 学院地图 `taskres/kafu/kafumappanel` (July 2013); and, kept for later though not rebuilt, the panels, films and games of the activities whose tiles say 这个功能还在修复中 (FILES.jsonl `added`: 保存 (not rebuilt)): 光翼联盟's (`activityres/activity131205/lightcall`, `wingcall`, `leagueguess`, `leaguechallengeback`, `activity130808/swordchallenge`, `activity140227/jiabifamily`, `activity140320/guangyifinal`, `alliance/alliancepanel/alliancepanelcode`, `combat/`), 卡牌达人馆's five, 王子密语学院's 神射手 and 兑换, 王者之域's (`potentialfield/`, `fbservice/fbaolazhanjimainpanel`, `activity130912/godpetspace`), 蓝宝石神宠秘境's `bossseason/bossseason` (its upload of 2026), 王者名人堂's `activity140530/xinghuiend`, 蓝宝乐园's (January–March 2014) and the 道馆 of 2014 (`herotower/ext/`): 110 files of 2013–14 (some uploaded again later), with what their panels open; the later activities those name (2014-11 and after) are left out. 47 and 14 lines (the rest were in the archive) |
| 21 | kept for later, not rebuilt (FILES.jsonl `added`: 保存 (not rebuilt, before 超系) …): every file of the activities of 2012–2013 the archive knows that `game/` lacked (731: those of February–December 2013 whole, the 2012 ones' missing parts such as 四大灵兽终极试炼, 蛋蛋的神奇占卜's panel, 雪球大战's 兑换 and 购买, 三公主's 组队, and the gift bags, 蓝宝石 offers and surveys among them), and what they name, level by level, of before the 超系 era (2015): other activities' panels, 2014's 龙之日记 games (`game/dragondiary*`), 天界十二宫's palaces 9–12's 2014 links, the 2014 files the 蓝宝乐园 panels name (`activity141128/chaosdragon`, `kingepic/upgradetopurpleequip`, `vip/findback`); an activity's file the CDN has only as a later upload is kept as it is. Left out: paths `game/` (or the rebuilt site) has under any version, and 15 later copies (2015–2025) of the game's own panels (`control/`, `pet/`, `talk/`, `vip/`, `onlinegiftpanel/act130822` …), which the running game might load. 1,114 files (211 MB). 191 and 148 lines (the rest were in the archive) |
| 22 | kept for later, not rebuilt (`added`: 保存 (not rebuilt, 2010–2011): named by …): of the 2010–2011 era. Every file the CDN still has from 2010–2011 (the inventory of 2026-10-28) was in `game/` already; what game/'s 854 files of 2010–2011 (周刊, tasks, rooms, 日常活动, 小游戏 …; not its clothes, items and 亚比 pictures) name and it lacked, level by level, before the 超系 era: `aolafight/` (three sites and a film, 2011), `activityres/greendragonpanel` and `xuanwures` (2011), `dailyland/newyear`, `fiercefight` and `lovepetbeariconres` (2011–12), `easygetcrystal/easygetcrystal` (2011), `otherpanel/jingjichangexchange` (the 竞技场's 胜利奖章 exchange, 2012), `springfestvial/zhanshitai` (2011), `control/map` (2012) and `activityres/realname` (2014); most of them are pictures and films without words, so their activities are known only by these names: 14 files (4.8 MB). Left out: 6 later copies (2015, 2024) of 亚比课堂 and the VIP panel. 13 and 1 lines |
| 23 | kept for later, not rebuilt (`added`: 保存 (not rebuilt, before 超系) …): the 冒险协会's and 酷玩协会's 72 悬赏 cards (`occupation/taskpanel1res*`, `taskpanel2res*`, 2012); then what the live CDN still has of the activities [FEATURES.md](FEATURES.md#time-limited-activities-before-超系) lists as not yet rebuilt and of 战队, 兵团 and 师徒, with what their code names, level by level: the 道馆's floors (`herotower/herotowerservice`, its panels, `scene/herotower/fb*tower`), 勇士之塔 and 英雄之塔 (`battletower/`), 大战星空间 (`fightxspace/`), 王牌圣殿's room, 无双神兵塔 (`weapontower/`, `scene/fbshieldtower`, `fbswordtower`), 王者之塔 (`kingtower/`, `scene/kingtower/fbkingtower`), 勇者之路's first chapter and 潜能试炼场's NPCs, 黑炎龙超进化 (`activityres/activity140417/blackdragonsuperevolution`), 龙族力量 (`greendragon/`, 2011), 万圣尖叫塔's room, 我的冒险 (`myadventure/myadventurepanel`, 2011), `pet/petxingpan`, the partly served activities' other files (`aresproject/`, 三公主's and fightpowertrain's films, xuanguang1–2), and `corps/`, `mastersystem/` and `squad/` files with their activities (corpssymbol, corpstreasure, activesnatch). 139 files (21 MB), uploads of 2011–2026: where no older copy is left, the later one. Their index lines are still to be written (`tools/archive_additions.py`) |

The files kept for later (runs 20–23, `added` beginning 保存 (not rebuilt) are not published
(`scripts/build-static.mjs`) nor served by the local server: the game names some of their paths (a
2013 button, a 周刊 page) and would open panels whose server is not rebuilt.

The added files are not in the transfer pieces. `python
tools/extract_archive.py --out <archive folder> --from-cdn` downloads them
(and anything else missing) and keeps each only if its SHA-1 matches.

## How the files were found and dated

Nothing lists old files: the live manifest names only files changed since its
baseline (the original 2011 `scene/restaurant.swf` is in no list). Paths were
gathered from the captured manifests of 2012–2014, the 2013 and live
configs, Wayback Machine URLs, decompiled code, strings inside every SWF
(repeated over the newly saved files until a round found almost nothing new:
1,335, then 530, then 15 files), the 2013 material data (clothes, furniture,
items, cards, eggs by id) and numbered name patterns over the 2013 range.
A later pass added the clothes file names of `ClothesPartsDatas` (35 more
files from 2011: the scene skins of the following 亚比, such as
`skin/a000123.swf` for clothes 20123, which are not named after their id).

Each path was dated with a HEAD request. The CDN keeps the original upload
date: `skin/a000002.swf` shows 27 December 2011, the same day as the date Flash
wrote inside the file. Across the 16,158 saved SWFs that carry such a date,
none is later than its upload date beyond the one-day difference between China
time and UTC.

## Re-running

```bash
python tools/live_archive.py candidates …   # see the tool's help; sources as above
python tools/live_archive.py head --candidates candidates.txt --log head.jsonl
python tools/live_archive.py fetch --log head.jsonl --out archive --before 2014-01-01
python tools/live_archive.py report --log head.jsonl --index archive/index.jsonl
```

A later run that finds an ETag different from `index.jsonl` means the operator
replaced the file; the old copy here is then the only one. (Four large later
files, among them `pet/petfightnew.swf` and `map/map.swf`, changed between the
HEAD run and the download; their lines carry `replaced_since_head`. A retried
download appends a newer line, so read each index keeping the last line per path.)

To unpack the transfer pieces on another computer and check every file:

```bash
python tools/extract_archive.py --pieces <folder with archive-*.zip> --out <archive folder>
```

These are 百田's files, kept for preservation. Do not redistribute them.
