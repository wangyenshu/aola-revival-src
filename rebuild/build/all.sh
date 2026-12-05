#!/bin/sh
# Build every rebuilt module and install it under <out-root> at the URL the
# January 2013 manifest gives it. Usually run through build-swf.sh.
#   build/all.sh <out-root> <game-root>
#     e.g. build/all.sh ../../build/rebuilt ../../game
# Env: ROYALE, PLAYERGLOBAL, LIBSWC (see as3c.sh), FFDEC (ffdec.jar)
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="$HERE/../src"
OUT="$HERE/../out"
TOOLS="$HERE/../../tools"
DEST="${1:?out root}"
GAME="${2:?game root (for artwork reused by rebuilt modules)}"
W="$DEST/www.9aola.com"
# The archived file for a game path (first version found).
art() { ls "$GAME/www.9aola.com/$1"* 2>/dev/null | head -1; }
mkdir -p "$OUT/swc"
export SHARED="$SRC/shared"
build() { # <module dir> <main> <out name> <installed relpath>
  sh "$HERE/as3c.sh" "$SRC/$1" "$2" "$OUT/$3" | grep -E "Error|error:|written" || true
  [ -f "$OUT/$3" ] || { echo "FAILED $1"; exit 1; }
  if [ -n "$4" ]; then mkdir -p "$(dirname "$W/$4")"; cp "$OUT/$3" "$W/$4"; echo "installed $4"; fi
}
rm -f "$OUT"/*.swf
build login mmo/user/login/Main.as login.swf "user/login.swf%3F1301301"
# The start screen without the January 2013 campaign (no earlier picture survives):
# tools/clean_start.py takes the title and captions out of user/yunyingres and the
# links to 百田's other games out of sight in user/yunyingstart.
mkdir -p "$W/user"
python3 "$TOOLS/clean_start.py" --ffdec "${FFDEC:?ffdec.jar}" --res "$(art user/yunyingres.swf)" --start "$(art user/yunyingstart.swf)" \
  --out-res "$W/user/yunyingres.swf%3F130124" --out-start "$W/user/yunyingstart.swf%3F121203"
# Era files fixed where they cannot work as they are (tools/patch_scripts.py): a panel that
# removes itself from FloatPanelManager went round without end (library/common), the
# 2010 亚比特训's cards had nowhere for the 亚比's icon (pet/pettraining), 动物捕捉's
# 天空乐园 clouds drew black (game/catchanimal), and 木面侠's picture (the 2016 copy of
# dailyactivity/dailyboss10093) shows its 超系 form: 木面侠's own figure is put in.
python3 "$TOOLS/patch_scripts.py" --ffdec "${FFDEC:?ffdec.jar}" --game "$GAME" --out-root "$DEST"
# 天启之心's quests (uploads of 2017–18; their scripts and choice panels) and 六龙星系's first one
# (奇特的亚比——伊乐！, task3744) call
# SimpleCustomLoader.loadSingleResource with two arguments more than the 2013 method takes: their
# calls go to play.swf's LaterCustomLoader. So do 剑圣太白's 太白挑战 (activity130627/taibaifight), whose
# button for a 亚比 under Lv100 opens the 我要变强 panel of 2014 (not in this world: LaterCustomLoader
# says so).
for f in taskext/task3744 taskext/task4392 taskext/task4401 taskext/task4410 taskres/task4392/task4392_1 taskres/task4401/task4401_3 \
    activityres/activity130627/taibaifight/taibaifight_main; do
  mkdir -p "$W/$(dirname $f)"
  python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=LaterCustomLoader \
    --note "$f: SimpleCustomLoader -> LaterCustomLoader (aola-revival)" \
    "$(art $f.swf)" "$W/$f.swf%3F1210"
done
# 数码星诺's panel (activity130307, a copy of 2015) asks LocalStore.allowStore, which the 2013 library
# lacks: compileMe instead (no answer: its first-time tip is not shown). It and 欢乐颂's panel
# (activity130613/odetojoy) heal before a fight with the later IPetDataService.recureAllPet(callback,
# true), which the 2013 method (one argument) refuses: the true is dropped (abc_rename --drop-arg).
# 剑圣太白's panel (activity130620/taibai) starts its 伤害挑战 with the later IPetFight.hurtFight(false,
# start), one argument more than the 2013 method takes: the call goes to switchFightMode, which the
# rebuilt petfight answers by calling start (LoginPetFightService). So do 疾风之试炼's panel and game
# (activity130822/highwindtrial) for 疾风终结者.
mkdir -p "$W/activityres/activity130620/taibai"
python3 "$TOOLS/abc_rename.py" --rename hurtFight=switchFightMode \
  --note "activity130620 taibai: IPetFight.hurtFight -> switchFightMode (aola-revival)" \
  "$(art activityres/activity130620/taibai/tbpanel.swf)" "$W/activityres/activity130620/taibai/tbpanel.swf%3F1210"
mkdir -p "$W/activityres/activity130822/highwindtrial"
for f in mainpanel game; do
  python3 "$TOOLS/abc_rename.py" --rename hurtFight=switchFightMode \
    --note "activity130822 highwindtrial $f: IPetFight.hurtFight -> switchFightMode (aola-revival)" \
    "$(art activityres/activity130822/highwindtrial/$f.swf)" "$W/activityres/activity130822/highwindtrial/$f.swf%3F1210"
done
# 贝克多芬's panel (activity130627/beethoven) asks TipsManager.addMaterialTips, which the 2013 class
# lacks: its TipsManager is play.swf's LaterTipsMgr (the same, and addMaterialTips adding nothing).
mkdir -p "$W/activityres/activity130627/beethoven"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr \
  --note "activity130627 beethoven: TipsManager -> LaterTipsMgr (aola-revival)" \
  "$(art activityres/activity130627/beethoven/mainpanel.swf)" "$W/activityres/activity130627/beethoven/mainpanel.swf%3F1210"
# 人鱼国 and 幻象海底 (copies of 2013) swim with the later IMoveStateService.flyWithSuperClothes and
# cancalFlyWithSuperClothes, which the 2013 service lacks: fly and walk instead.
for f in scene/holysword/holysword1 scene/newheroking/newheroking3; do
  mkdir -p "$W/$(dirname $f)"
  python3 "$TOOLS/abc_rename.py" --rename flyWithSuperClothes=fly --rename cancalFlyWithSuperClothes=walk \
    --note "$f: flyWithSuperClothes -> fly, cancalFlyWithSuperClothes -> walk (aola-revival)" \
    "$(art $f.swf)" "$W/$f.swf%3F1210"
done
mkdir -p "$W/activityres/activity130307/datastar"
python3 "$TOOLS/abc_rename.py" --rename allowStore=compileMe --drop-arg recureAllPet:2=2 \
  --note "activity130307 datastar: LocalStore.allowStore -> compileMe, recureAllPet's second argument dropped (aola-revival)" \
  "$(art activityres/activity130307/datastar/mainpanel.swf)" "$W/activityres/activity130307/datastar/mainpanel.swf%3F1210"
# 战武罗德's panel (activity130509/luode) asks LocalStore.allowStore too: compileMe (its first-time
# film is not shown first).
mkdir -p "$W/activityres/activity130509/luode"
python3 "$TOOLS/abc_rename.py" --rename allowStore=compileMe \
  --note "activity130509 luode: LocalStore.allowStore -> compileMe (aola-revival)" \
  "$(art activityres/activity130509/luode/main.swf)" "$W/activityres/activity130509/luode/main.swf%3F1210"
# 木星诺's and 冰星诺's panels (activity130314/woodnuo, activity130321/icestar: copies of 2014–15) ask
# LocalStore.allowStore as well: compileMe (their first-time story and films are not shown by
# themselves; 星辉角斗场's 木星诺 plays its story first, ScenePatches). 冰星诺's heals before its fights
# with recureAllPet(callback, true): the true dropped.
mkdir -p "$W/activityres/activity130314/woodnuo" "$W/activityres/activity130321/icestar"
python3 "$TOOLS/abc_rename.py" --rename allowStore=compileMe \
  --note "activity130314 woodnuo: LocalStore.allowStore -> compileMe (aola-revival)" \
  "$(art activityres/activity130314/woodnuo/woodnuomainpanel.swf)" "$W/activityres/activity130314/woodnuo/woodnuomainpanel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename allowStore=compileMe \
  --note "activity130321 icestar entrance: LocalStore.allowStore -> compileMe (aola-revival)" \
  "$(art activityres/activity130321/icestar/entrance.swf)" "$W/activityres/activity130321/icestar/entrance.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename allowStore=compileMe --drop-arg recureAllPet:2=2 \
  --note "activity130321 icestar mainpanel: LocalStore.allowStore -> compileMe, recureAllPet's second argument dropped (aola-revival)" \
  "$(art activityres/activity130321/icestar/mainpanel.swf)" "$W/activityres/activity130321/icestar/mainpanel.swf%3F1210"
# 吃货斑比's panel (activity130502/banbi/eat) holds the screen while a 美食币 drops with the later
# ProgressFullSprite.lockScreen / unlockScreen, which the 2013 class lacks: show / close.
mkdir -p "$W/activityres/activity130502/banbi/eat"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activity130502 banbi eat: ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity130502/banbi/eat/banbieatmain.swf)" "$W/activityres/activity130502/banbi/eat/banbieatmain.swf%3F1210"
mkdir -p "$W/activityres/activity130613/odetojoy"
python3 "$TOOLS/abc_rename.py" --drop-arg recureAllPet:2=1 \
  --note "activity130613 odetojoy: recureAllPet's second argument dropped (aola-revival)" \
  "$(art activityres/activity130613/odetojoy/otjpanel.swf)" "$W/activityres/activity130613/odetojoy/otjpanel.swf%3F1210"
# So does 小心！桃乐丝！'s game (activity130418/bewaretaolesi, of the 2014 re-run) before 桃乐丝's fight.
mkdir -p "$W/activityres/activity130418/bewaretaolesi"
python3 "$TOOLS/abc_rename.py" --drop-arg recureAllPet:2=1 \
  --note "activity130418 bewaretaolesi tlsgame: recureAllPet's second argument dropped (aola-revival)" \
  "$(art activityres/activity130418/bewaretaolesi/tlsgame.swf)" "$W/activityres/activity130418/bewaretaolesi/tlsgame.swf%3F1210"
# 黑翼社 (November 2013): 瞳术道馆's room (scene/xielunyan, a later copy) and the 天怒挑战 and 天煞挑战 panels load
# with the later SimpleCustomLoader.loadSingleRes (SimpleCLLoader, play.swf's, does it and the 2013 loader's
# loadSingleResource); 天煞挑战's films with the later ResScheduler.getRes (ResLater, play.swf's); 天怒挑战,
# 疾星特训 and 开启六芒星阵 hold the screen with the later ProgressFullSprite.lockScreen / unlockScreen.
mkdir -p "$W/scene/xielunyan" "$W/activityres/activity131031/skyangrychallenge" "$W/activityres/activity131031/skybreakchallenge" \
  "$W/activityres/activity131114/fightfaststar" "$W/activityres/activity131121/opensixstar"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader \
  --note "LATER scene/xielunyan: SimpleCustomLoader renamed SimpleCLLoader, play.swf's (aola-revival)" \
  "$(art scene/xielunyan/xielunyan.swf)" "$W/scene/xielunyan/xielunyan.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename lockScreen=show --rename unlockScreen=close \
  --note "activity131031 skyangrychallenge: SimpleCustomLoader renamed SimpleCLLoader, ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity131031/skyangrychallenge/mainpanel.swf)" "$W/activityres/activity131031/skyangrychallenge/mainpanel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename ResScheduler=ResLater \
  --note "activity131031 skybreakchallenge: SimpleCustomLoader renamed SimpleCLLoader, ResScheduler renamed ResLater, play.swf's (aola-revival)" \
  "$(art activityres/activity131031/skybreakchallenge/sbc_mainpanel.swf)" "$W/activityres/activity131031/skybreakchallenge/sbc_mainpanel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activity131114 fightfaststar: ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity131114/fightfaststar/fightfaststar.swf)" "$W/activityres/activity131114/fightfaststar/fightfaststar.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activity131121 opensixstar: ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity131121/opensixstar/mainpanel.swf)" "$W/activityres/activity131121/opensixstar/mainpanel.swf%3F1210"
# 轰鸣道馆 (November 2013): 雷霆挑战's and 万钧挑战's panels ask the later IBossSeason and 兵团 services through
# ServiceContainer's statics and its instance (LaterHub, play.swf's, hands out the revival's for them) and
# hold the screen with lockScreen / unlockScreen; so does 莫奈向前冲's game, which its panel starts by the later
# GameTable's GAME_MonaiRush (LaterGameTable, play.swf's).
mkdir -p "$W/activityres/activity131128/leiting" "$W/activityres/activity131128/wanjun" "$W/activityres/activity131128/monaigame" \
  "$W/activityres/activity131128/monaigo"
python3 "$TOOLS/abc_rename.py" --rename GameTable=LaterGameTable \
  --note "activity131128 monaigo: GameTable -> LaterGameTable, play.swf's (aola-revival)" \
  "$(art activityres/activity131128/monaigo/mainpanel.swf)" "$W/activityres/activity131128/monaigo/mainpanel.swf%3F1210"
# 双生机甲 (January 2014): its panel asks the later TipsManager.addMaterialTips (LaterTipsMgr, play.swf's).
mkdir -p "$W/activityres/activity140116/twinmecha"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr \
  --note "activity140116 twinmecha: TipsManager -> LaterTipsMgr, play.swf's (aola-revival)" \
  "$(art activityres/activity140116/twinmecha/twinmecha.swf)" "$W/activityres/activity140116/twinmecha/twinmecha.swf%3F1210"
# Its hub (twinmechamain, MainPanel: 擎空's and 炽天's) asks the later LocalStore.getAndSetFlag (LaterLocalStore,
# play.swf's) for its first film. 擎空's 双生机甲 (activity140109) asks the later TipsManager.addMaterialTips
# (LaterTipsMgr) and IPetDataService.getMyPackageEff, the bag's 战斗力 for its 推荐 难度, which the 2013 service
# lacks: getSelectPetId in its place (a small number: the 推荐 is 简单's).
mkdir -p "$W/activityres/activity140109/twinmecha"
python3 "$TOOLS/abc_rename.py" --rename LocalStore=LaterLocalStore \
  --note "activity140116 twinmechamain: LocalStore -> LaterLocalStore, play.swf's (aola-revival)" \
  "$(art activityres/activity140116/twinmecha/twinmechamain.swf)" "$W/activityres/activity140116/twinmecha/twinmechamain.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename getMyPackageEff=getSelectPetId \
  --note "activity140109 twinmecha: TipsManager -> LaterTipsMgr, play.swf's; getMyPackageEff -> getSelectPetId (aola-revival)" \
  "$(art activityres/activity140109/twinmecha/twinmecha.swf)" "$W/activityres/activity140109/twinmecha/twinmecha.swf%3F1210"
# 重生的星瞬 (October 2014): its panels ask the later TipsManager.replaceTips (LaterTipsMgr, play.swf's)
# and the later IPetBattleEffDataService (LaterServices hands out play.swf's LaterPetBattleEff).
mkdir -p "$W/activityres/activity141024/rebornstarmoment"
for f in rbsm_main rbsm_bringup; do
  python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename ServiceContainer=LaterServices \
    --note "activity141024 rebornstarmoment: TipsManager -> LaterTipsMgr, ServiceContainer -> LaterServices, play.swf's (aola-revival)" \
    "$(art activityres/activity141024/rebornstarmoment/$f.swf)" "$W/activityres/activity141024/rebornstarmoment/$f.swf%3F1210"
done
# 究极天天 (October 2014): its panels ask the later TipsManager.addMaterialTips (LaterTipsMgr), IBuffCache
# (LaterServices hands out LaterBuffCache) and IShareService.showSharePanelOfActivity with an ActShareData
# (LaterShare, its LaterShareService, and LaterShareData) and the later ShowBonusHelper.showBonus of one
# argument (LaterBonusShow), all play.swf's; its films and its 龙皇 game (勇气对决) lock the screen with the
# later ProgressFullSprite.lockScreen / unlockScreen (the 2013 show / close).
mkdir -p "$W/activityres/activity141031/jiujitiantian"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename ServiceContainer=LaterServices \
  --rename IShareService=LaterShare --rename mmo.interfaces.share:IShareService=mmo.interfaces.share:LaterShare \
  --rename ActShareData=LaterShareData --rename lockScreen=show --rename unlockScreen=close --rename ShowBonusHelper=LaterBonusShow \
  --note "activity141031 jiujitiantian: TipsManager -> LaterTipsMgr, ServiceContainer -> LaterServices, IShareService -> LaterShare, ActShareData -> LaterShareData, lockScreen -> show, unlockScreen -> close, ShowBonusHelper -> LaterBonusShow, play.swf's (aola-revival)" \
  "$(art activityres/activity141031/jiujitiantian/jiujitiantian_doc.swf)" "$W/activityres/activity141031/jiujitiantian/jiujitiantian_doc.swf%3F1210"
# 黑炎龙 (January 2013; its only panel the copy of January 2015): it asks the later IBuffCache through
# ServiceContainer.instance (LaterHub), the later ShowBonusHelper.showBonus of one argument (LaterBonusShow) and,
# for its 觉醒 (kept out of sight: ScenePatches), SimpleCustomLoader.loadSingleRes (SimpleCLLoader).
mkdir -p "$W/activityres/activity150123/blackdragonchallenge"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename ShowBonusHelper=LaterBonusShow --rename SimpleCustomLoader=SimpleCLLoader \
  --note "activity150123 blackdragonchallenge: ServiceContainer -> LaterHub, ShowBonusHelper -> LaterBonusShow, SimpleCustomLoader -> SimpleCLLoader, play.swf's (aola-revival)" \
  "$(art activityres/activity150123/blackdragonchallenge/blackdragonchallenge.swf)" "$W/activityres/activity150123/blackdragonchallenge/blackdragonchallenge.swf%3F1210"
# 伊乐's 六龙试炼 (December 2013; the copy of July 2014): its entrance asks the later IDailyQueue.getCommandData
# (LaterServices hands out LaterDailyQueue). Its 冰龙冰攻试炼's game (game/dragondiaryold) has lost its foe
# (ddenemy0): the February 2014 game's (game/dragondiary/ddenemy0, 冰罗皇), its class in dragondiaryold's package.
mkdir -p "$W/activityres/activity131226/yile" "$W/game/dragondiaryold"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices \
  --note "activity131226 yile: ServiceContainer -> LaterServices, play.swf's (aola-revival)" \
  "$(art activityres/activity131226/yile/yile_main.swf)" "$W/activityres/activity131226/yile/yile_main.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename mmo.game.dragondiary.view=mmo.game.dragondiaryold.view \
  --note "game/dragondiaryold/ddenemy0: the February 2014 game/dragondiary/ddenemy0 (冰罗皇), its class mmo.game.dragondiaryold.view.Enemy0 (aola-revival)" \
  "$(art game/dragondiary/ddenemy0.swf)" "$W/game/dragondiaryold/ddenemy0.swf%3F1210"
# 四大灵兽 (the re-run of September 2013 on the panels of 2012): its code asks the later IBossSeason and
# IBuffCache (LaterServices), ResScheduler.getRes (ResLater), ShowBonusHelper.showBonus of one argument
# (LaterBonusShow), all play.swf's, and DisplayUtil.stopAndRemoveChild (the 2013 stopAndRemove).
mkdir -p "$W/activityres/activity120906"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices --rename ResScheduler=ResLater \
  --rename ShowBonusHelper=LaterBonusShow --rename stopAndRemoveChild=stopAndRemove \
  --note "activity120906 fourmonsterchallenge: ServiceContainer -> LaterServices, ResScheduler -> ResLater, ShowBonusHelper -> LaterBonusShow, play.swf's; DisplayUtil.stopAndRemoveChild -> stopAndRemove (aola-revival)" \
  "$(art activityres/activity120906/fourmonsterchallenge.swf)" "$W/activityres/activity120906/fourmonsterchallenge.swf%3F1210"
# 灵兽宫主——苍穹圣龙 (March 2013; its code the copy of 2017): it asks the later IBossSeason and IBuffCache
# (LaterServices) and ResScheduler.getRes (ResLater), play.swf's.
mkdir -p "$W/activityres/activity130307/lingshougongzhu"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices --rename ResScheduler=ResLater \
  --note "activity130307 lingshougongzhu: ServiceContainer -> LaterServices, ResScheduler -> ResLater, play.swf's (aola-revival)" \
  "$(art activityres/activity130307/lingshougongzhu/lingshougongzhu.swf)" "$W/activityres/activity130307/lingshougongzhu/lingshougongzhu.swf%3F1210"
# 奥天超合体 (June 2014): its panel asks the later IBuffCache (LaterServices hands out LaterBuffCache) and
# TipsManager.addMaterialTips (LaterTipsMgr), both play.swf's.
mkdir -p "$W/activityres/activity140620/aotiansuperheti"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices --rename TipsManager=LaterTipsMgr \
  --note "activity140620 aotiansuperheti: ServiceContainer -> LaterServices, TipsManager -> LaterTipsMgr, play.swf's (aola-revival)" \
  "$(art activityres/activity140620/aotiansuperheti/atsht_main.swf)" "$W/activityres/activity140620/aotiansuperheti/atsht_main.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activity141031 jiujitiantian_bm: ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity141031/jiujitiantian/jiujitiantian_bm.swf)" "$W/activityres/activity141031/jiujitiantian/jiujitiantian_bm.swf%3F1210"
# 天羽凌风 (February 2014; the panel's copy of 2016): it reads its 挑战 with the later
# StringUtil.splitToIntArray (LaterStringUtil) and shows the later IBuffCache (LaterServices), play.swf's.
mkdir -p "$W/activityres/activity140220/tianyulingfeng"
python3 "$TOOLS/abc_rename.py" --rename StringUtil=LaterStringUtil --rename ServiceContainer=LaterServices \
  --note "activity140220 tianyulingfeng: StringUtil -> LaterStringUtil, ServiceContainer -> LaterServices, play.swf's (aola-revival)" \
  "$(art activityres/activity140220/tianyulingfeng/tianyulingfengchallengepanel.swf)" "$W/activityres/activity140220/tianyulingfeng/tianyulingfengchallengepanel.swf%3F1210"
# 联盟挑战回归 (December 2013): its entrance opens 帝刃的净化 (activity130808/swordchallenge), whose films it
# loads too, with the later ResScheduler.getRes (ResLater, play.swf's).
mkdir -p "$W/activityres/activity131205/leaguechallengeback" "$W/activityres/activity130808/swordchallenge"
python3 "$TOOLS/abc_rename.py" --rename ResScheduler=ResLater \
  --note "activity131205 leaguechallengeback entrance: ResScheduler -> ResLater, play.swf's (aola-revival)" \
  "$(art activityres/activity131205/leaguechallengeback/entrance.swf)" "$W/activityres/activity131205/leaguechallengeback/entrance.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename ResScheduler=ResLater \
  --note "activity130808 swordchallenge: ResScheduler -> ResLater, play.swf's (aola-revival)" \
  "$(art activityres/activity130808/swordchallenge/challengemainpanel.swf)" "$W/activityres/activity130808/swordchallenge/challengemainpanel.swf%3F1210"
# 永夜三巨头 (February 2013; its panel the November 2013 copy) asks the fightring module's IPetRingFunctionPermit
# of ServiceContainer.getService at once (LaterServices hands out play.swf's LaterFunctionPermit).
mkdir -p "$W/activityres/activity130221/yongyethreetycoon"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices \
  --note "activity130221 yongyethreetycoon: ServiceContainer -> LaterServices, play.swf's (aola-revival)" \
  "$(art activityres/activity130221/yongyethreetycoon/yongyethreetycoonpanel.swf)" "$W/activityres/activity130221/yongyethreetycoon/yongyethreetycoonpanel.swf%3F1210"
# 炼狱战狮 (April 2013; its panel the copy of January 2014) opens 炼狱狮王's with the later ResScheduler.getRes
# (ResLater, play.swf's), and as it closes (and as a battle begins) during 辛巴's rest leaves a notice with a countdown,
# of the later INotifyService (five arguments: the interface LaterNotify, play.swf's, its LaterNotifyService handed
# out by LaterServices) and the later
# MessageType.FIGHTLION_NOTIFY, which the 2013 interfaces lack (another notice of a rest: LIGHT_MAGIC_HOUSE_CDUP).
mkdir -p "$W/activityres/activity130418/fightlion"
python3 "$TOOLS/abc_rename.py" --rename ResScheduler=ResLater --rename FIGHTLION_NOTIFY=LIGHT_MAGIC_HOUSE_CDUP \
  --rename ServiceContainer=LaterServices --rename INotifyService=LaterNotify \
  --rename mmo.interfaces.notify:INotifyService=mmo.interfaces.notify:LaterNotify \
  --note "activity130418 fightlion: ResScheduler -> ResLater, ServiceContainer -> LaterServices, INotifyService -> LaterNotify, play.swf's; MessageType.FIGHTLION_NOTIFY -> LIGHT_MAGIC_HOUSE_CDUP (aola-revival)" \
  "$(art activityres/activity130418/fightlion/fightlion.swf)" "$W/activityres/activity130418/fightlion/fightlion.swf%3F1210"
# 绝版狂欢 (July 2013; its panel the copy of December 2016) leaves, as it closes with games left, a notice with a
# countdown of the later INotifyService (LaterNotify, as 炼狱战狮's) and of a later kind, MessageType.OUTOFPRINTPET
# (LaterMessageType, which LaterNotifyService leaves out), both play.swf's; it asks for its services through the
# container's instance (LaterHub).
mkdir -p "$W/activityres/activity130704/outofprintpet"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename INotifyService=LaterNotify \
  --rename mmo.interfaces.notify:INotifyService=mmo.interfaces.notify:LaterNotify --rename MessageType=LaterMessageType \
  --note "activity130704 outofprintpet: ServiceContainer -> LaterHub, INotifyService -> LaterNotify, MessageType -> LaterMessageType, play.swf's (aola-revival)" \
  "$(art activityres/activity130704/outofprintpet/oppmainpanel.swf)" "$W/activityres/activity130704/outofprintpet/oppmainpanel.swf%3F1210"
# 炎龙之子——炎·阳！ (September 2013; its panel the copy of June 2016) asks the later IBuffCache of ServiceContainer
# (LaterServices hands out LaterBuffCache), opens its panels with SimpleCustomLoader.loadSingleRes (SimpleCLLoader)
# and shows its egg with the later ShowBonusHelper.showBonus (LaterBonusShow), all play.swf's.
mkdir -p "$W/activityres/activity130926/yanyang"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices --rename SimpleCustomLoader=SimpleCLLoader --rename ShowBonusHelper=LaterBonusShow \
  --note "activity130926 yanyang: ServiceContainer -> LaterServices, SimpleCustomLoader -> SimpleCLLoader, ShowBonusHelper -> LaterBonusShow, play.swf's (aola-revival)" \
  "$(art activityres/activity130926/yanyang/yanyang.swf)" "$W/activityres/activity130926/yanyang/yanyang.swf%3F1210"
# 影龙之子——帝卡降临 (October 2013; its panel the copy of June 2016) starts 卡皮特's 伤害挑战 with the later
# IPetFight.hurtFight(false, start), as 剑圣太白's does, after switchFightMode(FightMode.NO_FIGHT_BONUS_PANEL), a mode
# the 2013 FightMode lacks (NORMAL: the revival's switchFightMode changes nothing); its panel asks the later IBuffCache of
# ServiceContainer (LaterServices hands out LaterBuffCache, play.swf's).
mkdir -p "$W/activityres/activity131017/kapitechallenge"
python3 "$TOOLS/abc_rename.py" --rename hurtFight=switchFightMode --rename NO_FIGHT_BONUS_PANEL=NORMAL --rename ServiceContainer=LaterServices \
  --note "activity131017 kapitechallenge: IPetFight.hurtFight -> switchFightMode, FightMode.NO_FIGHT_BONUS_PANEL -> NORMAL, ServiceContainer -> LaterServices (aola-revival)" \
  "$(art activityres/activity131017/kapitechallenge/kapitechallenge.swf)" "$W/activityres/activity131017/kapitechallenge/kapitechallenge.swf%3F1210"
# 卡卡修的超级试炼 (October 2013; its panel activity130207/kkxiu, pikazuo.ts) starts its 伤害挑战 with the later
# IPetFight.hurtFight(false, start), as 剑圣太白's does (switchFightMode).
mkdir -p "$W/activityres/activity130207/kkxiu"
python3 "$TOOLS/abc_rename.py" --rename hurtFight=switchFightMode \
  --note "activity130207 kkxiu: IPetFight.hurtFight -> switchFightMode (aola-revival)" \
  "$(art activityres/activity130207/kkxiu/kkxiu.swf)" "$W/activityres/activity130207/kkxiu/kkxiu.swf%3F1210"
# 三国群英会—觉醒吧！卧龙诸葛 (October 2013; sanguo2.ts): its 八卦阵 locks the screen with the later
# ProgressFullSprite.lockScreen / unlockScreen (show / close).
mkdir -p "$W/activityres/activity131024/downdragon"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activity131024 downdragon: ProgressFullSprite.lockScreen / unlockScreen -> show / close (aola-revival)" \
  "$(art activityres/activity131024/downdragon/downdragonmain.swf)" "$W/activityres/activity131024/downdragon/downdragonmain.swf%3F1210"
# 神龙重现's panel (activity130801/sevendragon; sevendragon.ts) asks TipsManager.addMaterialTips, which the 2013 class
# lacks: its TipsManager is play.swf's LaterTipsMgr.
mkdir -p "$W/activityres/activity130801/sevendragon"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr \
  --note "activity130801 sevendragon: TipsManager -> LaterTipsMgr (aola-revival)" \
  "$(art activityres/activity130801/sevendragon/sevendragonpanel.swf)" "$W/activityres/activity130801/sevendragon/sevendragonpanel.swf%3F1210"
# 时空巨龙 (June 2014; spacetimedragon.ts): its panel asks the later IBuffCache of ServiceContainer (LaterServices), the
# later LocalStore.getAndSetFlag (LaterLocalStore), ProgressFullSprite.lockScreen / unlockScreen (show / close) and
# TipsManager.replaceTips (LaterTipsMgr).
mkdir -p "$W/activityres/activity140627/spacetimedragon"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices --rename LocalStore=LaterLocalStore \
  --rename lockScreen=show --rename unlockScreen=close --rename TipsManager=LaterTipsMgr \
  --note "activity140627 spacetimedragon: ServiceContainer -> LaterServices, LocalStore -> LaterLocalStore, lockScreen / unlockScreen -> show / close, TipsManager -> LaterTipsMgr (aola-revival)" \
  "$(art activityres/activity140627/spacetimedragon/spacetimedragon.swf)" "$W/activityres/activity140627/spacetimedragon/spacetimedragon.swf%3F1210"
# 龙刃 (December 2013; longren.ts): its entrance locks the screen with the later ProgressFullSprite.lockScreen /
# unlockScreen (show / close) and opens 帝刃的净化 through the later ResScheduler (ResLater).
mkdir -p "$W/activityres/activity131219/longrenchallenge"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close --rename ResScheduler=ResLater \
  --note "activity131219 longrenchallenge entrance: lockScreen / unlockScreen -> show / close, ResScheduler -> ResLater (aola-revival)" \
  "$(art activityres/activity131219/longrenchallenge/entrance.swf)" "$W/activityres/activity131219/longrenchallenge/entrance.swf%3F1210"
# 风暴龙 (April 2014; stormdragon.ts): its panels ask the later IBuffCache through ServiceContainer.instance and the
# 商城's buying through it (LaterHub), ProgressFullSprite.lockScreen / unlockScreen (show / close) and
# TipsManager.addMaterialTips (LaterTipsMgr).
mkdir -p "$W/activityres/activity140410/stormdragon"
for f in sd_main sd_dazao; do
  python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename lockScreen=show --rename unlockScreen=close \
    --rename TipsManager=LaterTipsMgr \
    --note "activity140410 stormdragon $f: ServiceContainer -> LaterHub, lockScreen / unlockScreen -> show / close, TipsManager -> LaterTipsMgr (aola-revival)" \
    "$(art activityres/activity140410/stormdragon/$f.swf)" "$W/activityres/activity140410/stormdragon/$f.swf%3F1210"
done
# 万王史诗 (2014; kingepic.ts): its panel (bariconpanels/kingepicpanel, December 2014) asks MemberExtension 11_12 and
# 11_13, the commands of 天界十二宫's 天神 panels of 2013 (zodiac.ts): KE11_12 and KE11_13 here, so each keeps its
# own; it opens 蓝宝石's 找回 panel with SimpleCustomLoader.loadSingleRes (SimpleCLLoader).
mkdir -p "$W/bariconpanels"
python3 "$TOOLS/abc_rename.py" --rename 11_12=KE11_12 --rename 11_13=KE11_13 --rename SimpleCustomLoader=SimpleCLLoader \
  --note "bariconpanels kingepicpanel: MemberExtension 11_12 / 11_13 -> KE11_12 / KE11_13, SimpleCustomLoader -> SimpleCLLoader (aola-revival)" \
  "$(art bariconpanels/kingepicpanel.swf)" "$W/bariconpanels/kingepicpanel.swf%3F1210"
# 冰龙之子——冰罗皇 (December 2013; its main panel the copy of June 2016) asks the later IBuffCache of ServiceContainer
# (LaterServices: LaterBuffCache), shows its eggs with the later ShowBonusHelper.showBonus of one argument
# (LaterBonusShow), opens its panels with SimpleCustomLoader.loadSingleRes (SimpleCLLoader) and locks the screen with
# ProgressFullSprite.lockScreen (show); its 收集冰印 game locks it too.
mkdir -p "$W/activityres/activity131226/duoduoluochallenge"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices --rename ShowBonusHelper=LaterBonusShow --rename SimpleCustomLoader=SimpleCLLoader \
  --rename lockScreen=show --rename unlockScreen=close \
  --note "activity131226 duoduoluochallenge mainpanel: ServiceContainer -> LaterServices, ShowBonusHelper -> LaterBonusShow, SimpleCustomLoader -> SimpleCLLoader, play.swf's; ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity131226/duoduoluochallenge/mainpanel.swf)" "$W/activityres/activity131226/duoduoluochallenge/mainpanel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activity131226 duoduoluochallenge duoduoluo_inter: ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity131226/duoduoluochallenge/duoduoluo_inter.swf)" "$W/activityres/activity131226/duoduoluochallenge/duoduoluo_inter.swf%3F1210"
# 光龙之子——圣·天伊 (January 2014; its panels the copy of December 2014) asks the later IBuffCache of ServiceContainer
# (LaterServices: LaterBuffCache) and shows its egg and stone with the later ShowBonusHelper.showBonus (LaterBonusShow).
mkdir -p "$W/activityres/activity140109/lightdragonsunyile"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140109 lightdragonsunyile: ServiceContainer -> LaterServices, ShowBonusHelper -> LaterBonusShow, play.swf's (aola-revival)" \
  "$(art activityres/activity140109/lightdragonsunyile/yilechallengemain.swf)" "$W/activityres/activity140109/lightdragonsunyile/yilechallengemain.swf%3F1210"
for f in leiting/mainpanel wanjun/mainpanel; do
  python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename lockScreen=show --rename unlockScreen=close \
    --note "activity131128 $f: ServiceContainer -> LaterHub, ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
    "$(art activityres/activity131128/$f.swf)" "$W/activityres/activity131128/$f.swf%3F1210"
done
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activity131128 monaigame: ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity131128/monaigame/monaigo.swf)" "$W/activityres/activity131128/monaigame/monaigo.swf%3F1210"
# 密语魔法教室 (July 2013): its 魔法脆脆多 is started by the later GameTable's GAME_MAGICCCD (LaterGameTable,
# play.swf's).
mkdir -p "$W/scene/kafu"
python3 "$TOOLS/abc_rename.py" --rename GameTable=LaterGameTable \
  --note "scene/kafu magicclass: GameTable -> LaterGameTable, play.swf's (aola-revival)" \
  "$(art scene/kafu/magicclass.swf)" "$W/scene/kafu/magicclass.swf%3F1210"
# 神兵小盾 (July 2013): its panel holds the screen with lockScreen / unlockScreen while 小盾 levels up.
mkdir -p "$W/activityres/activity130711/xiaodun_nurturance"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activity130711 xiaodun_nurturance: ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity130711/xiaodun_nurturance/nurturancepanel.swf)" "$W/activityres/activity130711/xiaodun_nurturance/nurturancepanel.swf%3F1210"
# 圣盾奇凌王合体 (July 2013): its panel shows the player's buffs with the later service IBuffCache, which
# the 2013 ServiceContainer cannot give: that call made nops.
mkdir -p "$W/activityres/activity130725/sdqlw"
python3 "$TOOLS/abc_rename.py" --nop-seq '60{ServiceContainer}60{IBuffCache}46{getService}01 60{IBuffCache}87 80{IBuffCache} d5 d1 d0 2401 240d 2a 4f{addBuffView}04=1' \
  --note "activity130725 sdqlw: SDQLW_Main's IBuffCache.addBuffView call made nops (aola-revival)" \
  "$(art activityres/activity130725/sdqlw/sdqlw_main.swf)" "$W/activityres/activity130725/sdqlw/sdqlw_main.swf%3F1210"
# 时空要塞's activities of April 2014 load their films with the later SimpleCustomLoader.loadSingleRes
# (SimpleCLLoader's): 裂空菲洛 and 暗影匣.
# 时空裂缝 (scene/macross/macross3, a later copy) opens 裂空菲洛's panel the same way; 暗影匣's panel asks
# TipsManager.addMaterialTips (LaterTipsMgr).
mkdir -p "$W/activityres/activity140410/liekongfeinuo" "$W/activityres/activity140424/shadowbox" "$W/scene/macross"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader \
  --note "activity140410 liekongfeinuo: SimpleCustomLoader -> SimpleCLLoader (aola-revival)" \
  "$(art activityres/activity140410/liekongfeinuo/liekongfeinuo.swf)" "$W/activityres/activity140410/liekongfeinuo/liekongfeinuo.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename TipsManager=LaterTipsMgr \
  --note "activity140424 shadowbox: SimpleCustomLoader -> SimpleCLLoader, TipsManager -> LaterTipsMgr (aola-revival)" \
  "$(art activityres/activity140424/shadowbox/shadowbox.swf)" "$W/activityres/activity140424/shadowbox/shadowbox.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader \
  --note "LATER scene/macross/macross3: SimpleCustomLoader -> SimpleCLLoader (aola-revival)" \
  "$(art scene/macross/macross3.swf)" "$W/scene/macross/macross3.swf%3F1210"
# 菲洛的迷阵's 兑换 (activity140403/mazypass), 盼达博士的心愿 (activity140509/pandadrpray) and 数码迷城大冒险's
# 兑换 (activity140509/roomescape) ask TipsManager.addMaterialTips (LaterTipsMgr).
mkdir -p "$W/activityres/activity140403/mazypass" "$W/activityres/activity140509/pandadrpray" "$W/activityres/activity140509/roomescape"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr \
  --note "activity140509 roomescape: TipsManager -> LaterTipsMgr (aola-revival)" \
  "$(art activityres/activity140509/roomescape/roomescapemain.swf)" "$W/activityres/activity140509/roomescape/roomescapemain.swf%3F1210"
# Its 实验室 leaves the room after ShowBonusHelper.showBonus, the later one (LaterBonusShow), which goes on
# when there is nothing to show.
python3 "$TOOLS/abc_rename.py" --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140509 roomescape: ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140509/roomescape/roomescapesceneres.swf)" "$W/activityres/activity140509/roomescape/roomescapesceneres.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr \
  --note "activity140403 mazypass: TipsManager -> LaterTipsMgr (aola-revival)" \
  "$(art activityres/activity140403/mazypass/mazypass.swf)" "$W/activityres/activity140403/mazypass/mazypass.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr \
  --note "activity140509 pandadrpray: TipsManager -> LaterTipsMgr (aola-revival)" \
  "$(art activityres/activity140509/pandadrpray/pandadrpray.swf)" "$W/activityres/activity140509/pandadrpray/pandadrpray.swf%3F1210"
# 艾恩皇子的复国之路 (activity140430/aienprince): its 篇章 ask TipsManager.addMaterialTips (LaterTipsMgr) and show
# their 奖励 with the later ShowBonusHelper (LaterBonusShow).
mkdir -p "$W/activityres/activity140430/aienprince"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140430 aienprince: TipsManager -> LaterTipsMgr, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140430/aienprince/aienprince.swf)" "$W/activityres/activity140430/aienprince/aienprince.swf%3F1210"
# 极影艾恩 数码爆发 (activity140509/aynevolution) and its game ask the later LocalStore.getAndSetFlag
# (LaterLocalStore), StringUtil.isNullOrEmpty (LaterStringUtil), ProgressFullSprite.lockScreen / unlockScreen,
# SimpleCustomLoader.loadSingleRes (SimpleCLLoader's), TipsManager.replaceTips (LaterTipsMgr) and the later
# ShowBonusHelper (LaterBonusShow).
mkdir -p "$W/activityres/activity140509/aynevolution"
python3 "$TOOLS/abc_rename.py" --rename LocalStore=LaterLocalStore --rename StringUtil=LaterStringUtil \
  --rename lockScreen=show --rename unlockScreen=close --rename SimpleCustomLoader=SimpleCLLoader \
  --rename TipsManager=LaterTipsMgr --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140509 aynevolution: LocalStore -> LaterLocalStore, StringUtil -> LaterStringUtil, lockScreen -> show, unlockScreen -> close, SimpleCustomLoader -> SimpleCLLoader, TipsManager -> LaterTipsMgr, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140509/aynevolution/aynevolution.swf)" "$W/activityres/activity140509/aynevolution/aynevolution.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename StringUtil=LaterStringUtil --rename lockScreen=show --rename unlockScreen=close \
  --note "activity140509 aynevolution game: StringUtil -> LaterStringUtil, lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity140509/aynevolution/game.swf)" "$W/activityres/activity140509/aynevolution/game.swf%3F1210"
# 天极宝藏洞 (activity140516/preciouscave) asks TipsManager.addMaterialTips (LaterTipsMgr) and shows its 奖励
# with the later ShowBonusHelper (LaterBonusShow).
mkdir -p "$W/activityres/activity140516/preciouscave"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140516 preciouscave: TipsManager -> LaterTipsMgr, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140516/preciouscave/preciouscave.swf)" "$W/activityres/activity140516/preciouscave/preciouscave.swf%3F1210"
# 荒之雪原大冒险 (activity140523/adventureofsnowland) asks TipsManager.addMaterialTips (LaterTipsMgr) and the
# later ProgressFullSprite.lockScreen/unlockScreen (show/close).
mkdir -p "$W/activityres/activity140523/adventureofsnowland"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename lockScreen=show --rename unlockScreen=close \
  --note "activity140523 adventureofsnowland: TipsManager -> LaterTipsMgr, lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity140523/adventureofsnowland/snowland.swf)" "$W/activityres/activity140523/adventureofsnowland/snowland.swf%3F1210"
# 烈魄——剑魄之炼 (activity140523/liepo) asks TipsManager.addMaterialTips (LaterTipsMgr) and the later
# ProgressFullSprite.lockScreen/unlockScreen (show/close).
mkdir -p "$W/activityres/activity140523/liepo"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename lockScreen=show --rename unlockScreen=close \
  --note "activity140523 liepo: TipsManager -> LaterTipsMgr, lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity140523/liepo/lp_main.swf)" "$W/activityres/activity140523/liepo/lp_main.swf%3F1210"
# 奋起吧，圣纹艾恩！ (activity140516/ae) shows the 圣纹爆发's 奖励 with the later ShowBonusHelper (LaterBonusShow).
mkdir -p "$W/activityres/activity140516/ae"
python3 "$TOOLS/abc_rename.py" --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140516 ae: ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140516/ae/ae_mainpanel.swf)" "$W/activityres/activity140516/ae/ae_mainpanel.swf%3F1210"
# 天启七星 (July–September 2014; apocstars.ts): the seven stars' panels ask the later services the 2013
# ServiceContainer cannot give (IPetBattleEffDataService: LaterServices hands out play.swf's), the later
# ArtNumberManager.setAlignNumbers (LaterArtNumber), TipsManager.addMaterialTips (LaterTipsMgr) and
# ProgressFullSprite.lockScreen / unlockScreen (show / close); 廉贞's game setAlignNumbers too.
for f in activity140704/greedwolfstar/gws_code activity140711/sevenstar/ss_code activity140718/sevenstar2/ss2_code \
  activity140808/sevenstar3/ss3_code activity140822/sevenstar4/ss4_code activity140912/sevenstar5/ss5_code \
  activity140926/sevenstar6/ss6_code; do
  mkdir -p "$W/activityres/$(dirname $f)"
  python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices --rename ArtNumberManager=LaterArtNumber \
    --rename TipsManager=LaterTipsMgr --rename lockScreen=show --rename unlockScreen=close \
    --note "$f: ServiceContainer -> LaterServices, ArtNumberManager -> LaterArtNumber, TipsManager -> LaterTipsMgr, lockScreen -> show, unlockScreen -> close (aola-revival)" \
    "$(art activityres/$f.swf)" "$W/activityres/$f.swf%3F1210"
done
mkdir -p "$W/activityres/activity140822/sevenstar4"
python3 "$TOOLS/abc_rename.py" --rename ArtNumberManager=LaterArtNumber \
  --note "activity140822 sevenstar4 ss4_game: ArtNumberManager -> LaterArtNumber (aola-revival)" \
  "$(art activityres/activity140822/sevenstar4/ss4_game.swf)" "$W/activityres/activity140822/sevenstar4/ss4_game.swf%3F1210"
# 天启四皇 (August 2014; sihuang.ts): its hub opens the eight activities with SimpleCustomLoader
# (LaterCustomLoader: those not rebuilt yet say so) and replaces tips (LaterTipsMgr); 白皇挑战 asks the later
# IBuffCache the 2013 ServiceContainer cannot give (LaterServices); 龙皇挑战 starts its 伤害挑战 with the
# later hurtFight(false, start) (switchFightMode), shows its egg with the later ShowBonusHelper
# (LaterBonusShow: createBonus) and counts the 亚比 felled with the later PetFightEvent.PET_BE_KILLED, which
# the rebuilt battle screen tells as START_EFFECT.
mkdir -p "$W/activityres/activity140808/tianqisihuang" "$W/activityres/activity140808/whitekingchallenge" "$W/activityres/activity140822/dragonkingchallenge"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=LaterCustomLoader --rename TipsManager=LaterTipsMgr \
  --note "activity140808 tianqisihuang: SimpleCustomLoader -> LaterCustomLoader, TipsManager -> LaterTipsMgr (aola-revival)" \
  "$(art activityres/activity140808/tianqisihuang/tianqisihuang.swf)" "$W/activityres/activity140808/tianqisihuang/tianqisihuang.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterServices \
  --note "activity140808 whitekingchallenge wkc_main: ServiceContainer -> LaterServices (aola-revival)" \
  "$(art activityres/activity140808/whitekingchallenge/wkc_main.swf)" "$W/activityres/activity140808/whitekingchallenge/wkc_main.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename hurtFight=switchFightMode --rename ShowBonusHelper=LaterBonusShow --rename PET_BE_KILLED=START_EFFECT \
  --note "activity140822 dragonkingchallenge: IPetFight.hurtFight -> switchFightMode, ShowBonusHelper -> LaterBonusShow, PetFightEvent.PET_BE_KILLED -> START_EFFECT (aola-revival)" \
  "$(art activityres/activity140822/dragonkingchallenge/dragonkingchallenge.swf)" "$W/activityres/activity140822/dragonkingchallenge/dragonkingchallenge.swf%3F1210"
# 雀皇紫辰 (September 2014): its 史诗挑战 panel names its 道具 with the later addMaterialTips (LaterTipsMgr) and
# shows 奖励 lists that may be empty (LaterBonusShow). 红莲羽朱雀: its panels hold the screen with lockScreen /
# unlockScreen, play films with ResScheduler.getRes (ResLater) and show a 奖励 with one argument (LaterBonusShow).
mkdir -p "$W/activityres/activity140912/undeadbird" "$W/activityres/activity140912/rosefinchsuperevolutionfight"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140912 undeadbird: TipsManager -> LaterTipsMgr, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140912/undeadbird/undeadbird.swf)" "$W/activityres/activity140912/undeadbird/undeadbird.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close --rename ResScheduler=ResLater --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140912 rosefinchsuperevolutionfight: ProgressFullSprite.lockScreen -> show, unlockScreen -> close, ResScheduler -> ResLater, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140912/rosefinchsuperevolutionfight/rosefinchsuperevolutionfight_as.swf)" "$W/activityres/activity140912/rosefinchsuperevolutionfight/rosefinchsuperevolutionfight_as.swf%3F1210"
# 玄皇挑战 (September 2014): its first film the first time, by the later LocalStore.getAndSetFlag
# (LaterLocalStore); its panel asks the later IBuffCache the 2013 ServiceContainer cannot give
# (LaterServices). 断海流玄武: its panels hold the screen with lockScreen / unlockScreen.
mkdir -p "$W/activityres/activity140926/xhtz" "$W/activityres/activity140926/superturtle"
python3 "$TOOLS/abc_rename.py" --rename LocalStore=LaterLocalStore --rename ServiceContainer=LaterServices \
  --note "activity140926 xhtz: LocalStore -> LaterLocalStore, ServiceContainer -> LaterServices (aola-revival)" \
  "$(art activityres/activity140926/xhtz/xhtz.swf)" "$W/activityres/activity140926/xhtz/xhtz.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activity140926 superturtle: ProgressFullSprite.lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity140926/superturtle/superturtlepanel.swf)" "$W/activityres/activity140926/superturtle/superturtlepanel.swf%3F1210"
# 龙魂经验迷宫 (August 2014): its panels hold the screen with lockScreen / unlockScreen, play films with
# ResScheduler.getRes (ResLater) and show a 奖励 with one argument, or none (LaterBonusShow).
mkdir -p "$W/activityres/activity140815/dragonsoulexpmaze"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close --rename ResScheduler=ResLater --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140815 dragonsoulexpmaze: ProgressFullSprite.lockScreen -> show, unlockScreen -> close, ResScheduler -> ResLater, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140815/dragonsoulexpmaze/dragonsoulexpmaze_as.swf)" "$W/activityres/activity140815/dragonsoulexpmaze/dragonsoulexpmaze_as.swf%3F1210"
# 凌天霸青龙's 究极进化 (August 2014): its panels hold the screen with lockScreen / unlockScreen, name their
# 道具 with addMaterialTips (LaterTipsMgr), show a 奖励 list that may be empty (LaterBonusShow) and ask the
# later IBuffCache (LaterServices).
mkdir -p "$W/activityres/activity140822/ultimatebluedragon"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close --rename TipsManager=LaterTipsMgr --rename ShowBonusHelper=LaterBonusShow --rename ServiceContainer=LaterServices \
  --note "activity140822 ultimatebluedragon_doc: ProgressFullSprite.lockScreen -> show, unlockScreen -> close, TipsManager -> LaterTipsMgr, ShowBonusHelper -> LaterBonusShow, ServiceContainer -> LaterServices (aola-revival)" \
  "$(art activityres/activity140822/ultimatebluedragon/ultimatebluedragon_doc.swf)" "$W/activityres/activity140822/ultimatebluedragon/ultimatebluedragon_doc.swf%3F1210"
# 七天奇迹·复活神武月 (August 2014): its panels hold the screen with lockScreen / unlockScreen and play
# films with ResScheduler.getRes (ResLater).
mkdir -p "$W/activityres/activity140829/relivegodforcemoon"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close --rename ResScheduler=ResLater \
  --note "activity140829 relivegodforcemoon_as: ProgressFullSprite.lockScreen -> show, unlockScreen -> close, ResScheduler -> ResLater (aola-revival)" \
  "$(art activityres/activity140829/relivegodforcemoon/relivegodforcemoon_as.swf)" "$W/activityres/activity140829/relivegodforcemoon/relivegodforcemoon_as.swf%3F1210"
# 深海秘境's activities (June 2014): their panels and games load with the later SimpleCustomLoader.loadSingleRes
# (SimpleCLLoader), ask TipsManager.addMaterialTips (LaterTipsMgr) and call ShowBonusHelper.showBonus with one
# argument or an empty list that must still call back (LaterBonusShow); 数字迷阵's panel asks the later
# NewDialog.showCustomDialog (LaterDialog) and SocketClient.sendXtMsgAndCallBack (LaterSocket).
mkdir -p "$W/activityres/activity140606/blackjump" "$W/activityres/activity140613/ballballxiaohei" "$W/activityres/activity140620/numbermaze"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename TipsManager=LaterTipsMgr --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140606 blackjumpmainpanel: SimpleCustomLoader -> SimpleCLLoader, TipsManager -> LaterTipsMgr, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140606/blackjump/blackjumpmainpanel.swf)" "$W/activityres/activity140606/blackjump/blackjumpmainpanel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140606 blackjumpgame: SimpleCustomLoader -> SimpleCLLoader, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140606/blackjump/blackjumpgame.swf)" "$W/activityres/activity140606/blackjump/blackjumpgame.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140613 bbxh_main: TipsManager -> LaterTipsMgr, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140613/ballballxiaohei/bbxh_main.swf)" "$W/activityres/activity140613/ballballxiaohei/bbxh_main.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename NewDialog=LaterDialog --rename SocketClient=LaterSocket \
  --note "activity140620 numbermazepanel: SimpleCustomLoader -> SimpleCLLoader, NewDialog -> LaterDialog, SocketClient -> LaterSocket (aola-revival)" \
  "$(art activityres/activity140620/numbermaze/numbermazepanel.swf)" "$W/activityres/activity140620/numbermaze/numbermazepanel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename ShowBonusHelper=LaterBonusShow \
  --note "activity140620 numbermazegame: SimpleCustomLoader -> SimpleCLLoader, ShowBonusHelper -> LaterBonusShow (aola-revival)" \
  "$(art activityres/activity140620/numbermaze/numbermazegame.swf)" "$W/activityres/activity140620/numbermaze/numbermazegame.swf%3F1210"
# 天极之岛's 圣域剑地 and 圣域大乱斗 (May 2014): their panels load with the later loadSingleRes (SimpleCLLoader);
# 圣域剑地 reads its entries with StringUtil.splitToIntArray (LaterStringUtil); the board holds the screen with
# lockScreen / unlockScreen and clears its 亚比 icons with DisplayUtil.clearChildren (LaterDisplayUtil).
mkdir -p "$W/activityres/activity140523/shengyujiandi" "$W/activityres/activity140530/holymelee"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename StringUtil=LaterStringUtil \
  --note "activity140523 shengyujiandipanel: SimpleCustomLoader -> SimpleCLLoader, StringUtil -> LaterStringUtil (aola-revival)" \
  "$(art activityres/activity140523/shengyujiandi/shengyujiandipanel.swf)" "$W/activityres/activity140523/shengyujiandi/shengyujiandipanel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader \
  --note "activity140530 holymeleemain: SimpleCustomLoader -> SimpleCLLoader (aola-revival)" \
  "$(art activityres/activity140530/holymelee/holymeleemain.swf)" "$W/activityres/activity140530/holymelee/holymeleemain.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close --rename DisplayUtil=LaterDisplayUtil \
  --note "activity140530 holymelee_richman: ProgressFullSprite.lockScreen -> show, unlockScreen -> close, DisplayUtil -> LaterDisplayUtil (aola-revival)" \
  "$(art activityres/activity140530/holymelee/holymelee_richman.swf)" "$W/activityres/activity140530/holymelee/holymelee_richman.swf%3F1210"
# 幻象格杀者 (September 2013): its panel holds the screen with lockScreen / unlockScreen, plays its
# win film with ResScheduler.getRes (ResLater) and asks TipsManager.addMaterialTips (LaterTipsMgr).
mkdir -p "$W/activityres/activity130912/casekill"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close --rename ResScheduler=ResLater \
  --rename TipsManager=LaterTipsMgr \
  --note "activity130912 casekill: ProgressFullSprite.lockScreen -> show, unlockScreen -> close, ResScheduler -> ResLater, TipsManager -> LaterTipsMgr (aola-revival)" \
  "$(art activityres/activity130912/casekill/casekillpanel.swf)" "$W/activityres/activity130912/casekill/casekillpanel.swf%3F1210"
# play.swf carries the rebuilt scene engine (mmo.play.*, sources in src/control):
# it is in the main domain before any module loads. Everything else links
# against it as an external library.
# (with rebuild/gen/petfollow: the later 亚比's scene clothes, RPetClothes, for the 亚比 a scene puts.)
export GEN="$SRC/control" GEN2="$HERE/../gen/petfollow"
build play mmo/playmain/PlayMain.as play.swf "play.swf%3F130110"
unset GEN GEN2
java -jar "${FFDEC:?ffdec.jar}" -swf2swc "$OUT/swc/play.swc" "$OUT/play.swf" > /dev/null
export EXTRA_SWC="$OUT/swc/play.swc"
# The control bar: rebuilt control/control. Its 地图 planet is character 81
# of the era newBieHelpSystem/newBieHelpSystemService.swf, taken out with
# JPEXS and made a sprite of its own (swf_transplant.py --wrap-root).
build control mmo/control/DocControl.as control-code.swf ""
rm -rf "$OUT/planet"
java -jar "$FFDEC" -selectid 81 -format sprite:swf -export sprite "$OUT/planet" \
  "$(art newBieHelpSystem/newBieHelpSystemService.swf)" > /dev/null
python3 "$TOOLS/swf_transplant.py" --art "$OUT/planet/DefineSprite_81/1.swf" --wrap-root 81 \
  --code "$OUT/control-code.swf" --bind 0=mmo.control.DocControl --bind 81=mmo.control.BarPlanet \
  --note "REBUILT control/control: rebuilt code (aola-revival); the planet is character 81 of the era newBieHelpSystem/newBieHelpSystemService.swf" \
  --out "$W/control/control.swf%3F130117"

# World map: rebuilt map/map around the 30 Nov 2012 map 百田 published on its
# guide page (in game/ as map/mapguide2012.swf, from tools/fetch_refs.sh).
build map mmo/map/DocMap.as map.swf "map/map.swf%3F130124"

# NPCs: rebuilt task/tasknpc; its data (rebuild/gen/tasknpc) comes from
# tools/gen_npc_data.py, run once against the decompiled later module.
export GEN="$HERE/../gen/tasknpc"
build tasknpc mmo/tasknpc/DocTaskNpc.as tasknpc.swf "task/tasknpc.swf%3F130124"
unset GEN

# Tasks: rebuilt task/taskdefines (the 2012 newbie quest, RECONSTRUCTED),
# task/taskservice and task/taskextmanager, and the newbie quest's scripts
# taskext/task135, task140, task150 (and 布拉德的求知欲's, task41).
# The story quests' tables come from rebuild/gen/taskdata (tools/gen_tasks.py).
export GEN="$HERE/../gen/taskdata"
build taskdefines mmo/taskdefines/DocClass.as taskdefines.swf "task/taskdefines.swf%3F130124"
unset GEN
build taskservice mmo/taskservice/DocClass.as taskservice.swf "task/taskservice.swf%3F130103"
build taskextmanager mmo/taskextmanager/DocClass.as taskextmanager.swf "task/taskextmanager.swf%3F1210"
build taskpanelnew mmo/taskpanelnew/DocClass.as taskpanelnew.swf "task/taskpanelnew.swf%3F130103"
build tasktransport mmo/tasktransport/DocClass.as tasktransport.swf "task/tasktransportpanel.swf%3F1210"
build taskext/task135 mmo/task135/DocClass.as task135.swf "taskext/task135.swf%3F130110"
build taskext/task140 mmo/task140/DocClass.as task140.swf "taskext/task140.swf%3F130117"
build taskext/task150 mmo/task150/DocClass.as task150.swf "taskext/task150.swf%3F130110"
# 布拉德的求知欲 (2011), whose script is lost: rebuilt.
build taskext/task41 mmo/task41/DocClass.as task41.swf "taskext/task41.swf%3F1210"
# The 2011–12 quests' scripts patched (rebuild/src/taskext/task<N> with a BINDS file: decompiled from the era
# file and changed where the 2013 world differs, see each one's REBUILT note): compiled again on the era art, the
# classes bound to the symbols the era file embedded (BINDS: the --bind arguments).
for d in "$SRC"/taskext/task*/BINDS; do
  [ -f "$d" ] || continue
  N=$(basename "$(dirname "$d")" | sed 's/^task//')
  ERA=$(art "taskext/task$N.swf")
  build "taskext/task$N" "mmo/task$N/DocClass.as" "task$N-code.swf" ""
  if [ -s "$d" ]; then
    python3 "$TOOLS/swf_transplant.py" --art "$ERA" --code "$OUT/task$N-code.swf" --drop-art-abc --only-binds \
      --bind 0=mmo.task$N.DocClass $(cat "$d") --note "REBUILT taskext/task$N (aola-revival) on its era art" \
      --out "$W/taskext/$(basename "$ERA")"
  else
    cp "$OUT/task$N-code.swf" "$W/taskext/$(basename "$ERA")"
  fi
done

# Catalog books: rebuilt catalog/bconfigreaderservice with the era book list
# (rebuild/gen/bconfig from tools/gen_bconfig.py), and the book and buying
# modules catalog/bookclubservice and catalog/catalogservice on top of it.
export GEN="$HERE/../gen/bconfig"
build bconfig mmo/reader/DocBconfig.as bconfig.swf "catalog/bconfigreaderservice.swf%3F1210"
unset GEN
java -jar "$FFDEC" -swf2swc "$OUT/swc/bconfig.swc" "$OUT/bconfig.swf" > /dev/null
export EXTRA_SWC="$OUT/swc/play.swc $OUT/swc/bconfig.swc"
build catalog mmo/bookclub/DocBookClub.as bookclub.swf "catalog/bookclubservice.swf%3F121101"
# catalogservice's 购买 dialogs are those of its copy under the 2013 URL (ConfirmBuy, ConfirmBuyClothes;
# its later code left out, BuyFlow showing them).
build catalog mmo/catalog/DocCatalog.as catalog-code.swf ""
CD=mmo.catalog.dialogs
python3 "$TOOLS/swf_transplant.py" --art "$(art catalog/catalogservice.swf)" --code "$OUT/catalog-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.catalog.DocCatalog --bind 163=$CD.ConfirmBuy --bind 161=$CD.ConfirmBuyClothes \
  --bind 156=$CD.InfoPanel \
  --note "REBUILT catalog/catalogservice (aola-revival) on the art of its copy under the 2013 URL" \
  --out "$W/catalog/catalogservice.swf%3F130117"
export EXTRA_SWC="$OUT/swc/play.swc"

# 缤纷泡泡节 (June 2011): childsday/childsdayservice decompiled and compiled again on its era art, its icon
# put in 缤纷泡泡街 (the bar of icons at the top right it used is not drawn in this world).
build childsday mmo/childsday/DocClass.as childsday-code.swf ""
CH=mmo.childsday
python3 "$TOOLS/swf_transplant.py" --art "$(art childsday/childsdayservice.swf)" --code "$OUT/childsday-code.swf" --drop-art-abc --only-binds \
  --bind 0=$CH.DocClass --bind 440=$CH.ChildPanel --bind 218=$CH.ChildLoginPanel --bind 227=$CH.ChildIconMovie \
  --bind 465=$CH.ChildIcon --bind 448=childsdayservice_fla.Timeline_3 \
  --note "REBUILT childsday/childsdayservice (aola-revival) on its era art: its icon stands in 缤纷泡泡街" \
  --out "$W/childsday/childsdayservice.swf%3F1210"

# 魔方迷宫 (December 2012): mazecube/mazecubemain decompiled and compiled again on its era art, its numbers and
# 方块 filled at once (Ruffle runs no first-frame script added to a film just made). Server: magiccube.ts.
build mazecube mmo/mazecube/DocClass.as mazecube-code.swf ""
MS=mmo.mazecube.step
python3 "$TOOLS/swf_transplant.py" --art "$(art mazecube/mazecubemain.swf)" --code "$OUT/mazecube-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.mazecube.DocClass --bind 10=mazecubemain_fla.Timeline_21 --bind 47=$MS.SelectTaskStep --bind 4=$MS.GiftBag \
  --bind 56=$MS.RandomCubeStep --bind 61=$MS.SingleBlock --bind 66=$MS.InitLevelStep --bind 76=$MS.PureNum \
  --bind 79=$MS.LevelDown --bind 82=$MS.LevelUp \
  --note "REBUILT mazecube/mazecubemain (aola-revival) on its era art: its numbers and 方块 filled at once" \
  --out "$W/mazecube/mazecubemain.swf%3F121220"

# Player card with the wardrobe: rebuilt usercard/usercardservice.
build usercard mmo/usercard/DocUserCard.as usercard.swf "usercard/usercardservice.swf%3F130117"
# The players' 昵称 (user/usernamemanager: the HELLO card's 主人).
build usernamemanager mmo/user/namemanager/DocUserNameManager.as usernamemanager.swf "user/usernamemanager.swf%3F1210"
# A player's avatar in a holder (UserAvatarService): rebuilt useravatar/useravatarservice.
build useravatar mmo/useravatar/DocUserAvatar.as useravatar.swf "useravatar/useravatarservice.swf%3F1210"

# 亚比仓库: rebuilt pet/petwarehouse (the 2012 and 2013 modules are lost: its 2012 look is the
# January 2012 tutorial house/houseteachmovie/houseteachpetstore's picture, taken at run time).
build petwarehouse mmo/petwarehouse/DocPetWareHouse.as petwarehouse.swf "pet/petwarehouse.swf%3F121227"

# 亚比: rebuilt pet/petdataservice and pet/petdictionarydata (species table in
# rebuild/gen/petdict from tools/gen_pets.py), and the 亚比背包: rebuilt code
# on the original 2012 art of pet/petpackage.swf.
build pet mmo/pet/dataservice/DocPetData.as petdata.swf "pet/petdataservice.swf%3F130124"
export GEN="$HERE/../gen/petdict"
build pet mmo/pet/petdictionarydata/DocPetDict.as petdict.swf "pet/petdictionarydata.swf%3F130124"
unset GEN
# The notice strip: an empty Sprite (later homes hide and show it as a DisplayObject).
build notifyview mmo/notifyview/DocNotifyView.as notifyview.swf "baseservice/notifyview.swf%3F130124"
# The 兜兜回收器 of 道具店, 服装店, 家具店, 种植园: the LATER buyback/stuffbuyback (2021, its panel
# the 2010 one) on the 2013 libraries, on its own art (its 特性 tab taken off).
build buyback mmo/buyback/stuff/DocStuffBuyBack.as stuffbuyback-code.swf ""
BB=mmo.buyback.stuff
python3 "$TOOLS/swf_transplant.py" --art "$(art buyback/stuffbuyback.swf)" --code "$OUT/stuffbuyback-code.swf" --drop-art-abc --only-binds \
  --bind 0=$BB.DocStuffBuyBack --bind 135=$BB.StuffBuyBackPanel --bind 134=$BB.SelectItemView --bind 78=$BB.ItemView \
  --bind 92=$BB.pagemanager.PageManager --bind 74=$BB.tabbar.TabBar --bind 73=$BB.tabbar.Stuff --bind 67=$BB.tabbar.Clothes \
  --bind 61=$BB.tabbar.Furniture --bind 40=$BB.dropdownlist.BackGround --bind 38=$BB.dropdownlist.DropDownListUI \
  --bind 35=$BB.dropdownlist.item.SpeciesItemUI --bind 30=$BB.dropdownlist.item.DropDownListSplitItem \
  --note "LATER buyback/stuffbuyback (2021) on the 2013 libraries (aola-revival): its 特性 tab taken off" \
  --out "$W/buyback/stuffbuyback.swf%3F1210"
# The 守护者 (the areas' bosses of BossTimeHelper): rebuilt dailyactivity/dailyactivityservice.
# (with rebuild/gen/petfollow: the later 亚比's scene clothes, for the 守护者 dressed as their 亚比)
export GEN="$HERE/../gen/petfollow"
build dailyactivity mmo/dailyactivity/DocDailyActivity.as dailyactivity.swf "dailyactivity/dailyactivityservice.swf%3F130117"
unset GEN
# 终极神殿's lost films of December 2012 (finalboss/summonmovie, huanfinalmovie), which the 幻极 panels
# show before they go on: stand-ins of words (rebuilt finalbossmovies, FilmStandIn).
build finalbossmovies mmo/activity121129/huanfinalchallenge/HFSummonMovie.as summonmovie.swf "activityres/activity121129/finalboss/summonmovie.swf%3F1210"
build finalbossmovies mmo/activity121129/huanfinalchallenge/HFWinMovie.as huanfinalmovie.swf "activityres/activity121129/finalboss/huanfinalmovie.swf%3F1210"
# 猎空's panel (守护者之战 猎空, August 2013): its decompiled code on the 2013 libraries, on its art.
build shikarsky mmo/revival/shikarsky/DocShikarSky.as shikarsky-code.swf ""
mkdir -p "$W/dailyactivity/bosspanel"
python3 "$TOOLS/swf_transplant.py" --art "$(art dailyactivity/bosspanel/shikarskybosspanel.swf)" --code "$OUT/shikarsky-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.revival.shikarsky.DocShikarSky --bind 127=mmo.bosspanel.shikarsky.ShikarSkyBossPanel --bind 68=mmo.bosspanel.shikarsky.BossInfoPanel \
  --note "LATER dailyactivity/bosspanel/shikarskybosspanel on the 2013 libraries (aola-revival): the 背包, 治疗 and 远程仓库 on the 2013 services" \
  --out "$W/dailyactivity/bosspanel/shikarskybosspanel.swf%3F1210"
# What panels ask about a 亚比 or skill (names, evolution, egg pictures): rebuilt
# pet/petskillmesservice on the revival's tables (rebuild/gen/petmes, tools/gen_petmes.py).
export GEN="$HERE/../gen/petmes"
build petskillmes mmo/pet/petskillmessage/DocPetSkillMes.as petmes.swf "pet/petskillmesservice.swf%3F130124"
unset GEN
# The 亚比 tables of the 2013 PMCustomData (names, stats, skills, attributes, experience):
# rebuilt pet/pmservice (rebuild/gen/pmservice, tools/gen_pmservice.py).
export GEN="$HERE/../gen/pmservice"
build pmservice mmo/pm/service/DocPMService.as pmservice.swf "pet/pmservice.swf%3F130124"
unset GEN
# The following 亚比: rebuilt pet/petfollow (PetClient2 54_8 / 54_9, user variable "p").
# (the later 亚比's scene clothes in rebuild/gen/petfollow from tools/gen_petclothes.py)
export GEN="$HERE/../gen/petfollow"
build petfollow mmo/petfollow/DocPetFollow.as petfollow.swf "pet/petfollow.swf%3F121213"
unset GEN
build petpackage mmo/pet/petpackage/DocPetPackage.as petpackage-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art pet/petpackage.swf)" --code "$OUT/petpackage-code.swf" --drop-art-abc \
  --bind 0=mmo.pet.petpackage.PetPackage --bind 243=mmo.pet.petpackage.PetPackagePanel \
  --bind 106=mmo.pet.petpackage.MessagePanel --bind 54=mmo.pet.petpackage.PPMovie --bind 27=mmo.pet.petpackage.HPMovie \
  --note "REBUILT pet/petpackage: rebuilt code (aola-revival) on the original 亚比背包 art" \
  --out "$W/pet/petpackage.swf%3F1210"
# The bag's 道具 page: rebuilt pet/petitem (service PetItem; 14_12, server petitems.ts) on the
# art of its later copy (the page, symbol 668, its squares, 706, and 我要使用, 517).
build petitem mmo/pet/petitem/DocPetItem.as petitem-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art pet/petitem.swf)" --code "$OUT/petitem-code.swf" --drop-art-abc \
  --bind 0=mmo.pet.petitem.DocPetItem --bind 668=mmo.pet.petitem.PetItemPanel --bind 706=mmo.pet.petitem.ItemView \
  --bind 517=mmo.pet.petitem.QuantitySelectePanel \
  --note "REBUILT pet/petitem (aola-revival) on the art of its later copy" \
  --out "$W/pet/petitem.swf%3F130124"
# The views of the tips (TipsManager): rebuilt library_res/common_res_tips on the art of its later
# copy, whose own code calls what the 2013 libraries lack (every big tip failed with it).
build tipsres mmo/revival/tipsres/DocTipsRes.as tipsres-code.swf ""
TP=mmo.common.utils.tips
python3 "$TOOLS/swf_transplant.py" --art "$(art library_res/common_res_tips.swf)" --code "$OUT/tipsres-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.revival.tipsres.DocTipsRes --bind 12=$TP.TipsView --bind 8=$TP.TipsViewBig --bind 30=$TP.HtmlTipsViewBig --bind 27=$TP.SkillTipsViewBig \
  --note "REBUILT library_res/common_res_tips (aola-revival) on the art of its later copy" \
  --out "$W/library_res/common_res_tips.swf%3F121115"
# The 超进化机 of the 亚比研究中心 (config of 7 February 2013: pet/superevolution v130131, lost): rebuilt
# on the art of its 2015 copy, the 2013 超进化 only (贝鲁特 opens it; server superevo.ts).
build superevolution mmo/superevolution/DocSuperEvolution.as superevolution-code.swf ""
SE=mmo.superevolution
python3 "$TOOLS/swf_transplant.py" --art "$(art pet/superevolution.swf)" --code "$OUT/superevolution-code.swf" --drop-art-abc --only-binds \
  --bind 0=$SE.DocSuperEvolution --bind 858=$SE.SuperEvolutionPanel --bind 1679=$SE.EvoPanel --bind 1776=$SE.ChoosePetPanel \
  --bind 1763=$SE.PetContainer --bind 1644=$SE.ItemView --bind 1754=$SE.EvolutionMovie --bind 1643=$SE.StopClip \
  --note "REBUILT pet/superevolution (aola-revival) on the art of its 2015 copy" \
  --out "$W/pet/superevolution.swf%3F1210"
# The 植树盆's tree panel: rebuilt yz/treemanager (on the art of its 2016 build) and the
# panels it opens, yz/panel_res (盆栽道具, 守护亚比; on their April 2012 art).
build treemanager mmo/treemanager/DocTreeManager.as treemanager-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art yz/treemanager.swf)" --code "$OUT/treemanager-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.treemanager.DocTreeManager --bind 290=mmo.treemanager.treepanel.TreePanel --bind 15=mmo.treemanager.treepanel.VisitorPanel \
  --bind 236=mmo.treemanager.treepanel.Pickfruit --bind 206=mmo.treemanager.treepanel.UseTool --bind 221=mmo.treemanager.treepanel.UseTool7 \
  --bind 119=mmo.treemanager.treepanel.LevelUp --bind 156=mmo.treemanager.treepanel.LevelUpDown --bind 50=mmo.treemanager.treepanel.Nutrtion \
  --bind 33=mmo.treemanager.treepanel.AddHealthMovie \
  --note "REBUILT yz/treemanager (aola-revival) on the art of its later copy" \
  --out "$W/yz/treemanager.swf%3F1210"
build treepanelres mmo/treemanager/DocTreePanelRes.as treepanelres-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art yz/panel_res.swf)" --code "$OUT/treepanelres-code.swf" --drop-art-abc \
  --bind 0=mmo.treemanager.DocTreePanelRes --bind 91=mmo.treemanager.treepanel.SelectPlantToolPanel --bind 57=mmo.treemanager.treepanel.GuardYabiPanel \
  --bind 94=mmo.treemanager.treepanel.PlantItemView --bind 22=mmo.treemanager.treepanel.PetBriefCard \
  --note "REBUILT yz/panel_res (aola-revival) on its April 2012 art" \
  --out "$W/yz/panel_res.swf%3F1210"
# The 盆栽道具's pictures, plantitem/view1 … view7 (the era files are lost): six
# pictures of the 种植手册's 种植道具 page (catalog/zhongzhi2) and the shovel of the
# tree manager's 铲除 film, each made a SWF of its own bound to mmo.plantitem.view<id>.
build plantitemview mmo/plantitem/DocPlantItemViews.as plantitemview-code.swf ""
rm -rf "$OUT/plantitem"
java -jar "$FFDEC" -selectid 54,56,69,79,81,84 -format sprite:swf -export sprite "$OUT/plantitem" "$(art catalog/zhongzhi2.swf)" > /dev/null
java -jar "$FFDEC" -selectid 208 -format sprite:swf -export sprite "$OUT/plantitem" "$(art yz/treemanager.swf)" > /dev/null
n=1
for s in 54 56 69 79 81 84 208; do
  python3 "$TOOLS/swf_transplant.py" --art "$OUT/plantitem/DefineSprite_$s/1.swf" --wrap-root $s --code "$OUT/plantitemview-code.swf" \
    --drop-art-abc --only-binds --bind $s=mmo.plantitem.view$n \
    --note "REBUILT plantitem/view$n (aola-revival): character $s of the era catalog/zhongzhi2 or the later yz/treemanager" \
    --out "$W/plantitem/view$n.swf%3F1210"
  n=$((n + 1))
done
# 动物捕捉's panel: rebuilt game/catchanimalpanel (what one has, 进入 and its map of the four
# 乐园, 操作说明, the tips; the lost 动物乐园购买册 drawn as CatchShop) on its later copy's art.
build catchanimalpanel mmo/game/catchanimalpanel/DocCatchAnimalPanel.as catchanimalpanel-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art game/catchanimalpanel.swf)" --code "$OUT/catchanimalpanel-code.swf" --drop-art-abc \
  --bind 0=mmo.game.catchanimalpanel.DocCatchAnimalPanel --bind 137=mmo.game.catchanimalpanel.StartPanel \
  --bind 410=mmo.game.catchanimalpanel.CatchMap --bind 89=mmo.game.catchanimalpanel.HelpPanel --bind 26=mmo.game.catchanimalpanel.TipsPanel \
  --note "REBUILT game/catchanimalpanel (aola-revival) on the art of its later copy" \
  --out "$W/game/catchanimalpanel.swf%3F1210"

# 亚比 battles: rebuilt pet/wildpetservice (wild 亚比 walking in scenes; their
# points in rebuild/gen/wildpet from tools/gen_wildpets.py) and
# pet/loginpetfightnew (the battle screen, after the official screenshots of
# 2011–12; backgrounds in rebuild/gen/petfight).
# (and rebuild/gen/petfollow: the wild 亚比 after the 2013 tables in their later scene clothes.)
export GEN="$HERE/../gen/wildpet" GEN2="$HERE/../gen/petfollow"
build wildpet mmo/wildpet/DocWildPet.as wildpet.swf ""
unset GEN2
# On the 2013 file's art: its FightIcon (the cursor 时空隧道 asks it for).
python3 "$TOOLS/swf_transplant.py" --art "$(art pet/wildpetservice.swf)" --code "$OUT/wildpet.swf" --drop-art-abc \
  --bind 0=mmo.wildpet.DocWildPet --bind 4=mmo.wildpet.WildPetArtStub \
  --note "REBUILT pet/wildpetservice (aola-revival) with the 2013 file's FightIcon" \
  --out "$W/pet/wildpetservice.swf%3F130124"
export GEN="$HERE/../gen/petfight"
build petfight mmo/petfightnew/DocLoginPetFight.as petfight.swf ""
unset GEN
# The 属性等级 shown over a 亚比 (AttributeLevelPanel): the art of that panel in the later
# battle module (character 2837 of pet/petfightnew, the 2026 copy), taken out alone.
# And the button over the skills for 究极 and 超奥义 (BigSkillButton): character 898 of the same
# file (BigSkillMC, its mcView's frames 聚能中 / 究极变身 / 剩余回合 / 超奥义 / BOSS克星).
# And the movies of the 究极 forms (ChangePetView / ChangeViewStatus of the same file): the
# points the form gets rising over it (AbilityMovie, character 3373) and the form going back
# (ChangeViewEndMovie, character 376). And the digits of a 连击's numbers: the red of each hit
# (HitDigits, character 2374, MultipleDecHp's) and the yellow of the whole (TotalDigits, 2357,
# StrongDecHp's). And the cursor while a team battle's skill is aimed (TargetCursor: character 2935, the
# later ChangeMouse; frame 1 a foe, 2 a teammate).
rm -rf "$OUT/attrlevel" "$OUT/bigskill" "$OUT/cvend" "$OUT/ability" "$OUT/hitnum" "$OUT/tcursor"
java -jar "$FFDEC" -selectid 2837 -format sprite:swf -export sprite "$OUT/attrlevel" "$(art pet/petfightnew.swf)" > /dev/null
java -jar "$FFDEC" -selectid 898 -format sprite:swf -export sprite "$OUT/bigskill" "$(art pet/petfightnew.swf)" > /dev/null
java -jar "$FFDEC" -selectid 376 -format sprite:swf -export sprite "$OUT/cvend" "$(art pet/petfightnew.swf)" > /dev/null
java -jar "$FFDEC" -selectid 3373 -format sprite:swf -export sprite "$OUT/ability" "$(art pet/petfightnew.swf)" > /dev/null
java -jar "$FFDEC" -selectid 2374,2357 -format sprite:swf -export sprite "$OUT/hitnum" "$(art pet/petfightnew.swf)" > /dev/null
java -jar "$FFDEC" -selectid 2935 -format sprite:swf -export sprite "$OUT/tcursor" "$(art pet/petfightnew.swf)" > /dev/null
python3 "$TOOLS/swf_transplant.py" --art "$(ls "$OUT"/attrlevel/DefineSprite_2837*/1.swf)" --wrap-root 2837 \
  --add-art "$(ls "$OUT"/bigskill/DefineSprite_898*/1.swf)=898" \
  --add-sprite "$(art pet/petfightnew.swf)=376=$(ls -d "$OUT"/cvend/DefineSprite_376*)" --add-sprite "$(art pet/petfightnew.swf)=2374=$(ls -d "$OUT"/hitnum/DefineSprite_2374*)" --add-sprite "$(art pet/petfightnew.swf)=2357=$(ls -d "$OUT"/hitnum/DefineSprite_2357*)" \
  --add-sprite "$(art pet/petfightnew.swf)=2935=$(ls -d "$OUT"/tcursor/DefineSprite_2935*)" \
  --add-art "$(ls "$OUT"/ability/DefineSprite_3373*/1.swf)=3373" --image-shapes --drop-art-abc \
  --code "$OUT/petfight.swf" --bind 0=mmo.petfightnew.DocLoginPetFight --bind 2837=mmo.petfightnew.AttributeLevelPanel \
  --bind 898=mmo.petfightnew.BigSkillButton --bind 376=mmo.petfightnew.ChangeViewEndMovie --bind 3373=mmo.petfightnew.AbilityMovie --bind 2374=mmo.petfightnew.HitDigits --bind 2357=mmo.petfightnew.TotalDigits --bind 2935=mmo.petfightnew.TargetCursor \
  --note "REBUILT pet/loginpetfightnew (aola-revival); its 属性等级 panel, big-skill button, 究极 movies, 连击 digits and aiming cursor are characters 2837, 898, 376, 3373, 2374, 2357 and 2935 of the later pet/petfightnew" \
  --out "$W/pet/loginpetfightnew.swf%3F1210"

# The HELLO in scenes: rebuilt init/robotmanager (its menu, the wheel of December 2012, drawn,
# with the skills' icons of 2012 from robot/revival/helloskillicons: HelloWheel).
build robotmanager mmo/robot/robotmanager/DocClass.as robotmanager.swf "init/robotmanager.swf%3F130103"
# The HELLO at home (robot/robotdecorator: one of the home's decorators, its HELLO when it does not follow).
build robotdecorator mmo/robot/DocRobotDecorator.as robotdecorator.swf "robot/robotdecorator.swf%3F1210"
# The HELLO's own panels: rebuilt robot/robotmes (基本资料) and robot/robotitem (HELLO物品)
# on the art of their copies of 2015 and 2016.
mkdir -p "$W/robot"
build robotmes mmo/robot/robotmes/DocRobotMes.as robotmes-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art robot/robotmes.swf)" --code "$OUT/robotmes-code.swf" --drop-art-abc \
  --bind 0=mmo.robot.robotmes.DocRobotMes --bind 132=mmo.robot.robotmes.RobotMesPanel --bind 76=mmo.robot.Robotskillicon \
  --note "REBUILT robot/robotmes (aola-revival) on the art of its 2015 copy" \
  --out "$W/robot/robotmes.swf%3F1210"
build robotitem mmo/robot/robotitem/DocRobotItem.as robotitem-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art robot/robotitem.swf)" --code "$OUT/robotitem-code.swf" --drop-art-abc \
  --bind 0=mmo.robot.robotitem.DocRobotItem --bind 36=mmo.robot.robotitem.RobotItemPanel \
  --bind 6=mmo.robot.robotitem.robotmaterial.RobotItemView --bind 3=mmo.robot.robotitem.robotmaterial.FeedMaterial \
  --note "REBUILT robot/robotitem (aola-revival) on the art of its 2016 copy" \
  --out "$W/robot/robotitem.swf%3F1210"

# Scene music: rebuilt init/sceneinit (the later copy calls later services).
build sceneinit mmo/sceneinit/DocClass.as sceneinit.swf "init/sceneinit.swf%3F121220"

# No play-time limit (防沉迷) in a private revival: rebuilt antiaddiction/antiaddiction.
build antiaddiction mmo/antiaddiction/DocClass.as antiaddiction.swf "antiaddiction/antiaddiction.swf%3F130117"

# Shooting (射击) and the beams sent at things (gathering): the 2013
# shoot/shoot and shoot/shooteffectservice are lost; the later ones (the live
# client's, decompiled) are compiled against the 2013 interfaces, the few
# later-only calls replaced (marked in the sources), and put back on the
# later modules' own art (their symbols keep their class names).
build shoot mmo/shoot/DocClass.as shoot-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art shoot/shoot.swf)" --code "$OUT/shoot-code.swf" --drop-art-abc \
  --note "LATER shoot/shoot: the live client's code compiled against the 2013 interfaces (aola-revival), on its own art" \
  --out "$W/shoot/shoot.swf%3F130124"
build shooteffect mmo/shoot/effect/DocClass.as shooteffect-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art shoot/shooteffectservice.swf)" --code "$OUT/shooteffect-code.swf" --drop-art-abc \
  --note "LATER shoot/shooteffectservice: the live client's code compiled against the 2013 interfaces (aola-revival), on its own art" \
  --out "$W/shoot/shooteffectservice.swf%3F130124"

# Mini games: rebuilt game/gamemanager (the later one on the 2013 interfaces;
# the games themselves are the era/later game/*.swf, run by SceneManager.loadGame).
build gamemanager mmo/game/DocGameManager.as gamemanager.swf "game/gamemanager.swf%3F121220"

# 商城: rebuilt rmbshoppingmallservice (the era 收费 catalog books in a drawn chooser).
build rmbmall mmo/rmbshoppingmallservice/DocRmbMall.as rmbmall.swf "rmbshoppingmallservice/rmbshoppingmallservice.swf%3F130124"
# The 收费亚比蛋商品册's first page (catalog/egg1; the January 2013 page is lost): the 2013 eggs
# that have a price, on the art of its 2016 copy.
build catalogpages mmo/itemcatalog/DocEggPage.as eggpage-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art catalog/egg1.swf)" --code "$OUT/eggpage-code.swf" --drop-art-abc \
  --bind 165=mmo.itemcatalog.Egg1_1 --bind 25=mmo.itemcatalog.PetEggPanel --bind 6=mmo.itemcatalog.BuyBtn --bind 107=mmo.itemcatalog.EggPageBar \
  --note "REBUILT catalog/egg1 (aola-revival) on the art of its 2016 copy" \
  --out "$W/catalog/egg1.swf%3F130117"
# The 动物园手册 (book201113, the zoo's btnZooBook; catalog/zoohandbook1, its 2018 copy): its
# page without the later 珍藏 row and 观看教学动画.
build catalogpages mmo/zoo/DocZooHandBook.as zoohandbook-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art catalog/zoohandbook1.swf)" --code "$OUT/zoohandbook-code.swf" --drop-art-abc \
  --bind 65=mmo.zoo.ZooHandBook1_1 --bind 85=mmo.zoo.ZooHandBookContainer \
  --note "REBUILT catalog/zoohandbook1 (aola-revival) on the art of its 2018 copy" \
  --out "$W/catalog/zoohandbook1.swf%3F1210"

# Scene chat: rebuilt baseservice/scenetalk (the chat box is in the rebuilt control bar).
build scenetalk mmo/scenetalk/DocClass.as scenetalk.swf "baseservice/scenetalk.swf%3F1210"

# Faces (表情): rebuilt baseservice/face on the HELLO faces of the later
# face.swf (its own code left out).
build face mmo/faceservice/DocClass.as face-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art baseservice/face.swf)" \
  --code "$OUT/face-code.swf" --drop-art-abc \
  --note "REBUILT baseservice/face: rebuilt code (aola-revival) on the faces of the later face.swf" \
  --out "$W/baseservice/face.swf%3F1210"

# The HELLO on the bar: rebuilt hellohelper/helloiconservice (its art,
# hellohelper/helloiconres, is used as archived). Clicking it opens the
# 奥拉周刊: rebuilt baseservice/weekly (issues with era pages in
# rebuild/gen/weekly, from tools/gen_bconfig.py).
build helloicon mmo/hellohelper/helloicon/DocClass.as helloicon.swf "hellohelper/helloiconservice.swf%3F130110"
export GEN="$HERE/../gen/weekly"
build weekly mmo/weekly/DocClass.as weekly.swf "baseservice/weekly.swf%3F130117"
unset GEN
# Pages 7 and 10 of the January 2013 周刊 (weekly/weekly128) are asked for at ?1301251, the other
# pages at the loader's ?1210 under which game/ keeps them all: those two at that name too.
mkdir -p "$W/weekly/weekly128"
for p in 7 10; do cat "$(art weekly/weekly128/aolaweekly128_$p.swf)" > "$W/weekly/weekly128/aolaweekly128_$p.swf%3F1301251"; done

# The home (小屋): rebuilt house/housecommon (HouseBase of every home SWF),
# houseloader, houseservice, furnituredecorator and yz/plantdecorator; the menu and the storage
# are rebuilt code on the art of the later house/housemenu and housestorage.
build housecommon mmo/housecommon/DocClass.as housecommon.swf "house/housecommon.swf%3F121206"
build house mmo/houseloader/DocClass.as houseloader.swf "house/houseloader.swf%3F1210"
build house mmo/houseservice/DocClass.as houseservice.swf "house/houseservice.swf%3F1210"
build house mmo/housedecorator/DocClass.as furnituredecorator.swf "house/furnituredecorator.swf%3F1210"
# The trees made furniture (收为家具) in the 小屋: rebuilt yz/plantdecorator, their pictures the June 2012 plant/y<id>.
build house mmo/plantdecorator/DocClass.as plantdecorator.swf "yz/plantdecorator.swf%3F1210"
build house mmo/housemenu/DocClass.as housemenu-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art house/housemenu.swf)" \
  --code "$OUT/housemenu-code.swf" --drop-art-abc \
  --bind 0=mmo.housemenu.DocClass --bind 199=mmo.housemenu.DocClass --bind 198=mmo.housemenu.HouseMenu \
  --bind 159=mmo.housemenu.BtnCatalog --bind 151=mmo.housemenu.StopClip --bind 145=mmo.housemenu.StopClip \
  --bind 124=mmo.housemenu.StopClip --bind 99=mmo.housemenu.StopClip --bind 16=mmo.housemenu.StopClip \
  --note "REBUILT house/housemenu: rebuilt code (aola-revival) on the art of the later housemenu.swf" \
  --out "$W/house/housemenu.swf%3F121203"
build house mmo/housestorage/DocClass.as housestorage-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art house/housestorage.swf)" \
  --code "$OUT/housestorage-code.swf" --drop-art-abc \
  --bind 0=mmo.housestorage.DocClass --bind 71=mmo.housestorage.DocClass --bind 70=mmo.housestorage.HouseStorage \
  --bind 53=mmo.housestorage.TableBar --bind 4=mmo.housestorage.ItemView \
  --bind 52=mmo.housestorage.TableButton --bind 45=mmo.housestorage.TableButton --bind 38=mmo.housestorage.TableButton \
  --bind 31=mmo.housestorage.TableButton --bind 22=mmo.housestorage.TableButton --bind 15=mmo.housestorage.TableButton \
  --note "REBUILT house/housestorage: rebuilt code (aola-revival) on the art of the later housestorage.swf" \
  --out "$W/house/housestorage.swf%3F121206"
# The 家园's 友谊留言板 (MessageBoardService): the later house/messageboard's code, decompiled and
# compiled against the 2013 interfaces, on its art (the 2013 module is lost).
build messageboard mmo/messageboard/DocMessageBoard.as messageboard-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art house/messageboard.swf)" --code "$OUT/messageboard-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.messageboard.DocMessageBoard --bind 67=mmo.messageboard.panel.MessageBoardPanel \
  --bind 214=mmo.messageboard.panel.LeaveWordPanel --bind 240=mmo.messageboard.panel.QuickTalkPanel \
  --bind 282=mmo.messageboard.panel.Scratchpad1 --bind 278=mmo.messageboard.panel.Scratchpad2 --bind 274=mmo.messageboard.panel.Scratchpad3 \
  --bind 264=mmo.messageboard.panel.Scratchpad4 --bind 260=mmo.messageboard.panel.Scratchpad5 --bind 255=mmo.messageboard.panel.Scratchpad6 \
  --bind 51=messageboard_fla.bianjizhuanbtai_92 --bind 73=messageboard_fla.sjswwas_69 --bind 54=messageboard_fla.skdjsss_91 \
  --note "LATER house/messageboard: its code compiled against the 2013 interfaces (aola-revival), on its art" \
  --out "$W/house/messageboard.swf%3F1210"
# The 家园 (house 247, where 回家 leads first; its 我的家 is the 小屋): rebuilt
# furniture/b000247 (the January 2013 one is lost; the captured file is a later
# rework). Its picture is the January 2012 tutorial house/houseteachmovie/
# houseteachgarden, its trees the June 2012 plant/y<id>, both loaded at run time.
java -jar "$FFDEC" -swf2swc "$OUT/swc/housecommon.swc" "$OUT/housecommon.swf" > /dev/null
export EXTRA_SWC="$OUT/swc/play.swc $OUT/swc/housecommon.swc"
build garden mmo/house/b000247/b000247_Doc.as garden.swf "furniture/b000247.swf%3F130117"
# The HELLO's 经验分配 as the service quest 21 opens (pet/petshareexp, lost): the 经验分配器 (RExpPanel).
build petshareexp mmo/pet/petshareexp/DocPetShareExp.as petshareexp.swf "pet/petshareexp.swf%3F130110"
# What later copies of mini games load from later activities (lost), which kept their loading sign
# on: 欢乐萌果果's opening film, the panel 对决无双 opens at its end, the 生态园 defence games' 排行榜.
# (灵兽保卫战's, activity131107/actkakaxi, is 黑翼社's own panel in game/: blackwing.ts; 飞天奇奇's,
# activity130725/sdqlw, 圣盾奇凌王合体's: godice.ts.)
build gamestandins mmo/activity130523/catefight/GameOpenMovie.as catefightgameopenmovie.swf "activityres/activity130523/catefight/catefightgameopenmovie.swf%3F1210"
build gamestandins mmo/activity160715/levelfivetianyi/panel/LFTYLevelUpPanel.as levelfivetianyi.swf "activityres/activity160715/levelfivetianyi/levelfivetianyi.swf%3F1210"
build gamestandins mmo/zoodefend/ZoodefendRankPanel.as zoodefendrankpanel.swf "zoodefend/zoodefendrankpanel.swf%3F1210"
# 朱雀神殿's 赤羽神功秘籍 as of September 2012: what asks for its May 2012 panel (phoenix/learnskillpanel:
# the room's button, the 修炼台's 技能书) gets phoenixnew/learnskillpanelnew.
build phoenixlearn mmo/phoenix/learnskill/LearnSkillPanel.as phoenixlearnskill.swf "phoenix/learnskillpanel.swf%3F1210"
# The zoo's 2012 panels (the era code is a later one the 2013 files cannot run): rebuilt code
# on their art, each a module of its own: the 动物仓库 (zoo/zoores_1), 动物园信息 (zoo/zoores),
# the 饲料机 (zoo/zoores_5) and an animal's panel (zoo/petbreedingservice).
build zoopanels mmo/zoo/revival/DocZooStore.as zoostore-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art zoo/zoores_1.swf)" --code "$OUT/zoostore-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.zoo.revival.DocZooStore --bind 179=mmo.zoo.revival.ZooStorePanel --bind 43=mmo.zoo.revival.BabyCard \
  --bind 137=mmo.zoo.revival.MatureCard --bind 128=mmo.zoo.revival.ItemCard --bind 121=mmo.zoo.revival.SellPanel --bind 89=mmo.zoo.revival.EmptyTip \
  --note "REBUILT zoo 动物仓库 (aola-revival) on the art of zoo/zoores_1" --out "$W/zoo/revival/zoostore.swf%3F1210"
build zoopanels mmo/zoo/revival/DocZooInfo.as zooinfo-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art zoo/zoores.swf)" --code "$OUT/zooinfo-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.zoo.revival.DocZooInfo --bind 115=mmo.zoo.revival.InfoPanel \
  --note "REBUILT zoo 动物园信息 (aola-revival) on the art of zoo/zoores" --out "$W/zoo/revival/zooinfo.swf%3F1210"
build zoopanels mmo/zoo/revival/DocZooFeeder.as zoofeeder-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art zoo/zoores_5.swf)" --code "$OUT/zoofeeder-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.zoo.revival.DocZooFeeder --bind 208=mmo.zoo.revival.FeederPanel --bind 44=mmo.zoo.revival.FodderIcon \
  --bind 30=mmo.zoo.revival.FodderAdd --bind 216=mmo.zoo.revival.FodderQuick --bind 35=mmo.zoo.revival.FodderFull --bind 286=mmo.zoo.revival.FodderHow \
  --note "REBUILT zoo 饲料机 (aola-revival) on the art of zoo/zoores_5" --out "$W/zoo/revival/zoofeeder.swf%3F1210"
build zoopanels mmo/zoo/revival/DocZooAnimal.as zooanimal-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art zoo/petbreedingservice.swf)" --code "$OUT/zooanimal-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.zoo.revival.DocZooAnimal --bind 898=mmo.zoo.revival.AnimalPanel \
  --note "REBUILT zoo animal panel (aola-revival) on the art of zoo/petbreedingservice" --out "$W/zoo/revival/zooanimal.swf%3F1210"
# The 动物园 (house 20000, through the garden's tube): rebuilt furniture/b020000
# (the January 2013 one is lost) on the art of the later copy (January 2021).
build zoo mmo/house/b020000/DocZooRevived.as zoo-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art furniture/b020000.swf)" \
  --code "$OUT/zoo-code.swf" --bind 0=mmo.house.b020000.DocZooRevived --bind 110=mmo.house.b020000.ZooRevived \
  --note "REBUILT furniture/b020000: rebuilt code (aola-revival) on the art of the later b020000.swf" \
  --out "$W/furniture/b020000.swf%3F1210"
export EXTRA_SWC="$OUT/swc/play.swc"

# 奥拉广场: rebuilt code on the July 2012 artwork (bigscene/starlandcopy).
build scenes/starland mmo/scene/starland/Docstarland.as starland-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art bigscene/starlandcopy.swf)" \
  --code "$OUT/starland-code.swf" --bind 0=mmo.scene.starland.Docstarland --bind 225=mmo.scene.starland.Starland \
  --note "REBUILT scene/starland: rebuilt code (aola-revival) on the July 2012 art of bigscene/starlandcopy.swf" \
  --out "$W/scene/starland.swf%3F130124"
# 流星购物街 (starshopping): the January 2013 scene is lost (the live one is a
# later one); the config gives the July 2012 art (starlandcopy) that name.
cp "$W/scene/starland.swf%3F130124" "$W/scene/starshopping.swf%3F130124"

# 道具店: the later scene's own code (2016 copy, decompiled), compiled against
# the 2013 interfaces without its one later-only call, on that copy's art.
build scenes/toolshop mmo/scene/toolshop/DocToolshop.as toolshop-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/toolshop.swf)" \
  --code "$OUT/toolshop-code.swf" --bind 0=mmo.scene.toolshop.DocToolshop --bind 203=mmo.scene.toolshop.Toolshop \
  --note "LATER scene/toolshop: its code compiled against the 2013 interfaces (aola-revival), on its own art" \
  --out "$W/scene/toolshop.swf%3F121203"

# 生态园: the 2020 scene's code on the 2013 interfaces, its game spots opening
# (its classes are renamed: the art keeps the 2020 classes of the same names,
# and the player uses the first definition of a name)
# the 生态园 games of the January 2013 config (gamePvZ, gameCatchAnimal, gameSeaDefend).
build scenes/ecologicalpark mmo/scene/starland/DocEcologicalParkRevived.as ecologicalpark-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/ecologicalpark.swf)" \
  --code "$OUT/ecologicalpark-code.swf" --bind 0=mmo.scene.starland.DocEcologicalParkRevived --bind 176=mmo.scene.starland.EcologicalParkRevived \
  --note "LATER scene/ecologicalpark: its code rewritten for the 2013 interfaces (aola-revival), on its own art" \
  --out "$W/scene/ecologicalpark.swf%3F121220"

# 十字大道: the 2020 scene's code on the 2013 engine (its 升降机 rides), with
# the 2013 doors (爱心协会 down the lift; 卡牌达人馆, of October 2013, at et6), on its own art.
build scenes/crossroad mmo/scene/starland/DocCrossroadRevived.as crossroad-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/crossroad.swf)" \
  --code "$OUT/crossroad-code.swf" --bind 0=mmo.scene.starland.DocCrossroadRevived --bind 197=mmo.scene.starland.CrossroadRevived \
  --note "LATER scene/crossroad: its code on the 2013 engine with the 2013 doors (aola-revival), on its own art" \
  --out "$W/scene/crossroad.swf%3F130124"

# 图书馆: the 2019 copy's art, its buttons answered on the 2013 engine, with
# the shelf of 奥拉周刊 back issues (rebuild/gen/weekly from tools/gen_bconfig.py).
export GEN="$HERE/../gen/weekly"
build scenes/library mmo/scene/library/DocLibraryRevived.as library-code.swf ""
unset GEN
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/library.swf)" \
  --code "$OUT/library-code.swf" --bind 0=mmo.scene.library.DocLibraryRevived --bind 87=mmo.scene.library.LibraryRevived \
  --note "LATER scene/library: its art with the 2013 engine's answers and the 往期周刊 shelf (aola-revival)" \
  --out "$W/scene/library.swf%3F1210"

# 崩坏的上古神殿: the 2019 scene's code on the 2013 engine, its 黑洞 film played
# once (the later code's looping clip started it again in every scene after).
build scenes/temple1 mmo/scene/temple/DocTemple1Revived.as temple1-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/temple1.swf)" \
  --code "$OUT/temple1-code.swf" --bind 0=mmo.scene.temple.DocTemple1Revived --bind 116=mmo.scene.temple.Temple1Revived \
  --note "LATER scene/temple1: its code on the 2013 engine, the film played once (aola-revival), on its own art" \
  --out "$W/scene/temple1.swf%3F1210"

# 主题公园 and 亚比研究中心 (their January 2013 scenes lost, the live ones 2024–25 redrawings):
# rebuilt scenes on the oldest art that survives, the 2012 park (scene/memory/memory2) and
# the newbie quest's copy of the centre (scene/yabistudycopy, April 2014; its own timeline
# classes kept).
build scenes/themepark mmo/scene/themepark/DocThemeparkRevived.as themepark-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/memory/memory2.swf)" --code "$OUT/themepark-code.swf" --drop-art-abc \
  --bind 0=mmo.scene.themepark.DocThemeparkRevived --bind 9=mmo.scene.themepark.ThemeparkRevived \
  --note "REBUILT scene/themepark (aola-revival) on the 2012 主题公园 (scene/memory/memory2)" \
  --out "$W/scene/themepark.swf%3F130124"
build scenes/yabistudy mmo/scene/yabi/DocYabistudyRevived.as yabistudy-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/yabistudycopy.swf)" --code "$OUT/yabistudy-code.swf" \
  --bind 0=mmo.scene.yabi.DocYabistudyRevived --bind 187=mmo.scene.yabi.YabistudyRevived \
  --note "REBUILT scene/yabistudy (aola-revival) on scene/yabistudycopy (April 2014)" \
  --out "$W/scene/yabistudy.swf%3F130124"
# 念之塔 (黑暗念之塔, 风暴星系): the later thinktower/thinktowerservice's code compiled against the
# 2013 interfaces on its art, and 幽冥大殿 (scene/youanmingzhou2, its later code on its art) whose
# tower opens the seals' panel (thinktower/enterpanel) as in 2011–12.
build thinktower mmo/thinktower/DocClass.as thinktower-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art thinktower/thinktowerservice.swf)" --code "$OUT/thinktower-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.thinktower.DocClass --bind 8=mmo.thinktower.btnExitHall \
  --note "LATER thinktower/thinktowerservice: its code compiled against the 2013 interfaces (aola-revival), on its art" \
  --out "$W/thinktower/thinktowerservice.swf%3F1210"
build scenes/youanmingzhou2 mmo/scene/youanmingzhou/DocYouanmingzhou2Revived.as youanmingzhou2-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/youanmingzhou2.swf)" --code "$OUT/youanmingzhou2-code.swf" \
  --bind 0=mmo.scene.youanmingzhou.DocYouanmingzhou2Revived --bind 108=mmo.scene.youanmingzhou.Youanmingzhou2Revived \
  --note "REBUILT scene/youanmingzhou2 (aola-revival): the later code on its art, its tower to the 念之塔's seals" \
  --out "$W/scene/youanmingzhou2.swf%3F1210"

# 奥拉之树 (its January 2013 scene lost, the live one a 2025 redrawing): rebuilt on the
# stylized tree of 2014–24, the copy in scene/aolatreefb (2021).
build scenes/aolatree mmo/scene/starland/DocAolatreeRevived.as aolatree-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/aolatreefb.swf)" --code "$OUT/aolatree-code.swf" --drop-art-abc \
  --bind 0=mmo.scene.starland.DocAolatreeRevived --bind 112=mmo.scene.starland.AolatreeRevived \
  --note "REBUILT scene/aolatree (aola-revival) on the stylized tree of scene/aolatreefb (2021)" \
  --out "$W/scene/aolatree.swf%3F130124"
# The 沙盒's room (aola-revival, docs/MODDING.md): code only; it shows the rooms of the
# mod that is running (control's ModRun).
build scenes/sandboxroom mmo/scene/sandbox/DocSandboxRoom.as sandboxroom.swf "scene/sandboxroom.swf%3F1210"

# 欢乐岛: the 2020 scene cut down to the 2013 engine (its own code needs later
# services and could not be built), on its own art.
# 火山口 (where 烈焰鸟 sleeps): the later scene/feier4's code cut down, on its own art.
build scenes/feier4 mmo/scene/feier/DocFeier4Revived.as feier4-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/feier4.swf)" \
  --code "$OUT/feier4-code.swf" --bind 0=mmo.scene.feier.DocFeier4Revived --bind 67=mmo.scene.feier.Feier4Revived \
  --note "LATER scene/feier4: its code cut down for the 2013 interfaces (aola-revival), on its own art" \
  --out "$W/scene/feier4.swf%3F1210"
build scenes/summerhotspring mmo/scene/hotspringscene/DocSummerHotSpringRevived.as summerhotspring-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/summerhotspring.swf)" \
  --code "$OUT/summerhotspring-code.swf" --bind 0=mmo.scene.hotspringscene.DocSummerHotSpringRevived --bind 45=mmo.scene.hotspringscene.SummerHotSpringRevived \
  --note "LATER scene/summerhotspring: its code cut down for the 2013 interfaces (aola-revival), on its own art" \
  --out "$W/scene/summerhotspring.swf%3F130124"

# The eggs being hatched (pet/peteggservice, lost): panels read them through it.
build peteggservice mmo/pet/peteggservice/DocPetEggService.as peteggservice.swf "pet/peteggservice.swf%3F1210"
# The pet choice panels (pet/petUIservice, lost): 天赋启迪's 选择亚比.
build petui mmo/petUI/service/DocPetUIService.as petuiservice-code.swf ""
# Its 选择亚比 is the chooser of the 2012 modules: character 29 of the era activityres/breakegg.
rm -rf "$OUT/petselect"
java -jar "$FFDEC" -selectid 29 -format sprite:swf -export sprite "$OUT/petselect" "$(art activityres/breakegg.swf)" > /dev/null
python3 "$TOOLS/swf_transplant.py" --art "$(ls "$OUT"/petselect/DefineSprite_29*/1.swf)" --wrap-root 29 --drop-art-abc \
  --code "$OUT/petuiservice-code.swf" --bind 0=mmo.petUI.service.DocPetUIService --bind 29=mmo.petUI.petselect.PetSelectPanel \
  --note "REBUILT pet/petUIservice (aola-revival); its 选择亚比 is character 29 of the era activityres/breakegg" \
  --out "$W/pet/petUIservice.swf%3F130103"
# "PetPackage" (pet/newpetpackage, lost), asked for by scenes with bars of their own (时空隧道,
# 实战特训场, the 竞技场): the control bar's 亚比 panel.
build newpetpackage mmo/petpackage/service/DocNewPetPackage.as newpetpackage.swf "pet/newpetpackage.swf%3F121220"
# The 亚比 pictures panels ask for (pet/peticon, lost): IPetIcon hands out the interfaces' PetIconContainer.
build peticonservice mmo/peticon/DocPetIconService.as peticonservice.swf "pet/peticon.swf%3F1210"

# 时空隧道 (spacetime/spacetimeservice, lost): the later service's code on the 2013 interfaces.
build spacetime mmo/spacetime/DocClass.as spacetime.swf "spacetime/spacetimeservice.swf%3F121213"

# 坐骑: pet/petride (RideService, lost; the copy under its URL is of 2021) rebuilt.
build petride mmo/pet/petride/DocPetRide.as petride.swf "pet/petride.swf%3F121227"
# 亚比骑乘训练 (训练官卢卡斯, the PetRideTrannig service): pet/petridepanel's copy of 2021 (the 2013 one is
# lost), its code compiled against the 2013 libraries as it is, on its own art; it trains through
# the rebuilt RideService (54_11).
build petridepanel mmo/pet/petride/DocPetRidePanel.as petridepanel-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art pet/petridepanel.swf)" --code "$OUT/petridepanel-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.pet.petride.DocPetRidePanel --bind 57=mmo.pet.petride.PetRidePanel --bind 20=mmo.pet.petride.PetRideTranningPetBriefCard \
  --note "LATER pet/petridepanel (2021) on the 2013 libraries (aola-revival)" \
  --out "$W/pet/petridepanel.swf%3F1210"

# The 四大副本 (奥拉战记): the later fbservice and fbteam modules (2025 copies; the
# 2013 ones are lost) on the 2013 interfaces, and the later choose panel (2016)
# with its 扫荡 hidden, on its own art.
build fbservice mmo/fbservice/DocClass.as fbservice.swf "fbservice/fbservice.swf%3F121220"
build fbteam mmo/fbteam/DocClass.as fbteam.swf "fbteam/fbteamservice.swf%3F121220"

# 组队 (team/team): its 2013 code is lost; the art (drawn in 2010, a copy of 2016 under the 2013
# name: the bar's menu, the window of an invitation, the 30 seconds' bar, the leader's "L") with the
# rebuilt TeamService (its symbols placed nowhere: the transplant binds them). 队伍管理 / 队伍信息:
# the later team/teampanel's 奥拉小队 (2017) on its art with rebuilt code.
build team mmo/team/DocTeam.as team-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art team/team.swf)" --code "$OUT/team-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.team.DocTeam --bind 93=mmo.team.TeamButtonArt --bind 27=mmo.team.ApplyDialogArt --bind 37=mmo.team.InviteBarArt \
  --bind 97=mmo.team.LeaderMarkArt --bind 100=mmo.team.PickArrowArt \
  --note "REBUILT team/team on its art (drawn in 2010; the copy of 2016 served under the 2013 name) (aola-revival)" \
  --out "$W/team/team.swf%3F130124"
build teampanel mmo/team/teampanel/DocTeamPanel.as teampanel-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art team/teampanel.swf)" --code "$OUT/teampanel-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.team.teampanel.DocTeamPanel --bind 270=mmo.team.teampanel.TeamPanel \
  --note "LATER team/teampanel (2017) with REBUILT code on the 2013 libraries: the 奥拉小队 (aola-revival)" \
  --out "$W/team/teampanel.swf%3F1210"
build fbchoosepanel mmo/fbpanels/fbchoose/DocFbChoose.as fbchoosepanel-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art fbservice/fbchoosepanel.swf)" --code "$OUT/fbchoosepanel-code.swf" --drop-art-abc --bind 274=mmo.fbpanels.fbchoose.NoTimesLeft \
  --note "LATER fbservice/fbchoosepanel (2016) on the 2013 libraries (aola-revival): 扫荡 hidden, daily entries RECONSTRUCTED" \
  --out "$W/fbservice/fbchoosepanel.swf%3F1210"
# The 奥拉战记 reward exchange (fbservice/fbexchange, FbExchangeService: the guards' 奖章 exchange;
# the 2013 file is lost): its 2015 copy's code on the 2013 libraries and that copy's art, without
# the 传说 战术卡 of 2015 (the four panels' boxes at their top right).
build fbexchange mmo/fbexchange/DocFbExchange.as fbexchange-code.swf ""
FX=mmo.fbexchange
python3 "$TOOLS/swf_transplant.py" --art "$(art fbservice/fbexchange.swf)" --code "$OUT/fbexchange-code.swf" --drop-art-abc --only-binds \
  --bind 0=$FX.DocFbExchange --bind 661=$FX.IcePalace --bind 801=$FX.Pyramid --bind 280=$FX.Ant --bind 411=$FX.Dinosaur \
  --note "LATER fbservice/fbexchange (2015) with its code on the 2013 libraries (aola-revival): the 传说 战术卡 of 2015 taken out" \
  --out "$W/fbservice/fbexchange.swf%3F1210"

# 酷跑星世界 (game/parkour, a 2015 mini game; 星光游乐场's btnParkour): its code
# compiled against the 2013 libraries, with small revival copies of the later
# helpers it imports in its own source tree (BtEventDispatcher, ResourceObject,
# Parse, BitUtil, MyXingBiHandler, TimeText_Helper; ShowMovieOrCartoonHelper and
# MaterialResultDialogHelper are play.swf's) and the later loader calls (ResScheduler.getRes,
# SimpleCustomLoader.loadSingleRes) made 2013 ones, on its own art. Its panels,
# maps and avatars (parkourpanel*, field/*, avatar/*) hold art classes only and
# load as they are. The server side: server/src/game/sfs2013/parkour.ts.
build parkour mmo/game/parkour/DocParkourCompile.as parkour-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art game/parkour/parkour.swf)" --code "$OUT/parkour-code.swf" --drop-art-abc \
  --note "LATER game/parkour (2015) on the 2013 libraries (aola-revival): the later helpers it uses RECONSTRUCTED in its own code" \
  --out "$W/game/parkour/parkour.swf%3F1210"

# 财富小管家 and the 星币 machine (fortunemanager/starcoin, the later copy): its exchange panel
# (奥币铸造星币, 碎片铸造星币, the 财富小管家's 晶豆储蓄) compiled from its decompiled code against the
# 2013 libraries, on its own art; the real-money 购买星币 panel and the 二级密码 check are left out,
# and the 晶豆 come with the server's replies (the 2013 UserInfo has none). fortunemanager/
# fortunemanager (later) is served as it is: its FortuneManagerService opens this module's
# StarCoinPanelService. The server side: ScoreManager's accounts and MaterialExtension 14_19–14_21 (game.ts).
build starcoin mmo/revival/starcoin/DocStarCoin.as starcoin-code.swf ""
mkdir -p "$W/fortunemanager"
python3 "$TOOLS/swf_transplant.py" --art "$(art fortunemanager/starcoin.swf)" --code "$OUT/starcoin-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.revival.starcoin.DocStarCoin --bind 492=mmo.starcoinexchange.panel.ExchangePanel --bind 361=mmo.starcoinexchange.panel.AoExchangePanel \
  --bind 333=mmo.starcoinexchange.panel.PieceExchangePanel --bind 1109=mmo.starcoinexchange.panel.PieceToCoinConfirmPanel \
  --bind 491=mmo.starcoinexchange.fortunemanager.FortunemanagerPanel --bind 429=mmo.starcoinexchange.fortunemanager.StoreMessagePanel \
  --bind 454=mmo.starcoinexchange.fortunemanager.StoreCoinPanel --bind 468=mmo.starcoinexchange.fortunemanager.SurePanel \
  --bind 476=mmo.starcoinexchange.fortunemanager.ReturnCoinPanel --bind 488=mmo.starcoinexchange.fortunemanager.AdvanceGetBackPanel \
  --bind 490=mmo.starcoinexchange.fortunemanager.OneDayGetBackPanel \
  --bind 17=starcoin_fla.Pic480 --bind 423=starcoin_fla.Szkljdksw71 --bind 1276=starcoin_fla.BubbleMovie \
  --note "LATER fortunemanager/starcoin on the 2013 libraries (aola-revival): the exchange panel only; no real-money panel, no 二级密码" \
  --out "$W/fortunemanager/starcoin.swf%3F130117"

# The scene arrows (baseservice/scenearrow, lost): the stand-in with the later
# interface's removeArrowsByGroup, which 星光游乐场's game buttons call first.
build scenearrow mmo/scenearrow/DocSceneArrow.as scenearrow.swf "baseservice/scenearrow.swf%3F130124"

# Later copies of mini games that call SocketClient.startGame, which the 2013
# library lacks (the call threw and no board was drawn): the call renamed to
# hasEventListener, harmless (tools/abc_rename.py). Only games without a
# startGame of their own; 星光游乐场's 亚比连连看, 鲁比跳跳 and 黄金矿工 among them.
mkdir -p "$W/game"
for g in carsurf flycat flygame flystone gamellk goldpitman lubigame makecake matchthree mycat penguin recyclegame shootgame slamdunk; do
  f="$(art game/$g.swf)"
  python3 "$TOOLS/abc_rename.py" --rename startGame=hasEventListener \
    --note "LATER game/$g: SocketClient.startGame (later only) renamed hasEventListener (aola-revival, tools/abc_rename.py)" \
    "$f" "$W/game/$(basename "$f")"
done

# The same for later games that have a startGame of their own (冰之迷阵's game/brickgame, 霓虹泡泡珠's
# game/puzzlebobble and six more of the 2013 config): there the name goes to getBuddyByName, which the 2013 SocketClient has (one
# String in, a lookup in the friend list, nothing sent) and nothing of these games is called.
for g in brickgame chocolaterabbit eatbeans flyingunicorn onelinegame puzzlebobble yinijump zuma; do
  f="$(art game/$g.swf)"
  python3 "$TOOLS/abc_rename.py" --rename startGame=getBuddyByName \
    --note "LATER game/$g: SocketClient.startGame (later only) and the game's own startGame renamed getBuddyByName (aola-revival, tools/abc_rename.py)" \
    "$f" "$W/game/$(basename "$f")"
done

# Later games that load a panel with the later loader's SimpleCustomLoader.loadSingleRes (卖蛋糕小达人
# and 对决无双, for panels of later activities): the class they name is SimpleCLLoader, play.swf's,
# which does it with the 2013 loader (with SimpleCLParam, also in play.swf).
for g in makecake matchthree4activity; do
  f="$W/game/$(basename "$(art game/$g.swf)")"
  [ -f "$f" ] || f="$(art game/$g.swf)"
  python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader \
    --note "LATER game/$g: SimpleCustomLoader (its loadSingleRes is later only) renamed SimpleCLLoader, play.swf's (aola-revival, tools/abc_rename.py)" \
    "$f" "$W/game/$g.tmp" && mv "$W/game/$g.tmp" "$W/game/$(basename "$(art game/$g.swf)")"
done

# 疯狂的水果 (game/flyingfruit, a later copy): its start panel waited for a 2016 activity's count and
# asked the later praise-and-feedback service (not in the 2013 service list) and material tips, and
# its end waited for that activity's count too: the screen stayed black. Its decompiled code compiled
# against the 2013 libraries without them, on its own art.
build games/flyingfruit mmo/game/flyingfruit/DocClass.as flyingfruit-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art game/flyingfruit.swf)" --code "$OUT/flyingfruit-code.swf" --drop-art-abc \
  --note "LATER game/flyingfruit: its decompiled code compiled against the 2013 libraries without the later praise-and-feedback stamp and material tips (aola-revival), on its own art" \
  --out "$W/game/$(basename "$(art game/flyingfruit.swf)")"

# The 家园's 亚比批量孵化器 (era pet/pethatchegg): its decompiled code with the
# eggs' names under them and their pictures while they hatch, on its own art.
build pethatchegg mmo/pet/pethatchegg/PetHatchEgg.as pethatchegg-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art pet/pethatchegg.swf)" --code "$OUT/pethatchegg-code.swf" --drop-art-abc \
  --note "ERA pet/pethatchegg: its decompiled code with the eggs' names and pictures (aola-revival), on its own art" \
  --out "$W/pet/pethatchegg.swf%3F1210"

# The small pictures (_S) the peticon files of the 亚比 one could not get in
# 2012 and 2013 lack (missing or an empty sprite): each file's own large picture,
# scaled; the missing classes from a compiled template (tools/peticon_fill.py). And the
# 亚比 of the tables with no peticon file at all (星石, 图腾 …): their three pictures made
# from their battle sprite (鲁阿鲁 震天石人's, whose rename it is; the two with no art
# anywhere: a figure with a "?").
build peticonfill mmo/pet/peticon777777_S.as peticonfill-template.swf ""
build peticonfill mmo/pet/peticon777777_L.as peticonfill-template-l.swf ""
build peticonfill mmo/pet/peticon777777_F.as peticonfill-template-f.swf ""
build peticonunknown mmo/pet/peticon777777_S.as peticonunknown-s.swf ""
build peticonunknown mmo/pet/peticon777777_L.as peticonunknown-l.swf ""
build peticonunknown mmo/pet/peticon777777_F.as peticonunknown-f.swf ""
python3 "$TOOLS/peticon_fill.py" --game "$GAME" --template "$OUT/peticonfill-template.swf" \
  --template-l "$OUT/peticonfill-template-l.swf" --template-f "$OUT/peticonfill-template-f.swf" \
  --template-q "$OUT/peticonunknown-s.swf" --template-q-l "$OUT/peticonunknown-l.swf" --template-q-f "$OUT/peticonunknown-f.swf" \
  --pmdata "$HERE/../static/www.9aola.com/revival/pmdata.json" --out "$W"

# 奇草树林 (云端王国's first room): the later scene's code on the 2013
# interfaces and that copy's art, with the room's map button back (it opens
# the era 云端王国 map, scene/cloudstarmap).
build scenes/cloudstar1 mmo/scene/cloudstar1/DocCloudStar1.as cloudstar1-code.swf ""
python3 "$TOOLS/swf_transplant.py" --art "$(art scene/cloudstar1.swf)" \
  --code "$OUT/cloudstar1-code.swf" --bind 0=mmo.scene.cloudstar1.DocCloudStar1 --bind 24=mmo.scene.cloudstar1.CloudStar1 \
  --note "LATER scene/cloudstar1: its code compiled against the 2013 interfaces (aola-revival), its map button redrawn, on its own art" \
  --out "$W/scene/cloudstar1.swf%3F1210"

# 巨锁石灵的机关 (族长之帐 yakestar3's btn_head; otherpanel/yakestarrarepetpanel, the
# 2014 upload): its decompiled code compiled against the 2013 libraries, on its own
# art; the later ProgressFullSprite.lockScreen / unlockScreen it calls when 小石灵 is
# got are the 2013 show / close. The server side: server/src/game/sfs2013/planetacts.ts.
build yakestarpanel mmo/yakestarratepetpanel/DocYakestarCompile.as yakestarpanel-code.swf ""
mkdir -p "$W/otherpanel"
python3 "$TOOLS/swf_transplant.py" --art "$(art otherpanel/yakestarrarepetpanel.swf)" --code "$OUT/yakestarpanel-code.swf" --drop-art-abc \
  --note "LATER otherpanel/yakestarrarepetpanel (2014) on the 2013 libraries (aola-revival): ProgressFullSprite.lockScreen made show" \
  --out "$W/otherpanel/yakestarrarepetpanel.swf%3F1210"

# 波鲁跳火圈 (菲尔区 feier1's fire ring; the later scene and game, scene/feier1 and
# game/jumpfirering): their start panel game/jumpfireringstartpanel is lost. Rebuilt: it opens
# the game (whose start page has 开始, 规则 and 关闭), and its notice for a player in a team.
build jumpfireringstartpanel mmo/game/jumpfirering/start/DocStartPanel.as jumpfireringstartpanel.swf "game/jumpfireringstartpanel.swf%3F1210"

# 召唤奇灵王 (奇灵神树; activityres/activity130131/qiling/qilingdlg, the copy of February 2013): its
# decompiled code compiled against the 2013 libraries, on its own art; the later
# LocalStore.allowStore it asks is not in the 2013 library (storing is allowed). The server side:
# server/src/game/sfs2013/kingbosses.ts.
build qiling mmo/revival/qiling/DocQiling.as qiling-code.swf ""
mkdir -p "$W/activityres/activity130131/qiling"
python3 "$TOOLS/swf_transplant.py" --art "$(art activityres/activity130131/qiling/qilingdlg.swf)" --code "$OUT/qiling-code.swf" --drop-art-abc \
  --bind 0=mmo.revival.qiling.DocQiling --bind 252=mmo.activity130131.qiling.QilingDlg --bind 314=mmo.activity130131.qiling.PowerPanel \
  --bind 298=mmo.activity130131.qiling.StartPanel --bind 285=mmo.activity130131.qiling.RecipeDlg1 --bind 276=mmo.activity130131.qiling.RecipeDlg2 \
  --bind 141=mmo.activity130131.qiling.BeckonMovie \
  --note "LATER activityres/activity130131/qiling/qilingdlg (February 2013) on the 2013 libraries (aola-revival): LocalStore.allowStore taken out" \
  --out "$W/activityres/activity130131/qiling/qilingdlg.swf%3F1210"

# 魔龙之战 (深渊魔域; activityres/activity121220/abyssevilmainpanel, the copy of 2015): its decompiled
# code compiled against the 2013 libraries, on its own art; the later buff bar it put on the panel
# (IBuffCache, not in the 2013 interfaces) is left out. The server side: server/src/game/sfs2013/godbosses.ts.
build abyssevil mmo/revival/abyssevil/DocAbyssEvil.as abyssevil-code.swf ""
mkdir -p "$W/activityres/activity121220"
python3 "$TOOLS/swf_transplant.py" --art "$(art activityres/activity121220/abyssevilmainpanel.swf)" --code "$OUT/abyssevil-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.revival.abyssevil.DocAbyssEvil --bind 216=mmo.activity121220.abyssevil.MainPanel --bind 69=mmo.activity121220.abyssevil.MoneyPanel \
  --bind 231=mmo.activity121220.abyssevil.BuyPanel --bind 234=mmo.activity121220.abyssevil.BuyLimitPanel --bind 25=mmo.activity121220.abyssevil.Need100LevelPanel \
  --note "LATER activityres/activity121220/abyssevilmainpanel (2015) on the 2013 libraries (aola-revival): the buff bar (IBuffCache) taken out" \
  --out "$W/activityres/activity121220/abyssevilmainpanel.swf%3F121227"

# 夜王复出！狼王再现！ (魂塔顶端; activityres/activity130221/wolfandnightking, February 2013, the module's
# copy of 2016): its decompiled code compiled against the 2013 libraries, on its own art, the later
# re-run's additions taken out. The two kings' panels (challenge0, challenge1, of 2016) bound to their
# art alone, without the later dialogs they carry. The server side: server/src/game/sfs2013/wnking.ts.
build wnking mmo/revival/wnking/DocWNKing.as wnking-code.swf ""
build wnking mmo/revival/wnking/DocWNKingRes.as wnkingres-code.swf ""
# The HELLO skills' icons of May 2012 (robot/robotanothermes, its skill bar of another player's
# HELLO) bound to classes of their own, for the rebuilt HELLO's menu (robotmanager HelloWheel).
build helloskillicons mmo/revival/helloskill/DocHelloSkill.as helloskill-code.swf ""
mkdir -p "$W/robot/revival"
HS=mmo.revival.helloskill.HelloSkill
python3 "$TOOLS/swf_transplant.py" --art "$(art robot/robotanothermes.swf)" --code "$OUT/helloskill-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.revival.helloskill.DocHelloSkill --bind 5=${HS}Follow --bind 28=${HS}Heal --bind 9=${HS}Exp --bind 12=${HS}Hatch \
  --bind 44=${HS}Rare --bind 40=${HS}Sort --bind 78=${HS}Warehouse --bind 17=${HS}Replace --bind 33=${HS}Train \
  --note "the HELLO skill icons of robot/robotanothermes (May 2012) for the rebuilt HELLO menu (aola-revival)" \
  --out "$W/robot/revival/helloskillicons.swf%3F1210"

WNK=activityres/activity130221/wolfandnightking
mkdir -p "$W/$WNK"
python3 "$TOOLS/swf_transplant.py" --art "$(art $WNK/wolfandnightking.swf)" --code "$OUT/wnking-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.revival.wnking.DocWNKing --bind 64=mmo.activity130221.wolfandnightking.WNKingChallengeMainPanel \
  --bind 110=mmo.activity130221.wolfandnightking.WNKingFinalChallengePanel --bind 175=mmo.activity130221.wolfandnightking.WNKingFinalTipsPanel \
  --note "LATER $WNK/wolfandnightking (2016) on the 2013 libraries (aola-revival): the main panel shown again, the later buttons taken out" \
  --out "$W/$WNK/wolfandnightking.swf%3F1210"
python3 "$TOOLS/swf_transplant.py" --art "$(art $WNK/wolfandnightkingchallenge0.swf)" --code "$OUT/wnkingres-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.revival.wnking.DocWNKingRes --bind 122=mmo.activity130221.wolfandnightking.ChallengePanel0 \
  --note "LATER $WNK/wolfandnightkingchallenge0 (2016): the 狼王 panel alone (aola-revival)" \
  --out "$W/$WNK/wolfandnightkingchallenge0.swf%3F1210"
python3 "$TOOLS/swf_transplant.py" --art "$(art $WNK/wolfandnightkingchallenge1.swf)" --code "$OUT/wnkingres-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.revival.wnking.DocWNKingRes --bind 198=mmo.activity130221.wolfandnightking.ChallengePanel1 \
  --note "LATER $WNK/wolfandnightkingchallenge1 (2016): the 夜王 panel alone (aola-revival)" \
  --out "$W/$WNK/wolfandnightkingchallenge1.swf%3F1210"

# 魔将挑战 (深渊之门 msevenstar4; the era activityres/activity121213/evilgeneralmainpanel): its win and
# 星币 films are lost, and the panel waits for their last frame to show 魔洛's 亚比蛋. Stand-ins of
# two empty frames (tools/blank_sprites.py), at both films' names.
build actfilms mmo/revival/actfilms/DocEvilGeneralFilms.as evilgeneralfilms-code.swf ""
python3 "$TOOLS/blank_sprites.py" --count 2 --frames 2 --out "$OUT/blank2.swf"
mkdir -p "$W/activityres/activity121213"
python3 "$TOOLS/swf_transplant.py" --art "$OUT/blank2.swf" --code "$OUT/evilgeneralfilms-code.swf" \
  --bind 0=mmo.revival.actfilms.DocEvilGeneralFilms --bind 1=mmo.activity121213.evilgeneral.WinMovie --bind 2=mmo.activity121213.evilgeneral.BuyMovie \
  --note "REBUILT activityres/activity121213/evilgeneralwinmovie and evilgeneralbuymovie (aola-revival): stand-ins for the lost films" \
  --out "$W/activityres/activity121213/evilgeneralwinmovie.swf%3F1210"
cat "$W/activityres/activity121213/evilgeneralwinmovie.swf%3F1210" > "$W/activityres/activity121213/evilgeneralbuymovie.swf%3F1210"

# The 宇宙职业联盟 (occupation/occupation_service of November 2012, in game/): its lost introduce
# panels (occupation/introducepanel0-3: the 协会's words from the main panel; the 亚比协会's joins) and
# the 亚比协会's lost 晋升 films (occupation/taskpanel3res1-5, which TaskPanel3 waits on: stand-ins on
# empty sprites of UpgradeFilm.FRAMES frames).
build occupationres mmo/revival/occupation/DocOccupationRes.as occupationres.swf ""
mkdir -p "$W/occupation"
for n in 0 1 2 3; do cat "$OUT/occupationres.swf" > "$W/occupation/introducepanel$n.swf%3F1210"; done
build occupationres mmo/revival/occupation/DocUpgradeFilms.as upgradefilms-code.swf ""
python3 "$TOOLS/blank_sprites.py" --count 5 --frames 60 --out "$OUT/blank5x60.swf"
python3 "$TOOLS/swf_transplant.py" --art "$OUT/blank5x60.swf" --code "$OUT/upgradefilms-code.swf" \
  --bind 0=mmo.revival.occupation.DocUpgradeFilms --bind 1=mmo.occupation.newOccupation.panel.yabi.UpgradeMovie1 \
  --bind 2=mmo.occupation.newOccupation.panel.yabi.UpgradeMovie2 --bind 3=mmo.occupation.newOccupation.panel.yabi.UpgradeMovie3 \
  --bind 4=mmo.occupation.newOccupation.panel.yabi.UpgradeMovie4 --bind 5=mmo.occupation.newOccupation.panel.yabi.UpgradeMovie5 \
  --note "REBUILT occupation/taskpanel3res1-5 (aola-revival): stand-ins for the lost 晋升 films" \
  --out "$OUT/upgradefilms.swf"
for n in 1 2 3 4 5; do cat "$OUT/upgradefilms.swf" > "$W/occupation/taskpanel3res$n.swf%3F1210"; done
# 理想职业-机工魔导师 (taskext/task300, 2010): made for the 家具店 of 2010, it is played in 罗伯特's 魔力工坊 (the 家具店
# of 2012–13 has no room for his rescue): its scene name furnitureshop is furnitureshop2.
mkdir -p "$W/taskext"
python3 "$TOOLS/abc_rename.py" --rename furnitureshop=furnitureshop2 \
  --note "taskext/task300: furnitureshop -> furnitureshop2 (aola-revival): 罗伯特's rescue and his 科技组装机 in 魔力工坊" \
  "$(art taskext/task300.swf)" "$W/taskext/task300.swf%3F1210"
# 理想职业-星际艺人 (taskext/task326, 2010) likewise in 妮可's 制衣间; its 服装's things go on the room's taskGround
# (AbstractScene), moved to fit the room (ScenePatches).
python3 "$TOOLS/abc_rename.py" --rename clothesshop=clothesshop2 --rename backGround=taskGround \
  --note "taskext/task326: clothesshop -> clothesshop2, backGround -> taskGround (aola-revival): 妮可's 服装 in 制衣间, its things on the room's taskGround" \
  "$(art taskext/task326.swf)" "$W/taskext/task326.swf%3F1210"
# The 动物协会's panel (occupation/taskpanel0, its 2018 copy, which shows only 养动物得晶豆): its code again on its
# art, with the 悬赏榜 and 等级成长 it still holds back in their tabs, as 加入动物协会's tutorial film shows them.
build zoounionpanel mmo/revival/zoounion/DocZooUnionPanel.as zoounion-code.swf ""
ZP=mmo.occupation.newOccupation.panel
python3 "$TOOLS/swf_transplant.py" --art "$(art occupation/taskpanel0.swf)" --code "$OUT/zoounion-code.swf" --drop-art-abc --only-binds \
  --bind 0=mmo.revival.zoounion.DocZooUnionPanel --bind 215=$ZP.TaskPanel0 --bind 233=$ZP.McTask --bind 345=$ZP.McLevel \
  --bind 197=$ZP.zoo.McZoo --bind 196=$ZP.zoo.McDonate --bind 353=$ZP.zoo.ConfirmPanel --bind 26=$ZP.TaskPanel0_ExPanel \
  --bind 320=taskpanel0_fla.zhuangtaiaa_87 \
  --note "REBUILT occupation/taskpanel0 (aola-revival): the 动物协会's panel with its 悬赏榜, 等级成长 and 爱心动物园 tabs, on the art of the 2018 file" \
  --out "$W/occupation/taskpanel0.swf%3F121213"
# The 冒险协会's and 酷玩协会's panels (occupation/taskpanel1 and taskpanel2, their 2016 copies): their BonusHelper
# calls the later ShowBonusHelper.showBonus of one argument, which the 2013 one (two) refuses with an
# ArgumentError: LaterBonusShow, play.swf's (tools/static_check.py found it).
python3 "$TOOLS/abc_rename.py" --rename ShowBonusHelper=LaterBonusShow \
  --note "occupation/taskpanel1: ShowBonusHelper -> LaterBonusShow, play.swf's (aola-revival)" \
  "$(art occupation/taskpanel1.swf)" "$W/occupation/taskpanel1.swf%3F121213"
python3 "$TOOLS/abc_rename.py" --rename ShowBonusHelper=LaterBonusShow \
  --note "occupation/taskpanel2: ShowBonusHelper -> LaterBonusShow, play.swf's (aola-revival)" \
  "$(art occupation/taskpanel2.swf)" "$W/occupation/taskpanel2.swf%3F121227"
# 火之道馆, 木之道馆, 水之道馆 (July 2013; herotower.ts): the 道馆's service (herotower/herotowerservice) and its room
# panels (herotower/ext/*) ask for the later IHeroTowerService and IPetPackageService through ServiceContainer's statics
# and instance: LaterHub, play.swf's (LaterServices loads the service's module; the 2013 PetPackage for the other);
# 幻木迷宫 heals the bag with the later recureAllPet(callback, true), which the 2013 one (one argument) refuses.
mkdir -p "$W/herotower/ext/firetower" "$W/herotower/ext/woodtower" "$W/herotower/ext/watertower"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --drop-arg recureAllPet:2=1 \
  --note "herotower/herotowerservice: ServiceContainer -> LaterHub, play.swf's; 幻木迷宫's recureAllPet(callback, true) of one argument (aola-revival)" \
  "$(art herotower/herotowerservice.swf)" "$W/herotower/herotowerservice.swf%3F1210"
# Their 奖励兑换 builds the later UserPetCard2(id, card, count, exp) for its tip (three arguments in 2013).
for t in fire wood water; do
  python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --drop-arg UserPetCard2:4=1 \
    --note "herotower/ext/${t}tower/${t}towerextpanel: ServiceContainer -> LaterHub, play.swf's; new UserPetCard2(…, 0) of three arguments (aola-revival)" \
    "$(art herotower/ext/${t}tower/${t}towerextpanel.swf)" "$W/herotower/ext/${t}tower/${t}towerextpanel.swf%3F1210"
done
# 光翼联盟's 光翼大联盟 (December 2013; alliance.ts): its panels (alliance/alliancepanel/alliancepanelcode) ask for the later
# IAllianceService and IAllianceOccupationService through ServiceContainer's statics and instance (LaterHub, play.swf's:
# LaterAlliance, LaterAllianceOccupation), name the prizes' pictures with the later TipsManager.addMaterialTips (LaterTipsMgr),
# hold the screen with lockScreen / unlockScreen (the 2013 show / close), and draw one's 形象 with the later
# AvatarInfoUtils.selectClothesExceptBeiJing (LaterAvatarUtils, play.swf's).
mkdir -p "$W/alliance/alliancepanel"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename TipsManager=LaterTipsMgr \
  --rename lockScreen=show --rename unlockScreen=close --rename AvatarInfoUtils=LaterAvatarUtils \
  --note "alliance/alliancepanel/alliancepanelcode: ServiceContainer -> LaterHub, TipsManager -> LaterTipsMgr, lockScreen -> show, unlockScreen -> close, AvatarInfoUtils -> LaterAvatarUtils, play.swf's (aola-revival)" \
  "$(art alliance/alliancepanel/alliancepanelcode.swf)" "$W/alliance/alliancepanel/alliancepanelcode.swf%3F1210"
# 光翼联盟's 训练师公会 (December 2013; trainer.ts): its room (scene/alliance/trainerscene) and its panels' code
# (alliance/trainer/trainerproxy) ask for the later IAllianceOccupationService and IAllianceService through ServiceContainer
# (LaterHub, play.swf's: LaterAllianceOccupation hands out LaterTrainerProxy, which loads trainerproxy), name prizes with the
# later TipsManager.addMaterialTips (LaterTipsMgr) and hold the screen with lockScreen / unlockScreen (show / close).
mkdir -p "$W/alliance/trainer" "$W/scene/alliance"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename TipsManager=LaterTipsMgr \
  --rename lockScreen=show --rename unlockScreen=close \
  --note "alliance/trainer/trainerproxy: ServiceContainer -> LaterHub, TipsManager -> LaterTipsMgr, lockScreen -> show, unlockScreen -> close, play.swf's (aola-revival)" \
  "$(art alliance/trainer/trainerproxy.swf)" "$W/alliance/trainer/trainerproxy.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub \
  --note "scene/alliance/trainerscene: ServiceContainer -> LaterHub, play.swf's (aola-revival)" \
  "$(art scene/alliance/trainerscene.swf)" "$W/scene/alliance/trainerscene.swf%3F1210"
# Its 训练基地's game (game/matchthreeoftrainer) asks the 训练师's level of the same service, through ServiceContainer.instance.
mkdir -p "$W/game"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub \
  --note "game/matchthreeoftrainer: ServiceContainer -> LaterHub, play.swf's (aola-revival)" \
  "$(art game/matchthreeoftrainer.swf)" "$W/game/matchthreeoftrainer.swf%3F1210"
# Its 炼金师公会 (December 2013; alchemist.ts) likewise: its room (scene/alliance/alchemistscene) and its panels' code
# (alliance/alchemist/alchemistproxy: LaterAllianceOccupation hands out LaterAlchemistProxy, which loads it).
mkdir -p "$W/alliance/alchemist"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename TipsManager=LaterTipsMgr \
  --rename lockScreen=show --rename unlockScreen=close \
  --note "alliance/alchemist/alchemistproxy: ServiceContainer -> LaterHub, TipsManager -> LaterTipsMgr, lockScreen -> show, unlockScreen -> close, play.swf's (aola-revival)" \
  "$(art alliance/alchemist/alchemistproxy.swf)" "$W/alliance/alchemist/alchemistproxy.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub \
  --note "scene/alliance/alchemistscene: ServiceContainer -> LaterHub, play.swf's (aola-revival)" \
  "$(art scene/alliance/alchemistscene.swf)" "$W/scene/alliance/alchemistscene.swf%3F1210"
# 光翼联盟's 战斗力号 (combat.ts): its 经验舱's panels (combat/expcannotstop/panel) and its 天赋舱 (activity131219/geniusedify,
# the copy of 2017) hold the screen with the later ProgressFullSprite.lockScreen / unlockScreen (show / close); the 经验舱's
# 道具兑换 asks the 公会's levels of the later IAllianceOccupationService through ServiceContainer (LaterHub).
mkdir -p "$W/combat/expcannotstop" "$W/activityres/activity131219/geniusedify"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename lockScreen=show --rename unlockScreen=close \
  --note "combat/expcannotstop/panel: ServiceContainer -> LaterHub, lockScreen -> show, unlockScreen -> close, play.swf's (aola-revival)" \
  "$(art combat/expcannotstop/panel.swf)" "$W/combat/expcannotstop/panel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename lockScreen=show --rename unlockScreen=close \
  --note "activityres/activity131219/geniusedify/gemainpanel: lockScreen -> show, unlockScreen -> close (aola-revival)" \
  "$(art activityres/activity131219/geniusedify/gemainpanel.swf)" "$W/activityres/activity131219/geniusedify/gemainpanel.swf%3F1210"
# 勇士之塔 and 英雄之塔 (August 2013; battletower.ts): the towers' service (battletower/battletowerservice) loads its films
# and its 系别 panel with the later ResScheduler.getRes (ResLater, play.swf's). The rooms' panels (battletower/ext/*, copies
# of 2016) also ask for the later IBattleTowerService through ServiceContainer (LaterHub: LaterServices loads the service's
# module), log with the later SundriesClient.logEvents (the 2013 logOpen, which logs nothing while logging is off), and
# lead to the towers' rooms of 2014–15 (upgradeisland1–3): to their rooms of 2013 instead, 试炼平台 (spacetimechallenge2)
# for 勇士之塔, 挑战平台 (spacetimechallenge3) for 英雄之塔 and 王者之域 (spacetimechallenge4) for 王者之塔. 勇士之塔's
# names its prize's picture with the later TipsManager.addMaterialTips (LaterTipsMgr).
mkdir -p "$W/battletower/ext"
python3 "$TOOLS/abc_rename.py" --rename ResScheduler=ResLater \
  --note "battletower/battletowerservice: ResScheduler -> ResLater, play.swf's (aola-revival)" \
  "$(art battletower/battletowerservice.swf)" "$W/battletower/battletowerservice.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename ResScheduler=ResLater --rename TipsManager=LaterTipsMgr \
  --rename logEvents=logOpen --rename upgradeisland2=spacetimechallenge3 \
  --note "battletower/ext/braveryentrancepanel: ServiceContainer -> LaterHub, ResScheduler -> ResLater, TipsManager -> LaterTipsMgr, play.swf's; logEvents -> logOpen; upgradeisland2 -> spacetimechallenge3 (aola-revival)" \
  "$(art battletower/ext/braveryentrancepanel.swf)" "$W/battletower/ext/braveryentrancepanel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename ResScheduler=ResLater \
  --rename logEvents=logOpen --rename upgradeisland1=spacetimechallenge2 --rename upgradeisland3=spacetimechallenge4 \
  --note "battletower/ext/heroentrancepanel: ServiceContainer -> LaterHub, ResScheduler -> ResLater, play.swf's; logEvents -> logOpen; upgradeisland1 -> spacetimechallenge2, upgradeisland3 -> spacetimechallenge4 (aola-revival)" \
  "$(art battletower/ext/heroentrancepanel.swf)" "$W/battletower/ext/heroentrancepanel.swf%3F1210"
# 大战星空间 (April 2014; fightxspace.ts): its code (fightxspace/fightxspace, the copy of November 2014) loads its panels
# with the later SimpleCustomLoader.loadSingleRes (SimpleCLLoader) and its floors' pictures with ResScheduler.getRes
# (ResLater), counts with ArtNumberManager.setAlignNumbers (LaterArtNumber), asks StringUtil.isNullOrEmpty
# (LaterStringUtil), names its boxes' prizes with TipsManager.addMaterialTips (LaterTipsMgr) and holds the screen with
# lockScreen / unlockScreen (show / close): play.swf's.
mkdir -p "$W/fightxspace"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename ResScheduler=ResLater \
  --rename ArtNumberManager=LaterArtNumber --rename StringUtil=LaterStringUtil --rename TipsManager=LaterTipsMgr \
  --rename lockScreen=show --rename unlockScreen=close \
  --note "fightxspace/fightxspace: SimpleCustomLoader -> SimpleCLLoader, ResScheduler -> ResLater, ArtNumberManager -> LaterArtNumber, StringUtil -> LaterStringUtil, TipsManager -> LaterTipsMgr, lockScreen -> show, unlockScreen -> close, play.swf's (aola-revival)" \
  "$(art fightxspace/fightxspace.swf)" "$W/fightxspace/fightxspace.swf%3F1210"
# 无双神兵塔 (August 2013; weapontower.ts): its service (weapontower/weapontowerservice) loads its panels with the later
# ResScheduler.getRes (ResLater), heals the bag with the later recureAllPet(callback, true) (one argument in 2013) and
# switches the battle to the later FightMode.NO_FIGHT_BONUS_PANEL (the 2013 NORMAL). Its outside panels ask for the later
# IWeaponTowerService through ServiceContainer (LaterHub: LaterServices loads the module), log with SundriesClient.logEvents
# (the 2013 logOpen), name prizes with TipsManager.addMaterialTips (LaterTipsMgr) and tell of too few 星币 with the later
# SpecialMessageDialog.NOT_ENOUGH_XINGBI (LaterSpecialDialog); 挑战平台 (scene/spacetimechallenge3, its copy of 2014) opens
# them with ResScheduler.getRes too. play.swf's.
mkdir -p "$W/weapontower" "$W/scene"
python3 "$TOOLS/abc_rename.py" --rename ResScheduler=ResLater --rename NO_FIGHT_BONUS_PANEL=NORMAL --drop-arg recureAllPet:2=1 \
  --note "weapontower/weapontowerservice: ResScheduler -> ResLater, play.swf's; NO_FIGHT_BONUS_PANEL -> NORMAL; recureAllPet(callback, true) of one argument (aola-revival)" \
  "$(art weapontower/weapontowerservice.swf)" "$W/weapontower/weapontowerservice.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename ServiceContainer=LaterHub --rename ResScheduler=ResLater --rename TipsManager=LaterTipsMgr \
  --rename SpecialMessageDialog=LaterSpecialDialog --rename logEvents=logOpen --rename NO_FIGHT_BONUS_PANEL=NORMAL \
  --note "weapontower/weapontoweroutsidepanel: ServiceContainer -> LaterHub, ResScheduler -> ResLater, TipsManager -> LaterTipsMgr, SpecialMessageDialog -> LaterSpecialDialog, play.swf's; logEvents -> logOpen; NO_FIGHT_BONUS_PANEL -> NORMAL (aola-revival)" \
  "$(art weapontower/weapontoweroutsidepanel.swf)" "$W/weapontower/weapontoweroutsidepanel.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename ResScheduler=ResLater \
  --note "weapontower/weapontoweroutsidemanager: ResScheduler -> ResLater, play.swf's (aola-revival)" \
  "$(art weapontower/weapontoweroutsidemanager.swf)" "$W/weapontower/weapontoweroutsidemanager.swf%3F1210"
python3 "$TOOLS/abc_rename.py" --rename ResScheduler=ResLater \
  --note "scene/spacetimechallenge3: ResScheduler -> ResLater, play.swf's (aola-revival)" \
  "$(art scene/spacetimechallenge3.swf)" "$W/scene/spacetimechallenge3.swf%3F1210"
# 王者之塔 (October 2013; kingtower.ts): its service (kingtower/kingtowerservice, the copy of January 2015) shows the
# 圣域 icon with the later ResScheduler.getRes (ResLater, play.swf's). 王者之域's tile asks for the later IKingTowerService
# (ScenePatches; LaterServices loads the module, kingtower/sceners/fastscener first: the floor's bar and name plate).
mkdir -p "$W/kingtower"
python3 "$TOOLS/abc_rename.py" --rename ResScheduler=ResLater \
  --note "kingtower/kingtowerservice: ResScheduler -> ResLater, play.swf's (aola-revival)" \
  "$(art kingtower/kingtowerservice.swf)" "$W/kingtower/kingtowerservice.swf%3F1210"
# Its 兑换 (kingtower/kingtowerexchange, the copy of January 2016) names its prizes with the later
# TipsManager.addMaterialTips (LaterTipsMgr).
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr \
  --note "kingtower/kingtowerexchange: TipsManager -> LaterTipsMgr, play.swf's (aola-revival)" \
  "$(art kingtower/kingtowerexchange.swf)" "$W/kingtower/kingtowerexchange.swf%3F1210"
# 潜能试炼场 (October 2013; potentialfield.ts): its code (activityres/potentialfield/potentialfieldentrancepanel, the copy of
# April 2014) names its prizes with the later TipsManager.addMaterialTips (LaterTipsMgr), heals the bag with the later
# recureAllPet(callback, true) (one argument in 2013) and leaves its rooms for spacetimechallenge9, the 星战空间 of 2014:
# for 王者之域 (spacetimechallenge4), where it was and where its end looks for the room. Its 选择亚比 asks the later
# showPackagePetMutiSelectPanel, which the rebuilt petui has.
mkdir -p "$W/activityres/potentialfield"
python3 "$TOOLS/abc_rename.py" --rename TipsManager=LaterTipsMgr --rename spacetimechallenge9=spacetimechallenge4 --drop-arg recureAllPet:2=1 \
  --note "activityres/potentialfield/potentialfieldentrancepanel: TipsManager -> LaterTipsMgr, play.swf's; spacetimechallenge9 -> spacetimechallenge4; recureAllPet(callback, true) of one argument (aola-revival)" \
  "$(art activityres/potentialfield/potentialfieldentrancepanel.swf)" "$W/activityres/potentialfield/potentialfieldentrancepanel.swf%3F1210"
# 勇者之路 (March 2014; wayofwarrior.ts): its map of the chapters (activityres/activity140313/wayofwarrior/mainpanel, the
# copy of January 2015) loads its 领主's panels, films and 宝藏 with the later ResScheduler.getRes (ResLater) and
# SimpleCustomLoader.loadSingleRes (SimpleCLLoader), play.swf's.
mkdir -p "$W/activityres/activity140313/wayofwarrior"
python3 "$TOOLS/abc_rename.py" --rename SimpleCustomLoader=SimpleCLLoader --rename ResScheduler=ResLater \
  --note "activityres/activity140313/wayofwarrior/mainpanel: SimpleCustomLoader -> SimpleCLLoader, ResScheduler -> ResLater, play.swf's (aola-revival)" \
  "$(art activityres/activity140313/wayofwarrior/mainpanel.swf)" "$W/activityres/activity140313/wayofwarrior/mainpanel.swf%3F1210"
# PetBreedingService (zoo/petbreedingservice, lost): the 动物园's animals and its ZOO_PUT_ANIMAL, which
# 加入动物协会's 动物园 step (taskext/task1909) asks of it; the rebuilt 动物园 (b020000) draws itself.
build petbreeding mmo/revival/petbreeding/DocPetBreeding.as petbreeding.swf "zoo/petbreedingservice.swf%3F121206"

# 私聊 (talk/talk, the January 2013 module lost; the later copy needs later libraries):
# rebuilt TalkService and its window, at both names the client may ask for.
build talk mmo/talk/DocTalk.as talk.swf "talk/talk.swf%3F1301251"
cat "$OUT/talk.swf" > "$W/talk/talk.swf%3F1210"
