package mmo.control
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.InteractiveObject;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.filters.DropShadowFilter;
   import flash.filters.GlowFilter;
   import flash.geom.Rectangle;
   import flash.text.TextField;
   import flash.text.TextFormat;
   import flash.utils.Dictionary;
   import flash.utils.getQualifiedClassName;
   import flash.events.MouseEvent;
   import mmo.common.dialog.NewDialog;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.pet.fight.PetFightEvent;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.pet.fight.IPetFight;
   import mmo.interfaces.pet.peticon.PetIconContainer;
   import mmo.interfaces.team.ITeamService;
   import mmo.interfaces.team.TeamInfo;
   import mmo.interfaces.pet.peticon.PetIconEvent;
   import mmo.interfaces.pet.peticon.PetIconType;
   import mmo.loader.layer.LayerManager;
   import mmo.revival.RIcon;
   import mmo.revival.RLog;

   /**
    * REVIVAL. The 幻灵之域 panels of later files, as they were in 2012 (the 道馆 of November 2012).
    *
    * Their copies are of 2014–15: 命运玩偶, 玩偶迷阵, 我的伙伴我做主 and the 踢馆 of 幻冥 and 幻光
    * carry the 最后一周 badge of the activities' last week then, and the two 踢馆 show and name the
    * masters' 超系 forms (幻·夜冥, 幻·耀光). When such a panel comes out, the badge is taken away and
    * the 踢馆's picture and title are the 2012 master's: its big picture (peticon …_L) where the
    * 超系 one stood, and 踢馆！挑战幻冥！ / 踢馆！挑战幻光！. The parts are the panels' own children
    * by their place (the files are fixed: FILES.jsonl), checked by the count of children.
    */
   public class PanelPatches
   {
      /** class: [children, badge, picture, title, 亚比, title text]. */
      private static const PANELS:Object = {
         "mmo.activity121122.fate.huanmingchallenge.panel::HuanMingChallengePanel": [73, 60, 1, 24, 1309, "踢馆！挑战幻冥！"],
         "mmo.activity121122.huanguang.challenge.challengepanel::ChallengePanel": [52, 49, 4, 8, 1307, "踢馆！挑战幻光！"],
         "mmo.activity121122.myfriends::MFMainPanel": [72, 71],
         "mmo.activity121122.fate.fatedoll::FateDollMainPanel": [40, 30],
         "mmo.activity121122.fate.dollmaze::DollMazeMainPanel": [62, 61]
      };

      private static var done:Dictionary = new Dictionary(true);

      public static function install():void
      {
         var stage:DisplayObjectContainer = LayerManager.stage;
         if (stage == null) return;
         stage.addEventListener(Event.ADDED, onAdded, true);
         stage.addEventListener(Event.ADDED_TO_STAGE, onAdded, true);
      }

      private static function onAdded(e:Event):void
      {
         var c:DisplayObjectContainer = e.target as DisplayObjectContainer;
         if (c == null || done[c]) return;
         if (c is MovieClip && pagedFilm(MovieClip(c))) return;
         var cls:String = getQualifiedClassName(c);
         if (cls == ZODIAC_PARK_TIPS)
         {
            done[c] = true;
            deviceFont(c.getChildByName("txtInfo") as TextField);
            return;
         }
         if (cls == RIBOUD)
         {
            done[c] = true;
            teamAlone(c, "btnfight", {handler: "Sanguo1018"}, "activityres/activity131017/riboud/riboudmain", "mmo.activity131017.riboud.main.RiboudMainPanel");
            return;
         }
         if (cls == BLUE_BINGE)
         {
            done[c] = true;
            for each (var bn:String in BLUE_BINGE_SOON) soonNamed(c, bn, 2);
            var ad:MovieClip = c.getChildByName("mcAd") as MovieClip;
            // Its advertisement buys the bag of its frame (881, 882, 880, 883).
            if (ad != null) ad.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               if (ad.currentFrame != 2 && ad.currentFrame != 4) return;
               e.stopImmediatePropagation();
               NewDialog.showMessage("这个功能还在修复中哦！");
            }, false, 100);
            return;
         }
         if (cls == LONGREN_ENTRANCE)
         {
            done[c] = true;
            // 去获得 七星神龙: the 2012 七星神龙 panel it opened (otherpanel/sevendragonpanel, HolidayExtension 20120727_11)
            // is not rebuilt; 神龙重现's is (sevendragon.ts).
            var sl:DisplayObject = c.getChildByName("btnGainShenLong");
            if (sl != null) sl.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               e.stopImmediatePropagation();
               ModalDialogManager.getInstance().removeModalDialog(c);
               SimpleCustomLoader.loadSingleResource("activityres/activity130801/sevendragon/sevendragonpanel", "mmo.activity130801.sevendragon.DocClass", LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中...", function(p:*):void { p.showPanel(); });
            }, false, 100);
            return;
         }
         if (cls == CREATE_WORLD_WAR)
         {
            done[c] = true;
            teamAlone(c, "btnChallenge", {handler: "140321Original", i: 1}, "activityres/activity140320/createworld/createworld", "mmo.activity140320.createworld.main.CreateWorldMainPanel");
            return;
         }
         if (cls == KING_EPIC)
         {
            done[c] = true;
            for each (var kn:String in KING_EPIC_LATER) hideNamed(c, kn, 4);
            return;
         }
         if (cls == KING_WELFARE)
         {
            done[c] = true;
            for each (var wn:String in KING_WELFARE_SOON) soonNamed(c, wn, 7);
            return;
         }
         if (cls == KING_DOOR)
         {
            done[c] = true;
            kingDoor(c);
            return;
         }
         if (cls == OUT_OF_PRINT_BEGIN)
         {
            done[c] = true;
            // Its 开始收集食物！ carries the 最后一周 badge of December 2016 (its star and words, the last two parts).
            var can:DisplayObjectContainer = c.getChildByName("mccanplay") as DisplayObjectContainer;
            if (can != null && can.numChildren == 22)
            {
               hide(can.getChildAt(20));
               hide(can.getChildAt(21));
            }
            else RLog.log("panel patch: 绝版狂欢's 开始 is not as kept");
            return;
         }
         if (cls == KING_TOWER_MAIN)
         {
            done[c] = true;
            // 王者之塔's panel (its copy of January 2016): its 地狱模式 (a mode of 2014, nothing in its code of 2015 opens it)
            // and its 最后一周 badge (the last child).
            hideNamed(c, "btnEnterHellTower", 1);
            lastBadge(c, 17, "王者之塔's panel");
            return;
         }
         if (cls == KING_TOWER_EXCHANGE)
         {
            done[c] = true;
            // Its 兑换 (the copy of January 2016): the same 最后一周 badge.
            lastBadge(c, 110, "王者之塔's 兑换");
            return;
         }
         if (cls == WAY_OF_WARRIOR_MAP)
         {
            done[c] = true;
            // 勇者之路's map (the copy of January 2015): its 下一章, the second chapter of the 超系 era, taken away
            // (kept away while it is shown: its pages are its frames).
            hideNamed(c, "btnNext", 0);
            var keepAway:Function = function(e:Event):void { hideNamed(c, "btnNext", 0); };
            c.addEventListener(Event.ENTER_FRAME, keepAway);
            c.addEventListener(Event.REMOVED_FROM_STAGE, function(e:Event):void
            {
               if (e.target == c) c.removeEventListener(Event.ENTER_FRAME, keepAway);
            });
            return;
         }
         if (cls == POTENTIAL_BONUS)
         {
            done[c] = true;
            // 潜能试炼场's 通关奖励: each 试炼's 10 场 prize is a 特性 (狂斗志, 圣怒吼, 光之印), which the revival has not.
            for (var pv:int = 0; pv < 3; pv++)
            {
               var view:DisplayObjectContainer = c.getChildByName("mcBonusView" + pv) as DisplayObjectContainer;
               var get2:DisplayObjectContainer = view != null ? view.getChildByName("mcGet2") as DisplayObjectContainer : null;
               if (get2 != null) soonNamed(get2, "btnGet", 0);
            }
            return;
         }
         if (cls == OUT_OF_PRINT_BAR)
         {
            done[c] = true;
            try { outOfPrintBar(c); }
            catch (err2:Error) { RLog.error("panel patch " + cls, err2); }
            return;
         }
         if (cls.indexOf("mmo.activity121122.") != 0) return;
         var p:Array = PANELS[cls] as Array;
         if (p == null) return;
         done[c] = true;
         try { patch(c, p); }
         catch (err:Error) { RLog.error("panel patch " + cls, err); }
         if (cls == LIGHT_CHALLENGE) alone(c);
      }

      /**
       * 生肖乐园's 购买 tip (scene/constellation, the copy of 2016): its text field's embedded font holds only the
       * glyphs of its first words ("添加XXXX为好友的请求已发送…"), so "你没有嘉嘉龙王套装,不能捕捉哦！" showed as
       * "你！": the words are drawn in the device font.
       */
      private static const ZODIAC_PARK_TIPS:String = "mmo.scene.constellation::BuyClothesTipsPanel";

      private static function deviceFont(tf:TextField):void
      {
         if (tf == null || !tf.embedFonts) return;
         var words:String = tf.text;
         tf.embedFonts = false;
         tf.text = words;
      }

      /**
       * 三国群英会—人中吕布，马中赤兔 (activity131017/riboud; sanguo1.ts) alone: its 挑战 asks for the leader of a team of
       * two or more ("队长才能控制整个团队参与吕布的挑战哦！", else 创建队伍); a player of the revival, often the only one, fights
       * 吕布 and 赤兔马 by himself (one after the other: the server's), and the panel comes back after, as the panel's own does.
       */
      private static const RIBOUD:String = "mmo.activity131017.riboud.main::RiboudMainPanel";

      /**
       * The 狂欢 bags of October 2013 (activity131017/bluebingegiftbag): the server opens 战魂猛犸礼包 and 狂欢冲级礼包
       * (giftbags.ts); the others (狂欢萌宠, 狂欢动物, 狂欢珍奇装备 and 狂欢战斗力礼包) say what unrebuilt tiles say.
       */
      private static const BLUE_BINGE:String = "mmo.activity131017.bluebingegiftbag::BlueBingeGiftBagMainPanel";
      private static const BLUE_BINGE_SOON:Array = ["btnBuy882", "btnBuy883", "btnBuy863", "btnBuy864"];

      /**
       * 创世星灵's 创世之战 (createworld.ts) alone: its 挑战 asks for a team's leader too ("你要创建队伍并且招募队员挑战创世之战？").
       */
      /** 龙刃's entrance (activity131219/longrenchallenge; longren.ts). */
      private static const LONGREN_ENTRANCE:String = "mmo.activity131219.longrenchallenge.entrance::EntrancePanel";
      private static const CREATE_WORLD_WAR:String = "mmo.activity140320.createworld.panel::CreateWorldConflictPanel";

      /**
       * A panel's team battle for a player who is not a team's leader of two or more: the button starts it for him (the
       * server's battle for one), and the panel given comes back after, as the panel's own fight end does.
       */
      private static function teamAlone(c:DisplayObjectContainer, name:String, params:Object, file:String, cls:String):void
      {
         var btn:DisplayObject = c.getChildByName(name);
         if (btn == null) return;
         btn.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            var team:ITeamService = ServiceContainer.getService(ITeamService) as ITeamService;
            var mine:TeamInfo = team != null ? team.getMyTeam() : null;
            if (mine != null && mine.teamLength > 1) return;
            e.stopImmediatePropagation();
            ModalDialogManager.getInstance().removeModalDialog(c);
            var back:Function = function(ev:Event):void
            {
               CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END, back);
               CommonEventDispatcher.instance.removeEventListener(PetFightEvent.ENTER_FIGHT_FAIL, back);
               SimpleCustomLoader.loadSingleResource(file, cls, LoadingSpriteType.DIALOG_WITHOUT_CANCLE, "加载中...", function(p:*):void { p.showPanel(); });
            };
            CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_END, back);
            CommonEventDispatcher.instance.addEventListener(PetFightEvent.ENTER_FIGHT_FAIL, back);
            var fight:IPetFight = ServiceContainer.getService(IPetFight) as IPetFight;
            if (fight != null) fight.startFight(99, false, params);
         }, false, 100);
      }

      /**
       * 万王史诗's panel (bariconpanels/kingepicpanel, the copy of December 2014; kingepic.ts): its 专属装备
       * sign-in (btngetcard: 混沌利爪 …, 亚比装备 this client lacks), its way to 混沌巨龙's 究极进化 (btnKKDragon,
       * a panel of November 2014 on the later activity framework) and its 首充礼包 of 2015 (btnMonth) go.
       */
      private static const KING_EPIC:String = "mmo.bariconpanels.kingepic::KingEpicMainPanel";
      private static const KING_EPIC_LATER:Array = ["btngetcard", "btnKKDragon", "btnMonth"];

      /**
       * Its 蓝宝石劲爆福利 (BlueWelfarePl): the ways to rooms this world lacks (经验战场 spacetimechallenge6, 学习力
       * 战场 learncamp, 神宠秘境 and 神宠扭蛋机 peteden), to the 每月专属装备 sign-in and to the 蓝宝石 pages of
       * later years (vip/vipspepage) say what the tiles of unrebuilt activities say.
       */
      private static const KING_WELFARE:String = "mmo.bariconpanels.kingepic::BlueWelfarePl";
      private static const KING_WELFARE_SOON:Array = ["btngo_0", "btngo_1", "btngo_3", "btngo_5", "btngo_6", "btngo_11", "btngo_12", "btngo_13"];

      private static function soonNamed(c:DisplayObjectContainer, name:String, depth:int):void
      {
         for (var i:int = 0; i < c.numChildren; i++)
         {
            var d:DisplayObject = c.getChildAt(i);
            if (d.name == name) d.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
            {
               e.stopImmediatePropagation();
               NewDialog.showMessage("这个功能还在修复中哦！");
            }, false, 100);
            else if (depth > 0 && d is DisplayObjectContainer) soonNamed(DisplayObjectContainer(d), name, depth - 1);
         }
      }

      /**
       * Its 查看所有圣王亚比 (scene/kingepic/transdoor, December 2014): a film of each 圣王's room, with a way
       * there (btnGo_<room>). The rooms of the 圣王 (yinhun … chaosdragon) are lost with their config:
       * those ways go; 万王之殿 and 蓝宝乐园's stay. The films come as their icons are clicked.
       */
      /**
       * 绝版狂欢's bars (activity130704/outofprintpet, the copy of December 2016): the fifth shows and names 圣诞迷猴, the
       * 亚比 of that December; its 带回家 panel still names the one of 2013, 火云牛斗士, whose egg it gives
       * (outofprintpet.ts). Its picture (the bar's 13th part) and name (24th) are 火云牛斗士's: its big picture
       * (peticon …_L) and its name, drawn as the others.
       */
      private static const KING_TOWER_MAIN:String = "mmo.kingtower.service.res.main::MainPanelView";
      private static const POTENTIAL_BONUS:String = "mmo.potentialfield.entrance::PotentialFieldBonusPanel";
      private static const WAY_OF_WARRIOR_MAP:String = "mmo.activity140313.wayofwarrior.main::WayOfWarriorMainPanel";
      private static const KING_TOWER_EXCHANGE:String = "mmo.kingtower.exchange::KingTowerExchangePanel";
      private static const OUT_OF_PRINT_BAR:String = "mmo.activity130704.outofprintpet.ui::UiPanel";
      private static const OUT_OF_PRINT_BEGIN:String = "mmo.activity130704.outofprintpet.panel::OPPBeginPanel";

      private static function outOfPrintBar(c:DisplayObjectContainer):void
      {
         if (c.numChildren != 44)
         {
            RLog.log("panel patch: 绝版狂欢's bars have " + c.numChildren + " parts, not 44");
            return;
         }
         var pic:DisplayObject = c.getChildAt(12);
         var title:DisplayObject = c.getChildAt(23);
         var box:Rectangle = pic.getBounds(c);
         var tb:Rectangle = title.getBounds(c);
         hide(pic);
         hide(title);
         var holder:Sprite = new Sprite();
         holder.mouseEnabled = holder.mouseChildren = false;
         c.addChildAt(holder, c.getChildIndex(pic) + 1);
         var icon:PetIconContainer = RIcon.container(414, PetIconType.LARGE, false);
         holder.addChild(icon);
         icon.addEventListener(PetIconEvent.ON_ICON_LOADED, function(ev:Event):void
         {
            var ib:Rectangle = icon.getBounds(icon);
            if (ib.width < 1 || ib.height < 1) return;
            var k:Number = Math.min(box.width / ib.width, box.height / ib.height);
            icon.scaleX = icon.scaleY = k;
            icon.x = box.x + box.width / 2 - (ib.x + ib.width / 2) * k;
            icon.y = box.bottom - ib.bottom * k;
         });
         icon.startLoad();
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat("黑体", 13, 0xFFF100, true);
         t.autoSize = "left";
         t.selectable = false;
         t.mouseEnabled = false;
         t.text = "火云牛斗士";
         t.filters = [new GlowFilter(0x6B2A00, 1, 3, 3, 8)];
         t.x = tb.x + (tb.width - t.width) / 2;
         t.y = tb.y + (tb.height - t.height) / 2;
         c.addChildAt(t, c.getChildIndex(title) + 1);
      }

      private static const KING_DOOR:String = "mmo.scene.kingepic.transdoor::TransDoorPanel";
      private static const KING_ROOMS_LOST:RegExp = /^btnGo_(yinhun|xiong|yechen|huyue|kuangshi|baize|dragonking|snowbao|fightdragon|jiuwei|chaosdragon)$/;

      private static function kingDoor(c:DisplayObjectContainer):void
      {
         var look:Function = function(e:Event):void
         {
            if (c.stage == null)
            {
               c.removeEventListener(Event.ENTER_FRAME, look);
               return;
            }
            hideMatching(c, KING_ROOMS_LOST, 6);
         };
         c.addEventListener(Event.ENTER_FRAME, look);
      }

      private static function hideNamed(c:DisplayObjectContainer, name:String, depth:int):void
      {
         for (var i:int = 0; i < c.numChildren; i++)
         {
            var d:DisplayObject = c.getChildAt(i);
            if (d.name == name) hide(d);
            else if (depth > 0 && d is DisplayObjectContainer) hideNamed(DisplayObjectContainer(d), name, depth - 1);
         }
      }

      private static function hideMatching(c:DisplayObjectContainer, re:RegExp, depth:int):void
      {
         for (var i:int = 0; i < c.numChildren; i++)
         {
            var d:DisplayObject = c.getChildAt(i);
            if (re.test(d.name)) hide(d);
            else if (depth > 0 && d is DisplayObjectContainer) hideMatching(DisplayObjectContainer(d), re, depth - 1);
         }
      }

      private static const LIGHT_CHALLENGE:String = "mmo.activity121122.huanguang.challenge.challengepanel::ChallengePanel";

      /**
       * 踢馆！挑战幻光 alone: the panel asks for a team of two (TeamMemberLessPanel); a player of the
       * revival, often the only one, fights 幻光 by himself (lightgym.ts): the 挑战 button starts the
       * fight as the panel's does for a team.
       */
      private static function alone(c:DisplayObjectContainer):void
      {
         var btn:DisplayObject = c.getChildByName("btnChalleng");
         if (btn == null) return;
         btn.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void
         {
            var team:ITeamService = ServiceContainer.getService(ITeamService) as ITeamService;
            var mine:TeamInfo = team != null ? team.getMyTeam() : null;
            if (mine != null && mine.teamLength > 1) return;
            e.stopImmediatePropagation();
            var fight:IPetFight = ServiceContainer.getService(IPetFight) as IPetFight;
            if (fight != null) fight.fightWithPetByRaceId(12567, -1, true, false, 1278);
         }, false, 100);
      }

      /**
       * A film of pages (a few frames turned by its 上一页 / 下一页: 音弗欢乐颂's first film …), which its
       * panel starts with gotoAndPlay(1) and whose first frame stops it. Ruffle does not run that frame's
       * script for a film just made (it plays through its pages at once, and its panel closes it at the
       * last): it is stopped on its first page as it comes out.
       */
      private static function pagedFilm(mc:MovieClip):Boolean
      {
         if (mc.totalFrames < 2 || mc.totalFrames > 30) return false;
         if (!/movie|cartoon|comic/i.test(getQualifiedClassName(mc))) return false;
         if (mc.getChildByName("btnNext") == null && mc.getChildByName("btnnext") == null && mc.getChildByName("btnPrev") == null && mc.getChildByName("btnPre") == null) return false;
         done[mc] = true;
         if (mc.currentFrame <= 2) mc.gotoAndStop(1);
         return true;
      }

      private static function patch(c:DisplayObjectContainer, p:Array):void
      {
         if (c.numChildren != int(p[0]))
         {
            RLog.log("panel patch: " + getQualifiedClassName(c) + " has " + c.numChildren + " parts, not " + p[0]);
            return;
         }
         hide(c.getChildAt(int(p[1])));
         if (p.length < 6) return;
         var pic:DisplayObject = c.getChildAt(int(p[2]));
         var title:DisplayObject = c.getChildAt(int(p[3]));
         var box:Rectangle = pic.getBounds(c);
         var tb:Rectangle = title.getBounds(c);
         hide(pic);
         hide(title);
         var holder:Sprite = new Sprite();
         holder.mouseEnabled = holder.mouseChildren = false;
         c.addChildAt(holder, c.getChildIndex(pic) + 1);
         var icon:PetIconContainer = RIcon.container(int(p[4]), PetIconType.LARGE, false);
         holder.addChild(icon);
         icon.addEventListener(PetIconEvent.ON_ICON_LOADED, function(ev:Event):void
         {
            var ib:Rectangle = icon.getBounds(icon);
            if (ib.width < 1 || ib.height < 1) return;
            var k:Number = Math.min(box.width / ib.width, box.height / ib.height);
            icon.scaleX = icon.scaleY = k;
            icon.x = box.x + box.width / 2 - (ib.x + ib.width / 2) * k;
            icon.y = box.bottom - ib.bottom * k;
         });
         icon.startLoad();
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat("黑体", Math.max(14, Math.min(24, Math.round(tb.height * 0.75))), 0xFFD24A, true);
         t.autoSize = "left";
         t.selectable = false;
         t.mouseEnabled = false;
         t.text = String(p[5]);
         t.filters = [new GlowFilter(0x7A1E00, 1, 4, 4, 10), new DropShadowFilter(2, 90, 0x3A0A00, 0.8, 2, 2, 2)];
         t.x = tb.x + (tb.width - t.width) / 2;
         t.y = tb.y + (tb.height - t.height) / 2;
         c.addChildAt(t, c.getChildIndex(title) + 1);
      }

      /** A panel's last child hidden (a later 最后一周 badge, no button), when the panel has as many as kept. */
      private static function lastBadge(c:DisplayObjectContainer, n:int, what:String):void
      {
         var d:DisplayObject = c.numChildren == n ? c.getChildAt(n - 1) : null;
         if (d != null && !(d is InteractiveObject && d.name.indexOf("btn") == 0)) hide(d);
         else RLog.log("panel patch: " + what + " is not as kept");
      }

      private static function hide(d:DisplayObject):void
      {
         if (d == null) return;
         d.visible = false;
      }
   }
}
