package mmo.wildpet
{
   import flash.display.DisplayObjectContainer;
   import flash.display.Shape;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import flash.filters.GlowFilter;
   import flash.text.TextField;
   import flash.text.TextFieldAutoSize;
   import flash.text.TextFormat;
   import flash.events.EventDispatcher;
   import flash.events.TimerEvent;
   import flash.geom.Point;
   import flash.utils.Timer;
   import flash.utils.getQualifiedClassName;
   import mmo.loader.layer.LayerManager;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.sceneplayer.PlayerBase;
   import mmo.common.DateUtil;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.framework.comm.PetClient2;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.InitServiceEvent;
   import mmo.interfaces.pet.fight.IWildPet;
   import mmo.interfaces.pet.fight.PetFightEvent;
   import mmo.interfaces.pet.scarepet.ScarePetEvent;
   import mmo.interfaces.pet.scarepet.ScarePetEventDispatcher;
   import mmo.play.scene.FBSceneInfo;
   import mmo.play.scene.SceneInfo;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   import mmo.revival.RLog;

   /**
    * REBUILT pet/wildpetservice (mmo.wildpet.WildPetService, IWildPet): the wild
    * 亚比 that walk about in a scene. The January 2013 module is lost; this
    * follows the later one's flow on the 2013 interface: two seconds after a
    * scene opens, PetClient2.GetLocationPetInfo (54_7) asks the server which
    * 亚比 live in the room ({pms: [{raceId, min, max, common, rate}]}); up to
    * four of them appear at the scene's points (WildPetLocationMap), common
    * ones in every slot and a rare one (common 0) now and then at its rate.
    * Walking into one starts a battle (WildPetAvatar); when the battle ends
    * they come back.
    *
    * Some rooms' rares come out in a way of their own, as the later module's
    * ScarePetManager, ScarePetAppearRules and ScarePetLocationsMap have it
    * (pet/wildpetservice of 2013-14; its 风暴星系 rooms):
    *  - 巨人山顶 (giantcordillera5), its FightEndStrategy: after a battle won,
    *    from 14:00 to 18:00, 托比 (379) comes out at (583, 326) at its rate
    *    ("每天14:00-18:00挑战巨人山顶的小犀系列亚比就有机会遇见我哦！",
    *    sceneres/rarepetpanel/tuobi of 2012), as well as among the others.
    *  - 章鱼海湾 (starsea1), its RareFishStrategy: 绵绵鱼, 星云鱼, 绵绵鱼 at the
    *    first three points, and 蓝小布 (537) at its rate at the last, else a
    *    星云鱼. (The later one tests 14-18h there and then puts a 星云鱼 in any
    *    case; the room's 如何获得蓝小布 and 百田's guide name no hours.)
    *  - 水帘洞 (waterhole): 小鱼儿 (362) is the room's own (its LittleFish and
    *    scarePetAppearMC), told to come out (ScarePetEvent.SCAREPETGENERATOR
    *    {RaceId}) from 19:00 to 19:14, looked at every five seconds (timersMap),
    *    once a visit until the room says it is gone (SCAREPETDISPOSE); it is
    *    never placed as a wild 亚比 (scenesMap). So are 异空间's 水冻宝宝 (水上都市,
    *    woerte2), 沙克 (流沙区域, suolide2) and 木羊羊 (原始林地, siwude3): their
    *    rooms bring them out themselves, told at every quarter of an hour (in
    *    its first seconds) and when a place's roll at the rare's rate picks it.
    *  - 禁闭之门 (fightspace3): 小星猴 (507), RECONSTRUCTED: the room's letters of
    *    2012 are lost (its later copy keeps only 如何获得小星猴, "每天19点-20点，
    *    去斗魂空间的禁闭之门，找齐生肖文字，打破梅卡的封印，我就出现哦！"). From
    *    19:00 to 20:00 ten 生肖 characters lie about the room ("首先要点击地上的
    *    字哦，一共10个", 百田's guide of April 2012), where that panel's picture
    *    has them; clicked all, the seal in the crystal breaks and 小星猴 comes
    *    out below it, as the picture shows him.
    * The server lists a rare with hours only in them (托比, 小磁狗, 小星猴, 小鱼儿).
    */
   public class WildPetService extends EventDispatcher implements IWildPet
   {
      public static const WILD_PET_NUM:int = 4;
      private static const RADIUS:int = 50;

      private var appearTimer:Timer = new Timer(2000, 1);
      private var againTimer:Timer = new Timer(2000, 1);
      private var pets:Array = [];
      private var info:Array;
      private var infoScene:String;
      private var num:int;
      private var shown:Boolean = true;
      /**
       * 自动战斗仪 (item 44, server petitems.ts): "开启后，在场景中会自动与野外怪对战". The server's
       * 54_7 says how many battles are left (auto, not of 2013); while there are, the player goes
       * for the nearest wild 亚比 by itself when standing idle (RECONSTRUCTED: the 2013 code is lost);
       * the battle screen's 停止自动战斗 stops it (its battles kept), 开启自动战斗 starts it again.
       */
      private var autoLeft:int;
      private var autoTimer:Timer = new Timer(4000);

      /** FightEndStrategy: room -> [race, x, y, from hour, to hour]. */
      private static const FIGHT_END:Object = {giantcordillera5: [379, 583, 326, 14, 18]};
      /** A room's own rare (ScarePetAppearRules.scenesMap): never placed as a wild 亚比. */
      private static const SCENE_RARES:Object = {waterhole: 362, woerte2: 256, suolide2: 282, siwude3: 259};
      /** When the room is told to bring it out (timersMap): [hour, from minute, to minute]. */
      private static const SCENE_RARE_TIMES:Object = {waterhole: [19, 0, 15]};
      /** …or at every quarter of an hour, in its first seconds (checkIsTheTimeToAppearScarePet). */
      private static const SCENE_RARE_QUARTERS:Object = {woerte2: true, suolide2: true, siwude3: true};
      private static const RARE_FISH:String = "starsea1";
      private static const XINGHOU:String = "fightspace3";
      /** 小星猴's room: the characters and where they lie, where he comes out, and the crystal. */
      private static const ZODIAC:Array = [["卯", 142, 112], ["未", 267, 62], ["辰", 468, 100], ["寅", 827, 73],
         ["酉", 100, 279], ["子", 501, 271], ["午", 359, 407], ["巳", 601, 446], ["丑", 802, 396], ["戌", 150, 454]];
      private static const XINGHOU_AT:Point = new Point(810, 262);
      private static const CRYSTAL_AT:Point = new Point(670, 135);

      /** The rare that came out of its own (FightEndStrategy, 小星猴). */
      private var rare:WildPetAvatar;
      private var lastWin:Boolean;
      private var fighting:Boolean;
      /** The room's own rare may be told to come out (ScarePetManager's generateScarePetFlag). */
      private var scareFlag:Boolean;
      private var clock:Timer = new Timer(5000);
      private var letters:Sprite;

      public function WildPetService()
      {
         super();
      }

      public function init():void
      {
         appearTimer.addEventListener(TimerEvent.TIMER_COMPLETE, onAppearTime);
         againTimer.addEventListener(TimerEvent.TIMER_COMPLETE, onAgainTime);
         SceneManager.getInstance().addEventListener(SceneManagerEvent.TASK_SCENE_INITED, onEnterScene);
         SceneManager.getInstance().addEventListener(SceneManagerEvent.UNLOAD_SCENE, onUnloadScene);
         CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_START, onFightStart);
         CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_END, onFightEnd);
         autoTimer.addEventListener(TimerEvent.TIMER, onAutoTime);
         clock.addEventListener(TimerEvent.TIMER, onClock);
         ScarePetEventDispatcher.getInstance().addEventListener(ScarePetEvent.SCAREPETDISPOSE, onScareGone);
         SocketClient.instance.addEventListener("revival_auto", onAutoSet);
         dispatchEvent(new InitServiceEvent(InitServiceEvent.onInited, {}));
      }

      private function sceneName():String
      {
         var si:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         return si ? si.sceneName : null;
      }

      private function onEnterScene(e:SceneManagerEvent):void
      {
         appearTimer.reset();
         appearTimer.start();
         var scene:String = sceneName();
         scareFlag = SCENE_RARES[scene] != null;
         lastWin = fighting = false;
         clock.reset();
         if (SCENE_RARE_TIMES[scene] != null || SCENE_RARE_QUARTERS[scene] || scene == XINGHOU) clock.start();
      }

      private function onUnloadScene(e:SceneManagerEvent):void
      {
         appearTimer.stop();
         againTimer.stop();
         autoTimer.stop();
         clock.stop();
         scareFlag = false;
         dispose();
         info = null;
      }

      /**
       * A 副本 room: its service places the room's own 亚比 (fb_3, generatePetsAtCurrentScene); the room's wild
       * ones are not asked for. An activity's temporary room (荒之雪原's 副本) asks as any room.
       */
      private static function inFB():Boolean
      {
         var si:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         return si != null && si.isFB && !(si is FBSceneInfo && FBSceneInfo(si).isTemp);
      }

      private function onAppearTime(e:TimerEvent):void
      {
         if (inFB()) return;
         // Every scene asks: the server knows which have wild 亚比.
         var points:Array = pointsOf(sceneName());
         if (points == null || points.length == 0) return;
         generatePet(Math.min(points.length, WILD_PET_NUM));
      }

      /**
       * Where wild 亚比 walk: the later client's points for the scene, or, for a
       * scene it has none for (the November 2012 map names 亚比 there), five
       * free spots of its obstruction spread over the first screen.
       */
      private function pointsOf(scene:String):Array
      {
         var points:Array = WildPetLocationMap.getLocations(scene);
         if (points != null) return points;
         var si:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         if (si == null || si.scene == null || si.scene.obStruction == null) return null;
         var out:Array = [];
         var tries:int = 0;
         var seed:int = 0;
         for (var k:int = 0; k < scene.length; k++) seed = (seed * 31 + scene.charCodeAt(k)) & 0xFFFF;
         while (out.length < 5 && tries < 400)
         {
            tries++;
            seed = (seed * 9301 + 49297) % 233280;
            var x:int = 120 + seed % 720;
            seed = (seed * 9301 + 49297) % 233280;
            var y:int = 260 + seed % 220;
            if (si.scene.isBlocked(x, y)) continue;
            var near:Boolean = false;
            for each (var p:Point in out) if (Point.distance(p, new Point(x, y)) < 110) near = true;
            if (!near) out.push(new Point(x, y));
         }
         return out.length > 0 ? out : null;
      }

      private function onFightStart(e:PetFightEvent):void
      {
         fighting = true;
         againTimer.stop();
         if (autoTimer.running)
         {
            autoTimer.stop();
            autoLeft--;
         }
         dispose();
      }

      private function onFightEnd(e:PetFightEvent):void
      {
         lastWin = e.isWin;
         fighting = false;
         againTimer.reset();
         againTimer.start();
         if (autoLeft > 0) autoTimer.start();
      }

      /** A panel (ModalDialogManager's container, on the top layer) is open. */
      private static function panelOpen():Boolean
      {
         var top:DisplayObjectContainer = LayerManager.getBaseTop();
         for (var i:int = 0; top != null && i < top.numChildren; i++)
         {
            var c:DisplayObjectContainer = top.getChildAt(i) as DisplayObjectContainer;
            if (c != null && c.numChildren > 0 && getQualifiedClassName(c).indexOf("ModalDialogContainer") >= 0) return true;
         }
         return false;
      }

      /** The battle screen stopped the 自动战斗仪 or started it again (server revival_auto {on, left}). */
      private function onAutoSet(e:SocketClientEvent):void
      {
         autoLeft = e.params != null && e.params.on == true ? int(e.params.left) : 0;
         if (autoLeft <= 0) autoTimer.stop();
      }

      /** 自动战斗仪: idle, with no panel open, the nearest wild 亚比 of the room. */
      private function onAutoTime(e:TimerEvent):void
      {
         if (autoLeft <= 0 || pets.length == 0 || inFB()) return;
         var me:PlayerBase = PlayerManager.getInstance().myPlayer as PlayerBase;
         if (me == null || me.isMoving() || panelOpen()) return;
         var best:WildPetAvatar = null, d:Number = Number.MAX_VALUE;
         for each (var p:WildPetAvatar in pets)
         {
            if (p == null || p.parent == null || !p.visible) continue;
            var dd:Number = (p.x - me.x) * (p.x - me.x) + (p.y - me.y) * (p.y - me.y);
            if (dd < d) { d = dd; best = p; }
         }
         if (best != null) best.engage();
      }

      private function onAgainTime(e:TimerEvent):void
      {
         if (info != null && infoScene == sceneName() && !inFB())
         {
            place();
            if (lastWin) fightEndRare();
            onClock(null);
         }
      }

      // ---------------------------------------------------------------- IWildPet

      public function generatePet(n:int):void
      {
         num = n;
         SocketClient.instance.addEventListener(PetClient2.cmdGetLocationPetInfo, onGetPetInfo);
         PetClient2.instance.GetLocationPetInfo();
      }

      private function onGetPetInfo(e:SocketClientEvent):void
      {
         SocketClient.instance.removeEventListener(PetClient2.cmdGetLocationPetInfo, onGetPetInfo);
         info = (e.params.pms as Array) || [];
         infoScene = sceneName();
         autoLeft = int(e.params.auto);
         place();
         onClock(null);
         if (autoLeft > 0) { autoTimer.reset(); autoTimer.start(); }
         else autoTimer.stop();
      }

      /** Up to `num` 亚比 at random points: common ones, and a rare one at its rate. */
      private function place():void
      {
         dispose();
         var commons:Array = [];
         var rares:Array = [];
         var own:* = SCENE_RARES[sceneName()];
         var ownRate:Number = 0;
         for each (var o:Object in info)
         {
            if (int(o.common) != 0) commons.push(o);
            else if (own == null || int(o.raceId) != int(own)) rares.push(o);
            else ownRate = Number(o.rate);
         }
         if (commons.length == 0) return;
         var points:Array = pointsOf(sceneName());
         if (points == null || points.length == 0) return;
         if (sceneName() == RARE_FISH)
         {
            rareFish(points);
            return;
         }
         var n:int = Math.min(num > 0 ? num : WILD_PET_NUM, points.length);
         var chosen:Array = [];
         for (var i:int = 0; i < n; i++)
         {
            // The room's own rare, rolled at its rate as the others are (the later initPet: selectByRate),
            // is brought out by the room; a common one takes the place.
            if (ownRate > 0 && scareFlag && Math.random() * 100 < ownRate) tellRoom(sceneName());
            var pick:Object = i < commons.length ? commons[i] : commons[int(Math.random() * commons.length)];
            for each (var r:Object in rares)
            {
               if (Math.random() * 100 < Number(r.rate)) { pick = r; rares.splice(rares.indexOf(r), 1); break; }
            }
            chosen.push(pick);
         }
         for (i = 0; i < chosen.length; i++)
         {
            var at:Point = points.splice(int(Math.random() * points.length), 1)[0] as Point;
            var c:Object = chosen[i];
            var lv:String = int(c.min) != int(c.max) ? c.min + "～" + c.max : String(c.min);
            newPet(at, i, int(c.raceId), lv);
         }
         RLog.log("wildpet: " + chosen.length + " 亚比 in " + sceneName());
      }

      private function newPet(at:Point, i:int, raceId:int, level:String, copyId:int = 0):void
      {
         var si:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         if (si == null || si.scene == null) return;
         var pet:WildPetAvatar = new WildPetAvatar("wildpet" + i, raceId, level);
         pet.copyId = copyId;
         pet.x = at.x;
         pet.y = at.y;
         pet.visible = shown;
         si.scene.playerLayer.addChild(pet);
         pet.wander(at, RADIUS);
         pets.push(pet);
      }

      private function entryOf(raceId:int):Object
      {
         for each (var o:Object in info || []) if (int(o.raceId) == raceId) return o;
         return null;
      }

      private static function levelOf(o:Object):String
      {
         return int(o.min) != int(o.max) ? o.min + "～" + o.max : String(o.min);
      }

      /** RareFishStrategy (章鱼海湾): 540, 541, 540 …, and at the last point 537 at its rate, else 541. */
      private function rareFish(points:Array):void
      {
         for (var i:int = 0; i < points.length; i++)
         {
            var race:int = 540 + i % 2;
            if (i == points.length - 1)
            {
               var blue:Object = entryOf(537);
               race = blue != null && Math.random() * 100 < Number(blue.rate) ? 537 : 541;
            }
            var o:Object = entryOf(race);
            if (o != null) newPet(Point(points[i]), i, race, levelOf(o));
         }
         RLog.log("wildpet: 章鱼海湾's fish in " + sceneName());
      }

      /** FightEndStrategy (巨人山顶): after a battle won, in its hours, at its rate (the server lists it only then). */
      private function fightEndRare():void
      {
         var fe:Array = FIGHT_END[sceneName()] as Array;
         if (fe == null) return;
         var o:Object = entryOf(int(fe[0]));
         if (o == null) return;
         var h:int = DateUtil.getServerTime().hours;
         if (h < int(fe[3]) || h >= int(fe[4]) || int(Math.random() * 100) > int(o.rate)) return;
         showRare(new Point(int(fe[1]), int(fe[2])), int(fe[0]), levelOf(o));
      }

      private function showRare(at:Point, raceId:int, level:String):void
      {
         var si:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         if (si == null || si.scene == null) return;
         if (rare != null) rare.dispose();
         rare = new WildPetAvatar("scarepet", raceId, level);
         rare.x = at.x;
         rare.y = at.y;
         rare.visible = shown;
         si.scene.playerLayer.addChild(rare);
         rare.wander(at, RADIUS);
         RLog.log("wildpet: the rare " + raceId + " came out in " + si.sceneName);
      }

      /** Every five seconds in 水帘洞 and 禁闭之门, and as their 亚比 are placed. */
      private function onClock(e:TimerEvent):void
      {
         var scene:String = sceneName();
         if (scene == null || inFB()) return;
         var now:Date = DateUtil.getServerTime();
         var t:Array = SCENE_RARE_TIMES[scene] as Array;
         var due:Boolean = t != null && now.hours == int(t[0]) && now.minutes >= int(t[1]) && now.minutes < int(t[2]);
         // (A quarter's first five seconds, the later rule, looked at every five seconds: six, so that a
         // tick a little late still falls in them; the room is told once until its rare is gone.)
         if (SCENE_RARE_QUARTERS[scene] && now.minutes % 15 == 0 && now.seconds < 6) due = true;
         if (due && scareFlag) tellRoom(scene);
         if (scene == XINGHOU && !fighting)
         {
            if (now.hours != 19)
            {
               clearLetters();
               if (rare != null) { rare.dispose(); rare = null; }
            }
            else if (letters == null && (rare == null || rare.parent == null) && entryOf(507) != null) putLetters();
         }
      }

      /** The room's own rare told to come out (ScarePetEvent.SCAREPETGENERATOR {RaceId}), once until it is gone. */
      private function tellRoom(scene:String):void
      {
         scareFlag = false;
         RLog.log("wildpet: " + scene + "'s own rare told to come out");
         ScarePetEventDispatcher.getInstance().dispatchEvent(new ScarePetEvent(ScarePetEvent.SCAREPETGENERATOR, {RaceId: int(SCENE_RARES[scene])}));
      }

      private function onScareGone(e:ScarePetEvent):void
      {
         if (SCENE_RARES[sceneName()] != null) scareFlag = true;
      }

      /** 禁闭之门's 生肖 characters (RECONSTRUCTED, see the class): each goes as it is clicked. */
      private function putLetters():void
      {
         var si:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         if (si == null || si.scene == null) return;
         letters = new Sprite();
         var left:int = ZODIAC.length;
         for each (var z:Array in ZODIAC)
         {
            var ch:Sprite = new Sprite();
            var tf:TextField = new TextField();
            tf.defaultTextFormat = new TextFormat("黑体", 30, 0xFFE27A, true);
            tf.autoSize = TextFieldAutoSize.LEFT;
            tf.selectable = false;
            tf.mouseEnabled = false;
            tf.text = String(z[0]);
            tf.x = -tf.width / 2;
            tf.y = -tf.height / 2;
            ch.addChild(tf);
            // (A hit area as big as the character, the text itself taking no clicks.)
            ch.graphics.beginFill(0, 0);
            ch.graphics.drawRect(-20, -20, 40, 40);
            ch.graphics.endFill();
            ch.filters = [new GlowFilter(0xFF6A00, 1, 8, 8, 3)];
            ch.x = int(z[1]);
            ch.y = int(z[2]);
            ch.buttonMode = true;
            ch.addEventListener(MouseEvent.MOUSE_DOWN, function(ev:MouseEvent):void { ev.stopImmediatePropagation(); });
            ch.addEventListener(MouseEvent.CLICK, function(ev:MouseEvent):void
            {
               ev.stopImmediatePropagation();
               var c:Sprite = ev.currentTarget as Sprite;
               if (c == null || c.parent == null) return;
               c.parent.removeChild(c);
               if (--left == 0) sealBroken();
            });
            letters.addChild(ch);
         }
         // (On the foreground, as 虚无空间's letters of 原子 are: EmptySpace1.placeLetter.)
         (si.scene.foreGround || si.scene.playerLayer).addChild(letters);
         RLog.log("wildpet: 禁闭之门's characters");
      }

      private function clearLetters():void
      {
         if (letters != null && letters.parent != null) letters.parent.removeChild(letters);
         letters = null;
      }

      /** 梅卡's seal breaks (a flash on the crystal) and 小星猴 comes out. */
      private function sealBroken():void
      {
         clearLetters();
         var si:SceneInfo = SceneManager.getInstance().loadedSceneInfo;
         var o:Object = entryOf(507);
         if (si == null || si.scene == null || o == null) return;
         var burst:Shape = new Shape();
         burst.graphics.beginFill(0xFFFFFF, 0.9);
         burst.graphics.drawCircle(0, 0, 60);
         burst.graphics.endFill();
         burst.filters = [new GlowFilter(0x66CCFF, 1, 40, 40, 3)];
         burst.x = CRYSTAL_AT.x;
         burst.y = CRYSTAL_AT.y;
         (si.scene.foreGround || si.scene.playerLayer).addChild(burst);
         var fade:Function = function(ev:Event):void
         {
            burst.scaleX = burst.scaleY = burst.scaleX + 0.08;
            burst.alpha -= 0.05;
            if (burst.alpha > 0) return;
            burst.removeEventListener(Event.ENTER_FRAME, fade);
            if (burst.parent != null) burst.parent.removeChild(burst);
         };
         burst.addEventListener(Event.ENTER_FRAME, fade);
         showRare(XINGHOU_AT, 507, levelOf(o));
      }

      public function generatePetsAtCurrentScene(list:Array):void
      {
         dispose();
         for each (var o:Object in list || [])
         {
            // A 副本's 亚比 carry the id the server gave them (fb_3): their battle is IPetFight.fightInCopy(id), 54_17 (the later CopyPetAvatar).
            var copyId:int = 0;
            try { copyId = int(o.id); } catch (e:Error) {}
            if (o.point is Point) newPet(Point(o.point), pets.length, int(o.raceId), String(o.lv), copyId);
         }
      }

      public function setPetsInvisible():void
      {
         shown = false;
         for each (var p:WildPetAvatar in pets) p.visible = false;
         if (rare != null) rare.visible = false;
      }

      public function setPetsVisible():void
      {
         shown = true;
         for each (var p:WildPetAvatar in pets) p.visible = true;
         if (rare != null) rare.visible = true;
      }

      public function dispose():void
      {
         for each (var p:WildPetAvatar in pets) p.dispose();
         pets = [];
         if (rare != null) rare.dispose();
         rare = null;
         clearLetters();
         SocketClient.instance.removeEventListener(PetClient2.cmdGetLocationPetInfo, onGetPetInfo);
      }
   }
}
