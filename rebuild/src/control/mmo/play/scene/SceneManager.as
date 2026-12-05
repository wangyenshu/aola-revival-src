package mmo.play.scene
{
   import mmo.common.dialog.NewDialog;
   import flash.utils.setTimeout;
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.media.SoundMixer;
   import flash.events.EventDispatcher;
   import flash.geom.Point;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.config.ConfigReader;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.loader.LoadingSpriteType;
   import mmo.loader.SimpleCustomLoader;
   import mmo.loader.layer.LayerManager;
   import mmo.play.player.PlayerManager;
   import mmo.socketserver.data.Room;
   import mmo.revival.RLog;

   /**
    * REBUILT. Loads a scene SWF named in config.xml's room map, joins its room
    * through the original 2013 SocketClient, places the players and calls the
    * scene's onJoinRoom(). API as used by surviving scenes and modules:
    * getInstance(), loadScene(name), loadDefaultScene(), loadPreviousScene(),
    * getLastRoomName(), getPreviousRoomName(), loadedSceneInfo, and the
    * SceneManagerEvent notifications.
    */
   public class SceneManager extends EventDispatcher
   {
      /** REVIVAL: the server room the next 沙盒 room is shown in (ModRun), or null: one's own. */
      public static var sandboxRoom:String;

      public static const DEFAULT_SCENE:String = "starland";
      /** Tried in order when the first scene of a session cannot be entered. */
      public static const FALLBACK_SCENES:Array = ["starland", "yabiunion", "teambattleoutside"];

      private static var _instance:SceneManager;

      public var loadedSceneInfo:SceneInfo;

      /** LATER helper: the name of the scene the player is in ("" while none is). */
      public function getCurSceneName():String
      {
         return loadedSceneInfo != null ? loadedSceneInfo.sceneName : "";
      }
      private var loadingInfo:SceneInfo;
      private var history:Array = [];
      private var busy:Boolean;
      private var fileArrived:Boolean;
      private var loadingHooks:Object = {};

      public static function getInstance():SceneManager
      {
         if (_instance == null)
         {
            _instance = new SceneManager();
         }
         return _instance;
      }

      private var _suspended:Boolean;

      /** True while the game is paused for a full-screen panel or mini game; the avatar renderer checks it. */
      public function get isSuspend():Boolean
      {
         return _suspended;
      }

      public function set isSuspend(v:Boolean):void
      {
         if (v == _suspended) return;
         _suspended = v;
         dispatchEvent(new SceneManagerEvent(SceneManagerEvent.SUSPEND_STATE_CHANGED, {isSuspend: v}));
      }

      public function get isLoading():Boolean
      {
         return busy;
      }

      /** The mini game being played: {sceneName, swf, ext, doc, view}; null outside games. */
      public var loadedGameInfo:Object;
      private var gameLayer:Sprite;

      /**
       * REBUILT. A mini game: a room of config.xml with game="1" (GameTable
       * names them; IGameManager.loadGame) whose SWF has a DocGameBase
       * document class. Its game view (DocGameBase.game, or the document
       * itself when that is null, as in game/ropedancer) covers the screen on
       * the apps layer, under the dialogs it opens; unloadGame() takes it away
       * and the player is back in the scene (entered again, SCENE_INITED, as
       * after leaving a 2013 game room; games wait for that).
       */
      public function loadGame(name:String, show:Boolean = true, ext:* = null):void
      {
         if (busy || loadedGameInfo != null) return;
         var cfg:ConfigReader = ConfigReader.instance;
         var swf:String = cfg.getSceneSwf(name);
         if (swf == null || swf == "")
         {
            RLog.log("scene: no game named " + name);
            NewDialog.showMessage("这个小游戏还没有修复好哦！");
            return;
         }
         var e:SceneManagerEvent = new SceneManagerEvent(SceneManagerEvent.ON_LOADING_SCENE, new SceneContent({sceneName: name, game: true, sceneInfo: {sceneName: name}}));
         dispatchEvent(e);
         if (e.params.cancel) return;
         busy = true;
         var info:Object = {sceneName: name, swf: swf, ext: ext};
         var arrived:Boolean = false;
         var desc:String = cfg.getSceneDescription(name);
         RLog.log("scene: loadGame " + name + " (" + swf + ")");
         SimpleCustomLoader.loadSingleResource(swf, null, LoadingSpriteType.FULL_SCREEN, "正在打开" + (desc || "小游戏") + "……", function(content:Object):void
         {
            arrived = true;
            busy = false;
            // The panels left open go as the game comes (as they would go with the room on the way back, unloadCurrent):
            // the 训练师公会's 入职 panel stays open under its 我愿意 (Trainer_NoJoinPanel) and would cover its 入职仪式 (game/trainerjumpfirering).
            // Before the game's view is made, so that what the game opens itself stays.
            try { ModalDialogManager.getInstance().clearAll(); } catch (e0:Error) { RLog.error("scene: closing panels", e0); }
            try
            {
               var doc:DocGameBase = content as DocGameBase;
               if (doc == null && content != null && content.hasOwnProperty("content")) doc = content["content"] as DocGameBase;
               var view:DisplayObject = doc != null ? doc.game : null;
               if (view == null) view = (doc != null ? doc : content) as DisplayObject;
               if (view == null) throw new Error("not a game document");
               info.doc = doc;
               info.view = view;
               loadedGameInfo = info;
               gameLayer = new Sprite();
               gameLayer.name = "gameLayer";
               gameLayer.graphics.beginFill(0x000000);
               gameLayer.graphics.drawRect(0, 0, 960, 560);
               gameLayer.graphics.endFill();
               gameLayer.addChild(view);
               LayerManager.getBaseApp().addChild(gameLayer);
               isSuspend = true;
               dispatchEvent(new SceneManagerEvent(SceneManagerEvent.GAME_INITED, {gameInfo: info, sceneName: name}));
            }
            catch (err:Error)
            {
               RLog.error("scene: game " + name, err);
               loadedGameInfo = null;
               if (gameLayer && gameLayer.parent) gameLayer.parent.removeChild(gameLayer);
               gameLayer = null;
               NewDialog.showFailMessage("这个小游戏打不开了。");
            }
         }, this, function():void
         {
            setTimeout(function():void
            {
               if (!arrived && busy)
               {
                  busy = false;
                  NewDialog.showFailMessage("这个小游戏的文件找不到了。");
               }
            }, 0);
         });
      }

      public function unloadGame():void
      {
         var info:Object = loadedGameInfo;
         loadedGameInfo = null;
         if (gameLayer != null && gameLayer.parent != null) gameLayer.parent.removeChild(gameLayer);
         gameLayer = null;
         if (info != null)
         {
            try { if (info.view is MovieClip) MovieClip(info.view).stop(); } catch (e1:Error) {}
            SoundMixer.stopAll();
            isSuspend = false;
         }
         dispatchEvent(new SceneManagerEvent(SceneManagerEvent.UNLOAD_GAME, {gameInfo: info}));
         var asked:String = returnRoom;
         returnRoom = null;
         if (info != null && loadedSceneInfo != null)
         {
            // A home cannot be entered again by name: from a home (the 动物园's
            // games) one comes back to the scene pushPreviousRoomName named, or outdoors.
            var back:String = asked || (loadedSceneInfo.inHouse ? lastOutdoorScene : loadedSceneInfo.sceneName);
            setTimeout(function():void { loadScene(back, "default", true); }, 0);
         }
      }

      private var returnRoom:String;

      /** The 2013 API: where leaving the next game goes (the 动物园's games: "ecologicalpark"). */
      public function pushPreviousRoomName(name:String):void
      {
         returnRoom = name;
      }

      /** Instance (副本) scenes: entered like any scene, keyed by their scene name. */
      private var _nextFB:Object;

      /** Instance (副本) scenes: loadFB(sceneName, fbName[, description]); loadedSceneInfo is then an FBSceneInfo. */
      public function loadFB(sceneName:String, fbName:String, desc:String = "", teamKey:String = "", locationKey:* = "default", face:* = "ld", ext:* = null):void
      {
         _nextFB = {fbName: fbName, teamKey: teamKey, desc: desc};
         // A 副本 asked for again from its own room is entered anew (魔方迷宫's next 宫 is the room mazecube again).
         var again:Boolean = loadedSceneInfo != null && loadedSceneInfo.sceneName == sceneName;
         loadScene(sceneName, String(locationKey), again, false, face, ext);
      }

      /**
       * A temporary room (时空隧道's floors, 盼达科技屋's 实验室): an FB room named `name` (FBSceneInfo.fbName),
       * as the later engine; ext is the next room's loadedSceneInfo.extInfo (the 实验室's floor).
       */
      public function loadTempScene(sceneName:String, name:String, desc:String = "", b:String = "", locationKey:* = "default", face:String = "ld", ext:* = null):void
      {
         _nextFB = {fbName: name, teamKey: b, desc: desc, temp: true};
         // A temporary room asked for again while in it is loaded anew (the 道馆's floors: each floor the same room).
         loadScene(sceneName, String(locationKey), loadedSceneInfo != null && loadedSceneInfo.sceneName == sceneName, false, face, ext);
      }

      public function getLastRoomName():String
      {
         return loadedSceneInfo ? loadedSceneInfo.sceneName : null;
      }

      public function getPreviousRoomName():String
      {
         return history.length > 1 ? history[history.length - 2] : null;
      }

      /** The last scene outside the homes (where leaving a home goes back to). */
      public function get lastOutdoorScene():String
      {
         return history.length > 0 ? history[history.length - 1] : DEFAULT_SCENE;
      }

      public function loadDefaultScene():void
      {
         loadScene(DEFAULT_SCENE);
      }

      /**
       * The 2013 signature: loadPreviousScene(locationKey, reload) (黑星堡垒's
       * VipArenaService leaves with ("default", true)). From a 副本 or a home
       * the previous room is the last outdoor one, where it was entered.
       */
      public function loadPreviousScene(locationKey:String = null, reload:Boolean = false):void
      {
         var inside:Boolean = loadedSceneInfo != null && (loadedSceneInfo.isFB || loadedSceneInfo.inHouse);
         var prev:String = inside ? lastOutdoorScene : getPreviousRoomName();
         var key:String = locationKey || (getLastRoomName() ? "from" + getLastRoomName() : "default");
         loadScene(prev ? prev : DEFAULT_SCENE, key, reload || inside);
      }

      /**
       * Newbie copies of scenes that only survive as later re-drawings
       * (maintown1copy, maintown2copy, yabistudycopy: 2014-ish art); the era
       * scene they copy stands in for each (REBUILT choice).
       */
      public static const STAND_INS:Object = {maintown1copy: "maintown1", maintown2copy: "maintown2", yabistudycopy: "yabistudy"};

      /**
       * Doors of later copies that lead out of their area of 2013, by room: where they lead then instead.
       * 神宠殿堂 (spacetimechallenge5, the copy of 2025) opens onto 奥拉广场 and 奥拉之树; in November 2013 it
       * was 王者之域's (whose btngodpet leads in): its ways out go back there (RECONSTRUCTED).
       */
      public static const WAY_OUTS:Object = {spacetimechallenge5: {starland: "spacetimechallenge4", aolatree: "spacetimechallenge4"}};

      /**
       * Go to a scene. The 2013 signature (the era scenes and task scripts
       * call it with all six): reload even when already in that room, isEt,
       * the direction to face on arrival, and extra data the next scene reads
       * as loadedSceneInfo.extInfo (e.g. taskIdFromTP from the task panel).
       * Asked for the room the player is in, without reload, it only
       * announces ENTER_SCENE_SHOWTIPS, as the later client does.
       */
      public function loadScene(sceneName:String, locationKey:String = "default", reload:Boolean = false, isEt:Boolean = false,
            faceDirection:* = "ld", extInfo:Object = null):void
      {
         if (busy) return;
         if (STAND_INS[sceneName] != null) sceneName = STAND_INS[sceneName];
         // A door (isEt) of a later copy leading out of its area of 2013.
         var outs:Object = isEt && loadedSceneInfo != null ? WAY_OUTS[loadedSceneInfo.sceneName] : null;
         if (outs != null && outs[sceneName] != null)
         {
            sceneName = outs[sceneName];
            locationKey = "default";
         }
         if (sceneName == BattleZoneHub.SCENE || sceneName == "spacetimechallenge8") // (the later 时空隧道 scene's way out names a later room)
         {
            // The lost 战斗星域 hub: its rooms to choose from instead.
            BattleZoneHub.show();
            return;
         }
         if (sceneName == BattleZoneHub.GYM_SCENE)
         {
            // The 道馆's later 训练师广场 (their copies' way out): the 道馆 of 幻灵之域 to choose from.
            BattleZoneHub.showGyms();
            return;
         }
         if (!reload && loadedSceneInfo != null && loadedSceneInfo.sceneName == sceneName && extInfo == null)
         {
            dispatchEvent(new SceneManagerEvent(SceneManagerEvent.ENTER_SCENE_SHOWTIPS, {sceneInfo: loadedSceneInfo}));
            return;
         }
         var cfg:ConfigReader = ConfigReader.instance;
         var swf:String = cfg.getSceneSwf(sceneName);
         if (swf == null || swf == "")
         {
            trace("[scene] no scene named " + sceneName + " in config.xml");
            dispatchEvent(new SceneManagerEvent(SceneManagerEvent.ON_JOIN_ROOM_ERROR, {sceneName: sceneName}));
            return;
         }
         var room:String = cfg.getSceneRoom(sceneName) || sceneName;
         // REVIVAL: the 沙盒 room shows each player's own 关卡: a server room of one's own; a team's
         // mod room is the team's (ModRun.teamRoom: the same mod, version and room for all of it).
         if (sceneName == "sandboxroom") room = sandboxRoom != null ? sandboxRoom : room + "_" + SocketClient.instance.myUserName;
         var info:SceneInfo;
         if (_nextFB != null)
         {
            // REVIVAL: a 副本's (时空隧道's) room is "<room>@<key>": the team's (its TeamInfo.key, the teamKey
            // the 2013 modules pass), or one's own alone.
            room += "@" + (_nextFB.teamKey ? String(_nextFB.teamKey) : SocketClient.instance.myUserName);
            var fb:FBSceneInfo = new FBSceneInfo(sceneName, room, swf);
            fb.fbName = _nextFB.fbName;
            fb.teamKey = _nextFB.teamKey;
            fb.isTemp = !!_nextFB.temp;
            info = fb;
            _nextFB = null;
         }
         else
         {
            info = new SceneInfo(sceneName, room, swf);
         }
         info.locationKey = locationKey;
         if (faceDirection is String && faceDirection != "") info.faceDirection = faceDirection;
         info.extInfo = extInfo;
         var desc:String = cfg.getSceneDescription(sceneName);
         loadSceneWith(info, {desc: desc ? "正在前往" + desc + "……" : "请稍等……", isEt: isEt});
      }

      /**
       * Load a scene described by info (its SWF, room and location), e.g. a
       * home from house/houseloader. hooks (all optional): desc, the loading
       * text; prepare(info, go), called once the scene is built and before
       * its room is joined (go() continues); entered(info), called after the
       * scene is shown and before SCENE_INITED.
       */
      public function loadSceneWith(info:SceneInfo, hooks:Object = null):void
      {
         if (busy) return;
         // Asked first whether the move may happen (a team member goes only where his leader
         // does: Social): nothing is taken down for a move refused.
         // isEt: the move is through the room's way out (a quest that keeps the player to the
         // streets, task1619's run, lets only those by).
         var ask:SceneManagerEvent = new SceneManagerEvent(SceneManagerEvent.ON_LOADING_SCENE, new SceneContent({sceneName: info.sceneName, SceneInfo: info, sceneInfo: info, isEt: !!(hooks && hooks.isEt)}));
         busy = true;
         try { dispatchEvent(ask); } finally { busy = false; }
         if (ask.params.cancel) return;
         if (loadedGameInfo != null)
         {
            // Going elsewhere from inside a mini game (a task, a test): the game goes away.
            var g:Object = loadedGameInfo;
            loadedGameInfo = null;
            if (gameLayer != null && gameLayer.parent != null) gameLayer.parent.removeChild(gameLayer);
            gameLayer = null;
            SoundMixer.stopAll();
            isSuspend = false;
            dispatchEvent(new SceneManagerEvent(SceneManagerEvent.UNLOAD_GAME, {gameInfo: g}));
         }
         busy = true;
         loadingInfo = info;
         loadingHooks = hooks || {};
         // My avatar as it stands, for my player in the next room until its own is drawn.
         try { PlayerManager.getInstance().keepLook(); } catch (ek:Error) {}
         var token:SceneInfo = loadingInfo;
         var swf:String = info.swf;
         fileArrived = false;
         SimpleCustomLoader.loadSingleResource(swf, null, LoadingSpriteType.FULL_SCREEN, loadingHooks.desc || "请稍等……", onSceneLoaded, this,
            function():void
            {
               // Called on success, error and cancel alike; the callback follows only on success.
               setTimeout(function():void
               {
                  if (busy && loadingInfo == token && !fileArrived) fail("scene file " + swf, new Error("not loaded"));
               }, 0);
            });
      }

      private function onSceneLoaded(content:Object):void
      {
         fileArrived = true;
         var doc:DocSceneBase = content as DocSceneBase;
         if (doc == null && content != null && content.hasOwnProperty("content"))
         {
            doc = content["content"] as DocSceneBase;
         }
         if (doc == null)
         {
            busy = false;
            trace("[scene] " + loadingInfo.swf + " is not a scene document");
            dispatchEvent(new SceneManagerEvent(SceneManagerEvent.ON_JOIN_ROOM_ERROR, {sceneName: loadingInfo.sceneName}));
            return;
         }
         try
         {
            loadingInfo.doc = doc;
            loadingInfo.scene = doc.scene;
         }
         catch (err:Error)
         {
            fail("scene " + loadingInfo.sceneName + " (" + loadingInfo.swf + ") failed to build", err);
            return;
         }
         if (loadingHooks.prepare is Function)
         {
            var token:SceneInfo = loadingInfo;
            try
            {
               loadingHooks.prepare(loadingInfo, function():void
               {
                  if (loadingInfo == token) joinLoadedScene();
               });
            }
            catch (err:Error)
            {
               fail("scene " + loadingInfo.sceneName + " (" + loadingInfo.swf + ") could not be prepared", err);
            }
            return;
         }
         joinLoadedScene();
      }

      private function joinLoadedScene():void
      {
         RLog.log("scene: built " + loadingInfo.sceneName + ", joining room " + loadingInfo.roomName);
         unloadCurrent();
         var sc:SocketClient = SocketClient.instance;
         sc.addEventListener(SocketClientEvent.onJoinRoom, onJoinRoom);
         sc.addEventListener(SocketClientEvent.onJoinRoomError, onJoinRoomError);
         sc.joinRoom(loadingInfo.roomName);
      }

      private function unloadCurrent():void
      {
         if (loadedSceneInfo == null) return;
         var old:SceneInfo = loadedSceneInfo;
         // The panels and films left open go with the room left (the later
         // engine's ClearSceneCommand): 怀特雪原's butterfly flies the player
         // to 虚幻之春 in a film (GoScene, a modal dialog) whose last frame
         // only loads the scene, and would otherwise stay over it, the
         // screen darkened and nothing clickable.
         try { ModalDialogManager.getInstance().clearAll(); } catch (e0:Error) { RLog.error("scene: closing panels", e0); }
         // A scene's own code failing as it is left (later homes hide a
         // service the 2013 client does not have) must not keep the player in it.
         // While UNLOAD_SCENE is told, loadedSceneInfo is still the room being
         // left (黑星堡垒's VipArenaService asks it whether it was a 副本).
         safeDispatch(new SceneManagerEvent(SceneManagerEvent.UNLOAD_SCENE, {sceneName: old.sceneName}));
         loadedSceneInfo = null;
         try { PlayerManager.getInstance().clear(); } catch (e1:Error) { RLog.error("scene: players " + old.sceneName, e1); }
         if (old.scene)
         {
            try { old.scene.leave(); } catch (e2:Error) { RLog.error("scene: leaving " + old.sceneName, e2); }
            // REVIVAL: the room left stays on screen (without its players, taking no clicks) until
            // the new one is put in its place (onJoinRoom); taken away at once, the stage stood
            // white while the server room was joined (回家 flashed white).
            old.scene.mouseEnabled = old.scene.mouseChildren = false;
            leftScene = old.scene;
         }
         safeDispatch(new SceneManagerEvent(SceneManagerEvent.DISPOSED_SCENE, {sceneName: old.sceneName}));
      }

      private function onJoinRoom(e:SocketClientEvent):void
      {
         stopListening();
         var info:SceneInfo = loadingInfo;
         loadingInfo = null;
         var scene:SceneBase = info.scene;
         var layer:Sprite = LayerManager.getBaseScene();
         layer.addChild(scene);
         dropLeftScene();
         while (layer.numChildren > 1) layer.removeChildAt(0);
         var size:Object = ConfigReader.instance.getBigScene(info.sceneName);
         // Arrival points a later copy of the room lost (ScenePatches.ARRIVALS).
         var loc:Point = ScenePatches.arrival(info.sceneName, info.locationKey) || scene.locationFor(info.locationKey);
         var room:Room = SocketClient.instance.activeRoom;
         loadedSceneInfo = info;
         // Homes and instance (副本) rooms are not where "back" leads: leaving
         // a 副本 (loadPreviousScene) returns to the room it was entered from.
         if (!info.inHouse && !info.isFB)
         {
            history.push(info.sceneName);
            if (history.length > 10) history.shift();
         }
         try
         {
            PlayerManager.getInstance().populate(room, scene.playerLayer, loc.x, loc.y, scene.getPlayerGenerator());
            scene.enter(int(size.width), int(size.height));
         }
         catch (err:Error)
         {
            RLog.error("scene.enter " + info.sceneName, err);
         }
         var hooks:Object = loadingHooks;
         loadingHooks = {};
         if (hooks.entered is Function)
         {
            try { hooks.entered(info); } catch (err2:Error) { RLog.error("scene hook " + info.sceneName, err2); }
         }
         busy = false;
         RLog.log("scene: entered " + info.sceneName + " at " + loc.x + "," + loc.y);
         // SceneInfo too: the 2012 quest scripts read params.SceneInfo.sceneName (task437 … task507's arrows).
         safeDispatch(new SceneManagerEvent(SceneManagerEvent.SCENE_INITED, {sceneName: info.sceneName, SceneInfo: info}));
         safeDispatch(new SceneManagerEvent(SceneManagerEvent.SCENE_OPENED, {sceneName: info.sceneName, SceneInfo: info}));
         safeDispatch(new SceneManagerEvent(SceneManagerEvent.TASK_SCENE_INITED, {sceneName: info.sceneName, SceneInfo: info}));
         if (info.scene is SceneBase) SceneBase(info.scene).runCommands(SceneCommandStep.TaskSceneInited);
         // The scene is drawn: SCENE_RENDER, which the 2012 scripts wait for (task977, task356).
         safeDispatch(new SceneManagerEvent(SceneManagerEvent.SCENE_RENDER, {sceneName: info.sceneName, SceneInfo: info}));
         ScenePatches.apply(info);
      }

      /** Listeners added for the scene's start while catching (catchSceneInited). */
      private var caught:Array;

      /**
       * REVIVAL: a task script (TaskExtManager) starts once the scene is shown,
       * after SCENE_INITED, yet many scripts (海枯之星, 六芒前殿 …) listen for
       * SCENE_INITED in their init() to put their NPCs into the scene; the
       * later engine started them during the scene's build. While a script
       * starts, the listeners it adds for SCENE_INITED, SCENE_OPENED,
       * TASK_SCENE_INITED and SCENE_RENDER (奥拉大决战's 要塞核心 film, task977) are
       * noted; releaseSceneInited calls just those, as if the scene had begun
       * after them (no other listener hears it again).
       */
      public function catchSceneInited():void
      {
         caught = [];
      }

      public function releaseSceneInited():void
      {
         var list:Array = caught;
         caught = null;
         if (list == null || list.length == 0 || loadedSceneInfo == null || busy) return;
         for each (var c:Array in list)
         {
            try { c[1](new SceneManagerEvent(c[0], {sceneName: loadedSceneInfo.sceneName})); }
            catch (err:Error) { RLog.error("scene start for a late listener", err); }
         }
      }

      override public function addEventListener(type:String, listener:Function, useCapture:Boolean = false, priority:int = 0, useWeakReference:Boolean = false):void
      {
         super.addEventListener(type, listener, useCapture, priority, useWeakReference);
         if (caught != null && (type == SceneManagerEvent.SCENE_INITED || type == SceneManagerEvent.SCENE_OPENED || type == SceneManagerEvent.TASK_SCENE_INITED
               || type == SceneManagerEvent.SCENE_RENDER))
            caught.push([type, listener]);
      }

      /** An error in one listener (a scene's or a module's) is logged, not passed up into the scene change. */
      private function safeDispatch(e:SceneManagerEvent):void
      {
         try { dispatchEvent(e); } catch (err:Error) { RLog.error("scene: " + e.type + " listener", err); }
      }

      /** The scene cannot be shown (usually its 2013 code needs a module that is lost). */
      private function fail(what:String, err:Error):void
      {
         busy = false;
         dropLeftScene();
         loadingHooks = {};
         RLog.error(what, err);
         var name:String = loadingInfo ? loadingInfo.sceneName : null;
         loadingInfo = null;
         dispatchEvent(new SceneManagerEvent(SceneManagerEvent.ON_JOIN_ROOM_ERROR, {sceneName: name}));
         if (loadedSceneInfo == null)
         {
            var i:int = FALLBACK_SCENES.indexOf(name);
            var next:String = FALLBACK_SCENES[i + 1];
            if (next) loadScene(next);
            return;
         }
         NewDialog.showMessage("这里还没有修复好，暂时不能进入哦！");
      }

      /** The room left, still on screen until the next one is shown. */
      private var leftScene:SceneBase;

      private function dropLeftScene():void
      {
         if (leftScene != null && leftScene.parent) leftScene.parent.removeChild(leftScene);
         leftScene = null;
      }

      private function onJoinRoomError(e:SocketClientEvent):void
      {
         stopListening();
         dropLeftScene();
         busy = false;
         loadingHooks = {};
         var name:String = loadingInfo ? loadingInfo.sceneName : null;
         dispatchEvent(new SceneManagerEvent(SceneManagerEvent.ON_JOIN_ROOM_ERROR, {sceneName: name, error: e.params}));
         loadingInfo = null;
         // The server would not let him in, and the room he left is gone: somewhere to stand
         // (as when a scene cannot be built), not an empty screen.
         if (loadedSceneInfo == null)
         {
            NewDialog.showFailMessage("进不去这个地方，先回到星际广场吧。");
            var i:int = FALLBACK_SCENES.indexOf(name);
            var next:String = FALLBACK_SCENES[i + 1];
            if (next) loadScene(next);
         }
      }

      private function stopListening():void
      {
         var sc:SocketClient = SocketClient.instance;
         sc.removeEventListener(SocketClientEvent.onJoinRoom, onJoinRoom);
         sc.removeEventListener(SocketClientEvent.onJoinRoomError, onJoinRoomError);
      }
   }
}
