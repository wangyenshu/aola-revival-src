# Implementation

This document describes how the revival works: the page, the server
emulator, the rebuilt client and each game system. Building and testing
are in [DEVELOPMENT.md](DEVELOPMENT.md).

## Overview

```
dist/index.html + boot.js
 ├── service worker (sw.js)
 │     answers every request for www.9aola.com, aola.100bt.com and the other
 │     original hosts from dist/files/
 ├── server emulator (emulator.js)
 │     the 2013 game server in TypeScript; saves in IndexedDB
 └── Ruffle (ruffle/)
       runs the original start.swf, which loads the loader, login, play.swf
       and the game modules from their original URLs; the client's socket to
       127.0.0.1:9339 goes through Ruffle's socket proxy to the emulator
       (单机模式, started when it is chosen) or a shared server (联机模式)
```

The client is the January 2013 client wherever its files survive. Where a
module is lost, a replacement is compiled from ActionScript sources against
the surviving 2013 libraries, so that the original modules around it work
unchanged. The server is lost entirely; the emulator answers each request
in the format the client's code reads.

## Rules for every file

1. An original of the 25 January 2013 release, or an older unchanged file,
   is used as it is.
2. A lost module is rebuilt against the 2013 interfaces. Its source says
   REBUILT.
3. A later copy is used only where nothing older survives. Later code is
   adapted to the 2013 libraries; later art and data are used where their
   structure matches. Every later file is listed as such in
   `game/FILES.jsonl`.
4. A value the client does not contain (battle formulas, rewards, levels,
   prices in 星币, the placement of a lost door) is reconstructed from the
   client's tables, later code and dated guides, and marked RECONSTRUCTED in
   the code with its source.

Markers in source comments:

| Marker | Meaning |
| --- | --- |
| REBUILT | written for the revival in place of a lost module or class |
| REVIVAL | an addition of the revival (not in the 2013 game) or a fix to a later file |
| RECONSTRUCTED | a value or behaviour the surviving files do not give |
| LATER | code or art from a file uploaded after January 2013 |
| ERA | code of a 2013 or earlier file, recompiled (for example to fix a fault) |

## Game files

`game/` holds the files at the paths the client asks for,
`www.9aola.com/<path>%3F<version>`. The version is the one in the 2013-01-25
manifest (`versiondata.swf?201301241`) or the loader's default, `1210`.
`game/FILES.jsonl` lists each file with its size, SHA-1, origin and source:

| Origin | Files | Size | What |
| --- | --: | --: | --- |
| `era` | 15,215 | 933 MB | uploaded to the CDN on or before the release, or found to be unchanged older files |
| `later` | 4,073 | 426 MB | uploaded after the release, used where no older copy survives |
| `capture` | 142 | 17 MB | Wayback Machine captures: the boot chain, the 2013 site's pictures, the November 2012 map |

The files come from an archive of the live CDN
([ARCHIVE.md](ARCHIVE.md)) and earlier Wayback captures, selected by
`tools/make_game_root.py`. Curation tools added files later (story quest
rooms, catalog pages, the 奥拉周刊, boss pictures); each addition is listed
with `"added"` in `FILES.jsonl`. The build never downloads game files.

The static build renames `%` to `~` (`start.swf%3F120830` becomes
`start.swf~3F120830`), because static hosts do not serve names with a
literal `%3F`. `dist/files/index.json` lists every file.

## The page

`web/index.html` holds the game in a frame styled after the 2012–13 official
site; `?bare=1` shows the game alone (used by the automated tests).
`web/config.js` sets:

- `bootUrl`: `http://www.9aola.com/start.swf?120830`, the entry SWF;
- `pageScripts`: the original page scripts `qs.js` and `js/aola.js`, which
  provide the functions the client calls through ExternalInterface;
- `hosts`: the original hosts the service worker answers;
- `sockets`: the game server address the client connects to,
  `127.0.0.1:9339`;
- `mode`: `inpage` (the emulator runs in the page) or `server` (sockets go to
  the Node server's WebSocket bridge);
- `date`: none (the game clock is the real time), or the page's `?date=` (a day the clock
  starts at at each page load, for trying a day of the era).

`web/boot.js` registers the service worker, waits until it controls the
page, starts the emulator, loads the page scripts and starts Ruffle with a
socket proxy that hands the client's connections to the emulator. On an
`https` page it rewrites the original `http://` URLs to `https://`, because
the browser would block mixed content before the service worker sees it.
Ruffle runs with `openUrlMode: "deny"`, so the game's links to 百田's pages
open nothing. `?dev=1` enables test commands in the emulator.

`web/theatre.js` answers the client's video calls (`showVideoPlayer` and
others) by opening the game's 百田大剧场 (`control/TheatrePanel`, which plays
the surviving FLVs, and the videos of 奥拉星's site of 2012 and the 三周年 ones by category:
`tools/theatre.py`, their list `tools/data/theatre-shipin.json`; their FLVs, of
img2/img3.a0bi.com, kept in game/, are answered by the service worker as the game's hosts
are). `web/translate.js` is the page's 翻译画面: the game draws its
screen for it (`control/ScreenSnapshot`, the callback `revivalSnapshot`: the stage at
twice its size, grey, its thirds packed into the red, green and blue of one picture,
zlib and base64), and Chrome's Gemini Nano reads the Chinese (the Prompt API's
`LanguageModel` with an image input: the grey picture's four overlapping quarters, each
in a clone of one session, answered as JSON under a `responseConstraint` schema, the text
and its box as [ymin, xmin, ymax, xmax] in 0–1000 and its lines; a passage two quarters
both read is kept once), or, chosen instead or where Gemini Nano cannot run, tesseract.js
(its worker, LSTM cores and chi_sim words copied into `dist/ocr/` by the build: the lines
of one passage put together). Each passage is translated by the browser's Translator API,
else by Gemini Nano where it writes the language; the boxes are laid over the game where
the words were. Without either (Firefox) the boxes hold the Chinese (`lang="zh-CN"`), which
the browser's page translation translates on the computer. The models are asked for while
the click still counts (a first download needs it). `server/test/translate.test.ts` runs
the reading with a stand-in Prompt API. The screens before the game and the account panels are drawn in the game (so
they show in fullscreen): the login's 进入奥拉星 (单机模式 / 联机模式) and 选择奥拉
(`login/StartScreen`, `RolesScreen`), and the 工具箱's 存档 and the 信息卡's
改名字 / 改密码 (`shared/mmo/revival/SavePanels`), with Flash's own dialogs for
the files. The page does their work through ExternalInterface: `web/start.js`
(what the start screen remembers; 单机模式's 奥拉) and `web/saves.js` (存档,
names and passwords), in both modes (the page's own game, or the shared
server's `/__api/`). Ruffle's sockets go to one address, which `boot.js` routes
when the login connects: to the in-page game, or to the chosen server. 单机模式's game (and its
one-tab lock) starts on 选择奥拉's 进入; before that 选择奥拉 works on the page's saves without it
(`AolaEmulator.openSaves`, the same game without its sockets), so 返回 leaves the page as it was
and 联机模式 can be chosen next. A new 奥拉 is made on 新建奥拉 (`login/NewAolaScreen`), in
单机模式 from 选择奥拉 and in 联机模式 from the start screen (the address, the name, the
password twice; `web/start.js` `register`, the server's `/__api/register`), never by a login.
Both ask its 形象 first (我的形象), as 2013's `user/selectavatar` did once the account was made
(百田's 奥拉星注册账号 shows it): the 酷蓝 boy (clothes 126–132) or the 粉雪 girl (92–96, with
粉樱's pink skirt, 1599, as the later copies of her 钻石短裙套装 have lost its skirt). 2013's other
boy wore 炫金 (71–76), whose files are later copies drawn as 酷蓝's: he is left out.
`login/LookView` draws a 形象 as the avatar service's album avatar does (each piece's parts,
`<clothesNo>_B` of `skinview/<file>`, by their place in `SkinPosInfo`), before the game's
services are there; the server makes the 奥拉 in it (`game.ts LOOKS`, `createUser` /
`registerUser`'s `look`). 记住密码 keeps a token of the server's
(`/__api/remember`) in place of the password, and `?pass=` is not read.

### The service worker

`server/src/browser/sw.ts`, built to `dist/sw.js`, intercepts requests for
the configured hosts and answers them from `dist/files/` using
`index.json`: the file with the requested version if it is listed, else the
file of that path without a version. It sets the content type from the
file's real extension (a static host cannot tell it from
`aola.js~3F20121227`), passes range requests on and
answers `crossdomain.xml` itself. Requests for other origins are answered as
missing, so nothing is fetched from other sites. Without an index (the Node
server), it tries each file root in turn. An FLV whose `onMetaData` lacks
`videocodecid` (218 of the theatre's 229 site videos), which Ruffle plays without
its picture, gets it (and `audiocodecid`) from its first video and audio tags as it
is served (`server/src/core/flv.ts`); the files stay as 百田's CDN had them.
`server/src/core/mirrorPath.ts` holds the URL-to-file rules shared with the
build and the Node server (Python copy: `tools/mirrorpath.py`).

## The server emulator

`server/src/` is TypeScript. The same code runs in the page (bundled by
esbuild into `dist/emulator.js`) and in Node (`npm start`).

### Core

| File | Purpose |
| --- | --- |
| `core/emulator.ts` | sessions, transports, the request queue (one player's requests run one after another) |
| `core/framing.ts`, `codec.ts` | message framing and decoding |
| `core/amf3.ts` | AMF3 encoder and decoder for extension calls |
| `core/clock.ts` | the game clock (see "The game clock" below) |
| `core/locks.ts` | work on named things one after another (an account's name, a record everyone writes) |
| `core/addr.ts` | a client's address as the limits count it (an IPv6 one by its /64) |
| `core/plain.ts` | a bounded plain copy of what a client sent, and bounded text of it for logs |
| `core/store.ts` | key-value store interface (IndexedDB in the page, JSON files in Node, a Durable Object's storage on Cloudflare, whose keys are listed a page at a time: its list brings the values); a player's record is made JSON once a save (measured, and written as that text: `setText`) |
| `core/recorder.ts` | logs of the traffic for debugging |
| `browser/entry.ts`, `idbStore.ts`, `shim.ts` | the in-page start, IndexedDB store, the socket proxy for Ruffle |
| `node/main.ts`, `http.ts`, `transports.ts`, `fileStore.ts` | the Node dev server: HTTP mirror, WebSocket bridge, raw TCP ports, the policy file |
| `node/multi.ts`, `cloudflare/worker.ts` | the shared server of 联机模式 on Node and on Cloudflare (docs/MULTIPLAYER.md) |

### The 2013 protocol

`game/sfs2013/protocol.ts` implements the wire format of the 2013 client
libraries (`library/socketserver.swf`, `library/socketclient.swf`), a
variant of SmartFoxServer 1.x: an int32 length, a packet number and a salt
byte from the client, then system messages (login, join room, leave room,
public message, user and room variables) or extension calls
(`XtReq`: extension id, command, AMF3 parameters). Replies to extension calls
are AMF3 objects with a `_cmd` field.

`game/sfs2013/server.ts` is the server: the `aola` zone, rooms created on
demand by name (one per scene; the 沙盒 uses one room per player), user
variables echoed to the room (`avatar`, `p` for the following 亚比, `r` for
the HELLO, `mtype` for 蓝宝石), and dispatch of extension calls by
extension name and command (`PetExtension.54_16`). The variables the server
keeps (`avatar`, `c`, `nn`, `mtype`, `p`, `r`, `hs`, `shoot_effect`, `ms`) are
set only by the server: a client's setUvars of them is dropped. A session's
requests are limited (`RATES`: all of them, extension requests, setUvars, room
joins, and the commands a module bounds with `world.limit`); what is over is
dropped, and a session that keeps on is closed. AMF3 values are bounded in
size and depth (`AMF3_MAX_COST`, `AMF3_MAX_DEPTH`; a reference that would
repeat a value counts as the value).

### Game modules

| File | Commands and state |
| --- | --- |
| `game.ts` | login replies, the player record, inventory, buying and selling, money, the 工具箱, riding, quest items |
| `pets.ts`, `pmdata.ts` | 亚比: creation, stats, skills, experience, evolution, the bag and the 仓库 |
| `battle.ts` | battles: wild 亚比, task 亚比, bosses (a 守护者's forms in a row: `GUARDIAN_RUN`), NPC challenges, 黑星堡垒, 时空隧道, 副本 fights, the 沙盒; a battle stood for so many rounds (`Battle.insist`, `Battle.stand`), looked at as each round ends (`Battle.watch`), a boss's statuses every few rounds, one or all (`statusEvery`) |
| `tasks.ts` | quest progress, steps the server finishes itself, rewards |
| `questfights.ts` | the quests' fights with a character's team (54_22 types 17, 48, 21) |
| `clockstar.ts` | 时钟大殿's three clocks and 泽时进化; 泽分进化 of 飞越时间海 (54e_1 noted, the game's score, 1000 or more, evolves) |
| `house.ts`, `plants.ts`, `zoo.ts`, `eggs.ts` | the 小屋, the 植树盆, the 动物园 and 生态园 games, the 亚比孵化器 |
| `shoot.ts` | 射击 cards and effects (a card's effect worn by oneself, 64_6: 命运玩偶's 厄运) |
| `minigames.ts`, `parkour.ts` | mini game scores, 斑比向前冲, 极限轰炸, 酷跑星世界, the bonus later copies of games ask of later activities (none) |
| `fb.ts` | the 四大副本 |
| `gyms.ts` | the 道馆 |
| `fatedoll.ts` | 命运玩偶 of the 命运道馆: the doll's turns and prizes, the 命运 and what their 好运 pay (the dolls' fights in `battle.ts`, shots through `shoot.ts`, 表情 through the world's chat hook) |
| `planetacts.ts`, `areafuncs.ts` | the planets' activities, the functions of the places; 贝琪的滑翔翼油箱 (beiqi-1–3), 我爱冰凌花 (beanOwner1/2), 小独角兽's minute (addRobotCatch 651 in unicornstar1/3) |
| `sevenstar.ts`, `kingbosses.ts`, `fightking.ts` | 黑暗三连星 and 魔将挑战; 修罗, 凯撒 and 召唤奇灵王; 武神大陆 (their fights through `54_22` and `addActFight`) |
| `wnking.ts` | 狼王再现 and 夜王回归 (February 2013): the 分身's fights, the 光之星 / 幽之星, 召唤狼王 / 召唤夜王, the 终极试炼 |
| `laterquests.ts` | 天启之心's quests' 光明 / 黑暗 scale (141010Task) and the later clothes their last one asks for (not given) |
| `starshine.ts` | 星辉之城's trials of March 2013: 燃烧吧！火星诺, 战斗吧！水星诺, 逆袭吧！数码星诺 (their 徽章 and 数码点, the fights, a 小星诺 into its 星诺, the second round) |
| `xingnuo.ts` | 星辉之城's other 星诺 of March 2013, HolidayExtension: 圣灵星诺 (20130308_SLN*), 前进吧！木星诺！ (20130315_WN*), 机械星诺 (20130315_EN*, its 防御之门 the 54_22 handler 20130315_ENGINNUO, its 力量之门 task pet 11483), 摇滚吧！电星诺！ (130322EXN_*, handler 130322EXN), 奋起吧！冰星诺！ (130322IXN_*, handler 130322IXN: the six 迷阵's guardians, then 冰星诺), 星诺守护 (GodOfXingNuo_*, handler GodOfXingNuo: 太阳星诺, 月亮星诺); a 小星诺 of Lv30 into the line's 小诺 at Lv1 (clockstar.ts evolveAtOne). Their NPCs: ScenePatches (starshinecity1–4) |
| `zodiac.ts` | 天界十二宫: the 天神 of each month (MemberExtension 11_12 / 11_13, a 蓝宝石's), 雷神的试炼 (MA-1228), the seven temples' 试炼 (the 天神 against the first 亚比 alone, three a week; a win raises a 天赋) |
| `yaxi.ts` | 亚希国: 剑圣太白 (太白之剑's 伤害挑战 and its 圣剑之力, the challenge opened with 20, 剑圣太白 and its egg: 130621TaiBai) 人鱼国亲卫队 (体力, its game, the ranks, 居里公主: 20130614_HF), 贝克多芬 (命运钢琴's game, 净化晶石, the six parts: Beethoven_) and 音弗欢乐颂 (the game's 音符, the 乐谱, 音弗 caught once a day: 130614note) |
| `majicorsair.ts` | 麻吉号: 斑比 (its egg; 吃货斑比's 美食币 and 套餐, 假面斑比's 营救 and 赞美, 狂暴斑比's fight; the evolutions, free or for 星币: BanBi_), and the bosses: 战武罗德's two 分身 and the three 刀 (their levels in the fight: 130510roder), 钢炮奥斯卡 and its weapons (130517Franky), 旋风桑吉's five tries a day and its 秒杀 after round 15 (SangJi, `Battle.deadline`) |
| `newheroking.ts` | 六龙星系: 新英雄王大赛's 星之迷宫 (毅力星魂 and 勇气星魂, the 守护者 beaten as task 亚比 (`taskPetWon`), the two 奖励, 甩甩's egg: 130809NewHero_), 疾风之试炼 (疾风幻境's 祝福, 疾风终结者's 伤害挑战 to 10万, its egg: 20130823_WA), 光石之阵's 迷阵 (生命能量, the four 关, 光石 and its 兑换: 131115StoneMaze_) |
| `taolesi.ts` | 小心！桃乐丝！ (炫光森林): 魔法币 and the 营救, the 魔法阵's 宝箱 and 探路狗狗 (130419peach_), 桃乐丝 to catch at its end (54_2, `addRobotCatch`; `Battle.flee`: it runs away after 5 rounds) |
| `childsday.ts` | 缤纷泡泡节 (June 2011), HolidayExtension 74_7_*: 哈哈泡泡街's hide games played today (74_7_11, five a day) and begun (74_7_12), 小飞象 to catch once a game (54_2 449 Lv16, `addRobotCatch`), the lost 六一礼物 never offered (74_7_13) |
| `magiccube.ts` | 魔方迷宫, MagicCubicExtension 90_*: the deepest 宫 and the current one (90_5), entering (90_1), a 宫's nine 方块 (90_2), one chosen (90_3) and what it does (90_4: 绿 up, 红 down, 蓝 a 礼盒 {bn}; 黄 and 橙 a battle through 54_22's type 9090, `addActFight` with `catchable`); 红发战灵 from the 31st 宫 and its egg (`eggNow`) |
| `mseven.ts` | M7星云's return of December 2012: 唤醒传说斗士 (光之能量 into the four 宇宙侠, the 冷却 and its 星币, the day's gift, the 小黑侠 that becomes one, m7sc_1–6) and 黑化星宇侠's 封印 (three tries a day, 54_22 type 30, or 150 星币 for the egg, m7sc_11–13) |
| `lightgym.ts` | 光明道馆: 幻光's 踢馆 (54_2 raceId 12567: 幻光 Lv100 in a team's battle, or a player alone against it; the stone after a win and the 名人榜, 20121123light_C) and 友情的试炼 (54_22 type 89: six rounds with the chosen 伙伴, their chances bought, the run's time and 奖励, 20121123light_F/B1/finBattle) |
| `blackwing.ts` | 黑翼社's 瞳术道馆 and 纵星道馆 (November 2013): 挑战瞳灵 (瞳术封印's seals and blessing, 天怒 and 天煞 before 瞳灵, 131108EDC_*), 灵兽保卫战 (game/linthrowball's 奖励 and its wait, 131108EDG_*), 天怒挑战 (the drawn round and 法杖 as a boss trait, 星焱碎片, 131101RS_*), 天煞挑战 (its helpers beaten, then beside the player in a team's battle: addTeamFight "handler:131101SHC_f", 131101SHC_*), 疾星特训 (星仔 and its 等级, 天赋 and 学习力 特训, 131115Star_*), 开启六芒星阵 (rounds, time and 排行, 131122SAS_*) and 挑战星皇 (its four 星神 as traits, 131122SOC_*); the 黑翼勋章 |
| `towerfloors.ts` | 时空隧道's floors (battle.ts TowerExtension 56_*): those players' videos show (TOWER_SEEN: each floor's battles, a battle's 亚比 one after another as Battle.foes, its level; the record's en keeps each battle's 亚比 "96,99,105", its first the floor's icon, and lv their levels), the levels and 晶币 elsewhere, the BOSS厅 every fifth floor and its chest (towerChest; 经验 to the 经验分配器), the last floor 45 (a record beyond it brought back) |
| `hongming.ts` | 黑翼社's 轰鸣道馆 (November 2013): 雷霆挑战 (its 图腾's seals taking 雷霆's 绝技 away, the 对战祝福 of 鸣之封印, 131129LTC_*), 轰鸣之力 (雷霆 and 万钧 against a team: addTeamFight "handler:131129LTC_ft", only with two of the team in the room), 万钧挑战 (131129WJC_*), 莫奈向前冲 (its game's 鸣之封印 and 晶币, the wait, 131129MNR_*) and 莫奈的强者之路 (the 分身, the 试炼 told by the panel, by a game's end (hongMingGame, from ScoreManager.increaseScore), by 勇士之塔's layers passed (tally btower:0:<layer>), 时空隧道's wins by floor, 模拟对战's floors won (tally vfight:<floor>) and the 守护者's wins counted since the 试炼 was drawn; 莫仔 or 莫奈 given, 131129MNC_*) |
| `twinmecha.ts` | 双生王国's 双生机甲 (January 2014), both forms (TwinMechaForm: 炽天's DoubleChallenge2, 擎空's DoubleChallenge): the free tries and the 星币 ones (_InformBuyResult), the 亚比 by 难度 (擎空's round limits: Battle.flee with fleeText "目标未达成"), the tokens of a win or a loss (_InformDrop), 源之烙印's purchase, and the egg exchanges (57_8 id 475 and 474, before them the other exchanges) |
| `doublelive.ts` | 双生进化 (January 2014; HolidayExtension 140124FatherSky_* 双生觉醒, 140124NakedChat_* 双生合体): the progress, the day's tries and a fight paid in 星币, 觉醒 and 精魄 for 星币, the two sons for 星币, the fights (handlers 140124FatherSky_f and 140124NakedChat_f {n}: 亚比 lent through ActFight.lent, 疾's deadline, 霸's killEvery, 源's healEvery with its own words and Battle.merge, the lent pair becoming the 合体 at round 10), 双生合体's 精魄 chances by the day's misses (140124NakedChat_end {p}), and the 合体 (the master reborn as the new species at Lv1: exchanges.ts evolveAtLevel1; the other removed) |
| `lightdragon.ts` | 光龙之子——圣·天伊 (January 2014; rayDragonS-0 to -8; handler:hld.rayDragon1, a team's battle with a partner each side; hld.rayDragon2, hld.rayDragon3): 伊乐's egg for 星币, the partners called (at random or chosen) and their rest, 圣·天伊, its 分身 (the 本体's fall ends it) and its 光龙态 (five tries a day) for 伊乐进化石 (1039, `LIGHTDRAGON_ITEM_ROWS`; petitems.ts's `REBIRTH_STONES`: 伊乐 into 圣·天伊 at level 1) |
| `duoduoluo.ts` | 冰龙之子——冰罗皇 (December 2013; 131227MML_panel, _seal, _buy, _buyCD, _buyToken, _game, _more; 131227MML_f): 多多罗, 冰罗皇 and 冰龙态 in turn for 多多罗's egg, each with its trait and its 冰印 (994, `DUODUOLUO_ITEM_ROWS`) undoing it, each passed for 星币; the 收集冰印 game and its rest; battle.ts's `boss.healEvery` (体力 back every N rounds, the player's 亚比 stopped) |
| `kapite.ts` | 影龙之子——帝卡降临 (October 2013; 131018SD_panel, _buy1–3, _lefttime, _quiz, _buff, _log1; 131018SD_f1–f3): 卡皮特's 伤害挑战 (50000 体力 in 20 rounds, then 秒杀), 帝卡's two 影子 (the second within three rounds), 影龙之身 (BOSS绝杀 every five rounds, eight tries a day) for 卡皮特's egg; each passed for 星币; the 战斗祝福 (the quiz) and their blessing |
| `yanyang.ts` | 炎龙之子——炎·阳！ (September 2013; 130927FS_1–_4, 130927FS_f): 炎·阳, 炎王 and 炎龙之身 in turn, each beaten or bought for 星币, the third for 炎·阳's egg; the 祝福 for 炎之能量 (859, `YANYANG_ITEM_ROWS`) and their blessing on the player's 亚比 in these battles |
| `lingshou.ts` | 灵兽宫主——苍穹圣龙 (March 2013; HolidayExtension LSG0305-1, -2; holiday.LSGAct): eight challenges a day, the four 分身 beaten for the day, the 宫主 with the 守护 of those not beaten (lordBoss), its egg once, the 终极试炼 (five a day) for 苍穹瞬光 (854, its SkillStone in petitems.ts), 星币力量 for each |
| `herotower.ts` | 火之道馆, 木之道馆, 水之道馆 (July 2013; HolidayExtension 20130712_FT1–FT7, FH1, 20130719_WT1–WT7, WH1, 20130726_WAT1–WAT7, WAH1; handlers 130712firetower, 130719woodtower, 130726watertower and the 神兵's 130712firehero, 130719woodhero, 130726waterhero; SynthesizeExtension 57_8 formulas 415–426 and 57_10's limits): each 副本's run (floor, 积分, 强化, revivals, 祝福, doors, the chosen and the trainers' 亚比), the 印 on leaving, the tries a day, the 神兵, the 英雄排行榜 (herotower/board, kept for everyone). The client: herotower/herotowerservice and the room panels herotower/ext/* renamed to LaterHub (LaterServices loads the service's module for the later IHeroTowerService; IPetPackageService is the 2013 PetPackage), 幻木迷宫's recureAllPet(callback, true) one argument fewer (abc_rename --drop-arg); play.swf's mmo.interfaces.herotower, mmo.play.scene.SceneContent (ON_LOADING_SCENE carries it), and the pieces whose art file is lost (mmo.herotower.*: the floors' 亚比 and trainers by their peticon pictures, the bars, 幻木迷宫's floor films; mmo.revival.tower.TowerArt); the floors' rooms fbfiretower, fbwoodtower, fbwatertower in the config overlay |
| `snowvillage.ts` | 雪人村落 and 雪人祭坛 (2012; PeriodicActiveExtension 91_24–91_27, 91_29): 雪地探宝's 铲子 and what they dig, 熔铸灵石, 雪人跳舞's 魔力星星, 召唤英雄亚比 |
| `fourbeasts.ts` | 四大灵兽 (the re-run of September 2013's code on the 2012 panels): 54e_29 (the 灵兽 had), the FourEgg fights and their eggs once, the 宝玉 used (SynthesizeExtension 57_12, 57_13, PeriodicActiveExtension 91_28), 玄武 for 星币, the 终极试炼 refused (its 装备 in no 2013 table); the 宝玉's price in the shop (game.ts) |
| `yile.ts` | 伊乐's 六龙试炼 (December 2013; HolidayExtension 131227DemonTrial_* and the 冰龙 game's SeaIsland_1–5): each 试炼's state (火种, the quiz's stages, 冰龙's best grade and tries a day, 巨龙's levels, 光之力 by score), its 星币 ways, its 奖励 once, 伊乐亚比蛋 at the last |
| `blackdragon.ts` | 黑炎龙 (January 2013; the panel of 2015's HolidayExtension BFJ150123_m and _w, handler BFJ150123): beaten or bought, its egg once |
| `aotian.ts` | 希望之神—奥天 (August 2013; 130830AT_panel, 130830AT_buy): 帝刃 and 圣盾 (handler:130830AT_brother, a team's battle; alone, 帝刃), 霸羽灵者 (130830AT_fuse) and, once both are passed, 奥天 (130830AT_at) for its egg; each passed for 星币 (120, 180, 250) |
| `aotiansuper.ts` | 奥天超合体 (June 2014; HolidayExtension 140620SAT_*): the 挑战 reached, the day's tries (the 挑战 and each 支线), 剑之力 and 盾之力, 同步能量, the 支线's 能量 and 亚比, fights of handler 140620SAT {i} (a team of foes through ActFight.team; each end's 140620SAT_end {n, x, m}, what a loss brought), 星币战胜, 一键通关, the 合体 (doublelive.ts fusePets) and 圣帝巨刃 (a LATER_CARDS 战术卡) |
| `hdwdsl.ts` | 海盗王的试炼 (蒙奇 / 王者蒙奇, May 2013; HolidayExtension 20130531_HZW1–HZW9): 初级试炼 (8 木桶小怪, each a real win or catch: tally beat:1554 / catch:1554; 斑比向前冲 800 and 海灵灵大作战 500: game marks), then three tasks a day, each 30000 专属经验 (or 10 星币): 航海任务, 时空隧道 floors passed alone (towerclear), 魔方迷宫 wins (cube) or 模拟对战's floors won (vfight:<floor>), and a scene task (FIGHT_WITH_NPC_TEAM 46 and 47, added with questfights.ts addNpcTeam; or 狗狗之家's dogs, zoo:31–34), the counted ones told as they happen (tally.ts watchTally / tallyTold: _HZW9, _HZW5); the trial 蒙奇 taken above Lv50 as a 王者蒙奇 (_HZW6), the 累积经验 then put into it (_HZW7) |
| `pirateking.ts` | 宇宙海盗王 (May 2013; HolidayExtension 20130517_HW1–HW12): the 麻吉号队员 (eight, each a level and 天赋; three out) lent to the floors' battles (battle.ts Battle.lent / ActFight.lent: the player's side for the battle alone, nothing kept, no award), handler holiday.Haizeiwang513 {index, gate, special}; the floors reached, the 队员 joining, 挑战勋章 (item 784, PIRATE_ITEM_ROWS and the client's LaterItems) and 经验 with their daily caps, 强化 (level, 天赋), the 藏宝库's chests, the bonus rooms' games (HW10, HW11), the captains' eggs |
| `rebornstar.ts` | 重生的星瞬 (October 2014; HolidayExtension Renascence_*): the 星之魂 (its game's Renascence_ge, 星币), the 星瞬 raised (level, 天赋 as pets.ts GENIUS_IV, 学习力) and taken or put back, 强化 with 瞬之魄 (item 1662, REBORN_ITEM_ROWS and the client's LaterItems) or 星币, the fight beside 白皇星焰 (a team's battle with a partner; teambattle.ts TeamSpec.onWin's turns for its 评价, Renascence_fr). Its panels' TipsManager and ServiceContainer are the revival's LaterTipsMgr and LaterServices (rebuild/build/all.sh) |
| `jiujitiantian.ts` | 究极天天 (October 2014; HolidayExtension DayDayEvolve_1–8): the 试炼 reached (0–4, then 5 open and 6 evolved), the 场景亚比 of each 试炼's room counted from a wild win's tally beatin:<room> (battle.ts) since the 试炼 began, the game's end (_6), 星币通关 and 一键究极 (_3, _4), 鸣天's egg (_7), the 究极进化 (_2: 梵天 keeping the 鸣天's level, 天赋, 学习力 and 性格), the share (_8, nothing given); the fights of handler DayDayEvolve (魄月武皇 stood 12 rounds by Battle.insist; the two 梵天 their skills; 梵天 5 tries a day; the 挑战祝福 on the player's 亚比). The 副本 rooms are config rows jiujitiantianfb0–4 with wild 亚比 (tools/data/wildpets-extra.json). Its panels' TipsManager, ServiceContainer, ShowBonusHelper, IShareService and ActShareData, and the game's and films' ProgressFullSprite.lockScreen / unlockScreen, are the revival's (rebuild/build/all.sh; LaterShare, LaterShareService and LaterShareData of play.swf) |
| `tianyulingfeng.ts` | 天羽凌风 (February 2014; HolidayExtension Act140221TianYuLingFengChallenge_1/2/3): the three 挑战's states, 凌风's chain of three (the next expected and its rounds, from the battle the adjust keeps), the day's tries of 翼龙态, 星币通关, the egg; fights of handler Fight140221TianYuLingFeng (Battle.boss.upEvery for the 速度). The panel's StringUtil and ServiceContainer are the revival's (rebuild/build/all.sh) |
| `silverwind.ts` | 翼龙之子—夜羽银风 (February 2014; HolidayExtension silverwind0228-0/1/2): the 银风之力 (of 70) and the day's 收集 fights (handler SilverWindChallenge0: its rounds, read from the battle the adjust keeps, make its 银风之力), 夜羽银风 (SilverWindChallenge1: Battle.boss.healFrac unless a 凌风 is in the bag; the 银风力量 as Battle.bagUp's flat points, its 体力+300 the entries' hp: to the most, and to the 体力 once a 亚比), its egg won or bought |
| `lion.ts` | 炼狱战狮 and 炼狱狮王 (April 2013, re-run September 2013): 唤醒回忆 (20130415lion_get, _finish, _clear, _buy; 20130315LionFight: 炼狱战狮 at 120, 110, 100, 80 as the three 回忆 are done, five minutes' rest after each, its egg won or bought once) and 圣石计划 (130426lion_panel, _put, _win, _evo; 130426lion: 炼狱狮王 Lv100 once 辛巴 is put, the win or 240 星币, then 辛巴 or 炼狱战狮 超进化 once into 炼狱狮王) |
| `yongye.ts` | 永夜三巨头 (February 2013, re-run in November 2013; Challenge3Pet_1–_4): the 之石 of 紫渊, 红魔 and 绿焰 each team win brings (handler:yongye, a team's battle of the three; alone, 紫渊), 5 of a 之石 for its egg once, each egg for 120 星币 once, and what the panel reads (the eggs exchanged, the stones, a purchase made) |
| `leaguechallenge.ts` | 光翼联盟's 联盟福利—神宠回归 (December 2013): 夜兰的试炼 (Z-YeLan-1, -4, -5; holiday.ZombieYL) and 啸天侠的挑战 (skyroarknight-0, -1; holiday.SkyRoarKnight), each egg then 技能石 by fight or 星币 (the state 0, 1, 2 the panels read); 帝刃的净化 (20130809_DA1–DA5; 130809ren, index 0 小刃, 1 帝刃): the day's fights and 祈祷, the 净化能量 to 200 and its 星币, the egg at 200, 帝刃亚比蛋 bought once. The two 技能石 are `LEAGUE_SKILL_STONES` (petitems.ts teaches them; their skills are kept by gen_pmdata.py's --extra-skills) |
| `alliance.ts` | 光翼联盟's 光翼大联盟 (December 2013; LeagueExtension LE_0, LE_3–LE_12, LE_18, and the later IAllianceService's LE_1 join, LE_2 转换联盟, LE_13 one's 联盟 with each 公会's level and 熟练度, LE_15 joining a 公会, numbers RECONSTRUCTED): one's 联盟, 贡献 and 公会 贡献, the 公会 records (`GuildRec`: level, 熟练度, 体力), the 排行榜 (alliance/board, kept for everyone: by day and month, 总贡献 and each 公会), the 排名奖励, the 联盟奖池 (转盘, 彩球抽奖, 补齐彩球, more tries, 兑奖 with its weekly and once-only limits), `addContribution` for the 公会; its items (`ALLIANCE_ITEM_ROWS`), the two 战术卡 of June 2013 worn with their numbers but not dropped (petcards.ts `WORN_LATER_CARDS`), 加比's 进化石 (`ALLIANCE_EVO_STONES`, 使者加比's a rebirth) and the 天赋 fruits (petitems.ts `GENIUS_FRUITS`). The client: alliance/alliancepanel/alliancepanelcode renamed (ServiceContainer to LaterHub, TipsManager to LaterTipsMgr, lockScreen / unlockScreen to show / close, AvatarInfoUtils to LaterAvatarUtils); play.swf's mmo.interfaces.alliance (the later interfaces) and mmo.revival.alliance (LaterAlliance: LeagueExtension given ExtMap number 80, the server's protocol.ts naming it; LaterAllianceOccupation, which hands out each 公会's proxy); LaterItems, LaterClothes and LaterCards rows for the prizes; SurveyExtension addFeedback (game.ts) for the 公会 建议 |
| `trainer.ts` | 光翼联盟's 训练师公会 (December 2013; LeagueExtension LeagueTOR_1–12, LeagueTCommonR_1, LeagueTCR_1–4, LeagueTDTR_1–4, LeagueTXDR_1–3; numbers RECONSTRUCTED where the panels do not have them): 体力, 训练师升级课程, 训练师日常任务 (counted by tally.ts: GAME_MARKS for 斑比向前冲, 飞天独角兽, 路比跳音符, `beat:` and bossWins), 训练师基地, 训练师悬赏订单 with 亚比训练乐园 and 我要下单 (the panels' prices); levels by 熟练度 through alliance.ts. The client: alliance/trainer/trainerproxy and scene/alliance/trainerscene renamed (ServiceContainer to LaterHub; the proxy's TipsManager, lockScreen, unlockScreen too), game/matchthreeoftrainer (ServiceContainer to LaterHub); play.swf's LaterTrainerProxy (loads the proxy for ITrainerProxy), ITrainerProxy and IAlchemistProxy, and the later helpers the panels use (Album_Helper, Bedge_Helper, StarBuyPanel, PetIconLoader, DepthManager); IPMOperationData's pmData; the room and the two games (gameTrainerJumpFireRing, gameMatchThreeOfTrainer) in the config overlay; SceneManager.loadGame closes the panels left open as a game comes |
| `alchemist.ts` | 光翼联盟's 炼金师公会 (December 2013; LeagueExtension LeagueACR_1–4, LeagueADTR_1–3 and its LeagueADTR_n, LeagueAGMR_1–2, LeagueARBR_1–3, LeagueAFR_1–5, LeagueAOR_1–9, LeagueACommonR_1; numbers RECONSTRUCTED where the panels do not have them): 体力, 炼金师升级课程, 炼金师材料任务 (the day's deeds counted through tally.ts `watchTally`: `zooput` from zoo.ts, `gather:<item>` from game.ts's MaterialExtension 14_11, `beat:<race>` from battle.ts, now told to watchers), 材料大抽奖, 材料大收集, 魔法炼金炉 (`FODDERS`: the 配方, times and levels of Alchemist_FodderConfig), 炼金师悬赏订单 and 我要下单 (`AC_PRICES`); its items (`ALCHEMIST_ITEM_ROWS`; petitems.ts: the 迷你双倍经验器 as a 双倍经验器 of 10 wins). The client: alliance/alchemist/alchemistproxy (ServiceContainer to LaterHub, TipsManager to LaterTipsMgr, lockScreen / unlockScreen to show / close) and scene/alliance/alchemistscene (LaterHub) renamed; play.swf's LaterAlchemistProxy (loads the proxy for IAlchemistProxy), AlchemistFodderTips (the proxy's addFodderTips) and TimeText_Helper.setLongTime; LaterItems rows for the 材料 and cards; the room and its game (gameAlchemistGoldPitman: alliance/alchemist/alchemistpitman) in the config overlay |
| `combat.ts` | 光翼联盟's 战斗力号 (combat/mainpanel; HolidayExtension 131220Combat_p/e/s/c/ex/b/a, 140103SpecialityCombat_ei, 130906G_panel/power/buy/bu/bfu/bwd/top; numbers RECONSTRUCTED where the panels do not have them): the 经验舱 (its hours, 关, kept 经验 and its absorbing, 冷却弹 and 重磅炸弹, `COMBAT_ITEM_ROWS`) and the 天赋舱 (天赋培养: 能量, free and 星币 rises, the 星币 prices of GEMainPanel (`geniusPrice`), the two lists kept for everyone under combat/genius-top). The client: combat/expcannotstop/panel renamed (ServiceContainer to LaterHub, lockScreen / unlockScreen to show / close), activity131219/geniusedify/gemainpanel (lockScreen / unlockScreen); play.swf's mmo.common.pet.PetLimitData and mmo.interfaces.scene.ISceneExtInfo (SceneExtInfo implements it); LaterItems rows for the 冷却弹 and 重磅炸弹; the 联盟 room's 战斗力号 tile no longer in ScenePatches' ACTIVITY_SOON |
| `battletower.ts` | 勇士之塔 and 英雄之塔 (battletower/battletowerservice of October 2013 and the rooms' panels battletower/ext/*, copies of 2016; HolidayExtension warriorT-1–6, the fights of handler holiday.WarriorTower): BattleTowerConfig's layers and 亚比 (`TOWER_LAYERS`, `TOWER_PETS`: a tower form, variant × 10000 + species, at its level), the run (layer, the holes beaten, passed once its condition is), the highest layer of each tower, the gift layers' 经验 (to HELLO's 经验分配器) and 晶币 once a day, 魔剑守卫 Lv60 and 冰刃侠 Lv80 for the towers passed. RECONSTRUCTED: the forms fought as their species; 英雄之塔's 天赋 and 学习力 layers' 亚比 (`towerBuild`); the gifts' amounts. The client: battletower/battletowerservice renamed (ResScheduler to ResLater), the entrance panels (ServiceContainer to LaterHub, ResScheduler to ResLater, SundriesClient.logEvents to logOpen, 勇士之塔's TipsManager to LaterTipsMgr, the towers' rooms of 2014–15 upgradeisland1–3 to 试炼平台, 挑战平台 and 王者之域); play.swf's mmo.interfaces.battletower (IBattleTowerService, loaded by LaterServices, and BattleTowerType) and the lost art the service takes from the domain (mmo.battletower.{braverytower,herotower}.MainControlSprite, PetInfo, PetButton_<form>: mmo.revival.battletower.BattleTowerArt); pet/pmservice maps the 40 tower forms to their species' rows (BOSS_FORMS); config rows fbbraverytower and fbherotower |
| `fightxspace.ts` | 大战！星空间 (fightxspace/fightxspace, April 2014 in its copy of November 2014; HolidayExtension 140404XSpace_panel/start/go/rand/up/top, _win sent with a win; the fights of handler 140404XSpace): the run (floor, won, 星能 now and got, 强化 points, the five floors' 星能), the tries a day, FightXSpaceConfig's floors' 亚比, 强化 (`FX.upValues`, prices) and boxes' 晶币 and 经验 (`FX.boxes`), the day's records of each five floors, the day's list kept for everyone under fightxspace/top. A run's 强化 is `Battle.mineAdd` (battle.ts: points on each of the player's 亚比 that comes out, `mineUp`; its 体力 shown by hpAdd). RECONSTRUCTED: `levelOf`, `powerOf`, the tries, the grades offered. The client: fightxspace/fightxspace renamed (SimpleCustomLoader to SimpleCLLoader, ResScheduler to ResLater, ArtNumberManager to LaterArtNumber, StringUtil to LaterStringUtil, TipsManager to LaterTipsMgr, lockScreen / unlockScreen to show / close); play.swf's later ResParams.create (a file without a class; ResLater loads it with the 2013 loader's "" name), SceneBase.removeWalkAres and mmo.play.activityfollow.ActFollowPlayerManager; config row fbfightxspace |
| `weapontower.ts` | 无双神兵塔 (weapontower/weapontowerservice of October 2013 and its outside panels; HolidayExtension 20130802_T1–T13, TA14; the fights of handlers 130802weapontower, 130802weaponboss and 130802weaponbosswithmy): the towers' floors and run, the 16 亚比 of TOWER_PET_BRIEF_INFO as the player's (`WT_PETS`: form, joins a 神兵, the floor that unlocks it, its 勋章's tower), lent to the floors' battles and to 用双塔亚比挑战 (Battle.lent), their levels and 神兵 forms (30xxxx), the 出战亚比, 勋章 and 充能 of each tower, the shared challenges a day and their purchase, the 神兵守护's wins and prizes (the panels' bonusArr: 小凌, cards 53–56 of petcards.ts LATER_CARDS). RECONSTRUCTED: `WT.foes`, `floorLevel`, `floorBonus`, the towers of the 亚比, `WT.timesADay`, the 神兵 forms' and 凌霸's strength. The client: weapontower/weapontowerservice renamed (ResScheduler to ResLater, NO_FIGHT_BONUS_PANEL to NORMAL, recureAllPet of one argument), weapontoweroutsidepanel (ServiceContainer to LaterHub, ResScheduler to ResLater, TipsManager to LaterTipsMgr, SpecialMessageDialog to LaterSpecialDialog, logEvents to logOpen, NO_FIGHT_BONUS_PANEL to NORMAL), weapontoweroutsidemanager and scene/spacetimechallenge3 (ResScheduler to ResLater; ResLater.getResource the 2013 one); play.swf's mmo.interfaces.weapontower (IWeaponTowerService, loaded by LaterServices; WeaponTowerType), mmo.common.dialog.LaterSpecialDialog, and the lost art (mmo.weapontower.BtnControlSprite_0/1, WeaponTowerPet_<亚比>, movie.GainEnergyMovie_0/1: mmo.revival.weapontower.WeaponTowerArt); control.swf's LaterCards 53–56; pet/pmservice maps the 26 forms to their species' rows; config rows fbshieldtower and fbswordtower |
| `kingtower.ts` | 王者之塔 (kingtower/kingtowerservice of January 2015, its floor scene/kingtower/fbkingtower of October 2013; HolidayExtension 131011Rush_panel/start/resume/continue/box/end, _wRank/_aRank, _ePanel/_exchange/_buyToken; the fights of handler 131011Rush_fight {index}): the run (floor, the groups beaten, the seconds before `since`, `since` and `at`: the time from entering to leaving, a window closed without 离开 counted to the last thing done there), the best floor and time, the boxes and 阶 taken today, the 兑换's times (ever and of the week, weeks from Friday: `ktWeek`); `floorGroups` (two groups of `KT_POOL`, 英雄之塔's species, one to six by the floor; the 霜炎法神 alone on every tenth from the 20th), the 霜炎法神's form (`KT.bossMul` by its 阶, its four 技能石's skills, its nick "N阶霜炎法神"); `KT_EXCHANGE` (KingTowerExchangePanel's stuffArr and its pictures' `mTips_<type>_<id>`); `KT_SKILL_STONES` (petitems.ts teaches them); the 排行榜 kept for everyone (`kingtower/board`: id, name, best, the week's base and best). The client: LaterServices loads the module for IKingTowerService (mmo.interfaces.kingtower, play.swf), kingtower/sceners/fastscener first (FastKingTowerUI, FastKingTowerPetNameView, which the service makes by name); ScenePatches' 王者之域 tile asks it; the service renamed ResScheduler to ResLater, the 兑换 TipsManager to LaterTipsMgr (all.sh); PanelPatches hides the 2016 panels' 地狱模式 and 最后一周 badges; LaterItems 872–877 (with the four SkillStone), LaterCards 38, 39, 71, LaterEggs 1766; the config's fbkingtower row |
| `potentialfield.ts` | 潜能试炼场 (activityres/potentialfield: its entrance of April 2014, the rest of October–November 2013; its rooms scene/potentialfield/potentialfield0–2; HolidayExtension APF_panel, APF_I {type}, APF_B {type}, APF_G {type, f}; the fights of handlers APF_fightA / APF_fightS / APF_fightU {index, limit: the bag's places chosen, "n#n#n"}, the 条件 met sent as APF_inform): the 场 passed and the 通关奖励 taken by 试炼 (`potentialField`); `PF_FOES` (the 场's 亚比, told from the rooms' pictures; 生存试炼's 14th a stand-in), `PF_STATUS` (属性试炼: the opponent's statuses within five rounds, looked at by `Battle.watch`), `PF_SURVIVE` (生存试炼: `Battle.stand` and the falls counted on the 亚比 that fought), `PF_BREAK` (突破试炼: `flee` after the rounds allowed, the 亚比 chosen lent, `statusEvery` with `all`, the boss's 回复); `PF` (levels, prizes, the 随机性格改造卡); the 排行 kept for everyone (`potentialfield/board`). The client: the entrance panel's TipsManager renamed LaterTipsMgr, its spacetimechallenge9 spacetimechallenge4 (the 2013 王者之域), recureAllPet's two arguments one (all.sh); PetUIService's showPackagePetMutiSelectPanel ("只能选择N只亚比上阵", petui's `later` and public), its SELECTPANEL_OK with `pids`; PanelPatches' 通关奖励 (the 10 场 特性 rows: 这个功能还在修复中); LaterEggs 1525, 1527; the config's potentialfield0–2 rows |
| `virtualfight.ts` | 模拟对战 (virtualfight/virtualfight, virtualfightswitchpet, rankpanel; the temp scene fightlab, 模拟对战空间; LabExtension 102-1 … 102-8 of VirtualFightClient; the battles of startFight(1024), PetFightTypes.VIRTUAL_FIGHT, through `addActFight`): the highest floor reached, the best 连胜 and its time, the run (floor, one's three, the floor's 选手's three, the last beaten for 换亚比, wins, 积累经验, start); `VF_PETS` (VirtualFightConfig.petData's 68 and their skills: skillData four by four for the first 50, its "12024 寄生种子" read as 12022), `vfPet` (the 亚比 as a PetRecord: pmList's raceId 100000 + the species, the stats sent as ba), `VF` (floors, start floors, the 选手's strength by their rank); one's three lent (`Battle.lent`, ids `VF.lentBase` + id), the 选手's first the wild 亚比, the other two `Battle.foes`; a floor won counted (tally vfight:<floor>, told: hongming.ts, hdwdsl.ts, unions.ts); the 排行榜 kept for everyone (`virtualfight/board`, each row's values before the day kept as `shown`). The client: ScenePatches puts 裁判 (NPC 439) in 挑战平台 with the choice 模拟对战 (MENUS, `revival_virtualfight`), which does the scene's own showLayerSelectPanel |
| `wayofwarrior.ts` | 勇者之路's first chapter (activityres/activity140313/wayofwarrior; HolidayExtension heroRoad0314-0 … -5, the fight of handler hld.roadofhero {ci, id, t}, its 亚比蛋 pushed as heroRoad0314-egg): the 领主 beaten, their 宝藏 taken, 勇者宝箱 taken (`wayOfWarrior`); `WOW` (the 领主, their levels and eggs, 宝藏 of BoxRes0's frames, the 推荐BOSS克星 and their prices, 勇者宝箱), `wowKeys` (勇者之匙: the first six beaten; the 勇者神殿's). The client: ScenePatches opens 试炼平台's btnWarrior and takes away 勇者神殿's btnNext; PanelPatches keeps the map's 下一章 away; the map (mainpanel, the copy of January 2015) with ResScheduler → ResLater and SimpleCustomLoader → SimpleCLLoader (all.sh); SceneItemClickHandler's later showFirstMovieEndAndShowPanel (WayOfWarriorManager); ShowMovieOrCartoonHelper and KMPlayer close a film of pages at an empty last frame; LaterEggs 336, 1635, 485, 1083, 666; the config's wayofwarrior0–6 rows (the live config's); wildpets.json, WildPetLocationMap and tools/data/wildpets-extra.json: the five lands' 推荐BOSS克星 at the later map's points |
| `yayale.ts` | 伢牙乐龙年大庙会 (the room scene/templefair, activityres/yayaleservice, yayalemsgpanel, yayaleawardpanel, yayapanel/yayadancepanel; PeriodicActiveExtension tooth_1 … tooth_6, the push toothDanceGame; GiftBagExtension 68_3, the packs' codes, all refused): the small tasks' 抽奖机会 (once a day each), the 转盘's prizes (ten turns a day), 伢牙保卫战 in the room's variables loc0–loc2 and dance (`World.setRoomVars`: the room's members told), its dance's chance and 晶币 (`yayale`). RECONSTRUCTED: the prizes' odds, the dances paid, a dance with fewer than three after DANCE_WAIT_MS |
| `planechess.ts` | QQ星酸牛奶飞行棋 (the room scene/milkpark, multiplayergame/multiplayergameservice, game/planechess; PlaneChessGameManager: the MultiplayerGameClient's tables getGameTableList, joinGameTable, exitGameTable, gameReady, gameTalk and the game plane_0 … plane_2, plane_13, pushed plane_10 … plane_12, onGameAllReady, onGameOver): each milkpark room's four tables, the board played as the page plays it (`moveChess`: take-off, jumps, flights and their kills, landings that send home, the home way), the 酸奶 on the ring and the QQ星米奇 / 米妮酸牛奶 given at the end, players leaving (a watch on a page that stops). RECONSTRUCTED: the 电脑 players (`aiPick`) that take the free seats of a waiting table after AI_FILL_MS, a 6 rolling again, the first player, the 酸奶's squares, the score |
| `domain.ts` | 地盘争夺赛 (January 2013, game/zillionaire2): its 道具 bought, a won game's 宝箱 (a game begun long enough ago, ten a day) and the 超级奖励's catch fight (type 99, handler domainBattle, the 亚比 catchable) |
| `aolafight.ts` | 达斯特要塞's rooms (奥拉大战, June 2011: scene/aolafight1–10), SundriesExtension 70_15–70_20: 奥拉大战遗址's film once, the 拼图游戏 and 实验室用品 (1000 and 2000 经验, once a day; the 实验室用品 shut while 扑朔迷离的地图's 974–976 use the cupboard), 珠宝室遗址's five 金块 (200 晶币 each, each day). RECONSTRUCTED: the daily limits. |
| `casekill.ts` | 幻象格杀者 (September 2013, 幻象海底): the day's draws of its five 幻境, one chosen for 星币, each 幻境 as a boss trait or the bag's stats (statusEvery, mineHeal, bagUp), the 奖励 at 1, 3 and 5 wins or for 星币 (HolidayExtension Killer_1–4, fight handler killer0913) |
| `godice.ts` | 神兵浮岛's 神兵合体 (July 2013): 神兵小盾 (元素, 小盾's level, its five foes, 130712Shield_*), 小盾进化 (神兵阵's 神兵之源, 圣盾's weakenings, the evolution, StShield_1–9), 小奇凌强战 (its game's wins, 130726Power_*) and 圣盾奇凌王合体 (水晶 from 收集水晶's game, 圣盾奇凌王's 攻击 and 防御, the 合体, 130726Fuse_*) |
| `macross.ts` | 时空要塞's activities of April 2014: 裂空菲洛 (its 试炼, the first two team battles with a helper, the third's 转换空间 as a boss trait, skysplitfl0411-*), 菲洛的迷阵 (mazy.ts, StrongerFeiluo140404_*), 乐酷乐酷 (方块能量, its parts, 140404Cool_*), 暗影匣 (暗影流沙 and the 沙漏, 140425DarkSpirit_*), 帝夜奇纳 (its three 幻境, the first two team battles with a helper, KingNight140425_*) |
| `holyarea.ts` | 云空之国's activities of May 2014: 盼达博士的心愿 (数码能源石, the four areas and their 奖品, the 专属紫装, PandaDoc_1–5), 斗士豪达 (its four 历险, 140509FighterHaoDa_*), 数码迷城大冒险 (the 实验室's times and floors, 实验室奖章 and its 兑换, 140509DM_*), 艾恩皇子的复国之路 (its four 篇章, 艾恩's levels, KingBack140501_*), 极影艾恩 (极影之力, the three 试炼, the 数码进化, 140509AynEvo_*), 圣纹艾恩 (昼夜灵力 from 飞翔的艾恩, the 圣纹爆发's level and 天赋, 140516HolyAyn_*), 天极宝藏洞 (its floors, 石台, 石板, BOSS and 宝石, 140516Hole_*), 天极鲸 (its three 考验, 140516Whale_*), 荒之雪原大冒险 (the room's 封印, its game, 抽奖 and 兑换, SnowLand_*), 烈魄——剑魄之炼 (苏醒之力, the 剑之试炼 and the 奖励, SoulBlade_*) |
| `mazy.ts` | the 迷阵 of MazyPassPanel and CollectBubble (生命能量, the 关's bubbles, the prizes): 光石之阵's (newheroking.ts) and 菲洛's (macross.ts) |
| `xieling.ts` | 魔戒邪灵 (April 2013, its September run, 魔戒大殿): the day's tries, its egg won or for 星币 (HolidayExtension 20130426_XL1, XL3, fight handler holiday.xielingboss20130426) |
| `apocstars.ts` | 天启七星 (July–September 2014, 天启神界): the seven stars' 亚比 raised in their 星阵 (能量强化 with 星之力 or 星币, its level, 天赋 and 学习力), the 星图's nodes (the 灵 with its gift, a team's battle with the star beside the player, the star alone against its 魂; or 星币), 能量收集's games and their wait, 领取 and back, the last four's 境界突破 with 魂晶 and the 技能石 (HolidayExtension 140704Wolf_*, 140711TX_*, 140718TJ_*, 140808WQ_*, LZ140822_*, 140912WQ_*, 140930YG_*) |
| `sihuang.ts` | 天启四皇 (August–September 2014, 天启神界's 白皇殿, 龙皇殿 and 雀皇殿): the hub of the eight 亚比 (HolidayExtension 140808FKC_*), 白皇挑战 (its 血量 and their regrowth, the stages' fights, 星币扣血, 加血, 一键: 140808WKC_*), 龙皇挑战 (木人桩's 伤害挑战, the three, 暗行罗刹, 龙皇辉斗 five times a day, 龙皇祝福石, 通关券, 星币: 140822DE*), 雀皇紫辰 (four 封印, the egg, 史诗挑战's 史诗能量 and 金装: 140912BK*), 红莲羽朱雀 (four fights, one held 10 rounds and one with a 红莲羽朱雀 lent, 星币, 通关券, the 究极进化, a 朱雀幼灵: URF-140912*), 玄皇挑战 (three 元素 and 玄皇耀凌, Battle.boss.element: 140926XHC*), 断海流玄武 (the 抽取 of six 试炼, 问答, fights, 星币, the 终极试炼, the 究极进化, a 玄武灵兽: XWU-140926*), 凌天霸青龙 (four 封印, one a team's battle with the 灵兽 beside the player, the 究极进化, a 青龙幼灵: 140822GDEE*) |
| `dragonmaze.ts` | 龙魂经验迷宫 (August 2014): 探索 a day, the 迷阵's 宝箱 and 龙皇's 谜题 (猜拳, 背影, 天天) judged by the panel's pictures, the 可吸收经验 into a 亚比, 周六日's 升级果 (HolidayExtension DSM-140815_*) |
| `relivemoon.ts` | 七天奇迹·复活神武月 (August 2014): four kinds of 任务 a day and their 贡献 (a film, the quest 神武月陨落, a 祈福 on the world's wall, a room come into: a join hook), the 纪念翅膀 (HolidayExtension 140829KMR_*) |
| `deepsea.ts` | 深海秘境's activities of June 2014: 小黑快跳 (彩贝 and the day's four prizes), 球球小黑奇妙冒险 (球球能量, the first prize and the day's), 骇客小黑数字迷阵 (2048: 限时模式's 经验 and wait, 2048模式's list for everyone) (HolidayExtension 140606BJ_*, 140613BBB_*, 140620HackerBlack_*) |
| `hrae.ts` | 辉刃艾恩！神兵合体！ (May 2014): its three 试炼 (Battle.boss downEvery, reviveHeal; the foe's Fighter.revive), 星币 passes, 神兵合体 (an 艾恩 and a 烈魄 into 辉刃艾恩) (HolidayExtension 140523HuiRenAyn_*) |
| `shengyujiandi.ts` | 圣域剑地 (May 2014): 修纳's four 领域 and their fights (狂剑之域's three 批 in one entry; 剑心之域 in its 圣域), 星币 passes, 修纳's egg (HolidayExtension Act140523ShengYuJianDi_*) |
| `holymelee.ts` | 圣域大乱斗 (May 2014): the board run kept on the server (cell, 圣域, 积分; each cell's event answered once), its fights in the 圣域 (Battle.foeEnter: the foes' 圣域 traits), the 关's bests and the list for everyone, the 兑换 (HolidayExtension 140530HF_*) |
| `meizi.ts` | 莓子的机关大作战 (July 2014, 天启神界): free games a day or for 星币, the waves' marks and their 奖励 (HolidayExtension MGF-140718_p, _e, _be, _s) |
| `weeklygames.ts` | the 奥拉周刊 pages' games (找不同, 涂色, 猜一猜): their 奖励 once an issue (OneOffExtension gainPaintGameBonus, cmdCheckPaintGameBonus, setGuessGame) |
| `unions.ts`, `tally.ts` | the 宇宙职业联盟's 亚比协会 (TrainingExtension cm1024_*: 入职, the six ranks' 晋升条件, 晋升考验 and 晋升奖励, the day's three 训练任务 from the cards of the rank, the 每日大奖, the 亚比训练师排行榜 of species and Lv100 亚比 and their growth this week) and the other three 协会 (AvocationExtension 69_*: joined by their quests' 69_1, the 冒险协会's and 酷玩协会's 等级成长 (积分 and each level's gift) and 悬赏 cards (the one kept, 酷玩协会's 路比跳音符), the 动物协会's grown animals given for 晶豆), and 联盟建设, the work of the 职业 rooms of 2010 (DailyTaskExtension 67_7, 67_8: once a day each, its pay RECONSTRUCTED); what has been done, counted where it is done (a catch by species, the 经验分配器 by amount, 亚比训练, 冲浪, a mini game ended, a 学习力果实, 时空隧道's floors alone and in a team, a 副本 by mode and with SSS), for the tasks that wait for a count to grow after they are taken (the 守护者 and 星际寻宝 by `bossWins`) |
| `powerfight.ts` | 炼火道馆's 最强力量PK战: 幻炎's 伤害挑战 (`IPetFight.hurtFight`, which the rebuilt petfight starts as 54_22's handler 121115Fire_power), the record and the players' bests, 力量祝福, the day's 奖励 (Fire_) |
| `finaltemple.ts` | 终极神殿 (December 2012): 幻极's 召唤 (the five masters' lines), its fight (`addActFight` 90) and 灵极; 签到得小幻 |
| `exchanges.ts` | the reward exchanges of 黑星堡垒 (its bosses' materials, `battle.ts` `FORTRESS_DROPS`) and of the 四大副本 (their 奥拉战记奖章, `fb.ts` `FB_MEDALS`), both `SynthesizeExtension.57_8`; 时空隧道's (星耀 and 月耀: `57_2`, its 碎片 the BOSS厅 chests' of `battle.ts`); 尤亚's evolution into 尤莱亚 (`PetExtension2.54e_1`) |
| `redfeather.ts` | 朱雀神殿's 赤羽: the 修炼台 (`PetExtension2.54e_1`, 赤羽修行者 into its three forms at Lv1; 赤羽武士 when the last task 亚比 beaten, `battle.ts` `taskPetWon`, is the panel's 赤羽武士), 赤羽神功秘籍 of September 2012 (`54e_5`: 5 赤羽卷轴 a skill, then viewAllSkill's answer), 忍术修炼's 赤羽卷轴 (`ZhuQ_1`) and its 兑换 (`57_8` 338–340) |
| `greendragon.ts` | 上古神殿's 龙族力量 (June 2011, the 青龙 service's greendragon/* panels): 敖光's 小龙人 once (`PetExtension2.54e_17`); the 龙泉杯 (`SynthesizeExtension.57_14` the day's count, `57_11` one 龙鳞 of the three, five a day); the 龙族战将's evolutions (`54e_1` {pid, t}: a Lv20 小龙人 and 15 龙鳞 of the color, into the form at Lv1; other 亚比 to the handlers before) and skills (`54e_18` learned or not; `54e_5` {pid, sid}: 斩龙 and 禁龙咒 after a win against the task 亚比 10302 and 10303, Lv40 in battle.ts, 追月 after the 射击 game; at Lv40, first in the bag). 斩龙 and 追月 are kept by gen_pmdata.py's --extra-skills; skilltext.ts reads their 若对方是青龙boss as twice the power against 青龙灵兽 |
| `vipdragons.ts` | 神龙使领取 (November 2012, activityres/threemonthsvip): `MemberExtension.11_22` the months of 蓝宝石 (3 for a 蓝宝石, RECONSTRUCTED) and the gifts taken; `11_23` {id, gi} the chosen 神龙使's egg (the panel's BONUSES), once a gift |
| `zodiacpark.ts` | 生肖乐园 (constellationpark): its twelve 生肖亚比 catchable (addRobotCatch) by who owns the whole suit of each (ZODIAC_PETS), at Lv10 (RECONSTRUCTED); the clothes of the four suits of March – June 2013 (ZODIAC_CLOTHES_ROWS, merged into the material table's type 0) |
| `ruishou.ts` | 千年瑞兽 (新春, February 2013): `HolidayExtension.RuiShou_1` the flag (trials passed, egg taken), `RuiShou_2` a trial bought for 星币, `RuiShou_3` 召唤瑞兽's egg; the fight handler RuiShou {id}: 千年瑞兽 with the trial's battle-row skills (adjust), Lv80–100 (RECONSTRUCTED) |
| `pikazuo.ts` | 皮卡与小佐 (October 2013; its 卡卡修 and 佐罗门 panels the activity130207 ones): `HolidayExtension.131018PKXZC_1` 皮卡 and 小佐 beaten, `_2` one bought (50 星币, its egg), fight 131018PKXZC_f {index} (once each, its egg); 卡卡修的超级试炼: `131018KKXC_1` the day's 挑战 and the mode, `_2` a mode drawn (one of the day's), `_3` one for 5 星币, `_4` 消除属性, fight 131018KKXC_f {di} (a 伤害挑战 in the mode, the 祝福 taken; its 力量大爆发 a boss burst at the 8th round), `_5` {dg} its damage's 纹章碎片 and 超级之力 (no more than the battle's); 佐罗门伙伴的试炼: fight 131018ZLMC_f {buff} alone (英勇之力; 金翼佐罗门 at half its 体力: battle.ts boss.transform) or a team's (addTeamFight, 伙伴之力); `SynthesizeExtension.57_8` 365 超级纹章, 358 佐罗之力 (once each), 359–364 the 兑换奖励 (three a day). Its items' rows (`PIKAZUO_ITEM_ROWS`, the February 2013 table's, with LaterItems on the client), 超级纹章 and 佐罗之力 in petitems.ts's EVO_STONES; 金翼佐罗门's 星之光辉 and 光之耀 kept by gen_pmdata.py --extra-skills. The client: 奥拉之树's 皮卡, 卡卡修 and 佐罗门 (ScenePatches; the first two's first films once, `filmOnce`), kkxiu.swf's hurtFight renamed (all.sh), play.swf's mmo.common.display.DisplayIndexManager (the later class its panel names), LaterEggs' 皮卡亚比蛋 and 小佐亚比蛋 |
| `constellation.ts` | 十二星座绝版回归 and 星座之王——厉轰王 (September 2013; their panels the re-run's of January 2014): `HolidayExtension.130906Constellation_panelInfo` (stars lit, 服装 and 星座亚比 owned), `_interactive` (the 星光 bar's time to full, the day's still to come back), `_light` {id}, `_buy` {num} (1 星币 each); fight 130906Constellation_f {index} (its 星座亚比, catchable; the chance spent as it begins, kept by the 服装); `lhk-0` (beaten, bought, the twelve owned), `lhk-1` (200 星币, its egg), fight holiday.lhk {id} (厉轰王 with the 祝福 owned: battle.ts mineTimed for 火力全开 and 日月星空, bagUp for 落叶归根 and 晕敌, boss.mineHeal for 高山流水 and 晕敌; immune to 混乱 but with 晕敌). The client: 神宠殿堂's 厉轰王 and 花羊羊 (ScenePatches; the 星座's first film once), LaterEggs' 厉轰王亚比蛋 |
| `sanguo1.ts` | 三国群英会—人中吕布，马中赤兔 (October 2013, activity131017/riboud): `HolidayExtension.Sanguo_1` (eggs exchanged and bought), `Sanguo_2` {id} an egg for 5 群英令—战 (赤兔马's for 蓝宝石), `Sanguo_3` {id} for 星币 (120, 150); fight `Sanguo1018`: a team's (`handler:Sanguo1018`, addTeamFight) 吕布 and 赤兔马 together, a player alone 吕布 then 赤兔马 (PanelPatches starts it for him); a win, one 群英令—战 (878) |
| `kingepic.ts` | 万王史诗 (2014, bariconpanels/kingepicpanel of December 2014): `MemberExtension.KE11_12` (each month's state, the months wanted, the 万王之王's), `KE11_13` {id} a month's 圣王 egg or (12) 圣麒's, for 蓝宝石, once each; the panel's 11_12 / 11_13 (zodiac.ts's commands) renamed in its served copy (all.sh) |
| `createworld.ts` | 创世星灵 (March 2014, activity140320/createworld): `HolidayExtension.140321Original_panel` (the 考验 passed, the days signed, today's battles), `_sign` a day's 签到 (three pass 加比的考验), `_buy` {i} a 考验 for 星币; fight `140321Original` {i}: 0 the three 加比, 2 苍耀光圣 and 断空翼皇, 3 创世星灵 (alone), 1 创世之战 (`handler:140321Original`, addTeamFight, solo too: 创世星灵 and 加比); the last 考验, 洪荒星灵's egg |
| `stormdragon.ts` | 风暴龙 王者归来 (April 2014, activity140410/stormdragon): `HolidayExtension.140411Storm_panel` (the 关卡 passed, today's tries of each, 永恒's 区域 drawn), `_one1` / `_one2` {n} 风暴·流星's game (gameActRobDragon: game/activitygame/robdragon, a config row of its own; its end as `140411Storm_end`), `_two` 永恒's 区域, `_buyW` {i} a 关卡 for 星币, `_evo` {pId} 小风龙's 超进化 (superevo.ts rebornAs), `_x` / `_make` {i, n} / `_buyE` {i} the 紫装's 打造; fight 140411Storm {i} (永恒's foe by its 区域, 黑炎龙, 风暴龙 with their battle rows' skills; `140411Storm_end` with a win or a loss). `STORM_ITEM_ROWS` (the four 能量, 7 星币); petcards.ts `WORN_LATER_CARDS` 166–173. The client: 环宇核心's 小风龙 (ScenePatches; filmOnce now turns a film of one-frame pages, sd_firstmovie's), sd_main's and sd_dazao's ServiceContainer, lockScreen / unlockScreen and TipsManager renamed (all.sh), LaterItems, LaterCards, LaterEggs rows; pet/petdataservice takes a 2201 of a 亚比 already in the bag (a 超进化's, 合体's: lion.ts, hrae.ts, this) as its update, not a second one |
| `longren.ts` | 龙刃 (December 2013, activity131219/longrenchallenge): `HolidayExtension.131220FUSE_p` (交互 and 挑战 left, 龙刃 beaten / 合体 done, 帝刃 and 七星神龙 had, 融合晶元, the 封印), `_bp` 帝刃礼包, `_bs` {n} 融合晶元 for 星币, `_e` / `_s` {n} the 交互 game, `_bw` 星币战胜, `_bc` {i} a battle for 星币, `_bsl` {i} a 封印 for 星币, `_f` {p1, p2} 神兵合体 (doublelive.ts fusePets: 七星神龙's record into 龙刃, 帝刃 gone; 固化 cleared, their 战术卡 back into the bag); fight 131220FUSE_f {i} (龙刃 with its battle rows' skills; Battle.bagUp for the 融合晶元; boss statusEvery / upEvery for the 特殊能力 not 封印). The client: 光翼联盟's 龙刃 (ScenePatches), the entrance's lockScreen / unlockScreen and ResScheduler renamed (all.sh), PanelPatches sending its 去获得 七星神龙 to 神龙重现's panel |
| `outofprintpet.ts` | 绝版狂欢 (July 2013, activity130704/outofprintpet): `HolidayExtension.20130705_JB1` (the rest left, today's games left, the six bars), `_JB7` a game begun, `_JB2` its end (180 seconds' rest), `_JB3` {index} a food caught (a full bar: its egg, `eggres` and `bn`, the bar emptied), `_JB4` the rest for 星币, `_JB5` a game for 5 星币, `_JB6` {index} a full bar's egg. The client: 欢乐岛's 飞飞龙 (ScenePatches; filmOnce takes btnClose too), PanelPatches showing 火云牛斗士 in the fifth bar and hiding the begin panel's 最后一周 badge, the panel's ServiceContainer, INotifyService and MessageType renamed LaterHub, LaterNotify and LaterMessageType (all.sh; LaterNotifyService leaves out a notice of a later kind), LaterEggs rows for five eggs |
| `sanguo2.ts` | 三国群英会—觉醒吧！卧龙诸葛 (October 2013, activity131024/downdragon): `HolidayExtension.Sanguo2_1` (eggs exchanged and bought, battles left, the 阵), `Sanguo2_2` 幻化 (2 星币 when a 阵 is up), `Sanguo2_3` {id} an egg for 3 群英令—幻 (迷雾龙's for 蓝宝石), `Sanguo2_4` {id} for 星币; fight Sanguo1025 (诸葛亮 with the battle row 20976's skills, then 迷雾龙; the 阵's 属性 doubled for the player: battle.ts mineTimed power; a 群英令—幻 a win). `SANGUO2_ITEM_ROWS`; the client: 卧龙岗's 迷雾龙 (ScenePatches, its first film once), LaterItems' 群英令—幻, LaterEggs' 迷雾龙亚比蛋, downdragonmain's lockScreen / unlockScreen renamed (all.sh) |
| `sevendragon.ts` | 神龙重现's 七星神龙 (August 2013, activity130801/sevendragon): `HolidayExtension.130802Recurrence_4` the state (0 the 龙珠, 1 called, 2 the 真身 won); fight 130802Recurrence_f2 {index} (0–6 the N星分身, its 龙珠 280–286; 7 the 真身, 战术卡 51 龙之秘藏, petcards.ts WORN_LATER_CARDS); `SynthesizeExtension.57_8` 111 召唤神龙 (the seven into 小神龙's egg 288). The client: 盘龙池's 七星神龙 (ScenePatches), the panel's TipsManager renamed LaterTipsMgr (all.sh), LaterEggs' 七星神龙亚比蛋, LaterCards' 龙之秘藏 |
| `spacetimedragon.ts` | 时空巨龙 (June 2014, activity140627/spacetimedragon): `HolidayExtension.140627STD_panel` (tries left, the three 巨人祝福, the 碎片 passed), `140627STD_buypass` {i} (the next for 星币); fight 140627STD_f {i}: 狂战巨人 and 神盾巨人 as a team's battle with the panel's partners (addTeamFight; teambattle.ts TeamSpec.adjust for the 祝福), 数码巨人 and 时空巨龙 alone (Battle.bagUp, flat with 体力); the egg 2143. The client: 深海秘境's (deepsea3) 时空巨龙 (ScenePatches), the panel's ServiceContainer, LocalStore, lockScreen / unlockScreen and TipsManager renamed (all.sh), LaterEggs' 时空巨龙亚比蛋 |
| `costumes.ts` | the 2012 套装 the 守护者 and 武神大陆's generals leave a part of |
| `godbosses.ts` | 天空之神 (拉诺斯), 施瓦辛格, 波塞冬 and 魔龙之战 (赤翼魔龙王), with the helpers that come out after the boss (`ActFight.team`) |
| `yabistudy.ts` | 亚比研究中心's 亚比融合 (and its 孵化器) and 天赋启迪 |
| `superevo.ts` | 亚比超进化 (the 超进化机, `PetExtension2.54e_1` after the 小独角兽's and the union 亚比's): the nine 超进化 of early 2013 and what each takes; `rebornAs`, a 超进化's change (level 1, its skills, 学习力 cleared, 天赋 kept), lion.ts's too |
| `sandbox.ts`, `mods.ts` | the 沙盒's fights; mods' saved data, 亚比, gifts and parties (their own 亚比 and 道具) |
| `petcards.ts`, `petitems.ts`, `giftbags.ts` | 战术卡, 亚比道具, what each 礼包 holds |
| `petdress.ts` | 亚比装扮: the pieces owned (`MaterialExtension.61_5`), what a 亚比 wears (`PetExtension.54_24`, pmSView `drs`, the follow variable's dress field) |
| `host.ts`, `accounts.ts`, `api.ts`, `saves.ts` | the game for any host (the connections it takes: `admit`); names and passwords (the lock on wrong ones, 注册 and its limits, the tokens of 记住密码); the shared server's small API; 存档 files, and the page's own 奥拉 |
| `wins.ts`, `fighting.ts`, `money.ts` | the fights a session has won lately (for the requests that follow a win); who is in a fight now; the bounds of money |
| `social.ts`, `duel.ts` | 好友, 组队, where a friend is; 亚比对战 between players |

Each player is one record: name, outfit, 晶币, 星币, 晶豆, items by type,
亚比 (bag and 仓库), house and furniture, garden and zoo, quests, bosses
beaten, daily counters. In the page the records are JSON values in the
IndexedDB database `aola-revival`, store `kv`; the Node server writes JSON
files under `work/`.

### The game clock

`core/clock.ts` is the real time, in every host (the page's game, the Node
server, the Worker): days go on between visits and across restarts, and a
timer set in one visit ends when its time comes, whether the game is open or
not. Days are China days (`chinaDay`: a "once a day" starts again at midnight
China time, as on the original servers; the 神奇摇摇树's day at 6:00, 极限轰炸's
week on Monday). The client reads the same time: `DateUtil.getServerTime()`
gives China time whatever the player's time zone, so its own clock, and the
activities that open at certain hours, are China's real hours.

`--date DAY` (`AOLA_DATE`, the page's `?date=2012-08-15` or
`?date=2012-08-15T13:00`) starts the clock at that day at each start instead,
for trying a day of the era (its dated activities) or the automated
walk-throughs; it goes back at every start, so it is not for playing.

Records saved while the clock was the anchored one (earlier versions of the revival) hold
2012 times. The first time the real clock reads such a record (`toRealClock`,
once: `realClock`), the times that would lose something 14 years on become now:
a 亚比 let go keeps its days in the 放生仓库, a 财富小管家 box starts its term, a
timed quest being done its time. What only gets ready (eggs, the 融合孵化器,
plants, the zoo's animals) is ready.

The client's activities that open only at certain times (the served files not
replaced by a rebuilt module), in China time:

| Module | Open |
| --- | --- |
| 黑暗之王崛起 (`activityres/activity120927/darkmanjueqi`) | its fights' 活动时间 12:00–13:59 |
| 拍卖 (`vendue/vendue`) | 12:00–20:00; prices changed before 20:00 |
| Story quests 1666, 1672, 1678 (August 2011) | their steps 14:00–17:59 |
| 龙军团 (`baricons/dragonarmyicon`, `bariconpanels/dragonarmypanel`) | Friday–Sunday 13–15 and 19–21, other days 19–21 |
| 咕咕七 (`scene/princestar4` FindGuGuQiPanel) | 27 July – 2 August, 13–15 |
| 亚比投票 (`activityres/petvote`) | the 21st–23rd at 14, 16, 19; the 24th–27th at 19 (any month) |
| Christmas quest 2124 | December, up to the 25th |
| 木头人 (`activityres/woodpanel`) | from the 2nd, July to December (its check of the month and day) |
| 小独角兽 (`unicorn/littleunicorncatch`), 梦幻小屋 (`scene/dreamhouse`) | every few minutes; at :00, :20, :40 |

None checks the year, so each opens on its days every year. The timed quests
(30 or 40 minutes from their acceptance: 1619, 2148, 2252, 2277, 2393, 2458,
2483, 2892, 3169) count from the quest's acceptance. The rebuilt modules
(`rebuild/src`) gate nothing by the hour, and the server's own handlers only
黑暗三连星's level (`sevenstar.ts`, by China hour).

### Reconstructed rules

The 2013 server's rules are lost. The main reconstructions:

- **Stats and battles**: the client's 亚比 tables have columns for base
  stats, effort yields, base experience, experience groups and catch values,
  so the usual formulas for such columns are used (`pmdata.ts`). What a skill does is read from its
  description (`skilltext.ts`), clause by clause, and the battle engine does
  it: stat changes (全属性 is all eight 属性等级: 攻击, 防御, 特攻, 特防, 速度, 命中, 闪避 and 暴击), statuses,
  priority, damage that is not the formula's (half the foe's HP, levels,
  points), draining, healing, PP, shields and counters, effects that last
  some turns, charging and multi-turn skills. Every description of the
  亚比 up to 1651 is read to the last word; how much a "一定概率" is, or how
  strong "越少越大" grows, is a guess. The later 亚比's skills (to 2395) are
  read with the later wording too: a clause under a condition (若对方已X则,
  对已X目标, 若暴击, 若先出手 / 后手, 若未受到伤害, 伤害超过N, X圣域中) is read
  on its own and each of its effects holds only then (`COND_HEADS`, `underCond`;
  a lasting effect is placed only then, `placeIf`). This reading is used only
  where the plain one leaves words, so the 2013 skills keep their own readers.
  The 超系 亚比 of 2015–16 kept besides (`tools/data/pets-later.json`) have readers of
  their own, read before the general ones ("batch I"): 毒伤 (`Battle.poison`: layers, a
  share of the most 体力 each round, gone when the giver leaves), 卧龙状态 and the blows
  it turns into 护盾, 业火之印 (a burn's chance each round; 吞天噬日's dodge for those
  without it), 幻尊之境 and its 幻尊之印 spent for a dodge or for levels, 神将护印,
  不败状态, a skill that repeats while its user's 体力 is low (`repeatIf`), one of two
  effects (`oneOf`); the amounts their words leave open are reconstructed.
  对方每次受到X伤害则… is an `ontick` effect on the foe while it has X, acting
  each time X hurts it; 冰冻, which does no damage in the 2013 rules, acts at
  each round's end (reconstructed). 提升自己…或削弱对方… lands by its chance and
  is then one or the other, half and half. A lowering by tiers is one roll (千吨斩: 50% 1级,
  25% 2级 …, `tiers`); a chance can be sure when the user moves first (断锋, `condChance`); a
  status's hurt can heal the giver or bring back its lowered levels (真玄炽炎: `ontick` with
  `healF`, `restore`); a raise each round can be a heal instead, half the time (战雄之王,
  `orHeal`), or come only after a round the holder was not hurt in (幻甲, `unhurt`);
  每回合清除自己不良状态 is `cleanse`; 幻灵虚冥印's halving falls on the user by its chance;
  神威冲击's power (威力最高为500) is the most at twice the other's 速度 (RECONSTRUCTED);
  对红莲羽朱雀必定造成4倍伤害 is `foeNamed` (the later bosses some skills name are not of this
  game). A condition inside a clause under another (战王圣域中，若本回合没有受到伤害则…, 幻灵圣域中秒杀
  已被混乱的目标) holds when both do (`{ all: […] }`), for a clause wholly under its own (神圣考验's
  two parts stay apart); a 圣域 can change a chance (神圣凝视, 合金巨炮: `condChance`, `healChanceIf`);
  the effects that come back each round can copy or clear the other's raises, turn over the
  holder's lowered levels or bring them back (星系神力, ★净世, ★不朽); 对方体力无法提升 is `noHeal`;
  a lasting effect may be placed by a chance of its own (`placeChance`, 神谕烈阳). The marks of the
  later families (古魂印记, 青龙之印, 玄武之印, 苍穹印, 朱雀之印, 火凤之印, 冰凤之印, 业火标记, 武者标记,
  魔龙之印, 白皇之印, 幽兰印记 …) are layers (`stacks`): spent, the user's or the other's (`perLayer`),
  for levels (N of them each, or N single ones among some), values, a heal, PP, rounds of guard,
  and before the blow more hits, power or 秒杀 (燃烧殆尽: RECONSTRUCTED 10% a layer); counted, for a
  chance (苍炎), a drain (暗夜梅兰), 诅咒 (魔·诅咒) or a condition (若对方有火凤之印则…); given each
  round up to a most (超上古之心: 6). 每回合提升伤害抗性N% grows by N each round (龙卷旋锋). A
  condition can be turned round (若未触发秒杀效果, 否则, 超暗黑系以外: `{ not }`) or be the other's
  属性 (`foeAttr`); a lasting effect can be one of two, half and half (破碎空灵球: `alt`), a state one of
  some (元素召唤: 寒水, 熔火 or 天雷; their 寒水状态时… are conditions); 每回合有N%概率令对方被秒杀 is
  `reaper`; 对方已中异常状态则吸收…，否则附加一个异常状态 is one or the other (理智崩坏). Skills that only
  copy the other's raised levels (闪现, 能力召唤) now read them (they had copied nothing). Some
  effects wait: for the next round (下回合击败对方… / 下回合造成伤害为偶数则…: `nextHit` on the first
  blow; 下回合若出手时未受到伤害则…: `atAct`; 下回合使用技能X效果中的概率翻倍: `chanceUp`), for a status to
  go (睡眠解除时 / 对方混乱解除时 / 冰冻效果消失时: `statusEnd`), for their own end (效果结束时 / 感应结束后
  / N回合后触发技能X: `later`), for the holder's fall (N回合内被击败则…: `onfaint`) or for the next 亚比
  out (为自己下一只出场的亚比提升…: `Battle.nextUp`). A round's end can ask what the round brought
  (本回合所受伤害高于450, 若使用时体力值低于400点, 若回合末体力值少于60%: `when` on `stateEachTurn`).
  在冥想空间中 / 在天启神界中 … (the spaces of the 超奥义) hold while the user's own 超奥义 of that name
  lasts. RECONSTRUCTED: a skill's 一定概率 as ever 30% (东海神针's 下回合停止对方行动, 碎魂刹's 秒杀 at
  the round's end, 超岩破碎's own status), 御海巨浪's 额外伤害 half the blow more, 御灵磁电's 一定的伤害值
  a quarter, 战龙领域's damage 100 − 60 × the other's 速度等级 (at least 100). All 3,117
  later skills are read to the last word (as the battle reads them, the skills they set off by name
  known; `gen_pmdata.py` names a skill also when the words say 触发技能X的效果 / 触发X效果). The last of
  them (batch H): damage put off and taken at the end (神谕盾: `delay`), heals from what either 亚比
  loses (神照之域: `siphon`), points off each blow (月光圣盾: `cut`), effects lengthened and stacked by
  blows taken (冥王霸体, 圣洁躯体: `extendAll`, `stackUp`), the other's levels lowered when its own are
  (剑影无痕: `onlowered`), more 体力 at most for some rounds (王之血统: `maxHp`), a 护盾 that takes half of
  each blow (超岩壁: `armourPart`) or turns into 体力 at the round's end (圣冕天下: `shieldHeal`), marks
  spent for more with this use (封尘踏雪's 元素, 奥林匹斯之日's 天神之灵: `spend`), the lasting turns by marks
  spent (神启白煞: `turnsByMark`), what the other's use of a kind of skill gives (超级力量·魄, 致命龙影:
  `onuse`), points of values while a status lasts (焰翼之风: `pts`), a skill set off by name after the
  blow under a condition (神域天炎, 无极炎: `trigger`), the 风暴易伤 of 龙魂佑 as the other's state 风暴
  (`foeState`), a status whose chance grows with each use until it lands (天·斩: `growBy`). RECONSTRUCTED:
  风暴易伤 5 rounds; 一定固定体力值 100; 月光圣盾's 秒杀 10%, 孤魂梦嗜's 20%; 星神之域's 免疫 half the blows;
  杀戮盛宴's 若干次 2 to 5; 汉中双刃剑's damage twice the 体力 spent; 噬月碎星 100 a level; 英雄变身 30%, 50
  体力 a level cleared; 圣冕天下's 护盾 its 攻击 value; 乐天美梦's heal half the share of 体力 lost; 超启觉醒
  20% a 梵印; 天芒之刺 15% a round gathered; 泰山玄武拳 10%, 10% more a use; 流光之矛 from 20%;
  幻幕杀机 20% (doubled in either space, four times in both). A status in a condition's head (若对方已冰冻,
  当对方烧伤时) is not read as one given. A 先发 skill's changes under 若本回合(未)受到攻击
  (神圣考验) are kept for the round's end (`atEnd`, the fighter's `endStages`), when it is known
  whether it was hit. 若本回合不死，则将受到的伤害的N倍返还给对方 (乾坤霸体, 后发) is a counter of
  what it took in the round; 自己造成的不良状态造成伤害值的N%转化回复自己 (自然之魂) a lasting
  `statusHeal` (the other's 烧伤, 中毒, 衰弱, 寄生 and 束缚 damage heals it); 对方每次受到伤害都有N%概率
  清除提升的属性等级 (光明切割) an `onhurt` on the foe with `clearOwnUps`. 回合末有N%概率额外提升… (傲世龙啸)
  is an `atEnd` change by that chance; N回合内每次受到伤害都有N%概率… (月之暗影, 超能激光) is read
  before the plain stage readers, which took it as a change at once; a status put on the user
  with a change by one chance (怒火焚夜: 并令自己束缚) is the user's, not the other's. A skill that resets stages and changes
  them (焚羽新生: 重置全场状态，提升全场亚比双防2级) resets first. 无敌N回合 (极限躯体) is no damage
  and no 异常状态 for N rounds; its 效果结束后体力值变为1点 comes at the end of the last. X圣域中
  命中则必定提升… after the same change by a chance (真芒无双) is that change made sure in the
  field instead of its chance (`sureInField`, the chance outside it: `noField`); 使用后N回合末均有
  一定概率回复X点体力值 (古阳之力) is a heal at those rounds' ends (30%); BOSS绝杀 (龙态炎王 …,
  BOSS专有技能，100%秒杀对方全体，无视任何无效效果…) fells the other and the rest of its side at
  once, past 无敌, immunities, 护盾, 闪避 and 伤害抗性. Later blows by other things than the
  formula: a fixed number from a skill that does not attack (天神涤尘, 龙云: 若未击杀对方则对方回复 at the
  round's end), the user's own 体力 (舍身诀), the other's 不良状态 (炎烬归一: N each, then cleared;
  轮回, 龙流破碎: `perFoeStatus` N added for each; 乾坤炮: more drain), the other's 体力 now (惩戒) or
  level (乾坤武斗击: 1 to 2 times); N%概率忽视对方防御数值M% (`ignoreDefPart`); drains that grow as
  the user's 体力 falls (究极噬灵击: `drainMax`); a counter by chance (圣念破暗: shield `chance`);
  `ppregen` (每回合回复全PP N点); 使用后N回合末有M%概率再触发提升效果 (攻守兼备) its raise again by that
  chance; 抵御对方N次攻击 (气流护甲, 光影神盾) `blockHits`, each stopping a whole attack; 清除对方X状态
  under 若对方X (死之噩梦) is done at the end of the act, after what the status gave; 将自己的(负面或)异常
  状态转移给对方 (`passAll`) moves every status (and lowered levels); 提升自己X数值N% is a `statmult`
  on the values, not the levels. 若对方X则(…)概率翻倍 doubles the skill's chances when it holds
  (`chanceDoubleIf`, read after the readers that put it on a status or a level themselves); 若先手则伤害
  提升至2-4倍 is a power between (`multMax`); 目标体力大于N and 体力比例比对方高 are conditions of their
  own (`foeHpOver`, `hpRatioHigher`); 若后手则逼退对方 (`forceSwitchIf`). X越高，Y越高 (雷之终曲: 自己攻击等级越高，
  成功率越高 — 70 later skills, and the 2013 ones that said so and did nothing) is a `Scale`: what
  it goes by (a 属性等级 15% a level, a value against the other's 1/2–2 times, the 体力 up to twice,
  the uses half more each, the other's 不良状态 half more each; RECONSTRUCTED, the words give no
  numbers) on what grows (the power, the chances, the heals, the 伤害抵抗能力, the hits, the levels
  changed), worked out as the skill is used. 随机提升X、Y或Z任意N种, A、B或C (one of them), 若暴击则…
  (the steal or lowering doubled, a drain, a heal), lasting immunities and guards in words of
  their own, N%概率威力提升至X倍 are read too. 若后手则必中 (王者之怒) is `sureIf`; N%概率免疫对方
  攻击 a `protectChance`; 秒杀 by a chance that grows each use until it lands (真武绝灭, `ohkoGrow`);
  提升全场X系技能威力 / 伤害抵抗 for some rounds a `typeField` on both sides; a skill that fails unless
  the other attacks (强袭陷阱, `needFoeAttack`); 抵挡伤害并反击 when first, or a fixed counter of
  N~M (斗转星移, 时空突袭: shield `ifFirst`, `flat`); what comes when the skill knocks the other out
  (原初之一, 源灵镇魂: `onKill`); a blow that knocks the other out still gives its 异常状态 and its other's 等级 falls (`koBy`, the 2411 telling them before the 倒下); 令对方X数值减半 (万界必破: `valueCut`); 若自己体力少于一半则效果翻倍
  (`effectDoubleIf`, read after the readers that double one stage or status themselves). A learnset is taken by level whatever the table's order (12 later rows are out of order: 天极鲸, 时空巨龙 …), and a 亚比 below its first skill's level (小龙鸟, 暗行罗刹) knows that first skill. 混乱 lasts 2 or 3 of the confused one's
  actions (or a skill's own 回合); the skill is used as ever (its PP, its film), and an
  attacking one hits the user itself instead one time in three (a 40-power blow of its own
  攻击, its 攻击等级 counted; the 2411's confHit, the battle screen playing the skill at the
  user) — the rule the later 奥拉星 states (the 2013 one is lost). A skill that attacks 全场
(千杀水翔, 爆炎龙卷, 躁动冲撞: the descriptions tell it from 自己以外的全场 and
对方全场) hits the user too, the same blow against its own 属性. A 回复 is shown whole, though the 体力
  stops at its maximum; 嗜血之矛's heal past it becomes 护盾 points, which take
  the next blows. A 蓄力 or 连续攻击N回合 skill goes on by itself (the player
  chooses nothing on those turns); a 连续攻击N回合 skill's power grows each
  turn of the N, starts again with its next use, and a miss takes the growth
  back (save 不管命中与否); "使用千军万马后威力大大提升" doubles it. With no PP
  left, the player's 亚比 uses 挣扎; the computer's (wild ones, bosses, 副本,
  时空隧道, quests, 道馆) take a 高级活力豆 instead, of which they have no end:
  their turn goes on it (20 uses back on every skill) and they fight on.
  A 自动战斗仪 battle ends by itself, won or lost, and gives every 亚比 of the
  bag all its 体力 and PP back, so that the next one can come. Its 亚比 uses
  the hardest blow against this foe (power, 属性, same-属性 bonus and accuracy;
  `autoChoice`, skill `-1`); the battle screen's 停止自动战斗 hands the turns to
  the player and stops the device (its battles kept; `revival_auto`), 开启自动战斗
  starts it again.
- **Catching**: an ordinary 亚比球 works once a wild 亚比 is down to a fifth
  of its HP, earlier for easy species, at any HP for the 朵朵兔 (as the 2011
  walkthrough says); better balls raise the chance.
- **Task 亚比**: fight at the level of the player's strongest 亚比 (two more
  for each further variant) and cannot be caught.
- **Bosses**: levels from the 2013 `BossTimeHelper` table where present,
  estimates otherwise; only beating the last form gives the egg.
- **Rewards and limits**: mini games pay 1 晶币 per 10 points (200 a game,
  1,000 a day); 副本 levels, chests, pay and rating; the 道馆 skill stones;
  the 财富小管家's interest (its later panel's words); prices in 星币 for
  real-money goods (half for 蓝宝石).
- **套装 parts**: a 守护者 of a known 套装 (its 2012 costume, from the
  material table's names) or a general of 武神大陆 leaves a part of it not
  yet had one win in five (`COSTUME_CHANCE`).
- **大战TT兔**: 1 + 2 + … 积分 for the 关 passed (what its end panel shows),
  20 of them for 糖糖 (the game's own text), once.
- **礼包**: opened when bought (the 2013 client has no command to open
  one); what each holds comes from its 2013 description or catalog page.

Each rule carries a RECONSTRUCTED comment with its source in the code.

## The rebuilt client

### Boot chain

| Step | File | State |
| --- | --- | --- |
| Start page and entry | `start.swf`, `loader.swf?201301241`, `versiondata.swf?201301241` | originals (Wayback captures) |
| Start screen | `user/yunyingres`, `user/yunyingstart` | originals, the January 2013 campaign removed (`tools/clean_start.py`) |
| Libraries | `library/common?130124` | original, with `PanelProxy.dispose` letting go of its panel before disposing it (a panel that removed itself went round without end; `tools/patch_scripts.py`) |
| Login | `user/login` | REBUILT: the revival's 进入奥拉星 and 选择奥拉 screens (the 2013 account form is lost), then connects, logs in to the zone, fills `UserInfo`, hands over to `play` as the original did |
| Game | `play.swf?130110` | REBUILT: creates the `ServiceContainer`, loads the `<play>` modules of `config.xml` in the original order, starts every service, enters the first scene |

### The engine

The 2013 scene engine (`mmo.play.*`, part of the lost `play.swf`) is
rebuilt in `rebuild/src/control/mmo/play/` and compiled into `play.swf`.
`tools/engine_census.py` lists every engine member the 392 surviving era
SWFs use, with the exact override signatures and namespaces, which the
rebuilt classes match.

| Class | Purpose |
| --- | --- |
| `SceneManager` | loads scenes and mini games, joins the scene's server room, keeps the scene history, dispatches the scene events (SCENE_RENDER too, which task977's 要塞核心 film waits for); stand-ins for scenes that cannot run (`STAND_INS`, `BattleZoneHub`: the 战斗星域 rooms, and the 幻灵之域 道馆 for their way out to the later 训练师广场); doors of later copies that lead out of their area of 2013, by room (`WAY_OUTS`: 神宠殿堂's back to 王者之域) |
| `SceneBase`, `AbstractScene`, `DocSceneBase` | the scene API the 2012–13 scenes use: layers (`background`, `obstruction`, `overlap`, `foreground`, `topground`), entry points, entrances, walk targets, wide scenes that scroll (never past their art: config.xml's width of a room whose later art is narrower, 服装店's 1475 for its 960, is cut to the art); door hotspots (et1, et2 …) that are no entrance are made invisible and click-through, but for those the scene listens to itself (later copies' tiles: 挑战平台's, 魔方迷宫's 进入魔方迷宫) |
| `BigSceneBase`, `FBSceneBase`, `FlipSceneBase` | wide scenes, 副本 rooms, upside-down scenes |
| `PathGrid` | A* on a 10 px grid of the obstruction layer, 8 neighbours, no corner cutting, the path pulled tight |
| `Movable`, `PlayerBase`, `Player`, `ScenePlayer`, `PlayerManager` | players in the scene: walking, depth sorting, avatars, names (a scene's own figure, not a player in the room, shows none), the following 亚比; `Movable` (empty) is there because the 2012 modules that extend the scene's players name it among their classes' ancestors |
| `MouseControlStrategy`, `ClickAndHitHelper` | click to walk; walk up to a target, then act |
| `ScenePatches` | fixes to later scenes, applied when a scene is shown: doors moved back or drawn where later copies lost them, the 要塞迷宫's (aolafight8) five right exits of 2012 with 菲莉's four disguises while 奥拉大决战's 989 is being done, NPC menus, buttons whose later handler is missing, a room's lost list of resource services (命运道馆's 命运玩偶, activity121122/fate/fatedoll; 荒之雪原's 副本's, activity140523/adventureofsnowland/snowland: started with the room, disposed as it is left); later copies' buttons for later activities hidden (试炼平台's 勇者之路, 炫光森林's 炫光武器, 万王之殿's 圣王麒麟 tiles) or sent where they went in 2012 (挑战平台's 魔方迷宫: the room cubemansion); 巨人山脚's bear of 伊尼 started again (`bearOfYini`); 水晶矿洞's darkness and 炎冰灯 for 神秘的水晶矿洞 (`crystalMine`, RECONSTRUCTED: shoot targets for the 光能射线 that send the script's `140_583_showMovie` and `141_586_showMovie`) |
| `PetFunctionShortcut`, `KMPlayer`, `SceneLoad_Helper`, `FunCallInfo` | main-domain classes of the lost 2013 play.swf that era and later modules name: the activities' panels' 背包, 治疗 and 仓库 (the 道馆, 玩偶迷阵, 幻极's summon), 乐乐快跑's 剧情 film (a film with none of its page buttons, 球球小黑's 准备开始, plays to its end and closes), quest 724's way to 崩坏的上古神殿 |

The namespace `mmo.play.scene.revival` holds the members the revival adds
to engine classes, so that they cannot clash with names the original code
uses.

### Modules

The rebuilt modules in `rebuild/src/`, one folder per module:

| Folder | Module |
| --- | --- |
| `control` | the control bar (its icons cut from the 2012 picture of it in the 小屋 tutorial film, `ShotIcons`, at their 2012 places), the engine classes (see above), the 工具箱, the 沙盒, the 物品 panel (in 副本 and for mods played alone; elsewhere the 信息卡's 道具), the place picker, the debug hook; `ScreenSnapshot` (翻译画面's picture), `GameFixes` (伊尼跳伞's opening film, whose frame script Ruffle does not run, starts the game), `ButtonRollOut` (a SimpleButton leaves its over state once the mouse is outside its hitTestState, as in Flash: Ruffle kept a button over while the mouse was over what its over state drew, so 星诺守护's 太阳星诺 and 月亮星诺 攻略 cards, a dark layer over the whole panel, never went away; the hit state, off the display list, is tested on a drawing of it, Ruffle's hitTestPoint with shapeFlag answering false for it), `PanelPatches` (幻灵之域's later panels: their 最后一周 badges go, the 踢馆 of 幻冥 and 幻光 show the 2012 master, by their children's places; 幻光's 挑战 button starts the fight for a player alone; a film of pages that comes out playing, whose first frame's stop Ruffle does not run for a film just made, is stopped on its first page), `ZodiacGodPanel` (天界十二宫's temples: each month's 天神, its picture and egg, where the month's panel is lost), `greenDragonHall` in ScenePatches (青龙堂's 小龙人敖光 and 龙泉杯, on the 青龙 service), `zodiacParkPet` in ScenePatches (the 服装店's 嘉嘉龙: 去生肖乐园抓亚比), `starsquare` in ScenePatches (奥拉广场's 千年瑞兽: its 瑞兽贺岁 panel), `PanelPatches` (生肖乐园's 购买 tip in the device font: its embedded font has only its first words' glyphs), `ZodiacDoor` (太阳神殿's 天界之门: a 前往 on the films of the eleven temples before 圣古神殿, whose 前往 the film of November 2013 alone keeps, and the icons' words that those temples are closed taken off), `PlacePicker` |
| `play`, `login` | the boot modules |
| `shared` | code compiled into several modules: `mmo.revival.*` (logging, JSON, base64, UI drawing, `RDef`, `RMaterialView`: a material's picture as it loads), the mod API `mmo.revival.mod` |
| `scenes` | rebuilt scenes: 奥拉广场 and 流星购物街 (`starland`), 主题公园, 亚比研究中心, 奥拉之树, 生态园, 十字大道, 图书馆, 欢乐岛, 烈焰洞穴 (`feier4`), 崩坏的上古神殿 (`temple1`), 道具店, 奇草树林, the 沙盒 room |
| `tasknpc`, `taskservice`, `taskdefines`, `taskextmanager`, `taskpanelnew`, `tasktransport`, `taskext` | NPCs, conversations and the quest engine; the newbie quest's scripts; the 任务 panel drawn as the 2013 one (最新探索 / 奥拉历险, places, areas and quests: `QuestBook`; a few quests filed by the revival: 挑战玄武 under 其他任务, 赤火斗士的意志 and 赤火剑的力量 in 费尔区, 纯白之翼的信念 in 奥拉星's 艺术之都, tools/gen_tasks.py `AREA_OF`); a quest whose picture is lost (the 引导's, 挑战玄武's) says so and its GO goes to the room whose script starts it; its 任务奖励 (`QuestBook.reward`) mirrors the server's `QUEST_REWARDS` and `STORY_REWARD` (a test compares them); `NpcTalkPanel` skips a context without words only when it has no answers either (2013's isNoTalk), and such a context still does what it carries (its action, its taskId: a step done without words, as after 摧毁雷霆光罩's films of running away); it opens under a message box already open, but above a film a script leaves open on its last frame or a picture of the whole stage (库多兽抓鱼's Movie884_1) |
| `pet`, `petpackage`, `newpetpackage`, `petwarehouse`, `petfollow`, `petride`, `peteggservice`, `pethatchegg`, `petskillmes`, `pmservice`, `petfight`, `wildpet`, `peticonservice`, `peticonfill` | 亚比 data, the 亚比 tables (PMService), the bag (and the "PetPackage" service that opens it), the 仓库, following, riding, eggs, the battle screen and battle entry, wild 亚比, 亚比 pictures |
| `dailyactivity` | the 守护者 and event bosses, the planets' activities (a boss whose picture is lost stands as its 亚比's scene clothes, 1.8 times a player: `BossAvatar`) |
| `shikarsky` | 猎空's 守护者之战 panel (dailyactivity/bosspanel/shikarskybosspanel, August 2013), on its art |
| `fbservice`, `fbteam`, `fbchoosepanel` | the 四大副本 (later code on the 2013 interfaces) |
| `fbexchange` | the 四大副本's 奥拉战记 reward exchange (fbservice/fbexchange, `FbExchangeService`; the 2013 file is lost): its 2015 copy's code on the 2013 libraries and that copy's art, the 传说 战术卡 boxes of 2015 hidden (`PanalManager`: the box holding the card's button and what lies within it); 尤亚's evolution film watched to its last frame |
| `finalbossmovies` | stand-ins for the lost films of 幻极's summon and win (activity121129/finalboss summonmovie, huanfinalmovie): a few words, then they close |
| `petshareexp` | pet/petshareexp (lost), the HELLO's 经验分配 as quest 21 opens it: the 经验分配器 (`RExpPanel`) |
| `gamestandins` | what later copies of mini games load from later activities (lost): 欢乐萌果果's opening film, the panels 飞天奇奇 and 对决无双 open at their end, the 生态园 defence games' 排行榜; they show nothing and let the game go on |
| `phoenixlearn` | phoenix/learnskillpanel, the May 2012 赤羽神功秘籍 that 朱雀神殿's button and the 修炼台's 技能书 ask for: it opens the September 2012 one (phoenixnew/learnskillpanelnew) |
| `spacetime` | 时空隧道 (later code) |
| `catalog`, `bconfig`, `buyback`, `rmbmall` | the catalog books, the buy flow (catalog/catalogservice on the art of its copy under the 2013 URL: its ConfirmBuy and ConfirmBuyClothes dialogs), the 兜兜回收器 (the LATER buyback/stuffbuyback of 2021, whose panel is the 2010 one, its code on the 2013 libraries: its 特性 tab taken off, a plain Object for its HashMap, the era 61_2 answers), the 商城; the 超进化手册 (book201103) is a guide book of `gen_bconfig.py` (`GUIDES`: its later page files count when every 道具 and 亚比 they name is of 2013), the 动物园手册 (book201113) a book that only tells (`TOLD`: its page file counts when it sells nothing); the books that only tell and were kept whole (`WHOLE`: the 亚比手册, the 亚比坐骑图鉴 and 奥拉展馆's nine books) have every page of their last edition whose file survives |
| `childsday` | childsday/childsdayservice (缤纷泡泡节 of June 2011), decompiled and compiled again on its era art (swf_transplant): its icon, whose bar of icons is not drawn, stands in 缤纷泡泡街 (RECONSTRUCTED place); the rest as it was (the panel of the five activities, the first-time panel, the count of 小飞象's hide games). Listed in config.xml's `<play>` and `<service>` so 哈哈泡泡街's 小飞象 (LittleElephant) finds it. `tasknpc`'s `VideoTalks` holds 小飞象's words (child_ready, child_notime) |
| `mazecube` | mazecube/mazecubemain (魔方迷宫 of December 2012), decompiled and compiled again on its era art: InitLevelStep and RandomCubeStep fill their numbers and 方块 once their holders are there (the 2012 code did it in a first-frame script, which Ruffle does not run for a film just made). The fight module's `fightInMagicCubic` sends 90_4 as the 2013 PetFightService did; `SceneManager.loadFB` enters a 副本 anew when asked for from its own room (the next 宫 is the room mazecube again) |
| `catalog` (周刊) | a 周刊's buttons as the catalogservice of its time took them (`WeeklyButtons`, after its copy under the 2013 URL, BookService.handleClickByName, and buttonhandler/buttonhandlerservice): btnjumppage_<page>[_<log>] the page of that index (the later issues' side lists log with the third part), btnclose_<room> to the room, the panels of btnActivity (the page's getPath) and of the handler's names, only those whose files are in this world |
| `catalogpages` | the 收费亚比蛋商品册's first page (catalog/egg1), on its 2016 art; the 动物园手册's page (catalog/zoohandbook1, book201113, the zoo's btnZooBook), on its 2018 art without the later 珍藏 row and 观看教学动画 |
| `house`, `housecommon`, `garden`, `zoo` | the 小屋 (with yz/plantdecorator: the trees made furniture), the 家园, the 动物园 |
| `zoopanels` | the 动物园's 2012 panels on their art (their later code cannot run on the 2013 files): the 动物仓库 (zoo/zoores_1), 动物园信息 (zoo/zoores), an animal's panel (zoo/petbreedingservice), each a module `zoo/revival/*` |
| `treemanager`, `treepanelres`, `plantitemview` | the 植树盆's 2012 tree panel and films (yz/treemanager, on the art of its later copy), its 盆栽道具 and 守护亚比 panels (yz/panel_res, April 2012 art), the 盆栽道具's pictures (plantitem/view1 … view7, the era files lost: drawn from the 种植手册 and the tree manager's art) |
| `gamemanager`, `parkour`, `catchanimalpanel` | mini games; 酷跑星世界; 动物捕捉's panel (its later art, the lost 动物乐园购买册 drawn) |
| `shoot`, `shooteffect` | 射击 (later code on the 2013 interfaces) |
| `usercard`, `usernamemanager`, `face`, `scenetalk`, `helloicon`, `robotmanager`, `map`, `weekly`, `notifyview`, `scenearrow`, `sceneinit`, `antiaddiction`, `yakestarpanel` | the 人物信息卡 (drawn after the January 2012 游戏帮助's picture: 人物信息, 服装, 道具, VIP物品, 勋章; another 奥拉's HELLO on the era card robot/robotanothermes, which draws it from his user variable "r": one at home is asked for and lent the card), the players' 昵称 (their user variable nn: the HELLO card's 主人), faces, chat, the HELLO, the world map, the 奥拉周刊, notices, scene arrows, scene music, the play-time limit (never reached), 巨锁石灵's panel |
| `starcoin` | fortunemanager/starcoin (the later copy): the 星币 machine's exchange panel (奥币铸造星币, 碎片铸造星币, the 财富小管家's 晶豆储蓄), its code on the 2013 libraries without the real-money 购买星币 panel; fortunemanager/fortunemanager (later) is served as it is |
| `wnking` | 狼王再现 and 夜王回归 (activity130221/wolfandnightking, 2016) on the 2013 libraries |
| `petridepanel` | 亚比骑乘训练 (pet/petridepanel, its 2021 copy) on the 2013 libraries |
| `petui` | pet/petUIservice: the choice of a 亚比 (天赋启迪's 选择亚比, a 超进化's) and the later showCommonPetSelectPanel's choice of several, one after another (辉刃艾恩's 神兵合体; in the later interface's namespace), in the chooser the 2012 modules share (character 29 of activityres/breakegg) |
| `superevolution` | pet/superevolution (the 超进化机, config of 7 February 2013, lost) on the art of its 2015 copy: the 2013 超进化 only, their cards laid out anew |
| `petitem` | the bag's 道具 page (pet/petitem on its later art), with that art's 我要使用 (QuantitySelectePanel) |
| `tipsres` | library_res/common_res_tips: the views of every tip (TipsView, TipsViewBig …) on the art of its later copy, whose code called what the 2013 libraries lack |
| `helloskillicons` | the HELLO menu's skill icons, from the HELLO's own panels of 2012 (`robot/revival/helloskillicons`) |
| `robotdecorator` | the HELLO at home: one of the home's decorators (robot/robotdecorator, lost; the later copy does the same): in one's own house or garden, a HELLO that does not follow is asked for and put there (`RobotEvent.ADDHOUSEROBOT`, which `robotmanager` answers with a HELLO walking about, whose menu's HELLO跟随 calls it back; `REMOVEHOUSEROBOT` when it follows) |
| `abyssevil` | 魔龙之战's panel (activity121220/abyssevilmainpanel, 2015) on the 2013 libraries, without the later buff bar |
| `zoounionpanel` | occupation/taskpanel0, the 动物协会's panel: the 2018 file's own code (decompiled) on its art, its TaskPanel0 written anew with the tabs of the 2013 panel (悬赏任务, 职业成长, 爱心动物园, drawn) for the McTask and McLevel the 2018 panel no longer shows; McTask takes an empty 悬赏榜; the 2018 晶豆 bonus (MaterialTypes.JING_DOU, not in 2013) is a notice |
| `petbreeding` | zoo/petbreedingservice (lost): PetBreedingService, the 动物园's animals (97_4), its information (97_1) and the counts of those grown (97_10) for the modules that ask for them, and ZOO_PUT_ANIMAL when an animal is put into the zoo (97_5), which 加入动物协会's 动物园 step waits for; the 动物园 draws itself (`zoo`) |
| `occupationres` | the 宇宙职业联盟's lost files around occupation/occupation_service (its November 2012 file in game/, unstubbed): the four 协会's introduce panels (occupation/introducepanel0–3, RECONSTRUCTED: each 协会's description from the main panel; the 亚比协会's 入职 sends cm1024_2, shows the 训练师护额 and then the 协会's panel) and the 亚比协会's 晋升 films (occupation/taskpanel3res1–5, `UpgradeFilm`: 晋升到 and the rank's name on empty sprites of 60 frames, whose last frame the panel waits for) |

### Stand-ins

For every 2013 service whose module is lost and not yet rebuilt,
`tools/gen_stubs.py` generated a class with the original name and interface
(`rebuild/gen/stubs/`, 147 modules). Every method returns an empty value and
logs its first call (`[rebuilt] stub called: …` in the browser console). A
click that reaches a stand-in shows 这个功能还在修复中. A rebuilt module is listed in
`rebuild/build/no-stub.txt`, or its stand-in, installed after it, takes its place. So is a module
whose file surfaced after its stand-in was made and runs as it is on the rebuilt engine
(occupation/occupation_service, whose later copy is in `game/`).

### Using later code

Some modules survive only as later uploads (2014 and after), which call classes
the 2013 libraries do not have. They are handled in these ways:

- **Recompiled**: the decompiled later code is compiled against the 2013
  libraries, with later-only calls replaced or removed and marked
  (`shoot`, `fbservice`, `fbteam`, `spacetime`, `parkour`, several scenes, and the mini game
  疯狂的水果, `rebuild/src/games/flyingfruit`).
- **Later interfaces kept**: where a later script calls a method through a
  later interface, the rebuilt service defines that method in the later
  interface's AVM2 namespace, so the unchanged script finds it.
- **Later classes in play.swf**: a few later classes the later mini games use are written
  again in `rebuild/src/control` (`mmo.interfaces.game.GameResultWrapper`,
  `mmo.common.datastructure.ConfuseNumber` of 飞天独角兽 and 毛毛飞天记,
  `mmo.loader.SimpleCLParam` and `SimpleCLLoader`), so those games find them; and the
  later classes the rooms of 2013–14 and their quests name (`GQH_Mgr` and `SSH_Mgr`, whose
  honour stands are hidden, `ResourceObject`, `mmo.loader.scheduler.ResDomain`), the
  `EasyPanelHelper` of 星辉之城's panels, and for 天启神界's quests `TaskSubIdsPanelBase` (the panel
  of a quest series they end on, on the 2013 task service: no 任务回顾), `OpenReviewTaskConfig`
  (none may be seen again) and `ShowMovieOrCartoonHelper` (films, and comics through RComic, on the
  layer in front: over a panel shown with ChangLayer, 数字迷阵's, on the fighting layer's top; a film
  of pages, a few frames with its 上一页 / 下一页, is turned by them and not played through, and so is
  a comic with a 上一页 (大战星空间's first comic: played, it ran through its three pages at once); it
  was 酷跑星世界's, which now finds it and `ResourceObject` in play.swf); for 天界十二宫's panels of
  late 2013 `ImperialSecretHelper` (the later 秘籍 panel: it opens nothing); `LaterTipsMgr`, the
  2013 `TipsManager` with the later `addMaterialTips` (the names of a panel's `mTips_<type>_<id>`
  pictures, from the materialdata tables) and `replaceTips`, which 贝克多芬's, 幻象格杀者's, 暗影匣's,
  菲洛的迷阵's, 盼达博士的心愿's, 数码迷城大冒险's, 艾恩皇子的复国之路's, 极影艾恩's, 天极宝藏洞's, 荒之雪原大冒险's, 烈魄's, 天启四皇's and 雀皇紫辰's panels ask for (their
  `TipsManager` renamed; a tip without words is none, where the 2013 class throws); `LaterBonusShow`, the later `ShowBonusHelper.showBonus`, which goes on to its
  callback when there is no 奖励 (数码迷城大冒险's 实验室 leaves the room there; it, 艾恩皇子的复国之路 and
  极影艾恩 and 天极宝藏洞 have their `ShowBonusHelper` renamed); the later interface `IClosePanel`, which 吃货斑比's and 小盾's
  panels declare; `MaterialResultDialogHelper` (a failed buy's message: 酷跑星世界's, 吃货斑比's and
  六龙星系's; its 900, the revival's, says a prize is lost);
  the later interface `IPetBattleEffDataService` (亚比 战斗力),
  the type of a variable of 剑圣太白's panel for a 亚比 under Lv100 (without it Flash runs none of
  that panel's buttons; the 2013 `ServiceContainer` has no such service), and the service itself for
  天启七星's panels (`LaterPetBattleEff`: the six numbers added, RECONSTRUCTED), which they get from
  `LaterServices`, the 2013 container with the revival's own services for later interfaces its
  configuration lacks (their `ServiceContainer` renamed); the later `Ability` and `IPMOperationData`
  (`IPMService.getOperationPM`, which the rebuilt pmservice answers in the later interface's
  namespace with `LaterPMOperationData`: getRecommendAbility, the race's two highest 基础数值),
  `NumsZone_Helper` (a number's zone in a table: the first bound it does not pass), `MyItemHandler`
  (a text field showing an item's count), `LaterArtNumber` (the 2013 `ArtNumberManager` with the
  later `setAlignNumbers`, RECONSTRUCTED: the digits in the middle of their row) and `RotateHelper`,
  for 天启七星's panels and 廉贞's game; for 天启四皇's: `IBuffCache` (LATER, the part 白皇挑战 asks; `LaterBuffCache`
  keeps no 增益: the revival has none), `PetFight_HelpPanel` (a battle's help picture, shown as a dialog),
  `LaterBonusShow.createBonus` (a 奖励's object for showBonus) and the 2013 battle screen telling
  each 亚比 felled (the later `PetFightEvent.PET_BE_KILLED`, sent as `START_EFFECT` with its
  `diePetLocalId` and `killerLocalId`: 龙皇挑战 counts them, its `PET_BE_KILLED` renamed); for 红莲羽朱雀's,
  `PetFightStateEvent` (LATER: the event of a status taking hold, which its battle titles listen for; none
  is sent) and `IPetDictPanelService` (LATER: the later 图鉴's; its 挑战秘籍's 亚比 heads open nothing);
  for 断海流玄武's, `LotteryMovie` (its 抽取 light going round the six 试炼, RECONSTRUCTED),
  `CheckCanBuy_Helper` (enough 星币 for a 重抽, or says so) and `ActComHelper.refreshObj` (a child greyed
  with its tip, RECONSTRUCTED); 玄皇挑战's first film asks `LocalStore.getAndSetFlag` (`LaterLocalStore`);
  龙魂经验迷宫's `RandomUtil` (its 宝箱 placed at random, RECONSTRUCTED);
  复活神武月's `NickName_Helper` (the player's name: the 2013 奥拉 has one) and `BitUtil.setFlag`;
  `LaterFurniture` (深海秘境's 酷小黑手办 and 球球小黑手办, of 2014, into the 2013 furniture table, with LaterClothes);
  `LaterDialog` and `LaterSocket` (the later NewDialog.showCustomDialog and SocketClient.sendXtMsgAndCallBack, for
  数字迷阵's panel, renamed to them in its code) and `TimeText_Helper.setLongTimeMc`; `LaterDisplayUtil` (the later
  DisplayUtil.clearChildren, for 圣域大乱斗's board); for 雷霆挑战's and 万钧挑战's panels (轰鸣道馆), `IBossSeason`,
  `ICorpsService` and `ICorpsPanelService` (LATER: the bosses' season and its 队伍部署, the 兵团; `LaterBossSeason`
  takes the 队伍部署 button away, `LaterCorps` says there is no 兵团) and `LaterHub`, the container their
  `ServiceContainer` is renamed to: its statics and its instance alike ask `LaterServices` (the panels ask a
  兵团 panel through `ServiceContainer.instance.tryGetService`); for 永夜三巨头's panel (February 2013, of a client
  later than the revival's), `IPetRingFunctionPermit` (`LaterFunctionPermit`: no function of the 亚比 ring is
  forbidden; the panel asks the 2013 container, which lacks the service, for it as it opens, and uses it no further);
  for 炼狱战狮's panel (April 2013), `LaterNotify` (the later INotifyService, whose addNotifyMessage takes a
  fifth argument, a notice's countdown: the panel leaves one as it closes, and as a battle begins, while 辛巴
  rests; `LaterNotifyService` leaves notices of a countdown out and hands the others to the 2013 service; the
  panel's INotifyService, its methods' namespace and its ServiceContainer are renamed);
  `LaterClothes` (play.swf, before the services start): clothes of 2014 added to the January 2013 clothes tables, the first
  nine numbers of their later rows and their parts as they are (天启四皇's 御天四皇 套装, 复活神武月's 纪念翅膀), and 生肖乐园's four 生肖
  suits of 2013 with their ClothesSuit rows and 星币 prices; `SceneItemClickHandler` (a later room's activity
  tile: its film the first time, then its panel: 光石之阵's 迷阵, 光翼联盟's 联盟挑战回归); `ShowCartoonHelper` (the later comic helper:
  夜兰的故事, a film of pages through ShowMovieOrCartoonHelper, which turns pages back with btnPrevious too and lets a film
  waiting at its stops go on with btnplay and end with btnStartFight, as 帝刃的净化's first film asks); GreenSock's `TimelineLite`, which
  the 2013 util library (TweenLite and TweenMax of v11) lacks and 疾风之试炼's board game walks its
  player with (only what that game asks: the tweens appended run one after another, then the
  timeline's `onComplete`); for 双生进化's panels (January 2014), `PetClient3` (LATER, as the later class:
  `checkHavePets`, PetExtension2 54e_6, answered by pets.ts), and for 擎空's 双生机甲, `RangeUtil.inRange`
  (RECONSTRUCTED: "low-high", "*" no end). 双生合体's pet choice gives the rebuilt PetUIService's
  `showCommonPetSelectPanel` two more (null) arguments, which it takes and leaves. For 奥天超合体's fights,
  `SocketListenPetFightContext` (LATER, RECONSTRUCTED: PetFightContext with the server's message of a command
  sent during the fight handed to the call at its end); `MovieMaster` goes on (its call at once) when a film is lost.
  For 四大灵兽, `IBossSeason.registerDeployButton` takes the panel's position too; `LaterEggs` names its eggs and
  黑炎龙's (in no 2013 egg table: ShowBonusHelper needs their rows).
  For 伊乐's 六龙试炼, `LaterDailyQueue` (the later IDailyQueue.getCommandData, in the interface's namespace, as
  PetUIService's later method) through `LaterServices`; `TimelineLite` takes appendMultiple (a step of tweens at
  once), pause and kill for its 冰龙 game. `tools/abc_rename.py` renames SymbolClass names too (a package renamed:
  the class of that package in the art's links as well).
- **Renamed calls**: `tools/abc_rename.py` renames one string in a SWF's
  bytecode; 22 later mini games call `SocketClient.startGame`, which the 2013
  library lacks, and now call a harmless method instead (`hasEventListener`;
  `getBuddyByName` for the eight with a `startGame` of their own, 冰之迷阵 and 霓虹泡泡珠
  among them); 卖蛋糕小达人 and 对决无双 name `SimpleCLLoader` for the later
  `SimpleCustomLoader.loadSingleRes`; 天启之心's quests (task4392, 4401, 4410) and 六龙星系's first
  (task3744) name
  `LaterCustomLoader` for `SimpleCustomLoader`, whose 2013 `loadSingleResource` takes two
  arguments fewer than they give (it passes on the first seven), and so does 剑圣太白's 太白挑战
  (activity130627/taibaifight), whose button for a 亚比 under Lv100 opens the 我要变强 panel of 2014
  (not in this world: `LaterCustomLoader` says the panel is not there yet); 数码星诺's panel asks
  `LocalStore.allowStore`, which the 2013 library lacks, and asks `compileMe` instead (no answer:
  its first-time tip is not shown); 剑圣太白's panel (activity130620/taibai) and 疾风之试炼's panel and
  game (activity130822/highwindtrial) start their 伤害挑战 with
  the later `IPetFight.hurtFight(false, start)` and call `switchFightMode` instead, which the
  rebuilt petfight answers by calling `start` (the battle is the server's `hurt` kind: the
  opponent's 体力 high, ten rounds, the damage done sent with the end as `hurt`, which the
  rebuilt battle screen passes to `FIGHT_END`); 人鱼国 and 幻象海底 swim with the later
  `IMoveStateService.flyWithSuperClothes` / `cancalFlyWithSuperClothes`, and call `fly` / `walk`
  (their rooms ask `IRideService.getMyRidePetId` for -1 when no 坐骑 is ridden, as the rebuilt
  RideService answers); 战武罗德's panel asks `LocalStore.allowStore` too (`compileMe`), and so do
  木星诺's panel and 冰星诺's entrance and main panel (木星诺's story is played the first time by
  星辉角斗场's NPC instead, under the panel's own key). And
  `abc_rename.py --drop-arg` takes a constant last argument out of the calls of a method (the push
  a nop, the call one argument fewer, the same length): 数码星诺's and 欢乐颂's panels heal with the
  later `IPetDataService.recureAllPet(callback, true)`, which the 2013 method (one argument) refused,
  and so do 小心！桃乐丝！'s game (activity130418/bewaretaolesi) before 桃乐丝's fight and 冰星诺's
  main panel before its 迷阵's fights. A constant is true, false, null or a small integer (pushbyte), or the
  dup of one just pushed, and the call may be a construction: the 道馆's 奖励兑换 builds the later
  `new UserPetCard2(1, card, 0, 0)` ("pushbyte 0, dup, constructprop 4"), of three arguments in 2013.
  `abc_rename.py --nop-seq` makes nops of a run of instructions (the same length): 圣盾奇凌王合体's
  panel shows the player's buffs with the later service `IBuffCache`, which the 2013
  `ServiceContainer` cannot give (its constructor threw).
- **Later arguments read from `arguments`**: the rebuilt `PetUIService.showPackagePetSelectPanel`
  takes the later second argument (the 亚比 that may be chosen: 斑比's evolution offers its 斑比)
  from `arguments`, which lets Flash pass it (the 2013 interface has one parameter). 吃货斑比's
  panel holds the screen with the later `ProgressFullSprite.lockScreen` / `unlockScreen`: `show` /
  `close` (renamed).
- **Activity views over a battle**: 旋风桑吉's panel starts its fight with the later
  `commonTitleView` (its rounds to the 秒杀) and counts them on `PetFightEvent.NEXT_TURN`: the
  rebuilt petfight shows the view at the top of the battle screen (it is not sent) and tells each
  turn, its `turnCount` the rounds over as the later FightController counted them (1 after the
  first: 机械星诺's "再坚持X个回合", 究极天天's 魄月武皇 12 - turnCount).
- **Transplanted**: `tools/swf_transplant.py` puts compiled code into an
  original SWF's art, binding the art's symbols to the new classes (the art's
  own classes are renamed `…Revived` so they do not shadow the new ones).
- **Filled pictures**: `tools/peticon_fill.py` gives `peticon` files without
  a small picture one made from their large picture, and the 亚比 with no
  `peticon` file at all (23: 星石, 图腾, 拉贝尔幻影 …) one made from their battle
  sprite's standing move (_S, _L and _F, the classes from compiled templates);
  鲁阿鲁 (119), 震天石人 renamed, gets 震天石人's (36: `RENAMED`); the two without any art
  anywhere (1929, 2295) get the "no art" templates'
  pictures (`rebuild/src/peticonunknown`: a dark figure with a "?", drawn by their
  code) and no battle sprite (the battle shows the picture), not 圣渊露龙's (2011), which
  the later client's PetAssetsMap gave every 亚比 it did not name. A `peticon` file whose
  picture is another 亚比's (`WRONG_PICTURE`: 影龙 2025's showed 兔小子) is skipped and the
  picture made from the battle sprite like the others; the pictures were checked against
  the battle sprites side by side (all 1,045 later ones), and that was the only one.
- **Pictures by the service**: the 2013 `PetIconContainer` lists the ids it has pictures
  for (to 1426, leaving out 119, 999, 1000, 1001, 1002, 1283, 1310 and 1423) and shows
  兔小子 for any other; the rebuilt `PetIconService` gives those their own (`LaterPetIcon`),
  and the rebuilt modules ask the service (`RIcon.container`) instead of making the 2013
  container (亚比替换's chooser, the 超进化 panels).

### Build output

`npm run build:swf` writes 286 files into `build/rebuilt/` at their 2013 URLs.
The static build serves `build/rebuilt/` above `game/`: a rebuilt file
replaces the original of the same path.

## Data

The modules and the emulator read tables generated once from the decompiled
2013 and later modules. They are committed, so building needs no decompiler.

| Output | Tool | Contents |
| --- | --- | --- |
| `rebuild/gen/tasknpc/` | `gen_npc_data.py` | NPC placement per scene, named conversations |
| `rebuild/gen/taskdata/`, `tasknpc/TaskTalkData.as`, `rebuild/static/…/revival/tasks.json` | `gen_tasks.py` | quest definitions, starters, steps, conversations, the scene table of quest scripts |
| `tools/data/task-starters-2012.json` | by hand | the 幻龙星系 quests' starters (the later tables keep their steps but not how they start) and scene table rows the later table lost (白夜山·夜影之渊's last step, in 指挥中心); `gen_tasks.py` takes 3362 past the newest era script (`LATE_2013`) |
| `tools/data/task-supplement-2011.json`, `task-supplement-2012.json` | by hand; `2012` by `tools/task_supplement_2012.py` | quests no later table keeps: 修普森曼 and 艾尔利克's (2011), 比特区's, 海文花园's, 雷鸣大陆's, 艺术之都's and 发明岛's quests, 奥拉大战's (2010–12, to 奥拉大决战), 思伍德's 傀儡之线 and the side quests of 2011–12 (摩格的三个愿望, 炎蘑菇挡路, 恐怖！遭遇沙漠中的夜眼风魔, 虾蟹不宁的沃尔特, 沃尔特的水怪！闪光的真相, 变异库斯特, 神秘的水晶矿洞, 电击小拳仔历险记, 闷闷不乐的法拉帝, 谁动了法拉帝的电池装置, 我的伙伴烈焰鸟, 浮云兄弟的往事, 布拉德的求知欲, 初识异空间, the daily 欢乐越野 and 新春越野, and 2013's 寻找音符; a wild 亚比 a step asks for is a `101` step on its species, counted by the 54_2 win): defines, starters, panel rows, scene rows, conversations (`real_lines`: word for word from 百田's screenshots and 4399's walkthrough videos; `panel_lines`: a lost line given as its task panel's step text, with an OK button; `default_lines`: a report to an NPC no video shows, as the NPC's own line of the 2013 data and the quest's button; no line made up; a script's system talks by key as `0_0_<key>`, which the rebuilt `TaskNpcService.showSystemPanel` looks up, and a script's HELLO talk by its number as `1_-<step>_hello`, which `showHelloPanel` looks up, also by a number of the script's own that is no step, task356's -3651); the things their steps hand out and take back are the server's `tasks.ts` `STEP_GIFTS`, what a step gives as its script shows it `STEP_REWARDS` (欢乐越野's socks; given with the quest rewards, by `onFinish`), and a quest done once a day starts again the next (`DAILY_QUESTS`, `renewDaily` at the task list and at a start); `gen_tasks.py` takes a quest whose steps are its script's without the conversations it asks of the others (`SCRIPT_STEP_QUESTS`); the task NPCs their talks name stand where the later table puts them once `gen_npc_data.py` is run again (its `--talks` filter), and `tools/data/scene-npcs-2012.json` (`--extra`) adds the NPCs that table lacks; a row of it with its kind given replaces the later table's (战队要塞's 哈鲁达, whose later spot is over open air in the 2013 room) |
| `rebuild/gen/petdict/`, `revival/pets.json` | `gen_pets.py` | the 亚比 dictionary and species data: the 图鉴 rows to 2395 and the 超系 forms of those (`--top 2395 --pmdata`), and the later 亚比 of `tools/data/pets-later.json` (圣·帝伊, 星魔 …: their rows and skills from the later table, their files later copies in game/) |
| `rebuild/gen/petdict/`, `revival/pets.json` (after `gen_pmdata.py`) | `dict_forms.py` | the 图鉴 rows of the 97 亚比 that only fight (究极 forms, 图腾, 星石, bosses' forms; not 斗魂星云棒 246, a copy of 245): name, 身高, 体重 from the later pet table, 克制 lists of their 亚比 or of their 属性, 获得方式 由X究极变身而成。 or 无法获得。 |
| `tools/data/pets-original.json` | (by hand) | 亚比 the later table changed, as they were in 2013–14 (伊乐 1884, 圣·天伊 1896: 种族值, 光明+神秘, learnsets, the 图鉴's 克制 and 被克制 lists; from the 4399 tables of the time; 雷帝神 320: 暗黑+电, 黑化冲击波, 暴雷, 病毒入侵 and 雷神护体, 格洛's 克制 lists; 组合机器人 334: its battle row's three skills and 心技体合一; 梅卡 323: 拉贝尔幻影's 流水灯, 似水流年, 水源之力 and 拉贝尔的叹息 for the later table's four 原· skills, which left the tables): `gen_pmdata.py --original` and `gen_pets.py` put them in place of the later rows; a saved 亚比 that learnt a skill the tables no longer have gets its learnset's instead, a saved 雷帝神 drops 雷霆万钧 (麦斗司令's, which the tables keep: pets.ts RETIRED), and a saved 梅卡 swaps its 原· four one for one, slot and PP kept (REPLACED) |
| `tools/data/skills-added.json` | (by hand) | skills of 2013 the later table lacks, ids of the revival's own from 90001 (百田's run to 36006): 组合机器人's 心技体合一 (90001, 提升自己全属性1级, 机械, 5 PP); `gen_pmdata.py --added-skills` puts them after the table's own |
| `tools/data/pets-added.json` | (by hand) | 亚比 of 2013 the later tables lack, with the rows the generators write (gen_pmdata.py --added-pets: the species row of revival/pmdata.json; gen_pets.py: its revival/pets.json row and its 图鉴 line): 黑化之魂 (10418), the boss of the quest 黑化之魂 (step 1302 fights fightWithTaskPet(10418)); its pictures are the era peticon/peticon10418, its battle sprite the CDN's fightassets/pet10418 (enemy side only: the player's side is it turned round, as for the other fight-only 亚比); its numbers, skills, size and 克制 lists 山脉之魂's (RECONSTRUCTED). A task 亚比 with a species of its own is fought as itself (battle.ts 54_2); the 图鉴's marks (petdic.ts 54_5) reach its number, as the panel reads a mark at the 亚比's number (a card without one is drawn blank); the icon service (LaterPetIcon.OWN) gives it its own pictures, not 山脉之魂's. |
| `revival/pmdata.json` | `gen_pmdata.py` | battle data: base stats, skills (with whom each is for, `r`, the later SkillRange), learnsets, attribute chart, experience curves; with `--upto 2395` every species of the later table to 2395, the 超系 and 究极 forms of those, the 究极 table at each line's top 等级 and the 圣域 rows (PMWeather: 圣域技能, 圣域, 特性); the skills taught outside the learnsets (`--extra-skills`: 赤羽神功秘籍's, 洛水神掌, 天启七星's 18 技能石, 联盟挑战回归's two, 苍穹瞬光 and 霜炎法神's four of 王者之塔) |
| `rebuild/gen/petfollow/` | `gen_petclothes.py` | the walking figures (scene clothes) of the 亚比 the 2013 tables lack (`RPetClothes`: for the 亚比 that follow, the 守护者, the wild 亚比 and the 亚比 a scene puts; play.swf and the wild 亚比 module are built with it as GEN2) |
| `rebuild/gen/wildpet/`, `revival/wildpets.json` | `gen_wildpets.py`, `map_pets.py` | wild 亚比 per room, levels, battle backgrounds |
| `rebuild/gen/bconfig/` | `gen_bconfig.py` | the catalog books and their pages |
| `revival/materials.json` | `gen_materials.py` | prices and buy-back prices |
| `rebuild/gen/petmes/` | `gen_petmes.py` | 亚比 and skill names, evolution lines, egg pictures |
| `rebuild/gen/pmservice/` | `gen_pmservice.py` | the rows of the 2013 PMCustomData: 亚比, skills, attributes, experience |
| `rebuild/gen/stubs/` | `gen_stubs.py` | the stand-in services |
| `rebuild/static/…/config.xml%3F201301241` | `config_overlay.py` | the 2013 `config.xml` with the story quest rooms, the game rooms and the 沙盒 room added (and by hand since: the later areas' rooms, 卡尔夫星's rows of 2012, commented out in January 2013, opened again) |

## Systems

### Scenes

Each scene SWF provides a `DocSceneBase` whose scene class extends
`SceneBase`. `SceneManager.loadScene` loads the SWF, builds the scene, joins
the server room of the same name, places the players and calls the scene's
`onJoinRoom`. The layers are stacked obstruction, background, overlap,
foreground, topground whatever their depths in the art; art the layers do not
name keeps its place among them: under the background stays under it (松软蛋糕店's stray green block), above
them all stays on top (蓝宝石要塞's buttons), between two layers stays above the lower one (星星广场's second copy
of its background and 伢牙乐大庙会's and 地府's art lie below overlap: on top, they hid the players and NPCs). Entrances are walk targets: a click walks the player to the
door, and arrival loads the next scene with an entry key, as a move through a way out (`isEt`, which
`ON_LOADING_SCENE` passes on: 萨鲁奇的心意's run lets only such moves by, the map and task panel refused). A scene command
a script adds (`SceneBase.addCommand`, the era `mmo.util.command.SceneSimpleCommand`) runs at its step: `TaskSceneInited`'s
after the room's TASK_SCENE_INITED, at once for a script loaded later (奇迹冰殿的黑洞's Task360Command). `ScenePatches`
then applies per-scene fixes; `FbEntrances` adds the 副本 doors that the
later copies of their rooms lost.

Scene music (`init/sceneinit`, `SceneMusic`) plays the room's music from
`config.xml`, keeps it across rooms that share it, switches to battle music
during a battle and remembers the music switch.

### NPCs and quests

`task/tasknpc` places NPCs per scene (`SceneNpcData`), draws them from
`tasknpc/npc<id>`, and opens conversations with choices, actions and scene
changes. Scene NPCs are always shown; task NPCs only while a quest has a
conversation for them, or while a quest's script has put them in the room (`addNpcToScene`; they stay,
as in the later client, until it takes them out or the room is left: 谁动了法拉帝的电池装置's 法拉帝
beside the 碎屑). Names and greetings come from the later
`task/tasknpcdefine` data. A conversation opens under a message box already open, or, while the
fighting layer is the one shown, on its top (a later panel kept there opens it: 烈魄's 剑之试炼).

`task/taskservice` keeps quest state with the 2013 TaskExtension protocol
(10-0 to 10-5); a task's accept and finish times are shifted as `DateUtil.getServerTime()` shifts the
server's clock (to show Beijing hours on the player's timezone), so a script that times a quest from its
acceptance (萨鲁奇的心意's forty minutes) counts right outside China. `task/taskextmanager` loads each scene's quest scripts
(`taskext/task<id>`, mostly original) from the scene table and keeps them
until the scene is left; a row of the table whose room is `*` is loaded in every room (加入动物协会's step in one's own
动物园, whose room has a name of the owner's). The conversations come from the later client
(`TaskTalkData`), because the 2013 tables are lost. The server finishes two
kinds of steps itself, as the scripts expect: a step that needs items (once
the player has them) and a step that needs a task 亚比 beaten. After any change
to the steps (`settleTasks`) the item steps being done are looked at again, so
one whose items the player already has finishes when it starts (a quest
dropped and taken up again), and a finished quest gives its reward however it
finished (`questReward`: the 任务奖励 read from the 177 end panels, `taskpanel/
tp<id>`). The fights with a character's team that 30 scripts start (54_22
type 17 {npc}, 1 to 42) are `questfights.ts`: the teams are lost, so each is
RECONSTRUCTED from its script, and fought only while its quest is being done.

理想职业-机工魔导师's script (`taskext/task300`, 2010) is served with its scene name `furnitureshop` made
`furnitureshop2` (`tools/abc_rename.py`): it is played in 罗伯特's 魔力工坊, where the room's own 罗伯特 (105) stands
aside while it runs (ScenePatches). 理想职业-太空料理师's oven has a stone under 飞碟美食塔's plants (`overlap`), which
take no clicks while that step is done (ScenePatches). 理想职业-星际艺人's (`taskext/task326`) is served with
`clothesshop` made `clothesshop2` and `backGround` made `taskGround`: a layer of the room's background
(`AbstractScene.taskGround`) moved by `taskShift`, which the 制衣间's patch sets so that the things laid out for
the wider 服装店 of 2010 stand in it. A free talk a script opens by a name no table keeps (`71_clothesshop_talk`) is
the supplement's (`TaskNpcService.showNpcPanelFreely`).

`task/taskextmanager` holds a task action said while the scene's scripts are
not running yet and says it again once they are: a quest's mini game says how
it went when the scene comes back (`game/brickgame`), and the scene and its
scripts are entered again here rather than kept under the game.

The newbie quest's scripts (135, 140, 150) were replaced on the CDN by later
versions and are rebuilt after the official walkthrough of December 2011. 布拉德的求知欲 (41, of 2011) has
no script left at all: `taskext/task41` is rebuilt (`rebuild/src/taskext/task41`): the three rooms of 2013 still
hold its 冰封植物 (`item8`–`item10`), which it makes pickable while its step is done (`14_8`), as 4399's
walkthrough video shows them picked; `gen_tasks.py` takes its quest with the rebuilt script (`REBUILT_SCRIPTS`).
Era scripts that the 2013 world breaks are patched rather than rewritten: `rebuild/src/taskext/task<N>` holds
the decompiled era script with its change (a REBUILT note in the class changed) and a `BINDS` file, the `--bind`
arguments of the symbols the era file embeds; `rebuild/build/all.sh` compiles each and puts it on the era file's art
(`swf_transplant.py`). So far: 433 (亚比收集计划: the lit 电子展示柜 is clickable, the 2014 room having none) and 204
(时空隧道: the floors' room names of 2013, spacetimefb1 and spacetimefb2) and 211 (勇士羽翼: the 2010 潮流前线 was
wider than the 2013 room, so its two lights and the wing are moved in, and the arrow points at the revival bar's
信息卡; the era file's timeline classes, `task211_fla`, are compiled with it and bound again, for their stop()
frames). 1648 (失踪的小动物: the 2012 道具店's 招财猫, "moneyCat", is looked for only if the room has it; the decompiled frame script "new function" is the function again) and 1684 (危险动物入侵？: the tuft of hair moved off the 2013 奥拉广场's stairs; its top-level art classes, the kitten button Task1688_Cat (symbol 256) among them, and timeline classes bound again). 1335 (手绘礼物: 幻影丛林, the room it listened in, is not in the January 2013 config, so it listens in 奥拉之树 too, where 多克特 stands; its timeline classes bound again). 356 (奇迹冰殿的黑洞: the January 2013 冰风地带 has no way out of its own for the script to hide; its films, made by name, are referenced so that they are compiled and bound again). The control bar's 信息卡 sends `NewbieEvent.ON_CLICK_USERCARD`, as the 2013 bar did (勇士羽翼's step 214
waits for it).

### 亚比 and battles

The battle screen (`pet/petfightnew`) and battle entry
(`pet/loginpetfightnew`, `IPetFight`) are rebuilt after official 2011–12
screenshots, on the 2013 PetClient protocol: `54_2` starts a fight, `1401`
to `1405` are the player's actions, `2401` to `2422` the server's replies.
The 亚比 page of the battle lists the 亚比 in the order of the 亚比背包 (the 2401
view's `ord`).
Battle sprites are `fightassets/pet<race>`; a 亚比 without a sprite is shown
as its large picture, and sprites without a back view are mirrored. A sprite
stands in frame 1, is hurt in frame 2, attacks in frame 4 and plays a status
skill in frame 6; frames 3 and 5 are empty in all but a few early five-frame
sprites. As in the game's battle screen (`PetActionFrame`), a physical or
special skill plays the first of frames 4 and 3 that holds a picture, a status
skill the first of 6 and 5, and a sprite with neither plays the other kind's.
Skill animations are `fightassets/effect<skill>`, for every skill of the 亚比
data; 219 of them were uploaded later in 2013 (February to December: 星诺力量,
the 圣灵星诺 line's skills …) and are taken from the archive like the others,
and 12 more (菲尔's 焚天魔焰 line, 雷帝神's 末日 … , uploaded 2014–16) from the
game's CDN; 咆哮之牙 and 组合机器人's 心技体合一 (the revival's 90001) have no
animation anywhere and are shown without one (梅卡's four 原· skills, without one too, gave way to
拉贝尔幻影's, which have theirs). Boss
films (`bossfightmovie/boss<id>`) play when the battle opens and at the HP
thresholds the later client used. After a 道具, by the player or by the computer's
亚比 (its 高级活力豆 when out of PP), a short movie plays over the 亚比 that
took it and the battle goes on when it ends, as in the later client
(`UseItemMovieHelper`): green for 体力糖 and the 药剂, blue for 活力豆. The
2013 movie was in the lost battle module and the later one
(`pet/fightasyncres/reverthpmovie`, `revertppmovie`) is not kept, so it is
drawn in code: a flash round the 亚比, a column of light rising over it, rings
at its feet, sparks, the 亚比 glowing; about two seconds.

究极 and 圣域 (both of 2014) are in the same battle engine. 究极 (`battle.ts`
change / unchange; the later PetClient's `1407` RQST_BATTLE_POWERUP, answered `2417`):
the 亚比 becomes its 究极 form (the pet table's PMJiujiData of its line, at the top
等级: 三阶, 二阶 for the two 战骑) as a battle-only copy of the record kept, with the
form's skills and the row's points added, for its 究极回合数 after the round it changed
in; then (or when it falls, is switched out, or the battle ends) the record kept has
the same share of its 体力. Again once a form is over (the later BigSkillMCHandler_ChangeView
is 究极变身 again when the form ends: no once a battle). A wild 亚比 or a boss (`aiTurn`) changes first, and again as soon as it can once its form is over, and then uses its 超奥义, once, before its other skills; in a 亚比对战 for either player (`duel.ts`: 1407 a choice of the turn, changed before the skills, as against a wild 亚比; 2417 turned round, so the other's screen changes its far 亚比, `changeForm` with the far side's movie<form>_1). The two 战骑 are
契约 (jiujiType 2): their row has no points and 9999 rounds, and `gen_pmdata.py` adds the
PMJiujiQiyueData of the same 等级 (`qy`: 回复最大体力值 100%, 伤害抗性 60%, 速度等级 +3, the
契约技能's name and words); their change is 坐骑召唤 (2417 `qiyue`), the 伤害抗性 is taken off
each blow on them while they ride, and the 契约技能's words are read for the mount's blow after
each attack (每回合攻击结束时…额外造成N点), 满月血脉's chance to clear the other's raised
levels and 新月血脉's to guard its own each round. A 圣域技能 does not try again while its
state lasts. 圣域 (`shengyu.ts`): the
pet table's PMWeather rows, by their BuffXML (306 makes the field, 308 / 240 act at a
round's end on the 亚比 of some 属性, 322 when one comes out, 160 / 366 power, 304 / 328
damage taken, 375 a floor; 310 a 圣域技能: its chance, the field it needs, its rounds).
One field at a time: a 特性 brings it the moment its 亚比 comes out (`arrivals`: at the
battle's start, in the views of 2303 and a 2421 after 2401; after a switch or the next of a
team; in a 亚比对战 too; 阳炎 and 月华, 自动循环激活,
every 5 rounds), a skill 召唤X圣域 (一定概率: half the time, RECONSTRUCTED). The 圣域技能
(learnt at Lv60) are lasting effects of the engine (on each blow, on each blow taken,
immunities …). The battle screen plays `petfightres/changeviewres`, and shows the
field's `skillbackground_306_<id>` and `petfightbsicon/icon_306_<id>` with its words.

The button above the skills (`BigSkillButton`) is character 898 of the later
`pet/petfightnew` (its BigSkillMC, put into the rebuilt battle module beside the 属性等级
panel by `swf_transplant.py --add-art`): frame 1 聚能中, 2 究极变身, 3 剩余回合 N (its
mcNum), 4 坐骑召唤 and 5 the 契约技能's name (txtSkillName), 7 超奥义, 8 BOSS克星, as the later
BigSkillMCHandler_ChangeView, BigSkillMCHandler_Bargain and BigSkillMCHandler_AoYi show them. With it the four skills (and the 属性 row) move down
40 pixels inside the panel; the rest of the screen is as before. The 究极 rule is the
later handler's: 聚能中 until the line's 聚能回合数 after the 亚比 came out (0 at 三阶).
The change (2417) plays the form's own movie first, as the later ChangePetView.showTalkMovie:
`pet/petfightchangeviewmovie/movie<form>_0` (class `ChangeViewMovie<form>_0`, 47 of the 49
forms), over the battle at 0,0, then as its showEffectMovie: the form loaded first,
`ChangeViewEffectUp` over the 亚比 and `ChangeViewEffectDown` under it at once, the background
dimmed (setBrightHalf); at Up's 14th frame the 亚比 goes and the form grows in (12 frames),
at its 16th the points rise over it (`AbilityMovie`, character 3373 of the later
`pet/petfightnew`). A 契约's 坐骑召唤 has no cut-in: `petfightres/bargainres`' MCBargain, the
screen shaking at its 10th frame as the form comes. The form going back (its rounds out) plays
`ChangeViewEndMovie` (character 376, all its frames: `swf_transplant.py --add-sprite`), the 亚比
growing in at its 12th frame (变身点), as the later ChangeViewStatus. A new pet view calls back
a frame after it is made (a sprite already loaded called back before the caller held the view:
the refresh in the callback then made a second view nothing took away, under the next 亚比). The button's plate is centred under the
战斗 wheel (its axis, 890.5), each frame by its own plate (聚能中/究极变身/剩余回合 and
超奥义/BOSS克星 are drawn at different places in the button).
Three 究极 forms' picture files (2161, 2190, 2244) carry a stock rabbit drawing as their
small picture, which the game never showed; `peticon_fill.py` knows it by its placements
(`STAND_IN`) and makes their small picture from their large one, so the HUD shows the form.

超奥义 (`aoyiOf`, `canAoyi`): the later pet table's column 40 (AoYiConfig.getAoYiSkillId)
names the skill and the skill table's column 19 its kind (强袭, 潜能, 战界, 神化, BOSS克星).
It is used as a skill of the four (`1401` with its id, the later UseBigSkillHandler's
SkillType.AOYI_BIG), costs no PP, and once per 亚比 per battle (每场战斗超奥义仅可使用一次);
every 亚比 of the line has it (the later isGetAoYiSkill came from an activity; RECONSTRUCTED).
The 2411 of a 超奥义 says so (`ao`), and before its blow the screen plays, for either side's
亚比 (the later UseSkill asks AoYiConfig of the 亚比 using it), the later AoYiMovieHelper's movie:
`pet/aoyitakeeffectmovie/aoyitakeeffectmoviebase` (TakeEffectMovieBase) with
`aoyitakeeffectmovie<race>` in its `mc`, over the whole screen. Its words are read like any
skill's, with the later rules they need: 护盾 (`makeShield`: of the most 体力, the damage, the
体力 now or lost, n points; 护盾存在时 effects are `whileShield`; 当护盾被打破时 is `onbreak`),
斩杀 (`execute`, growing each round out), marks with layers (`stacks`; `stackEachTurn`,
`stackAt` at N layers, `stackHp` under N% 体力, `stackPower` per layer; a short name is the
mark that ends with it: 古魂 for 星神古魂), 体力回复效果 (`healMult`) and the skills a skill
sets off by name (触发技能X: the pet table's `named`, read into the skill that names it;
灵兽之域•南 is the table's 灵兽之域·南, 超·磁暴 its 超·磁爆). All 59 read to the last word.
The later mechanics they name are lasting effects of the engine (skilltext.ts `Timed`):
`state` (风暴, 巨大化, 狂战: conds 若处于X状态, effects `whileState`; 狂战's `onlyAttr` makes
属性技能 of other 属性 fail), `stateEachTurn` (每回合概率进入X), `onheal` (每次回复体力值时),
`hurtStack` / `hurtPower` (a round it was hurt or lost 体力 in), `every` (每N回合再触发),
`onfatal` (受到致命伤害时: keeps 1 体力), `fuse` (效果结束时引爆), `dotHeal`, `useHeal` and
`ppTax` (邪念幻境), `healHurt` (禅), `beforeAct`, `echo` (逸仙剑法 again at the round's
end), `stackGain` / `stackGive`, `markBreak`, `exposed`; and on blows `ifFoeMark` (the other
carries the mark another skill of the line gives: 冰凤之印, 魂斗之印 …), `minCurFrac`,
`dmgEven`, `chanceByMark`. 诅咒 (the later status's own words, NewStatusUtil: 每回合扣除1/4最大
体力值; its 3 rounds RECONSTRUCTED) is a lasting `dot` from "诅咒" and shows as a status.

异常状态 icons: the view (`pmSView`) carries `sts`, each status with the rounds left on it
(睡眠 and 冰冻 counted as the next round sees them; 寄生 0: till cured), beside the `st`
words. The battle module draws them as the later client does (NewStatusIconList,
StatusIcon, NewStatusUtil): `pet/status/statusicon_<frame>.png` (frames 睡眠 1, 中毒 2, 害怕
3, 诅咒 4, 麻痹 5, 混乱 6, 冰冻 7, 寄生 8, 烧伤 9, 束缚 10, 衰弱 16; the files are of 2023,
the 2013 ones are lost) at 22×20, the rounds in white when 1 to 29, in a row below the 亚比's
name on both sides (StatusIcons.as); the mouse over one shows its name, its tip words where
they say what this battle does, and 剩余持续回合数. Other states stay words in brackets. Points of values (提升全数值N点, 吸取对方N点双防数值, 电能填充's per layer)
change the battle's numbers, not 等级 (`statPts`, `perLayer`). A 潜能 or 战界奥义 that gives
no turns lasts the battle. RECONSTRUCTED numbers where the words give none: 一定概率 30%,
一定体力值 1/8 of the most 体力, 一定的护盾 1/10, 一定概率秒杀 10%, 攻击基础数值越高概率越高
a tenth of that value (at most 60%), 受到攻击则叠加效果 four times at most.

Backgrounds of skills (`SKILL_BACKGROUNDS`, `Battle.bg`, the view's `bg`): the later
client's `skillbackground/skillbackground_<key>` with its appear, stay and disappear movies
(BackGroundViewHandler): 夜之域 `65` (a starry night of 2012) for its turns, 星神之域
`460`, and the 23 战界奥义 `s_2_<skill>` (the later NewFightBSConfig keys) while the 亚比 that
used one is out. Which key the server sent for 夜之域 and 星神之域 is lost; these are the
files that show them. A skill's background goes over the 圣域's; the 圣域 icon stays.

The words of the battle's reports are the server's (every client, the later one too, only
shows the server's desc, adding " 。"; its own line is 第N回合), and the server is lost: they
are RECONSTRUCTED, in the game's own words where they are known — "[亚比] 使用了 技能" as the
official screenshots of 2011 show it, 出战 (the later 亚比 tab's 当前出战), 克制 / 微弱 (the
numbers floating over the 亚比), 秒杀 (the skills' words), 究极变身; no wording
from other games. The cut-ins of 究极变身 and 超奥义 and the 圣域 movies hold no
text field: their words are drawn in them (the form's name), and no client file has a line (台词)
for them; the later client writes nothing when 究极变身 or 逃跑 is clicked, so neither does this
one (its 第N回合 in the later client's colour). The 2417 line (X究极变身成了Y！ and the row's own
背包前端描述) is RECONSTRUCTED like the other reports.

A skill with no animation of its own plays the later client's generic one
(SkillMap.getSkillAttributeEffectId: `fightassets/effect<10000000 + 属性×100 + kind>` or
`effect2000000x` for a whole side; `ge` in the pet table's skills, sent with the skill's
report), as the later battle did; a status skill has none, as there. The blow lands (the
hurt, the numbers) at the animation's `att` frame (its second frame where it has no such
label: 踏破大地, 霸绝一击 and 76 more of the 2013 亚比's skills), and the turn goes on when it
ends, as the later UseSkill does. Some 亚比's own moves have parts their art makes black (a colour
transform with no colour: 赤翼魔龙王's attack throws black shards and rings at the other side,
frames 33–48 of its 55, before 魔龙碎天's own animation); they show as drawn.

Skill effects are placed as the later UseSkill.setEffectMovie places them: on the user
for its own skills and those labelled `move`, over the whole screen unmirrored for
`all_notflip` (the 刷屏 big skills), over the whole screen mirrored for the far side for
`all`, else on the target.

A 连击's numbers come as the later SkillResultHandler times them (a hit every 8 frames, more
than 8 within 50 frames) but laid out as the battle screen of 2013–14 showed them (players'
recordings): each hit's number small and red, one under another in columns of six over the 亚比
(a 暴击 hit's yellow; the columns moved to stay on the screen, left of the panel), then the whole damage big and yellow after the words 连击, all fading
together. The digits are the later module's: the red "-00000000" of its MultipleDecHp
(character 2374, `HitDigits`) and the yellow of its StrongDecHp (2357, `TotalDigits`); their
digit clips place their pictures directly, which `--image-shapes` turns into shapes (JPEG
pictures as well as lossless ones). The later "总伤害" / "N连击!" movies are of a later style
and are not used. The screen shakes (震屏: ten frames, up to 10 across and 5 up or down) at the
`shake` label of an attack (赤霄狼王's and others' sprites have one) only for the skills of the
later ShakeSkillConfig (弦月之斩 21043, 君焰狼王's; 嗨皮水雷 11311) and not on a 暴击, as there.
The special 暴击 pictures of 2013–14 (a 亚比's portrait over the screen, 赤霄狼王's in
鸣天一击) were files the later client named `pet/criticalhiteffect/crieffect_<race>`
(FightCriEffectConfig's specialIdArr, empty in the later client): none of numbers 1–2400 is
on the game's server any more, nor the 超系 portraits (`pet/degeneratorsuperpomovie`).

Wild 亚比 (`pet/wildpetservice`) walk in 126 rooms; the list per room comes
from the November 2012 world map and the later location table, and for the
story rooms of 风暴星系, 星辉城池, 炫光森林 and 荒之雪原's 副本 from `tools/data/wildpets-extra.json` (its sources per
亚比); a wild 亚比 after the 2013 tables (小星诺) wears its later walking figure. The rares an
activity gives (its `not_wild`: 小黑黑, 白京京, 小独角兽, 萝莉豆, 小石灵, 小白吐, 贝琪, 泽分, 泽时, 列卡,
卡索, 阿莫, 波波嘟) are never met wild, whatever the November 2012 map names; the generator's
inputs (the later wildpetservice and petfightnew sources) are not in the repository, so
`revival/wildpets.json` was cut by the same rule by hand. A rare may carry `hours` ([from, to),
China time): the server lists it in its room (54_7) and catches it (54_2) only then (`battle.ts`
`wildAt`: 托比 and 小磁狗 14–18, 小星猴 and 小鱼儿 19–20). The rebuilt module brings some rares out
in their own way, as the later module's `ScarePetManager`, `ScarePetAppearRules` and
`ScarePetLocationsMap` (the `game/` copy of `pet/wildpetservice`) have it for 风暴星系: 巨人山顶's
`FightEndStrategy` (托比 at (583, 326) after a battle won), 章鱼海湾's `RareFishStrategy` (蓝小布
only at the last place), and 水帘洞's `timersMap` (19:00–19:14, looked at every five seconds:
`ScarePetEvent.SCAREPETGENERATOR {RaceId: 362}` for the room's own `LittleFish`, which asks
`PetExtension2.54e_3 {type: 0}` -> `{canFight}` and sends `54e_4` as it starts the fight: once
a day in `dailyFights`); 水上都市, 流沙区域 and 原始林地 are told (`{RaceId}` 256, 282, 259) at every
quarter of an hour, in its first seconds, and when a place's roll picks their rare, which is never placed. 小星猴 (禁闭之门) is RECONSTRUCTED there too (ten 生肖 characters on the
foreground, 19:00–20:00). The rooms that bring their rare out themselves have it at rate 0: 巨人山脚
(its bear and `LovePetBearAppearHandler`, which the later copy of the room no longer starts:
`ScenePatches.bearOfYini` does) and 星云宝地 (its `Raining`, then `fish_pet` and the free talk
`rain_free_talk`). The
following 亚比 wears its walking figure (`PetClothesMap` → `skin/a0<id>`)
or, without one, its large picture, and the 亚比装扮 it wears: the follow variable's dress
field ("30002;30003") added to its clothes. The pieces are the 2013 ClothesData's PetClothes
30001–30011, each for one race (PetDressInfosMap); ClothesPartsDatas puts their parts on the
pet's head and body layers (`QI_CHONG_TOU__QIAN`, `QI_CHONG_TOUBU__HOU`, `QI_CHONG_QUGAN_*`) of the
walking figure, from `skin/a0300NN` (the parts), `skinicon/a0300NN` (the item's icon) and
`skinview/a0300NN` (the big picture), files of December 2010 to March 2011 on the game's
server (`game/`, with the big pictures of 朵朵兔's and 半沙之子's walking figures, which the
2013 files lacked). The 2011 dressing panel (`mmo.pet.petdress.view.dress.PetDressPanel`,
which the later bag still names) is lost: the bag's 装扮 tab (`ClothPage`) lays the pieces one
has out as the 道具 tab lays out items, in that page's own squares (`PetItem.createGrid`,
`createSquare`: the art of pet/petitem, the picture from `skinicon/` through ViewLoader), and
stands the 亚比 chosen on the art's blue platform (`dressEffect`, `dressBottom`, which the
bag's other tabs hide) as the album avatar of its walking figure and pieces. Riding (`pet/petride`) is the engine's own:
the player's actions turn to their riding rows (`ddzr`, `ddwr`: the "r" of
ActionInfo, `RidingMovingState`), where the clothes sit higher and the ride
clothes (`skin/a0100xx`, `SkinInfoForRidingPet`) draw the 坐骑, its stand movie
while standing; the server shares it as the `ms` user variable (`ride;<speed>`,
`walk`), which the 2013 SocketClient tells every client as `onMovingStateChanged`.
The ride clothes of the 37 坐骑 the later client added up to 2395 and the 超系 forms
(10081–10118, the later materialdata's parts: 10095–10098 on the 坐骑's head layers) are
added to the 2013 clothes service when `pet/petride` starts, on every client. Of the
亚比 with two looks the first is kept (the second came with a ride card), and the later
"V2" 坐骑 for two riders (光焰疾蝠) is left out.

### 组队挑战 (team battles)

The 2013 server's team battles are lost; their client asks are kept (PetClient's
tarSId and the slots of a battle, IPetFight.fightWithTeamBoss, SpacetimeTClient, the
FBTeamService's team key). `teambattle.ts` runs them on the 1v1 engine: a TeamFight holds
the members (each with his fighter, his choice, his foe) and the foes, and one Battle
whose mine and wild are pointed at the two of each act (`Battle.all` every fighter; a
round's start and end are worked a fighter at a time against the foe it faces,
`Battle.only`, and the battle's own part once, `Battle.globals`; a later-turn effect goes
to its fighter, `delayed.who`). Each act's message is turned for every page as it
happens: the side fields (reqSId, tarSId, slotId) become the places that page has the
fighters at, the views (pmmList) every fighter with its place (`battleView.tm`: the
player's name, the leader, or a foe). A turn waits for every member's choice
(CHOOSE_MS for a page that does not choose), switches and 道具 first, then every act by
`orderOf` (priority, then speed; ties at random), each member at his foe (the next
standing when it fell), each foe at a member's 亚比 at random. Whom a skill is for is its
range, the later SkillRange (pmdata `r`, column 13 of the later PMSkill rows; the skill list
of a 亚比 sends it to the page): one foe (3, the one chosen), a random foe (5, 7, 11), the
other side (6, 10: the act on the one chosen, then `act(…, { extra })` on each other one, the
same blow with its own chances and no PP, words or effects on the user; `foeSide`), all but
the user (8) or all (9: the user's teammates too), two foes (4); a teammate (1: chosen by the
page, `act(…, { ally })`: what the skill does for the user's side goes to that one,
`shareLines`), or the user's whole side (2: the act, then `shareLines` for each teammate). A
foe's skill for a teammate goes to one of its side at random. All foes down: each
member's `reward` (battle.ts `winReward`, the experience of the strongest foe for his
亚比 standing) and the spec's `onWin` for him. The client's FightPanel keeps one view a
place (`views`, `pv`; `placeAt`: TEAM_AT, the foes up the left, the team down the right),
the far 亚比's label for each other one (SideTag), and the target chosen after the skill, as
the later SmallSkillMC asks it: a skill for one foe or one teammate, with more than one
standing that it can be for, waits for a click on one (`startPick`: the later ChangeMouse
cursor, character 2935 of pet/petfightnew bound to TargetCursor, a sword over the foes and a
shield over the team; the 亚比 under it glowing as MCPetContainer's applayGlow), sent as
tarSId (a foe's place, or 0, 2, 4 for my side); the others go at once. A fallen 亚比 plays the
later McPetDie (pet/petfightnew_res, loaded with the battle: a burst at its feet, the 亚比
shrinking away from the 5th frame), and in a team battle its label goes with it. `revival_teamtest` (?dev=1) makes one with computer teammates for the
walk-throughs. An activity's team fight is added with `addTeamFight` (battle.ts), by a 54_2
species ("race:12567") or a 54_22 type ("type:89"): its spec may name `partners`, the
characters the game puts beside a player who comes alone (友情的试炼's 伙伴),
each a computer teammate with its own 亚比; a player alone without partners fights the first foe
by himself. The end (2403) carries `myTeamRaceIdArr`, the 亚比 of the player's side, which the
panels ask (FightPanel passes it to PetFightEvent).

### Bosses

`dailyactivity/dailyactivityservice` places the 守护者 and event bosses with
their own pictures (`dailyactivity/dailyboss<id>`), wakes them, plays their
films and talks (from the later conversation tables) and starts their
fights (`IPetFight.fightWithBoss`, `54_16`). The table of bosses, scenes and
forms is at the top of `DailyActivityService.as`; the server's is `GUARDIANS`
in `battle.ts`, and the wins count for 我的荣誉's 胜利数量 (`bossWins`). The egg a win
brings is `guardianEgg` there: the last form's, the egg of its line among the 2013
PetEggData's and `LATER_EGGS` (守护者 eggs of the February and August 2013 tables, which
the client adds at start, `control` `LaterEggs`), or `BOSS_EGGS` (终极麦斗王's 麦斗猪蛋,
猎空's egg, 奥弗's and 赫提's). 猎空's panel (`dailyactivity/bosspanel/shikarskybosspanel`, August 2013) is its
decompiled code compiled against the 2013 libraries (`rebuild/src/shikarsky`), on its art.
赫提's panel (`activityres/activity131212/alliancewatch`, December 2013) runs as it is, opened by
`ScenePatches` on 光翼联盟's 联盟守护者 stand; it fights 11852 with `fightWithTaskPet` (`54_2`),
which the server fights as the 守护者 it is (its egg with the first win, its mark 1850 in
`54_19`'s list for the panel's 已战胜).
A boss dressed as its 亚比 in a room where its own NPC stands (星际寻宝's 摩格, 伊莎女王, 夜眼风魔
and 机甲勇士: `STAND_INS`) is not placed: the NPC stands for it (`TaskNpcService.standFor`, as the
room's table places him, unless a quest's script has taken him away), and his talk offers the
challenge (`addNpcInteraction`, shown with his quests' 【任务】 choices).

The 念之塔 (黑暗念之塔) is the seals' scenes of 2011–12 (`scene/thinktowerof*`)
with `thinktower/thinktowerservice` (the later module's code compiled
against the 2013 interfaces, on its art) and its panel
`thinktower/enterpanel`; 幽冥大殿 (`scene/youanmingzhou2`, its later code on its
art) opens the panel. The server is `thinktower.ts` (`MentalHallExtension`).

The activities' fights (`PetClient2.startFight`, `54_22 {type, …}`) are added by
their modules with `addActFight` (`battle.ts`): the opponent, its level, what a
win gives, and for some a change to the player's 亚比 before the battle (修罗's and
凯撒's 祝福, 武神大陆's 将军令). The panels stay the era ones: 黑暗三连星 and 魔将挑战
(`sevenstar.ts`; 魔将挑战's two lost films are stand-ins of two empty frames,
`tools/blank_sprites.py`), 修罗 and 凯撒 of January 2013 and 召唤奇灵王 (its February
2013 copy compiled against the 2013 libraries) at 奇灵神树, whose 修罗 offers them
(`kingbosses.ts`), and 武神大陆's (`fightking.ts`; 吕布's and 刘备's from their 2014
copies). The gods of the 幻龙星系 (`godbosses.ts`): 天空之神, 施瓦辛格 and 波塞冬 from their
2014 copies, 魔龙之战 from its 2015 copy; their rooms' surviving files have the panels'
openers but no button any more, and the bosses stand where `baseservice/scenearrow`'s arrows
show the buttons were (拉诺斯 in 天神圣殿, whose 2012 room has none) and offer the panels
(the rebuilt `TaskNpcService` places them, `ScenePatches` gives their choice). An
activity's boss may bring helpers that come out one after another (`ActFight.team`, sent
as the opponent's switch, `2413` with `foe`). The 道馆's 最强防御PK战 (局 won by standing
their rounds, `Battle.insist`, sent by the rebuilt `insistFight`) and 玩偶迷阵 are
`gyms.ts`'s. 狼王再现 and 夜王回归 (`wnking.ts`) are the module of their 2016 copy
(`activity130221/wolfandnightking`) compiled against the 2013 libraries without its
later features, on the art of its own and its 2013–16 panels, opened by 狼王迪洛斯 and
夜王狄米特 at 魂塔顶端; their fights come through `addHandlerFight` (`54_22 {type: 99,
handler}`), and a 分身's trick (one of the player's 亚比 felled every fifth round, or
health back each round; 黑翼社's 天怒 bursting out from a round on, 星皇's 星神 every few rounds,
幻象格杀者's 幻境 that confuse, burn or heal the player's 亚比) is `Battle.boss`; 瞳灵's 战斗祝福
on every 亚比 of the bag (and the 幻境's 双攻+100) is `Battle.bagUp`. The battle screen puts the open panels away when a battle starts
(`ModalDialogManager.clearAll`, as the era fight did); they show themselves again
at its end.

### 四大副本

The 2013 `fbservice` and `fbteam` modules are lost; their 2025 copies are
compiled against the 2013 interfaces, and the choose panel is rebuilt on its
2016 art. A run goes through the later `FBLoaderService` and `FBTeamService`
as a team of one; the rooms' own scripts run as they did. A 2011 quest script that enters a 副本 itself
(`IFbService.joinFb`: 奇迹冰殿的黑洞's 卫兵) is sent the same way, and told ENTER_FB on the server's reply; the module's
own `FBButtonManager` no longer stops at the bar's missing 组队 button. The server
(`fb.ts`, FBExtension `fb_1` to `fb_9`, fights through `54_17`) keeps the
rooms' 亚比 and fights, the modes, the entries a day and the rating. Two
events the 2011 quest scripts of 幻影冰宫 wait for are given by them (REBUILT): a room cleared of its
wanderers is told on `IFbService` too (`FbWildPetManager`), and 冰霜断崖's 变异库斯特 gone is
`fbaixi4_boss_go_away_end` (`FBAixi4_4BossDisappear`), as 变异库斯特 (368) wants.

### Mini games

`game/gamemanager` is the later GameManager on the 2013 interfaces: it
shows a game's entrance panel and loads the game into the scene layer
(`SceneManager.loadGame`). The score is sent with the client's own
encryption and paid in 晶币 by the server.

### Shops and money

The catalog books (`catalog/*`) page through the archived page SWFs; the
pages to show and their order come from `rebuild/gen/bconfig`. The buy flow
uses the original material services. 晶币 pay for ordinary goods; goods
priced in real money in 2012 are paid in 星币, which only the 工具箱 gives.
A page's 全套购买 (`btnSetBuy_<套装>`) buys the 2013 ClothesSuit's clothes one
lacks in one `buyBatchMaterial` (`61_4`, "tp,mi,qt;…", RECONSTRUCTED).

### Home, garden and zoo

The 家园 (`furniture/b000247`) is rebuilt from the January 2012 tutorial
picture of the garden, which shows the whole screen: the scene takes that
picture at run time without the tutorial's labels. Its bar (`GardenBar`)
draws over the picture's strip, its friends' cards on copies of the
picture's one sample card; the server is `garden.ts` (`revival_gardenbar`,
and the 友谊留言板 of `house/messageboard`, the later module's code on its
art). 我的荣誉 is the era `honour/honourservice` with the April 2013
`honour/honour_res` and the 280 `honouricon` pictures; the server is
`honour.ts`. The bar's 勋章 is the player card's 勋章 page (`usercard/usercard_badge`,
its later copy), its 勋章 from the server's `70-1` (`honour.ts`). The 植树盆 offers
the owner's 树苗 (`SaplingPicker`; bought in the 种植手册, kept by `plants.ts`); a tree's
panel is the rebuilt `yz/treemanager` (kept out of the stand-ins, `no-stub.txt`). A player's avatar in a picture (the garden's cards, the zoo's
动物园信息) is the rebuilt `useravatar/useravatarservice` (`mmo.revival.RAvatar`). The 小屋 is built by the
rebuilt `house/houseloader` from the player's house record; asked to load with type 2 (GoPanel's 现在就去 of
a quest step in the 动物园) it goes to the owner's 动物园 rather than the 家园. The 动物园
(`furniture/b020000`) stands on the art of a later copy with code for the
2013 engine.

### The 工具箱 and the 沙盒

Both are in the control module (`ToolboxPanel`, `SandboxPanel`,
`SandboxRun`) and talk to the server through `SundriesExtension`
(`revival_toolbox`, `revival_sandbox`, `revival_mod`). The 沙盒 runs mods:
SWF files written against the interfaces of `mmo.revival.mod`
(`rebuild/src/shared`). `ModRun` (control) loads a mod into an application
domain of its own and implements `IModGame`; `scene/sandboxroom`, a
code-only scene, shows a mod's rooms (`SandboxRoom` implements `IModRoom`).
A mod's 亚比 pictures reach the game's modules through `mmo.revival.RDef`,
which the bag, the 仓库, the battle screen, following and the rebuilt
`peticonservice` ask before the application domain. A 沙盒 team fought
"together" is one battle whose other opponents wait in `Battle.foes` (each
comes out as the one before falls, the end names the first, which the client
waits for). A mod's party with `vip` sets the 蓝宝石 of the record while it is
out (`ModParty.vip`: given back by `endModParty`), and the client's
`MemberManager` follows the reply. [MODDING.md](MODDING.md) has the API and
the details.

## Ruffle

The site uses Ruffle 0.7.1 from npm. Points to know:

- `FileReference.save` drops non-ASCII file names, so files the 沙盒 saves
  have ASCII names.
- The client's links are disabled (`openUrlMode: "deny"`).
- Sockets go through Ruffle's `socketProxy` to the emulator.

Faults in the client that Ruffle exposes are worked around in the rebuilt
modules, not in Ruffle.
