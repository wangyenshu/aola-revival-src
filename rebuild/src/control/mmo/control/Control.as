package mmo.control
{
   import mmo.revival.alliance.LaterAlliance;
   import mmo.interfaces.newbie.NewbieEvent;
   import mmo.interfaces.newbie.NewbieEventDispatcher;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.loader.scheduler.ResScheduler;
   import flash.display.DisplayObject;
   import mmo.common.bonus.ShowBonusHelper;
   import mmo.common.ProgressFullSprite;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.common.eventdispatcher.CommonEvent;
   import flash.events.TimerEvent;
   import flash.utils.Timer;
   import flash.net.URLLoader;
   import flash.net.URLLoaderDataFormat;
   import flash.events.IOErrorEvent;
   import flash.utils.ByteArray;
   import mmo.loader.scheduler.VersManager;
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.events.Event;
   import mmo.common.dialog.NewDialog;
   import mmo.common.member.MemberManager;
   import mmo.play.scene.SceneManagerEvent;
   import flash.events.IEventDispatcher;
   import flash.utils.setTimeout;
   import mmo.interfaces.InitServiceEvent;
   import flash.display.DisplayObjectContainer;
   import flash.display.InteractiveObject;
   import mmo.common.utils.tips.TipsManager;
   import flash.utils.getDefinitionByName;
   import flash.utils.getQualifiedClassName;
   import flash.display.Sprite;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import flash.events.EventDispatcher;
   import flash.events.MouseEvent;
   import flash.utils.Dictionary;
   import flash.external.ExternalInterface;
   import mmo.config.ConfigReader;
   import mmo.framework.comm.PetClient2;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.face.IFaceService;
   import mmo.play.action.ActionHelper;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.sceneplayer.PlayerBase;
   import mmo.interfaces.IService;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.LaterServices;
   import mmo.interfaces.team.ITeamService;
   import mmo.interfaces.control.IControlService;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.loader.layer.LayerManager;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.revival;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.revival.RJson;
   import mmo.revival.RLog;

   /**
    * REBUILT. The "Control" service of ServiceConfig (mmo.control.Control in
    * control/control): the control bar at the bottom of the screen.
    *
    * The 2013 bar's artwork was in the lost control.swf, so the bar
    * (ControlBar) is laid out after the official screenshot of the bar of
    * December 2011. Its buttons open the services the 2013 client had:
    * map/map (mmo.map.AolaMapService), the quick phrases of config.xml,
    * FaceService, the avatar's sitting actions, UserCardService,
    * BuddyListService, TeamService, SquadService, NewPetPackage, the home
    * through HouseService.houseLoader.
    */
   public class Control extends EventDispatcher implements IControlService
   {
      private var bar:ControlBar;
      private var fbMode:Boolean;
      private var _fbLeave:InteractiveObject;
      private var _fbMap:InteractiveObject;

      public function Control()
      {
         super();
      }

      public function init():void
      {
         bar = new ControlBar();
         bar.onButton = onButton;
         bar.onSay = function(text:String):void
         {
            ServiceContainer.instance.tryGetService("SceneTalkService", function(svc:IService, o:Object):void
            {
               Object(svc).say(text);
            });
         };
         LayerManager.getBaseControl().addChild(bar);
         SocketClient.instance.addEventListener(SocketClientEvent.onJoinRoom, function(e:SocketClientEvent):void { bar.closePopup(); });
         installDebugHook();
         LaterItems.install();
         LaterEggs.install();
         LaterCards.install();
         // 光翼联盟: LeagueExtension's number and one's 联盟 (the later IAllianceService).
         LaterAlliance.install();
         TheatrePanel.install();
         // The page's 屏幕翻译 (web/translate.js): the screen as it shows.
         ScreenSnapshot.install();
         // Mini games of later files that stop in Ruffle (伊尼跳伞).
         GameFixes.install();
         // 幻灵之域's panels of later files as in 2012 (their 最后一周 badges, the 踢馆's 超系 masters).
         PanelPatches.install();
         // The 图鉴: a grey 亚比's page opens too.
         PetDicPeek.install(LayerManager.stage);
         // A button's hover ends when the mouse leaves its hit area, as in Flash (星诺守护's 攻略 cards).
         ButtonRollOut.install(LayerManager.stage);
         // 好友 and 组队 of a shared server: invitations and the team following its leader.
         Social.start();
         ToolboxPanel.watchMoney();
         watchSpinner();
         // A mod played as a game of its own goes straight into its first room (no room of the game first).
         afterClothes(function():void { if (!startStandalone()) SceneManager.getInstance().loadDefaultScene(); });
      }

      /**
       * REVIVAL. A mod exported as a game of its own (tools/mod-sdk/export.mjs; the page's
       * AOLA_CONFIG.standalone {mod, name}): the mod is loaded from revival/mods/ and started at
       * once, so that its first room is the first room shown; the bar keeps only what the mod's
       * rooms use, and leaving the mod starts it again (ModRun.standalone). False when the page
       * plays no mod so (or it cannot be loaded: the game's first room then).
       */
      private function startStandalone():Boolean
      {
         var cfg:Object = null;
         try { if (ExternalInterface.available) cfg = ExternalInterface.call("aolaRevivalStandalone"); } catch (e:Error) {}
         if (cfg == null || !cfg.mod || !/^[A-Za-z0-9_.-]+\.swf$/.test(String(cfg.mod))) return false;
         ModRun.standalone = true;
         bar.standalone();
         var fail:Function = function(why:String):void
         {
            NewDialog.showMessage(why);
            SceneManager.getInstance().loadDefaultScene();
         };
         var ml:URLLoader = new URLLoader();
         ml.dataFormat = URLLoaderDataFormat.BINARY;
         ml.addEventListener(Event.COMPLETE, function(me:Event):void
         {
            ModRun.instance.load(ml.data as ByteArray, function(err:String, mi:Object):void
            {
               if (err != null) fail("模组没能载入：" + err);
               else ModRun.instance.startMod();
            });
         });
         ml.addEventListener(IOErrorEvent.IO_ERROR, function(me:Event):void { fail("找不到模组 " + cfg.mod); });
         ml.load(VersManager.getVerURLRequest("revival/mods/" + cfg.mod));
         return true;
      }

      /**
       * REVIVAL. The first room waits for ClothesService to know my clothes (its getUserClothes
       * reply, which can come after the room is joined): the avatar service asks it about my
       * clothes as it draws my avatar, failed while it did not know them, and the first room
       * showed me as a bare name until the next room.
       */
      private static function afterClothes(go:Function):void
      {
         var svc:Object = null;
         try { svc = ServiceContainer.getService("ClothesService"); } catch (e:Error) {}
         var known:Boolean = true;
         try { if (svc != null) svc.getMyAvatarInfo(); } catch (e1:Error) { known = false; }
         if (svc == null || known || !(svc is IEventDispatcher))
         {
            go();
            return;
         }
         var done:Boolean = false;
         var once:Function = function(... a):void
         {
            if (done) return;
            done = true;
            IEventDispatcher(svc).removeEventListener(InitServiceEvent.onInited, once);
            go();
         };
         IEventDispatcher(svc).addEventListener(InitServiceEvent.onInited, once);
         setTimeout(once, 5000);
      }

      /**
       * The loading spinner (ProgressFullSprite: a dimmed screen and
       * mmo.common.LoadingMovie) is for short waits on the server; scenes and
       * scripts of later years wait behind it for replies the revival's
       * server may never send, which left the game locked (发明港口). The
       * emulator answers at once, so a spinner that has stood for 5 s waits
       * for nothing: it is taken away (it was 20 s, which players took for a
       * frozen game). The scene is logged; the emulator logs each request it
       * has no answer for ("sfs2013: unhandled xt …").
       */
      private function watchSpinner():void
      {
         var seen:int = 0;
         var t:Timer = new Timer(1000);
         t.addEventListener(TimerEvent.TIMER, function(e:TimerEvent):void
         {
            var stage:DisplayObjectContainer = LayerManager.stage;
            if (stage == null || findClass(stage, "mmo.common::LoadingMovie", 6) == null) { seen = 0; return; }
            if (++seen < 5) return;
            seen = 0;
            var where:String = "";
            try { where = SceneManager.getInstance().loadedSceneInfo.sceneName; } catch (e0:Error) {}
            RLog.log("control: a loading spinner stood for 5 s in " + where + "; closing it");
            try { ProgressFullSprite.close(); } catch (err:Error) {}
         });
         t.start();
      }

      private static function findClass(c:DisplayObjectContainer, cls:String, depth:int):DisplayObject
      {
         for (var i:int = 0; i < c.numChildren; i++)
         {
            var o:DisplayObject = c.getChildAt(i);
            if (!o.visible) continue;
            if (getQualifiedClassName(o) == cls) return o;
            if (depth > 0 && o is DisplayObjectContainer)
            {
               var f:DisplayObject = findClass(DisplayObjectContainer(o), cls, depth - 1);
               if (f != null) return f;
            }
         }
         return null;
      }

      /** A button of the bar pressed from elsewhere (the 家园's own bar: 好友, 图鉴, 放映厅), the bar put away or not. */
      public function press(name:String):void
      {
         onButton(name);
      }

      private function onButton(name:String):void
      {
         switch (name)
         {
            case "map":
               // In 黑星堡垒 (changeToSpaceTimeMode) the map button is its way out.
               if (spaceTimeExit != null) spaceTimeExit();
               // In a 副本 the bar's map button is the 副本's map (its FBButtonManager listens on it).
               else if (fbMode && _fbMap == null) break;
               else openMap();
               break;
            case "phrase":
               showPhrases();
               break;
            case "face":
               showFaces();
               break;
            case "action":
               showActions();
               break;
            case "history":
               ServiceContainer.instance.tryGetService("SceneTalkService", function(svc:IService, o:Object):void
               {
                  bar.togglePopup(new TalkHistoryPanel(Object(svc).getTalkMessageRec()), 360, 520, bar.getChildByName("mctalkbar"));
               });
               break;
            case "card":
               // Said as the 2013 bar said it (NewbieEvent.ON_CLICK_USERCARD: 勇士羽翼's step 214 waits for it).
               try { NewbieEventDispatcher.getInstance().dispatchEvent(new NewbieEvent(NewbieEvent.ON_CLICK_USERCARD)); }
               catch (ne:Error) {}
               // The January 2013 player card, with the wardrobe (usercard_res_clothes).
               ServiceContainer.instance.tryGetService("UserCardService", function(svc:IService, o:Object):void
               {
                  Object(svc).showUserCard(SocketClient.instance.myUserName, 1);
               });
               break;
            case "pet":
               // 背包 of the December 2011 bar: the 亚比背包 (NewBieSystemConfig: 亚比背包 at x 790).
               showPanel("NewPetPackage");
               break;
            case "home":
               goHome();
               break;
            case "friend":
               // The 2013 BuddyListService is lost (the 2025 copy needs later libraries): the revival's.
               FriendPanel.show();
               break;
            case "team":
               // The menu of team/team (创建队伍, 加入队伍 … the 2010 art) over the bar's 组队.
               var teams:Object = ServiceContainer.getService(ITeamService);
               if (teams != null && teams.hasOwnProperty("showMenu")) teams.showMenu(bar.getChildByName("btn_team"));
               break;
            case "squad":
               showPanel("SquadService");
               break;
            case "shoot":
               toggleShoot();
               break;
            case "mall":
               // 商城: RmbShoppingMallService (rebuilt), its first page.
               ServiceContainer.instance.tryGetService("RmbShoppingMallService", function(svc:IService, o:Object):void
               {
                  try { Object(svc).showRmbShoppingPanel(0); } catch (e:Error) { RLog.error("control mall", e); }
               });
               break;
            case "petdic":
               // The later client's 图鉴 on the 2013 libraries: its 收集 (a 2017 event's rewards) goes.
               showPanel("PetDictionary", function():void
               {
                  var c:DisplayObject = findNamed(LayerManager.stage, "btnCollection");
                  if (c != null) c.visible = false;
               });
               break;
            case "theatre":
               // The 家园's 放映厅: 奥拉星's films (the 百田大剧场's list).
               TheatrePanel.open("");
               break;
            case "toolbox":
               ToolboxPanel.toggle();
               break;
            case "saves":
               SaveMenu.toggle();
               break;
            case "sandbox":
               SandboxPanel.toggle();
               break;
            case "fbleave":
               // A 副本's way out: its own FBButtonManager listens on the button
               // (fbLeaveButton); nothing to do here (it said 这个功能还在修复中).
               break;
            case "items":
               ItemsPanel.toggle();
               break;
            default:
               NewDialog.showMessage("这个功能还在修复中哦！");
         }
      }

      /** 发言: the quick phrases of config.xml (message/phrases). */
      private function showPhrases():void
      {
         var list:XMLList;
         try { list = ConfigReader.instance.xmlDocument.message.phrases; } catch (e:Error) { RLog.error("phrases", e); }
         if (list == null || list.length() == 0) return;
         var p:PhrasePanel = new PhrasePanel(list);
         p.onPhrase = function(text:String):void
         {
            bar.closePopup();
            SocketClient.instance.sendPhrase(text);
         };
         bar.togglePopup(p, 150, 512, bar.button("phrase"));
      }

      /** 表情: the faces of baseservice/face. */
      private function showFaces():void
      {
         ServiceContainer.instance.tryGetService("FaceService", function(svc:IService, o:Object):void
         {
            var p:FacePanel = new FacePanel(svc as IFaceService);
            p.onFace = function(id:int):void
            {
               bar.closePopup();
               ServiceContainer.instance.tryGetService("SceneTalkService", function(talk:IService, o2:Object):void
               {
                  Object(talk).smile(id);
                  // As the era 表情 panel told it (命运玩偶's 好运 4 counts them).
                  CommonEventDispatcher.instance.dispatchEvent(new CommonEvent("onEmotePanelClickFace", {id: id}));
               });
            };
            bar.togglePopup(p, 232 - p.width / 2, 512, bar.button("face"));
         });
      }

      /** 动作: sit down, facing one of four ways. */
      private function showActions():void
      {
         var p:ActionPanel = new ActionPanel();
         p.onAction = function(code:String):void
         {
            bar.closePopup();
            var me:PlayerBase = PlayerManager.getInstance().myPlayer;
            if (me == null) return;
            me.stop();
            ActionHelper.Instance.doAction(code, me);
         };
         bar.togglePopup(p, 277 - p.width / 2, 512, bar.button("action"));
      }

      public static function openMap():void
      {
         SimpleCustomLoader.loadSingleResource("map/map", "mmo.map.AolaMapService", LoadingSpriteType.DIALOG, "正在加载地图……",
            function(p:IShowPanel):void { p.showPanel(); });
      }

      public static function goHome():void
      {
         ServiceContainer.instance.tryGetService("HouseService", function(svc:IService, o:Object):void
         {
            var loader:Object = null;
            try { loader = Object(svc).houseLoader; } catch (e:Error) {}
            if (loader == null)
            {
               // The loader is injected into HouseService; ask for it directly when it is not there yet.
               ServiceContainer.instance.tryGetService("HouseLoader", function(l:IService, o2:Object):void
               {
                  try { Object(l).loadHouse(SocketClient.instance.myUserName); }
                  catch (e2:Error) { RLog.error("control home", e2); }
               });
               return;
            }
            loader.loadHouse(SocketClient.instance.myUserName);
         });
      }

      /**
       * 射击: the shoot module's own bar button and card panel
       * (IShootService.getShootButton), laid over the bar's 射击 button so
       * that the panel opens above it; its own small button stays
       * transparent (the bar draws the 2011 one) but takes the mouse, so
       * the panel stays open while the mouse goes up to it.
       */
      private var shootWrap:Sprite;

      private function toggleShoot():void
      {
         ServiceContainer.instance.tryGetService("ShootService", function(svc:IService, o:Object):void
         {
            try
            {
               if (shootWrap == null)
               {
                  shootWrap = Object(svc).getShootButton() as Sprite;
                  var mine:DisplayObject = bar.getChildByName("btn_shoot");
                  var theirs:DisplayObject = shootWrap ? shootWrap.getChildByName("mcShoot") : null;
                  if (shootWrap == null || mine == null || theirs == null || !shootWrap.hasOwnProperty("toggle"))
                  {
                     shootWrap = null;
                     NewDialog.showMessage("射击还在修复中哦！");
                     return;
                  }
                  theirs.alpha = 0;
                  var at:Rectangle = mine.getBounds(bar);
                  var b:Rectangle = theirs.getBounds(shootWrap);
                  shootWrap.x = at.x + at.width / 2 - (b.x + b.width / 2);
                  shootWrap.y = at.y + at.height / 2 - (b.y + b.height / 2);
                  shootWrap.name = "shootWrap";
                  bar.addChild(shootWrap);
               }
               Object(shootWrap).toggle();
            }
            catch (e:Error)
            {
               RLog.error("control shoot", e);
            }
         });
      }

      private static function showPanel(service:String, then:Function = null):void
      {
         ServiceContainer.instance.tryGetService(service, function(svc:IService, o:Object):void
         {
            var p:Object = svc;
            if (p != null && p.hasOwnProperty("showPanel"))
            {
               try
               {
                  p.showPanel();
                  if (then != null) then();
                  return;
               }
               catch (e:Error) { RLog.error("control " + service, e); }
            }
            NewDialog.showMessage("这个功能还在修复中哦！");
         });
      }

      /** A point of the stage where `d` draws and nothing in front of it does (so it takes a click there), near the middle of what shows. */
      private static function clickPoint(d:DisplayObject):String
      {
         var r:Rectangle = d.getBounds(d.stage).intersection(new Rectangle(0, 0, 960, 560));
         if (r.isEmpty()) return null;
         var hits:Array = [];
         var sx:Number = 0, sy:Number = 0;
         // Coarse first, then finer for something small in large bounds.
         for each (var step:Number in [Math.max(4, Math.sqrt(r.width * r.height / 4000)), 3])
         {
            for (var y:Number = r.y + step / 2; y < r.bottom; y += step)
            {
               for (var x:Number = r.x + step / 2; x < r.right; x += step)
               {
                  if (d.hitTestPoint(x, y, true))
                  {
                     hits.push(new Point(x, y));
                     sx += x;
                     sy += y;
                  }
               }
            }
            if (hits.length > 0) break;
         }
         if (hits.length == 0) return null;
         // Where the scene's layers in front (foreground, topground) do not draw over it: a
         // counter in front of an NPC takes the clicks there. (Ruffle's getObjectsUnderPoint
         // leaves things out, so this asks the layers.)
         var info:Object = SceneManager.getInstance().loadedSceneInfo;
         var fronts:Array = [];
         if (info != null && info.scene != null)
         {
            for each (var ln:String in ["foreGround", "topGround"])
            {
               var fl:DisplayObjectContainer = info.scene[ln] as DisplayObjectContainer;
               if (fl != null && !fl.contains(d)) fronts.push(fl);
            }
         }
         var shown:Array = [];
         sx = sy = 0;
         for each (var hp:Point in hits)
         {
            var covered:Boolean = false;
            for each (var f:DisplayObjectContainer in fronts) if (f.hitTestPoint(hp.x, hp.y, true)) { covered = true; break; }
            if (!covered)
            {
               shown.push(hp);
               sx += hp.x;
               sy += hp.y;
            }
         }
         if (shown.length > 0) hits = shown;
         else
         {
            sx = sy = 0;
            for each (hp in hits) { sx += hp.x; sy += hp.y; }
         }
         var mid:Point = new Point(sx / hits.length, sy / hits.length);
         var best:Point = hits[0];
         for each (var h:Point in hits) if (Point.distance(h, mid) < Point.distance(best, mid)) best = h;
         return int(best.x) + "," + int(best.y);
      }

      private static function findNamed(c:DisplayObjectContainer, name:String, hidden:Boolean = false):DisplayObject
      {
         var queue:Array = [c];
         while (queue.length > 0)
         {
            var d:DisplayObjectContainer = queue.shift();
            for (var i:int = 0; i < d.numChildren; i++)
            {
               var o:DisplayObject = d.getChildAt(i);
               // "btnBuy_*": the first whose name starts with btnBuy_ (tests/e2e).
               var hit:Boolean = name.charAt(name.length - 1) == "*" ? o.name.indexOf(name.substr(0, name.length - 1)) == 0 : o.name == name;
               if (hit && (hidden || o.visible)) return o;
               if (o is DisplayObjectContainer && (hidden || o.visible)) queue.push(o);
            }
         }
         return null;
      }

      /** The last count of the "pace" hook (tests/e2e). */
      private static var paceResult:String = "";

      /** The first clip under d with more than one frame (a button's states looked into too), for the "pace" hook. */
      private static function animatedIn(d:DisplayObject):MovieClip
      {
         if (d is MovieClip && MovieClip(d).totalFrames > 1) return MovieClip(d);
         var kids:Array = [];
         if (d is SimpleButton) kids = [SimpleButton(d).upState, SimpleButton(d).overState, SimpleButton(d).downState];
         else if (d is DisplayObjectContainer) for (var i:int = 0; i < DisplayObjectContainer(d).numChildren; i++) kids.push(DisplayObjectContainer(d).getChildAt(i));
         for each (var k:DisplayObject in kids)
         {
            var f:MovieClip = k ? animatedIn(k) : null;
            if (f != null) return f;
         }
         return null;
      }

      /** Test hook for the automated scene walk-through (tests/e2e): not in the 2013 game. */
      private function installDebugHook():void
      {
         if (!ExternalInterface.available) return;
         try
         {
            ExternalInterface.addCallback("revival", function(cmd:String, arg:String = null):String
            {
               var sm:SceneManager = SceneManager.getInstance();
               switch (cmd)
               {
                  case "goto": sm.loadScene(arg); return "ok";
                  // As through a room's way out (isEt), which a quest that keeps the player
                  // to the streets lets by (task1619's run).
                  case "walkto": sm.loadScene(arg, "default", false, true); return "ok";
                  // A 副本 run from its room n ("0,8": 幻影冰宫's 冰风地带), as the choose panel starts one (tests/e2e).
                  case "fbjoin":
                     var fj:Array = String(arg).split(",");
                     var fl:Object = ServiceContainer.getService("FBLoaderService");
                     if (fl == null) return "no FBLoaderService";
                     fl.joinFb(int(fj[0]), ["fbaixi", "fbsuolide", "fbsiwude", "fbyishuzhidu"][int(fj[0])], 0, {sceneNum: int(fj[1])});
                     return "ok";
                  // A 小游戏 by its room (tests/e2e: "gameFlyingUnicorn").
                  case "game": sm.loadGame(arg); return "ok";
                  case "ungame": sm.unloadGame(); return "ok";
                  case "mod":
                     // Load the site's example mod revival/mods/<arg> and start it (tests/e2e).
                     var ml:URLLoader = new URLLoader();
                     ml.dataFormat = URLLoaderDataFormat.BINARY;
                     ml.addEventListener(Event.COMPLETE, function(me:Event):void
                     {
                        ModRun.instance.load(ml.data as ByteArray, function(err:String, mi:Object):void
                        {
                           RLog.log("mod hook: " + (err || "loaded " + mi.id));
                           if (err == null) ModRun.instance.startMod();
                        });
                     });
                     ml.addEventListener(IOErrorEvent.IO_ERROR, function(me:Event):void { RLog.log("mod hook: no revival/mods/" + arg); });
                     ml.load(VersManager.getVerURLRequest("revival/mods/" + arg));
                     return "ok";
                  case "modenter":
                     // A room of the mod shown, entered as its doors would (tests/e2e, the export's tour).
                     return ModRun.instance.debugEnter(arg) ? "ok" : "none";
                  case "modrooms":
                     // The rooms the mod shown has defined (the export's tour).
                     return ModRun.instance.debugRooms().join(",");
                  case "sceneentries":
                     // A mod's room on a scene of the game: that scene's entry points (tests/e2e).
                     var se:Object = sm.loadedSceneInfo ? sm.loadedSceneInfo.scene : null;
                     try { return se != null && "sceneEntries" in se ? String(se.sceneEntries()) + " | from " + ModRun.instance.cameFromScene : "none"; }
                     catch (see:Error) { return "error " + see.message; }
                     return "";
                  case "member":
                     // 蓝宝石 as the client has it (tests/e2e).
                     return MemberManager.instance.isMember() ? "1" : "0";
                  case "moduses":
                     // What the mod shown says it uses (its uses(): the export's tour), JSON.
                     var mu:Object = ModRun.instance.debugUses();
                     return mu ? RJson.encode(mu) : "none";
                  case "modroom":
                     // The mod loaded and the room of it shown.
                     var mr:Object = ModRun.instance.loaded;
                     return (mr ? mr.id : "none") + " " + (ModRun.instance.currentRoom ? ModRun.instance.currentRoom.id : "-");
                  case "joinfb":
                     // Enter a 副本 as its choose panel does (tests/e2e): "fbaixi:level:room".
                     var jf:Array = String(arg).split(":");
                     var jid:int = ["fbaixi", "fbsuolide", "fbsiwude", "fbyishuzhidu"].indexOf(jf[0]);
                     var loader:Object = ServiceContainer.getService("FBLoaderService");
                     if (loader == null || jid < 0) return "none";
                     loader.joinFb(jid, jf[0], int(jf[1]), {sceneNum: int(jf[2]) || 1});
                     return "ok";
                  case "laterservice":
                     // A later service as LaterServices hands it out (tests/e2e): "<interface>:<method>:<int arg>".
                     var ls:Array = String(arg).split(":");
                     LaterServices.tryGetService(getDefinitionByName(ls[0] + "::" + ls[1]), function(svc:*, p:*):void
                     {
                        RLog.log("laterservice " + ls[1] + " -> " + svc);
                        if (svc != null && ls.length > 3) svc[ls[2]](int(ls[3]));
                     });
                     return "ok";
                  case "loadfb":
                     // A 副本 room as its doors load it (tests/e2e): "fbaixi4" in 副本 fbaixi, team key my name.
                     sm.loadFB(arg, String(arg).replace(/\d+$/, ""), "", SocketClient.instance.myUserName);
                     return "ok";
                  case "map": openMap(); return "ok";
                  case "home": goHome(); return "ok";
                  case "scene": return sm.loadedSceneInfo ? sm.loadedSceneInfo.sceneName : "";
                  case "room": return Social.currentRoom();
                  case "visit":
                     // "owner,houseId": a room of someone's home (247 家园, -1 小屋, 20000 动物园).
                     var va:Array = String(arg).split(",");
                     Social.visitHome(va[0], va.length > 1 ? int(va[1]) : 247);
                     return "ok";
                  case "busy": return sm.isLoading ? "1" : "0";
                  case "unloadgame": sm.unloadGame(); return "ok";
                  case "minigame":
                     // A mini game's entrance (GameManager.showGame, GameTable id).
                     ServiceContainer.instance.tryGetService("GameManager", function(g:Object, o:Object = null):void { g.showGame(int(arg)); });
                     return "ok";
                  case "respanel":
                     // A panel of a resource SWF, "path|class", as a modal (a scene's own entrance).
                     var rp:Array = String(arg).split("|");
                     ResScheduler.getResource(String(rp[0]), function(d:*):void { if (d is DisplayObject) ModalDialogManager.getInstance().addModalDialog(DisplayObject(d)); }, String(rp[1]));
                     return "ok";
                  case "playres":
                     // A film of a resource SWF, "path|class", started as the later panels start theirs
                     // (gotoAndStop(1), then gotoAndPlay(1) at once), as a modal (tests/e2e).
                     var pp:Array = String(arg).split("|");
                     ResScheduler.getResource(String(pp[0]), function(d:*):void
                     {
                        var fm:MovieClip = d as MovieClip;
                        if (fm == null) return;
                        fm.name = "playresFilm";
                        fm.gotoAndStop(1);
                        fm.gotoAndPlay(1);
                        ModalDialogManager.getInstance().addModalDialog(fm);
                     }, String(pp[1]));
                     return "ok";
                  case "marktop":
                     // What lies on the top layer now, kept (tests/e2e: cleartop takes away what came after).
                     topMark = new Dictionary(true);
                     var mtl:DisplayObjectContainer = LayerManager.getBaseTop();
                     for (var mti:int = 0; mtl && mti < mtl.numChildren; mti++) topMark[mtl.getChildAt(mti)] = true;
                     return String(mtl ? mtl.numChildren : 0);
                  case "cleartop":
                     // What came on the top layer since marktop taken away (panels, films, the 战斗星域 menu …).
                     var ctl:DisplayObjectContainer = LayerManager.getBaseTop();
                     var gone:int = 0;
                     for (var cti:int = ctl ? ctl.numChildren - 1 : -1; cti >= 0; cti--)
                     {
                        if (topMark && topMark[ctl.getChildAt(cti)]) continue;
                        ctl.removeChildAt(cti);
                        gone++;
                     }
                     return String(gone);
                  case "buttons":
                     // What a player can click in the room shown, by name, where it is drawn (tests/e2e: a room's
                     // activities pressed one by one).
                     var bsc:DisplayObjectContainer = sm.loadedSceneInfo ? sm.loadedSceneInfo.scene as DisplayObjectContainer : null;
                     if (bsc == null) return "none";
                     var bfound:Array = [];
                     clickables(bsc, bfound, 8);
                     return bfound.join(",");
                  case "top":
                     // The names of what lies on the top layer (revivalComic, panels …).
                     var tl:DisplayObjectContainer = LayerManager.getBaseTop();
                     var names:Array = [];
                     for (var ti:int = 0; tl && ti < tl.numChildren; ti++) names.push(tl.getChildAt(ti).name + ":" + getQualifiedClassName(tl.getChildAt(ti)));
                     return names.join(",");
                  case "layers": return describe(LayerManager.stage, int(arg) || 3);
                  case "fps": return String(LayerManager.stage ? LayerManager.stage.frameRate : 0);
                  case "bonus":
                     // A reward list shown as a server's bn is ("type:id:num,…", tests/e2e: "1:739:1,5:2105:1").
                     var bns:Array = [];
                     for each (var bx:String in String(arg).split(","))
                     {
                        var bxp:Array = bx.split(":");
                        bns.push({type: int(bxp[0]), id: int(bxp[1]), num: int(bxp[2])});
                     }
                     try { ShowBonusHelper.showBonus(bns, null); }
                     catch (be:Error) { return "error " + be.message; }
                     return "ok";
                  case "pet": showPanel("NewPetPackage"); return "ok";
                  case "items": ItemsPanel.toggle(); return "ok";
                  case "saves": SaveMenu.toggle(); return "ok";
                  case "panel": showPanel(arg); return "ok";
                  case "book":
                     // Open a shop book of the era book list by its number (tests/e2e).
                     ServiceContainer.instance.tryGetService("SellBookService", function(svc:IService, o:Object):void { Object(svc).showPage(arg.split(":")[0], int(arg.split(":")[1])); });
                     return "ok";
                  case "name":
                     // The name of the first shown object matching "prefix*" (tests/e2e).
                     var nm:DisplayObject = LayerManager.stage ? findNamed(LayerManager.stage, arg) : null;
                     return nm ? nm.name : "none";
                  case "text":
                     // The text of a shown text field of that name (tests/e2e).
                     var tf:Object = LayerManager.stage ? findNamed(LayerManager.stage, arg) : null;
                     return tf != null && tf.hasOwnProperty("text") ? String(tf.text) : "none";
                  case "fight": PetClient2.instance.startPKWithRobot(int(arg)); return "ok";
                  case "xt":
                     // A raw extension command "Extension.cmd k=v k=v" (tests/e2e: the 工具箱's revival_toolbox …); numbers stay numbers.
                     var xp:Array = String(arg).split(" ");
                     var xh:Array = String(xp.shift()).split(".");
                     var xo:Object = {};
                     for each (var kv:String in xp)
                     {
                        var eq:int = kv.indexOf("=");
                        if (eq <= 0) continue;
                        var xv:String = kv.substr(eq + 1);
                        xo[kv.substr(0, eq)] = isNaN(Number(xv)) ? xv : Number(xv);
                     }
                     SocketClient.instance.sendXtMessage(xh[0], xh[1], xo);
                     return "ok";
                  case "event":
                     // A server message as if it came ("cmd k=v k=v": a team's invitation, revival_team_ask leader=…).
                     var evp:Array = String(arg).split(" ");
                     var evc:String = String(evp.shift());
                     var evo:Object = {};
                     for each (var ekv:String in evp)
                     {
                        var eeq:int = ekv.indexOf("=");
                        if (eeq > 0) evo[ekv.substr(0, eeq)] = ekv.substr(eeq + 1);
                     }
                     SocketClient.instance.dispatchEvent(new SocketClientEvent(evc, evo));
                     return "ok";
                  case "give":
                     // Only answered by a server started with dev commands (web/?dev=1).
                     // "id" gives 5 of item id; "type:id" 5 of another kind (12:10001, a 小狗 幼仔).
                     var gv:Array = String(arg).split(":");
                     if (gv.length > 1) SocketClient.instance.sendXtMessage("PocketMonsterExtension", "revival_give", {t: int(gv[0]), mi: int(gv[1]), qt: 5});
                     else SocketClient.instance.sendXtMessage("PocketMonsterExtension", "revival_give", {mi: int(arg), qt: 5});
                     return "ok";
                  case "wild":
                     // The wild 亚比 of the scene as wildpet<i>:<race>@x,y h<height>.
                     var wl:DisplayObjectContainer = sm.loadedSceneInfo && sm.loadedSceneInfo.scene ? sm.loadedSceneInfo.scene.playerLayer : null;
                     var ws:Array = [];
                     for (var wi:int = 0; wl && wi < wl.numChildren; wi++)
                     {
                        var wd:Object = wl.getChildAt(wi);
                        if (wd.name.indexOf("wildpet") == 0) ws.push(wd.name + ":" + (wd.hasOwnProperty("race") ? wd.race : "?") + "@" + int(wd.x) + "," + int(wd.y) + "h" + int(wd.height));
                     }
                     return ws.join(",");
                  case "static":
                     // A static method of a loaded class called ("a.b.Class.method arg …", numbers as numbers; tests/e2e):
                     // its result or what it throws.
                     var sp:Array = String(arg).split(" ");
                     var sq:String = String(sp.shift());
                     var sdot:int = sq.lastIndexOf(".");
                     try
                     {
                        var scls:Object = getDefinitionByName(sq.substr(0, sdot));
                        var sargs:Array = [];
                        for each (var sa:String in sp) sargs.push(isNaN(Number(sa)) ? sa : Number(sa));
                        return "ok " + String(scls[sq.substr(sdot + 1)].apply(null, sargs));
                     }
                     catch (se:Error) { return "error " + se.message + " " + se.getStackTrace(); }
                     return "none";
                  case "clearall":
                     // ModalDialogManager.clearAll, as later panels call it before a fight (tests/e2e): what it throws.
                     try { ModalDialogManager.getInstance().clearAll(); }
                     catch (ce:Error) { return "error " + ce.message + " " + ce.getStackTrace(); }
                     return "ok";
                  case "press":
                     // A click on the first shown object of that name, as the player's would arrive (tests/e2e).
                     var pr:DisplayObject = LayerManager.stage ? findNamed(LayerManager.stage, arg) : null;
                     if (pr == null) return "none";
                     pr.dispatchEvent(new MouseEvent(MouseEvent.CLICK, true));
                     return "ok";
                  case "place":
                     // Where the first object of that name is: its place, its place on the stage, its parent (tests/e2e).
                     // ("where", below, gives the middle of what it draws, as the scenarios click it.)
                     var wh:DisplayObject = LayerManager.stage ? findNamed(LayerManager.stage, arg) : null;
                     if (wh == null) return "none";
                     var gp:Point = wh.localToGlobal(new Point(0, 0));
                     return int(wh.x) + "," + int(wh.y) + " " + int(gp.x) + "," + int(gp.y) + " " + (wh.parent ? wh.parent.name : "") + " " + wh.visible;
                  case "walkmap":
                     // The room's ground in cells of 40 (tests/e2e): "." a player can stand there, "#" not.
                     var wmap:SceneBase = sm.loadedSceneInfo ? sm.loadedSceneInfo.scene as SceneBase : null;
                     if (wmap == null) return "none";
                     var rows:Array = [];
                     for (var wy:int = 20; wy < 560; wy += 40)
                     {
                        var row:String = "";
                        for (var wx:int = 20; wx < 960; wx += 40) row += wmap.isBlocked(wx, wy) ? "#" : ".";
                        rows.push(row);
                     }
                     return rows.join("|");
                  case "clickwild":
                     // Click the n-th wild 亚比 of the scene (pet/wildpetservice names them wildpet0…).
                     var layer:DisplayObjectContainer = sm.loadedSceneInfo && sm.loadedSceneInfo.scene ? sm.loadedSceneInfo.scene.playerLayer : null;
                     var pet:DisplayObject = layer ? layer.getChildByName("wildpet" + int(arg)) : null;
                     if (pet == null) return "none";
                     pet.dispatchEvent(new MouseEvent(MouseEvent.CLICK));
                     return int(pet.x) + "," + int(pet.y);
                  case "say":
                     ServiceContainer.instance.tryGetService("SceneTalkService", function(svc:IService, o:Object):void { Object(svc).say(arg); });
                     return "ok";
                  case "smile":
                     ServiceContainer.instance.tryGetService("SceneTalkService", function(svc:IService, o:Object):void { Object(svc).smile(int(arg)); });
                     return "ok";
                  case "act":
                     ActionHelper.Instance.doAction(arg, PlayerManager.getInstance().myPlayer);
                     return "ok";
                  case "talk":
                     // The open NPC conversation, or with a number: pick that choice (tests/e2e).
                     try
                     {
                        var panel:Object = getDefinitionByName("mmo.tasknpc.NpcTalkPanel");
                        return arg == null || arg == "" ? String(panel.debugText()) : String(panel.debugChoose(int(arg)));
                     }
                     catch (err:Error) { return "error " + err.message; }
                     return "";
                  case "npc":
                     try { return String(getDefinitionByName("mmo.tasknpc.TaskNpcService").instance.debugClick(int(arg))); }
                     catch (err2:Error) { return "error " + err2.message; }
                     return "";
                  case "tasktest":
                     // Only answered by a server started with dev commands (web/?dev=1).
                     SocketClient.instance.sendXtMessage("TaskExtension", "revival_task", {ti: int(arg)});
                     return "ok";
                  case "action":
                     // A task action, as a conversation choice or a mini game sends it (tests/e2e);
                     // "@inited:<action>" at the next scene start, as a mini game left says it.
                     if (String(arg).indexOf("@inited:") == 0)
                     {
                        var later:String = String(arg).substr(8);
                        var onInited:Function = function(se:SceneManagerEvent):void
                        {
                           SceneManager.getInstance().removeEventListener(SceneManagerEvent.SCENE_INITED, onInited);
                           TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_TASK_ACTION, {action: later}));
                        };
                        SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_INITED, onInited);
                        return "later";
                     }
                     TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_TASK_ACTION, {action: arg}));
                     return "ok";
                  case "where":
                  case "origin":
                     // Where a shown display object of that name is, in the scene or else
                     // anywhere on the stage (tests/e2e): "where" the middle of what it
                     // draws, "origin" its registration point (hidden ones too).
                     var root:DisplayObjectContainer = sm.loadedSceneInfo ? sm.loadedSceneInfo.scene : null;
                     var hidden:Boolean = cmd == "origin";
                     // "a/b": b inside a (npc_301/npcArt: the NPC's picture, not its speech bubble).
                     var path:Array = String(arg).split("/");
                     var found:DisplayObject = root ? findNamed(root, path[0], hidden) : null;
                     if (found == null && LayerManager.stage) found = findNamed(LayerManager.stage, path[0], hidden);
                     for (var pi:int = 1; pi < path.length && found != null; pi++)
                        found = found is DisplayObjectContainer ? findNamed(DisplayObjectContainer(found), path[pi], hidden) : null;
                     if (found == null || found.stage == null) return "none";
                     if (hidden)
                     {
                        var o:Point = found.localToGlobal(new Point(0, 0));
                        return int(o.x) + "," + int(o.y);
                     }
                     return String(clickPoint(found) || "none");
                  case "pace":
                     // How many frames the first animated clip under name (a button's states too) moves in 24
                     // frames of the stage: "pace name" starts counting, "pace" gives the last count (tests/e2e).
                     if (!arg) return paceResult;
                     var po:DisplayObject = LayerManager.stage ? findNamed(LayerManager.stage, arg, true) : null;
                     var pm:MovieClip = po ? animatedIn(po) : null;
                     if (pm == null) return "none";
                     paceResult = "counting";
                     var pLeft:int = 24, pMoved:int = 0, pLast:int = pm.currentFrame;
                     var pTick:Function = function(e:Event):void
                     {
                        pMoved += (pm.currentFrame - pLast + pm.totalFrames) % pm.totalFrames;
                        pLast = pm.currentFrame;
                        if (--pLeft > 0) return;
                        LayerManager.stage.removeEventListener(Event.ENTER_FRAME, pTick);
                        paceResult = pMoved + " of " + pm.totalFrames + " frames in 24";
                     };
                     LayerManager.stage.addEventListener(Event.ENTER_FRAME, pTick);
                     return "started";
                  case "bounds":
                     // name: visible, bounds on the stage, parent chain (tests/e2e).
                     var bo:DisplayObject = LayerManager.stage ? findNamed(LayerManager.stage, arg, true) : null;
                     if (bo == null) return "none";
                     var br:Rectangle = bo.stage ? bo.getBounds(bo.stage) : null;
                     var chain:Array = [];
                     for (var bp:DisplayObject = bo; bp != null && bp != bo.stage; bp = bp.parent) chain.push(bp.name + (bp.visible ? "" : "(hidden)"));
                     return (br ? int(br.x) + "," + int(br.y) + " " + int(br.width) + "x" + int(br.height) : "off stage") + " " + chain.join("<");
                  case "under":
                     // What lies under stage point "x,y", topmost first, with parent chains (tests/e2e).
                     var up:Array = String(arg).split(",");
                     var objs:Array = LayerManager.stage ? LayerManager.stage.getObjectsUnderPoint(new Point(Number(up[0]), Number(up[1]))) : [];
                     var outs:Array = [];
                     for (var ui:int = objs.length - 1; ui >= 0 && outs.length < 4; ui--)
                     {
                        var uc:Array = [];
                        for (var ud:DisplayObject = objs[ui]; ud != null && ud != ud.stage; ud = ud.parent)
                           uc.push((ud.name || "?") + ":" + getQualifiedClassName(ud).replace(/.*::/, "") + (ud is InteractiveObject && !InteractiveObject(ud).mouseEnabled ? "(nomouse)" : "") + (ud is DisplayObjectContainer && !DisplayObjectContainer(ud).mouseChildren ? "(nochildren)" : ""));
                        outs.push(uc.join("<"));
                     }
                     return outs.join(" || ");
                  case "player":
                     // Another 奥拉's player here: where, shown or not, its parents, what it holds (tests/e2e).
                     var op:PlayerBase = PlayerManager.getInstance().getPlayer(arg) as PlayerBase;
                     if (op == null) return "none";
                     var opc:Array = [];
                     for (var opp:DisplayObject = op; opp != null && opp != opp.stage; opp = opp.parent) opc.push((opp.name || "?") + (opp.visible ? "" : "(hidden)") + (opp.alpha < 1 ? "(a" + opp.alpha + ")" : ""));
                     var kids:Array = [];
                     for (var oi:int = 0; oi < op.numChildren; oi++) kids.push(getQualifiedClassName(op.getChildAt(oi)).replace(/.*::/, "") + (op.getChildAt(oi).visible ? "" : "(hidden)"));
                     return int(op.x) + "," + int(op.y) + " stage=" + (op.stage != null) + " " + opc.join("<") + " [" + kids.join(",") + "]";
                  case "pos":
                     // My player's scene position, and "moving" while walking (tests/e2e).
                     var mine:PlayerBase = PlayerManager.getInstance().myPlayer as PlayerBase;
                     return mine ? int(mine.x) + "," + int(mine.y) + (mine.isMoving() ? " moving" : "") : "none";
                  case "blocked":
                     // Is scene point "x,y" on the obstruction? (tests/e2e)
                     var bxy:Array = String(arg).split(",");
                     return sm.loadedSceneInfo && sm.loadedSceneInfo.scene && sm.loadedSceneInfo.scene.isBlocked(Number(bxy[0]), Number(bxy[1])) ? "1" : "0";
                  case "obstruction":
                     // The scene's obstruction sampled every 10 px: rows of # and . (tests/e2e).
                     if (!sm.loadedSceneInfo || !sm.loadedSceneInfo.scene) return "none";
                     var sb:Object = sm.loadedSceneInfo.scene;
                     var orows:Array = [];
                     for (var oy:int = 5; oy < int(sb.getSceneHeight()); oy += 10)
                     {
                        var orow:String = "";
                        for (var ox:int = 5; ox < int(sb.getSceneWidth()); ox += 10) orow += sb.isBlocked(ox, oy) ? "#" : ".";
                        orows.push(orow);
                     }
                     return orows.join("\n");
                  case "entrances":
                     // The scene's entrances: target, where they are drawn, and whether my player
                     // can walk to their middle (tests/e2e: a door drawn off the room is no door).
                     var es:Object = sm.loadedSceneInfo ? sm.loadedSceneInfo.scene : null;
                     var elist:Array = null;
                     try { elist = es.revival::entranceList; } catch (ee:Error) { return "none"; }
                     var eme:PlayerBase = PlayerManager.getInstance().myPlayer as PlayerBase;
                     var eouts:Array = [];
                     for each (var en:Object in elist)
                     {
                        var ea:DisplayObject = en.area as DisplayObject;
                        if (ea == null) continue;
                        var eb:Rectangle = ea.parent ? ea.getBounds(es.playerLayer) : null;
                        var line:String = (ea.name || "?") + "->" + (en.action is Function ? "action" : en.scene + "/" + en.key);
                        if (eb == null) { eouts.push(line + " off"); continue; }
                        var ecx:Number = eb.x + eb.width / 2, ecy:Number = eb.y + eb.height / 2;
                        line += " " + int(eb.x) + "," + int(eb.y) + " " + int(eb.width) + "x" + int(eb.height);
                        var ehid:Boolean = false;
                        for (var ep:DisplayObject = ea.parent; ep != null && ep != es; ep = ep.parent) if (!ep.visible) ehid = true;
                        if (ehid) line += " hidden";
                        if (eb.bottom < 0 || eb.y > int(es.getSceneHeight()) || eb.right < 0 || eb.x > int(es.getSceneWidth())) line += " OFFROOM";
                        if (eme != null)
                        {
                           var epath:Array = es.findPath(eme.x, eme.y, ecx, ecy);
                           var eend:Point = epath && epath.length ? epath[epath.length - 1] : (es.isBlocked(ecx, ecy) ? null : new Point(ecx, ecy));
                           var ezone:Rectangle = eb.clone();
                           ezone.inflate(30, 30);
                           var near:Boolean = eend != null && ezone.containsPoint(eend);
                           line += near ? " reach" : " UNREACHABLE" + (eend ? "(" + int(eend.x) + "," + int(eend.y) + ")" : "");
                        }
                        eouts.push(line);
                     }
                     return eouts.join(" | ");
                  case "clearmodal":
                     // Close every panel, film and game window left open (tests/e2e).
                     ModalDialogManager.getInstance().clearAll();
                     return "ok";
                  case "heal":
                     // Every 亚比 back to full HP and PP (PocketMonsterExtension.revival_heal; tests/e2e).
                     SocketClient.instance.sendXtMessage("PocketMonsterExtension", "revival_heal", {});
                     return "ok";
                  case "addpet":
                     // A 亚比 of that race, Lv 15, through addPM (1201), the command tasks give 亚比 with (tests/e2e).
                     SocketClient.instance.sendXtMessage("PocketMonsterExtension", "1201", {raceId: int(arg), level: 15, type: 0});
                     return "ok";
                  case "tasks":
                     var ts:Object = ServiceContainer.getService("TaskService");
                     return ts ? String(ts.getDoingTaskIds()) + " steps " + [135, 140, 150].concat(ts.getDoingTaskIds()).map(function(t:int, ...r):String { return t + ":" + ts.getTaskDoingStep(t); }).join(",") : "none";
                  case "bar":
                     // Press a control bar button by name (phrase face action history card …).
                     onButton(arg);
                     return bar.popupShown ? getQualifiedClassName(bar.popupShown) : "ok";
                  case "follow":
                     // Let my first 亚比 follow me (or, with arg "back", send it back).
                     ServiceContainer.instance.tryGetService("PetFollowService", function(svc:IService, o:Object):void
                     {
                        var data:Object = ServiceContainer.getService("PetDataService");
                        var list:Array = data ? data.getMyPets() : [];
                        if (arg == "back") Object(svc).setBackPackage();
                        else
                        {
                           var pick:Object = list.length > 0 ? list[0] : null;
                           for each (var lp:Object in list) if (int(arg) > 0 && lp.raceId == int(arg)) pick = lp;
                           if (pick != null) Object(svc).setFollow(pick.id, pick.raceId);
                        }
                     });
                     return "ok";
               }
               return "unknown";
            });
         }
         catch (e:Error)
         {
            RLog.error("control debug hook", e);
         }
      }

      private static var topMark:Dictionary;

      /** The named, shown things under c a click does something on (buttons, or with a click listener): name@x,y. */
      private static function clickables(c:DisplayObjectContainer, out:Array, depth:int):void
      {
         for (var i:int = 0; i < c.numChildren; i++)
         {
            var d:DisplayObject = c.getChildAt(i);
            if (d == null || !d.visible) continue;
            var io:InteractiveObject = d as InteractiveObject;
            if (io != null && !/^instance\d+$/.test(d.name) && (d is SimpleButton || (d is Sprite && Sprite(d).buttonMode) || d.hasEventListener(MouseEvent.CLICK)))
            {
               var b:Rectangle = d.getBounds(LayerManager.stage);
               out.push(d.name + "@" + int(b.x + b.width / 2) + ":" + int(b.y + b.height / 2));
            }
            if (depth > 0 && d is DisplayObjectContainer && !(d is SimpleButton)) clickables(DisplayObjectContainer(d), out, depth - 1);
         }
      }

      private static function describe(d:DisplayObject, depth:int, indent:String = ""):String
      {
         if (d == null) return "";
         var s:String = indent + getQualifiedClassName(d) + " '" + d.name + "' vis=" + d.visible + " a=" + d.alpha
            + " " + int(d.x) + "," + int(d.y) + " " + int(d.width) + "x" + int(d.height)
            + (d is MovieClip && MovieClip(d).totalFrames > 1 ? " f=" + MovieClip(d).currentFrame + "/" + MovieClip(d).totalFrames : "") + "\n";
         var c:DisplayObjectContainer = d as DisplayObjectContainer;
         if (c != null && depth > 0)
         {
            try
            {
               for (var i:int = 0; i < c.numChildren; i++) s += describe(c.getChildAt(i), depth - 1, indent + "  ");
            }
            catch (e:Error) {}
         }
         return s;
      }

      public function change2commonMode():Boolean
      {
         fbMode = false;
         spaceTimeExit = null;
         tipMap(null);
         if (bar) bar.setMode("common");
         return true;
      }

      public function change2fbMode(leaveButton:InteractiveObject = null, mapButton:InteractiveObject = null):Boolean
      {
         fbMode = true;
         _fbLeave = leaveButton;
         _fbMap = mapButton;
         if (bar) bar.setMode("fb");
         return true;
      }

      private var spaceTimeExit:Function;

      /**
       * The 2013 API: the bar of 黑星堡垒 and 时空隧道, only the map button
       * left, which then is the way out: callback runs, name ("离开黑星堡垒") is its tip.
       */
      public function changeToSpaceTimeMode(callback:Function = null, name:String = null):Boolean
      {
         spaceTimeExit = callback;
         if (bar) bar.setMode("spacetime");
         tipMap(callback != null ? (name || "离开") : null);
         return true;
      }

      private function tipMap(tip:String):void
      {
         try
         {
            var m:InteractiveObject = bar ? bar.mapButton : null;
            if (m != null) TipsManager.getInstance().addTips(m, tip || "地图");
         }
         catch (e:Error) {}
      }

      public function hide():void
      {
         if (bar) bar.visible = false;
      }

      public function show():void
      {
         if (bar) bar.visible = true;
      }

      public function get commonMapButton():InteractiveObject
      {
         return bar ? bar.mapButton : null;
      }

      public function get fbLeaveButton():InteractiveObject
      {
         return _fbLeave ? _fbLeave : (bar ? bar.leaveButton : null);
      }

      public function get fbMapButton():InteractiveObject
      {
         return _fbMap ? _fbMap : (bar ? bar.mapButton : null);
      }
   }
}
