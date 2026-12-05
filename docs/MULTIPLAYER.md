# 联机模式: a shared server

After the start page's 开始游戏, the game asks (its 进入奥拉星 screen; web/start.js
keeps what it remembers):

- **单机模式**: the game's server runs inside the page, for one 奥拉; saves stay
  in the browser. This is how the game always ran here.
- **联机模式**: the page connects to a shared server that you (or a friend)
  run. Write its address (for example `aola.example.com:8080` or
  `https://aola.example.workers.dev`), the 奥拉's name and a password.
  **检查服务器** asks the server whether it is there and how many are on.
  A new 奥拉 is made on **新建奥拉** (beside 进入): its own screen asks for its
  形象 (the 酷蓝 boy or the 粉雪 girl), the address, the name and the password
  twice, and 返回 goes back. 登录 with a
  name the server does not have is refused (it does not sign the name up).
  **改名字** changes the name of an 奥拉 (with its password, while it is not
  in the game).

`?mode=server&server=<address>&name=<name>` in the page's address writes them
into the start screen (a password is never taken from an address).

The game files are private. Run a shared server for yourself and the friends
you play with, not for the public.

## Running it

### Node (any computer)

```sh
npm run build:swf && npm run build      # the site, dist/
node server/src/node/multi.ts --port 8080 --data work/server
```

The same port serves the page (dist/), the game (`/__socket/9339`, a
WebSocket) and the small API (`/__api/status`, `register`, `remember`,
`forget`, `rename`, `password`, `save/export`, `save/import`:
`server/src/game/sfs2013/api.ts`). Open
`http://<that computer>:8080/`, choose 联机模式 and give it the same address.

| Option | |
| --- | --- |
| `--port N` | the port (default 8080, or `$PORT`) |
| `--bind ADDR` | the address to listen on (default `0.0.0.0`; `127.0.0.1` for this computer only) |
| `--data DIR` | the saves: one JSON file a key (default `work/server`, or `$AOLA_DATA`) |
| `--web DIR` | the site to serve too (default `dist`; `--web ""` serves only the game, the page then comes from elsewhere) |
| `--tables DIR` | where `www.9aola.com/revival/*.json` are (default `<web>/files`, or `build/rebuilt` with `--web ""`) |
| `--date DAY` | the game clock starts at this day (China time) at each start, for trying a day of the era; by default it is the real time (docs/IMPLEMENTATION.md, "The game clock") |
| `--closed` | no 注册: only 奥拉 already signed up may log in |
| `--max-players N` | at most N in the game at once (default 200); a login past it is told the server is full, but the player's own second page comes in |
| `--signups-per-day N` | new 奥拉 one address may 注册 a day (default 5; 0: no limit) |
| `--no-toolbox` | close the 工具箱 (晶币, 亚比 … for nothing), mods' gifts of 亚比 and their own species, 酷跑's free 金币 and 星星能量 shop and 导入存档 to the players, for a fair server, where the levels a client asks for a fight are also at most 5 over his strongest 亚比; open by default, as in 单机模式 (`--toolbox` opens it whatever `AOLA_TOOLBOX` says) |
| `--adopt` | a save with no password in it (copied in from elsewhere) takes the password of its first login; off by default |
| `--trust-proxy` | behind a reverse proxy or tunnel: the client's address (the password lock, the connections and the 注册 of an address are per address) is the last of `X-Forwarded-For`, the one the proxy added; off by default, when anyone could set that header. Without it, a server that sees the header from a local address says once in its log that every player counts as the proxy |

A record that cannot be written (the disk full, a record over 1.5 MB) is
logged and let go: the game goes on from what was last saved, so memory and
storage never disagree. A throw nothing caught is logged and the server goes
on; more than 50 in a minute end the process, for whatever started it to
start it again.

A connection that has not logged in within 30 seconds (or has logged out, or
had a login refused, and not logged in since) is closed. Connections not
logged in are few: 40 on the server (or half `--max-players`, if more) and 4
an address at once; the client connects on 进入 and logs in at once, so a
connection is one of them for a moment only. One refused (or a server not
there) is back on the start screen within 20 seconds with 连接服务器失败, where
进入 tries again (the socket under the client does not always say a connection
failed, so the login gives up on a login not answered: `login/Main.as`); pages
do not reconnect by themselves, so a restart brings no storm of them; one address (an IPv6 one by its /64, on Node and on
Cloudflare alike) holds at most 12 connections in all; the game's places
(`--max-players`) are counted at the login. A connection that does not answer
the server's ping (every 30 seconds) is ended. A client that sends too much
(extension requests, user variables, room joins, a few commands of their own)
has the rest dropped, and one that keeps on is closed. The same 奥拉
logged in again elsewhere takes over: the older page is told so in a dialog of
the game and its connection is closed.

Each option has an environment variable too: `PORT`, `BIND`, `AOLA_DATA`,
`AOLA_WEB`, `AOLA_TABLES`, `AOLA_DATE`, `AOLA_CLOSED`, `AOLA_TOOLBOX` ("0"
closes), `AOLA_ADOPT`, `AOLA_MAX_PLAYERS`, `AOLA_SIGNUPS_PER_DAY`, `AOLA_TRUST_PROXY` ("1" for on).

Saves copied in from elsewhere (a `user/<name>.json` with no password in it)
cannot be logged in to, unless the server runs with `--adopt`: then the first
login gives it its password. A copied-in save whose id another 奥拉 here has
(every server's ids start at 10001) takes the next id of this server at its
first login, and keeps all else; the other 奥拉 is not touched. Copy in only your own. (Players can bring in a
save themselves: 存档 below.)

The `--data` folder must not be inside the `--web` folder (the site's files
are anyone's to download): the server refuses to start so.

Nothing in it is particular to a host: a VPS, a container, or a home PC
behind a tunnel run it the same. Back up the `--data` folder to keep the saves.
For a server reached over the internet, put it behind HTTPS (a reverse proxy
or a tunnel): the page on an `https://` address can only open `wss://`
sockets.

### Cloudflare (Workers and a Durable Object)

`server/src/cloudflare/worker.ts` is the same game on Cloudflare: the Worker
serves dist/ as static assets and hands `/__socket/` and `/__api/` to one
Durable Object, which holds the world and keeps the saves in its storage.

1. Build the site: `npm run build:swf && npm run build`.
2. Copy `server/src/cloudflare/wrangler.example.toml` to `wrangler.toml` at the
   repository's root and change `name` if you like.
3. `npx wrangler deploy` (it downloads wrangler, which is not among the
   repository's dependencies, and asks you to sign in to Cloudflare the first
   time). Keep `wrangler.toml` out of commits if it holds anything of yours.
4. Open the address it prints, choose 联机模式 and give it that address.

### The split setup: the site on a static host, the game on Cloudflare

The Worker's free plan serves at most 20,000 static files, and the site has
about 22,000; Netlify, GitHub Pages and the like have no such limit. So put
the site there and run only the game on the Worker:

1. In `web/config.js` set `server` to the address the Worker will have (for
   example `"https://aola-revival.<you>.workers.dev"`; the start screen's
   服务器地址 then starts filled in), and build: `npm run build:swf && npm run
   build`. `dist/` is the site, with a `_headers` file (files checked again on
   use, since rebuilt ones change under the same names; no indexing) that
   Netlify and Cloudflare Pages read.
2. Netlify: make a site from `dist/` (drag the folder onto the Netlify app, or
   `npx netlify-cli deploy --prod --dir=dist`). Take its address
   (`https://<name>.netlify.app`). The free plan allows 100 GB of bandwidth a
   month and stops the site for the rest of the month beyond that (a player's
   first visit loads a few hundred MB, cached after); newer accounts are on
   credits instead (about 15 GB a month): check yours.
3. Cloudflare: copy `server/src/cloudflare/wrangler.split.example.toml` to
   `wrangler.toml` at the repository's root, set `AOLA_TABLES_URL` to the
   Netlify address (the game reads its tables from the site), and
   `npx wrangler deploy`. Take the Worker's address.
4. If the two addresses are not what you wrote in step 1, set `server` in
   `web/config.js` to the Worker's address and build and deploy the site
   again (or players write it in 服务器地址 themselves).
5. Players open the Netlify address, choose 联机模式, keep the address, give
   the 奥拉's name and a password, and 进入.

After an update: build the site and put `dist/` on Netlify again, then
`npx wrangler deploy` (the Worker is deployed from the source folder, no build
needed for it; its deploy restarts the game, which then reads the new tables
from the site). Players reload the page once so the new service worker takes
over.

A page on one address may talk to a game on another: the Worker answers the
page's requests for any origin, WebSockets are not bound by one, and the
page's service worker (which keeps the 2013 client off other sites) lets the
server's `/__api/` through. What
costs: Netlify is free within its bandwidth; the Worker's free plan may be
too slow for logins (below), the paid plan is 5 USD a month.

What the platform's limits mean here (checked against Cloudflare's
documentation; they may change):

- **The site has about 22,000 files**, and a Worker on the free plan may
  serve at most 20,000 static assets (100,000 on the paid plan). On the free
  plan the deploy is refused: either take the paid plan, or serve the site
  from elsewhere (GitHub Pages, any static host, the Node server with
  `--web`) and run only the game on the Worker: then the start screen's
  服务器地址 is the Worker's address while the page is the other host's (the
  split setup above). A file may be at most 25 MiB (none is).
- **The game lives in one Durable Object in memory** (its players, rooms,
  teams, battles). With the WebSocket API used here the object stays in
  memory while anyone is connected, and is evicted when idle: the saves are
  in its storage and come back, but teams, invitations, battles in progress
  and the password lock's counts are gone with it. That is also what a new
  deploy does (connections are cut; players log in again). Running time is
  billed while the object is active, so an empty server costs nothing and a
  busy one is a long-running object.
- **CPU time**: the free plan allows 10 ms of CPU per request; a login
  (PBKDF2, 60,000 rounds) or a 存档 import may take more. Use the paid plan
  for a server people play on.

The Durable Object must be SQLite-backed (`new_sqlite_classes`, as in the
example): a player's save can be larger than the 128 KB a value of the older
storage may be. `AOLA_CLOSED`, `AOLA_DATE`, `AOLA_MAX_PLAYERS` and `AOLA_ADOPT` under
`[vars]` are the Node server's `--closed`, `--date`, `--max-players` and
`--adopt` ("1" for on); `AOLA_TOOLBOX` "0" is `--no-toolbox`,
`AOLA_SIGNUPS_PER_DAY` is `--signups-per-day`. The Worker counts an address by
`CF-Connecting-IP` (an IPv6 one by its /64).
A Cloudflare Access policy in front of the Worker keeps it to the people you
invite.

## Accounts, saves and passwords

- **注册** makes an 奥拉 (not with `--closed`): a name of 1 to 12 characters
  without spaces, symbols or invisible characters, kept as its NFKC form (a
  full-width ＡＢＣ is ABC), and not alike to another's (the same letters in
  another case count as alike), and a password of 6 to 32 (改密码's rule too).
  Names alike are found by an index of their alike form (`name/<folded>`, one
  read; made once, from the keys only, for the saves before it), and 注册 and
  改名字 of names alike go one after the other, so two asked at once are not
  both made. An 奥拉 saved before names were kept in one form logs in by its
  name exactly as written, even where another 奥拉 has its plain form. One
  address signs up `--signups-per-day` 奥拉 a day and tries 注册 ten times in
  ten minutes at most (a name taken counts). Then only that password opens
  it, and one game a name: a second login ends the first.
- **登录** of a name the server does not have is answered as a wrong password
  is ("名字或密码不对哦。", as late, the same work done), so the names on a
  server are not found by trying them at the login, 改名字 or 存档; only
  注册 says that a name is taken, a few times a minute at most.
- **记住密码**: the page keeps a token the server gives (`/__api/remember`),
  not the password. The token logs in and does what the password does on the
  start screen and in the 存档 panels; 改密码 asks the password itself and
  ends every token (the page then asks for a new one). A token lasts 30 days,
  an 奥拉 has 5 at most, and taking 记住密码 off makes the server forget it.
  A page that kept a password before drops it at its next 进入.
- **Saving** is the server's, as one plays: each change is written at once
  (Node: one JSON file a key in `--data`, `user/<name>.json` an 奥拉;
  Cloudflare: the Durable Object's storage). Back up `--data`.
- **改名字 and 改密码 in the game** (one's own 信息卡): a rename asks for the
  password, ends the game and comes back into it with the new name (no other
  奥拉 may have it); 改密码 asks for the password now and the new one, and the
  game goes on. 改名字 on the start screen works too (out of the game).
- **存档** (the 工具箱's 导出存档 / 导入存档, with the password): the same file
  as 单机模式's, so a save goes from one mode to the other and back. An import
  keeps the 奥拉's name, password and friends on this server, ends its game
  and reloads the page. `--no-toolbox` closes imports (a file can hold any
  亚比 and items, as the 工具箱 gives).
- **Passwords** are kept as salted PBKDF2-SHA256 hashes, never as typed, and
  never leave the server (nor do the saves, but to their own 奥拉's export).
  A wrong one is answered a second later, and five within ten minutes from
  one address lock the name there for a minute, whichever way they are tried
  (login, 改名字, 存档); the player from his own address is not locked out.
  An empty one is wrong at once and not counted. One address makes 10 of the
  API's requests at once, then one every 3 s (`accounts.ts API_BURST`,
  `API_REFILL_MS`), whatever names it gives; the server hashes 2 passwords at
  a time (the rest wait their turn, so the saves' file work is not held up);
  the tables of these limits keep 50,000 keys at most, looked over once a
  minute.
  There is no 忘记密码: an 奥拉 is a name and a password, nothing else.
  The accounts' work goes a name at a time (a login, 注册, rename or import
  of one name waits only for others of that name), so an import ending a game
  holds up nobody else's login. A rename writes a marker, the new name, the
  id's name, takes the old away and the marker last, and moves the 排行榜 rows;
  a rename stopped between (the process ended) is finished or undone at the
  next look at either name, by its marker (no other record is ever deleted).
  Over `http://` the password crosses the network as it is: put a server
  reached over a network you do not trust behind HTTPS. Whoever runs a
  server can read its saves: use a password of your own for it.
- **Nothing else is lost** against 单机模式: the same game runs on the server
  (the 工具箱 too, unless `--no-toolbox`).
- **What the server checks itself**, whatever a client says: gathering gives
  only what the room's gather points give (`game.ts GATHER_POINTS`); a seal of
  the 念之塔, a floor of the 黑星堡垒 and 先哲's treasure need a fight won just
  now there by that connection (`wins.ts`); 动物捕捉's odds are the server's;
  a quest step the server finishes itself (items had, a task 亚比 beaten) is
  not the client's to finish (动物捕捉's sure first catch of a game, 6 a day
  however often a game is started); 猜弹珠 counts wins only as far as the games
  played allow; 斑比向前冲's 晶币 count to the mini games' 1000 a day; a 亚比
  in a fight is not moved, let go or fused, healed (治疗, the 沙盒's heal), given
  a 战术卡 or changed in form (超进化, 职业亚比, 骑士, 武神); the free 恢复 of the
  activities 40 a day; a learning film teaches only its own skill; the
  黑星堡垒 fights only the boss of the room one is in, and a floor is passed by
  its own boss; the dark gym fights only its 命运玩偶, and its 命运 is not rolled
  again till its fight; an activity's try (and 关羽's 魂) is not spent on a
  fight that cannot start (one already on, no 亚比 with 体力); 酷跑 runs a role neither owned nor
  rented as the first one; money stays within 0 … 9,999,999 (`money.ts`);
  the shop sells only what has a price (晶币 or 星币), never what is given
  (quest and event things, houses, eggs); a 副本's or 时空隧道's room
  (`<scene>@<name>`) and a 沙盒's are their owner's and his team's, a home
  anyone's to visit, a room's variables its owner's, and the objects a team's
  副本 passes are passed only in such rooms; every way into a room (a home's
  `cmdCreateAndJoinRoom` too) counts to the joins of once a second, and a
  visitor counts once an hour in a home's 足迹; a mod's 亚比 is the player's
  who made it known first: another may make it known as it is, not change it.

## What works together

- **Seeing each other**: everyone in a scene sees the others walk, speak
  (发言, 表情, 动作) and shoot (射击); the name above each is the 奥拉's
  name. A click on another 奥拉 opens its 信息卡 (and its HELLO's own
  panel). In 欢乐岛 the others in the spring are seen in the costume they
  chose in the 更衣室.
- **好友** (the bar's 好友): ask by name or from a 信息卡 (加为好友); the
  other answers 同意 or 拒绝, at once or later from the list (100 friends at
  most). The list shows
  who is on and where (a scene, someone's 家园, 小屋 or 动物园, a 模组);
  **找他** goes there, **他家** to his 家园, **删除** ends the friendship;
  a name opens his 名片. **私聊** talks with a friend who is on: a window over
  the game, a tab for each friend talked with; a line that comes while it is
  not open is shown for a moment, with a dot on his 私聊. Lines are kept for
  this game only.
  Where someone is, only friends and teammates are told; an ask to the same
  奥拉 again waits 10 seconds.
- **Homes**: a friend's 家园 (去他家 on a 信息卡, 他家 in the list), from
  there his 小屋 and his 动物园, as at home. A visitor sees what the owner has
  (the furniture, the trees, the zoo's animals) but changes nothing, except
  **摘果子**: one fruit of each fruiting a visitor, the last always left to the
  owner (only while in that 家园). The 小屋's and the 家园's **最近访问** (足迹) list the last 20
  visitors, with 去他家; the footprints count every visit. The 家园's **留言板**: a visitor leaves a
  message on one of six 便签 (20 a day), the owner reads them all, takes them off and writes his
  寄语; anyone may 举报 a message. The 家园's strip shows the owner's 徽章分数, 人气 (visits) and
  friends, and a card for the player and each of his friends: a click goes to that 家园.
- **组队** (the bar's 组队, or 邀请组队 on a 信息卡): up to 3, in the game's own
  menu and windows (team/team, drawn in 2010, as the 4399 guide of November 2010
  shows them). Out of a team the menu has 创建队伍, 加入队伍, 拒绝组队 (no invitations
  reach you; then 开启组队) and 组队教学; a member's 队伍信息 and 离开队伍; the
  leader's 邀请队员, 队伍管理 and 离开队伍. 邀请队员 and 加入队伍 ask for a click on a
  小奥拉 in the scene (a green arrow by the mouse meanwhile; a click elsewhere
  leaves it): the one invited, or the leader of the team you ask to join, answers
  in the window "…邀请你加入队伍" / "…申请加入队伍，您接受吗？" with the asker's head
  (接受 / 拒绝; unanswered in 30 seconds, 拒绝), while you see "你正在邀请 … 进行组队"
  and its 30 seconds. "X加入队伍" says who came; the leader has an "L" over his head
  for everyone in the room. 队伍管理 / 队伍信息 is the 奥拉小队 panel (the later
  team/teampanel's art): each member with his avatar, 查看信息, and for the leader
  任命队长, 踢出队伍 and 邀请队员. As in the 2013 game, a member walks after the
  leader on his own (a click does not move him) and goes only where the leader
  takes the team, from room to room (scenes, homes, 模组 rooms, and the team's
  副本 and 时空隧道): another map, 回家 or 找他 says 只有队长才能决定去哪里哦！ A
  leader who leaves passes the team on; one who leaves the team goes his own way
  again. Teams last while their members are on.
- **组队挑战**: the leader's fight is the team's. Every member in his room comes
  into the one battle with his first 亚比 that can fight, on his own battle screen:
  his 亚比 in front, his teammates' beside it, the foes facing them, each with its
  name, level and HP. A wild 亚比 comes once for each player (two or three of it), and
  so do a 副本's 小怪 and a 时空隧道 floor's 亚比 (a 副本's boss and a BOSS厅's come
  alone). The 守护者 a team fights together come all at once: 雷纳瑞 and 魂斗鱼 (雷鸣悬崖),
  the two 浮云尊者 (艺术广场), the 海洋守护者 伊泽 and 迦娜, and 终极麦斗王 with 猪阿饼 and
  猪阿酱 (the later TeamBossInteraction's); alone, each is fought as before, and the
  other 守护者 refuse a team (组队状态不能与boss对战！, the later client's words). 终极麦斗王
  with his pigs and 多古拉伯爵 with his two 南瓜车车 come all at once whoever asks: a team
  together, a player alone on this page by himself. A
  skill is chosen first, then whom it is for, as the later game asked it: a skill for
  one foe or for one teammate waits for a click on one (a sword cursor over the foes, a
  shield over your side, the 亚比 under it glowing) when more than one stands that it
  can be for; a skill for the other side hits every foe, one for all but the user every
  other 亚比, one for your side heals or raises every teammate too. A fallen 亚比 leaves
  the field with the later game's 倒下 movie, its label with it. Each turn waits for
  every player (30 seconds on each screen, then it chooses itself); then all act by
  priority and speed, each foe at one of the team's 亚比. A fallen 亚比 is replaced by its player; one with none left watches. Only the
  leader can run away, for the team; a member cannot start a fight. All foes down:
  each player wins for himself (his 亚比 out gets the experience, and each gets what the
  win brings: a 守护者's 亚比蛋, the 副本's progress, the tunnel's coins). Nothing is
  caught in a team (组队战斗中不能捕捉亚比哦！).
- **副本 and 时空隧道 in a team**: the leader's 开始挑战 takes the team in (each
  member with an entry of his own left: "玩家#…#已经没有进入次数了！不能一起进入哦！"
  otherwise); its rooms are the team's (`<room>@<key>`), the members follow the leader
  through them, and the 副本's steps (doors, its talks) are shared as the era modules
  send them (sendCustomCommand: the room's others get it). The leader's end of the run
  is everyone's, each with his rating and pay. The 时空隧道 of a team (the era's
  TeamTowerExtension) is the team's own: its floors are the leader's, whoever asks.
- **亚比对战** (亚比对战 on another 奥拉's 信息卡, both in the same place):
  the other agrees within a minute, and both fight on their own battle screens, each with his
  own 亚比 in front. Each turn waits for both: 30 seconds on each screen, then
  it chooses for its player (the first skill with uses left, else he waits);
  a fallen 亚比 is replaced by its player (in 30 seconds the next one); the
  side with none left loses, and 逃跑 gives up. Nothing is won or lost: both
  fight with copies of their bag, 体力 and PP full, for no experience or items.
  Each may use his 亚比's 究极变身 (or 坐骑召唤) and 超奥义 as against a wild 亚比; the
  other's screen plays them at the far 亚比 (the far side's cut-in, the 超奥义's movie), and
  every skill's animation, 刷屏 and 震屏 included, plays for either side.
  The battle screen's chat line (bottom right, its 聊天 page) speaks to the
  room, so the two read each other while they fight; it works in any battle.
- **QQ星酸牛奶飞行棋 and 伢牙保卫战** (节日活动's QQ星酸牛奶乐园 and 伢牙乐大庙会): players in the
  room sit at one table and play one game (the 电脑 take the seats left free 6 seconds after
  someone sat down); a player who leaves the game is out of it (one of players alone is won by
  the last one there).
  Up to three stand on the 河马宝宝's teeth and dance together.
- **模组 together**: a team whose members have loaded the same mod (the same
  id and version) plays its rooms together: in a team a mod's room is one room
  for the team, and the leader going into one takes the others along. A mod
  can share what happens with `sendTeam` / `onTeam` (docs/MODDING.md, 组队).
  Its fights are each player's own. On a shared server a mod's 亚比 species,
  once loaded by one player, are known to the whole server until it restarts.
Not there: team fights in mods, 战队 and 兵团, trading.

## How it is made

- `server/src/game/sfs2013/host.ts`: the game for any host (a Store, the
  tables, the connections). `src/node/multi.ts` and `src/cloudflare/worker.ts`
  only carry bytes and files to it.
- `accounts.ts`: names and passwords (PBKDF2-SHA256, salted), 注册's limits
  (`SignupGuard`), the tokens of 记住密码. One game a name: a second login of
  the same 奥拉 ends the first. `core/locks.ts`: the accounts' work a name at
  a time, and the records everyone writes (the 排行榜, the 气球's wishes) a
  change at a time (`game.ts updateShared`). `core/addr.ts`: an address as the
  limits count it.
- The login screen: `rebuild/src/login/mmo/user/login/StartScreen.as` (新建奥拉
  and 进入 side by side in 联机模式) and `NewAolaScreen.as` (with `LookView.as`, the
  形象's pictures); `web/start.js`'s `register` (with the 形象: `/__api/register`'s
  `look`, `game.ts LOOKS`) and the token of 记住密码.
- `social.ts`: 好友 (kept by player id, so a new name keeps its friends) and
  组队 (in memory), under the extensions the 2013 client numbers
  (`BuddyManagerExtension`, `TeamExtension`, `revival_*` commands).
- `teambattle.ts`: 组队挑战, the team's battles on the 1v1 engine of battle.ts
  (its two pointed at the two of each act, a round's start and end worked a fighter
  at a time); each player's page has the battle turned to his places (0 his own, 2
  and 4 his teammates', 1, 3, 5 the foes). `server.ts` relays sendObject (asObj, the
  era's sendCustomCommand) to the room.
- `house.ts`: the homes' rooms (`<owner>_<house>_Home`) and the 足迹; `garden.ts`: the 家园's
  strip and the 留言板 (kept apart from the owner's record, `board/<owner id>`).
- The players' records are kept live (`LiveRecordStore`): two players
  changing one record at once (a visitor picking fruit while the owner
  fights) both count.
- The client: `rebuild/src/control/mmo/control/Social.as` (what arrives
  without being asked, going where someone is, following the leader),
  `FriendPanel.as`; `rebuild/src/team` (team/team: TeamService on its art) and
  `rebuild/src/teampanel` (the 奥拉小队); the battle screen's places for a team
  (`petfight` FightPanel, SideTag); `ModRun.as` / `ModGame.as` for mods in a team.
- Tests: `server/test/multiplayer.test.ts` (two players over the real
  protocol), `register.test.ts` (注册, 记住密码, the places), `claims.test.ts`
  (what a client says and the server checks), `hardening.test.ts`,
  `cloudflare.test.ts`.
