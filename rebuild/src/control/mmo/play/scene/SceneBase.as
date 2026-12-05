package mmo.play.scene
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.InteractiveObject;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import flash.utils.Dictionary;
   import mmo.common.utils.tips.TipsManager;
   import mmo.interfaces.IDispose;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.PlayerManagerEvent;
   import mmo.play.player.movable.MovableEvent;
   import mmo.play.player.sceneplayer.PlayerBase;
   import mmo.play.scene.helper.cilckandhit.ClickAndHitHelper;
   import mmo.play.scene.helper.player.IPlayerGenerator;
   import mmo.revival.RLog;
   import mmo.util.command.ISceneCommand;

   /**
    * REBUILT. Base class of every scene, written to the API the surviving
    * 2012/13 scenes use (see tools/engine_census.py): super(x, y),
    * addInitLocation, addEntrances, addWalkTarget, cacheLayer; the hooks they
    * override with these exact signatures: onJoinRoom(), onLeaveRoom(),
    * cacheSceneLayers(), onUserEnterRoom(PlayerManagerEvent),
    * getPlayerGenerator():IPlayerGenerator, arridable(Number, Number):Boolean;
    * and setMapArray() / addCommand(...) they call.
    *
    * My player is moved by its MouseControlStrategy; the scene only answers
    * where it may go (obstruction layer, arridable) and handles entrances.
    */
   public class SceneBase extends AbstractScene
   {
      private var _defaultLocation:Point;
      private var _initPoints:Object = {};
      private var _entrances:Array = [];
      /** Inside the walkTo of a walk-target click (onMoveBegin takes its end point). */
      private var _ownWalk:Boolean = false;
      private var _walkTargets:Array = [];
      private var _pendingEntrance:Object;
      private var _pendingPoint:Point;
      private var _sceneWidth:int = 960;
      private var _sceneHeight:int = 560;
      private var _entered:Boolean;
      private var _commands:Array = [];

      public function SceneBase(x:int, y:int)
      {
         super();
         _defaultLocation = new Point(x, y);
         addInitLocation("default", _defaultLocation);
      }

      // ───── API used by scene subclasses ─────

      protected function addInitLocation(key:String, point:Point):void
      {
         _initPoints[key] = point;
      }

      /** REVIVAL: an entrance added from outside the scene (ScenePatches). */
      revival function addEntranceFor(area:DisplayObject, sceneName:String, locationKey:String = "default", button:DisplayObject = null):void
      {
         addEntrances(area, sceneName, locationKey, button);
      }

      protected function addEntrances(area:DisplayObject, sceneName:String, locationKey:String = "default", button:DisplayObject = null, face:String = "ld"):void
      {
         if (area == null)
         {
            RLog.log("scene: entrance to " + sceneName + " has no hotspot");
            return;
         }
         if (idleDoors[area])
         {
            delete idleDoors[area];
            if (area is InteractiveObject) InteractiveObject(area).mouseEnabled = true;
            if (area is DisplayObjectContainer) DisplayObjectContainer(area).mouseChildren = true;
         }
         var clickable:DisplayObject = button != null ? button : area;
         if (clickable is Sprite) Sprite(clickable).buttonMode = true;
         if (button != null)
         {
            area.visible = false;
         }
         else
         {
            area.visible = true;
            area.alpha = 0;
         }
         _entrances.push({area: area, scene: sceneName, key: locationKey, face: face});
         addWalkTarget(clickable, area);
      }

      /**
       * An entrance that runs action() once my player has walked into it
       * instead of loading a scene (the doors between a home's rooms:
       * HouseBase.addHouseEntrances).
       */
      protected function addEntranceAction(area:DisplayObject, action:Function, button:DisplayObject = null):void
      {
         if (area == null) return;
         var clickable:DisplayObject = button != null ? button : area;
         if (clickable is Sprite) Sprite(clickable).buttonMode = true;
         if (button != null) area.visible = false;
         else
         {
            area.visible = true;
            area.alpha = 0;
         }
         _entrances.push({area: area, action: action});
         addWalkTarget(clickable, area);
      }

      /**
       * Door hotspots (et1, et2 …, drawn as half-clear orange shapes) that the
       * scene did not make entrances of stay invisible and let clicks through,
       * like those it did: the newbie copy of the 科学院 (sciencecopy, 2011)
       * keeps the 2011 scene's et3 at the top without a way there.
       */
      private function hideIdleDoors():void
      {
         var used:Dictionary = new Dictionary(true);
         for each (var en:Object in _entrances) used[en.area] = true;
         idleDoors = new Dictionary(true);
         for each (var layer:DisplayObjectContainer in [backGround, container, foreGround, topGround])
         {
            if (layer == null) continue;
            for (var i:int = 0; i < layer.numChildren; i++)
            {
               var d:DisplayObject = layer.getChildAt(i);
               if (!/^et\d+$/.test(d.name) || used[d] || !d.visible) continue;
               if (!(d is MovieClip) || MovieClip(d).totalFrames > 1) continue;
               d.alpha = 0;
               // A door the scene walks to and acts on itself (ClickAndHitHelper: the 要塞迷宫's exits, aolafight8
               // and 9) is used: it stays clickable. So is one the scene listens to itself, a tile's hotspot (挑战平台's
               // copy of 2014: et2 时空隧道, et4 无双神兵塔, et5 英雄之塔, et7 王牌圣殿).
               if (ClickAndHitHelper.instance.isTarget(d)) continue;
               if (d.hasEventListener(MouseEvent.CLICK) || d.hasEventListener(MouseEvent.MOUSE_DOWN) || d.hasEventListener(MouseEvent.MOUSE_UP)) continue;
               if (d is InteractiveObject) InteractiveObject(d).mouseEnabled = false;
               if (d is DisplayObjectContainer) DisplayObjectContainer(d).mouseChildren = false;
               idleDoors[d] = true;
            }
         }
      }

      /**
       * The gathering spots gather0, gather1 … that later copies of the planets' last rooms
       * (siwude5, suolide5, inventisland5, bite4, feier4, haiwen5, woerte4, aixiscene4,
       * leiming4, yishuzhidu4) carry for a later gathering of their own: no scene code
       * registers them (the 2013 points have their items' names: fireIce, metal, lei …), and the
       * crystals and orbs they draw are not of 2013. Put away.
       */
      private function hideLaterGathers():void
      {
         for each (var layer:DisplayObjectContainer in [backGround, container, foreGround, topGround])
         {
            if (layer == null) continue;
            for (var i:int = 0; i < layer.numChildren; i++)
            {
               var d:DisplayObject = layer.getChildAt(i);
               if (!/^gather\d+$/.test(d.name)) continue;
               d.visible = false;
               if (d is InteractiveObject) InteractiveObject(d).mouseEnabled = false;
               if (d is DisplayObjectContainer) DisplayObjectContainer(d).mouseChildren = false;
            }
         }
      }

      /** The doors hideIdleDoors put away (a scene patch may make an entrance of one later). */
      private var idleDoors:Dictionary = new Dictionary(true);

      /** Switch every walk target and entrance on or off (a home being decorated). */
      protected function setWalkTargetsEnabled(v:Boolean):void
      {
         for each (var w:Object in _walkTargets)
         {
            var io:InteractiveObject = w.clickable as InteractiveObject;
            if (io == null) continue;
            io.mouseEnabled = v;
            if (io is DisplayObjectContainer) DisplayObjectContainer(io).mouseChildren = v;
         }
      }

      protected function addWalkTarget(clickable:DisplayObject, target:DisplayObject = null):void
      {
         if (clickable == null) return;
         _walkTargets.push({clickable: clickable, target: target || clickable});
         if (clickable is InteractiveObject)
         {
            InteractiveObject(clickable).addEventListener(MouseEvent.CLICK, onWalkTargetClick);
         }
      }

      /** Later scenes' click shortcut: a tooltip and a click handler. */
      final protected function initClick(target:InteractiveObject, tips:String, handler:Function):void
      {
         if (target == null) return;
         if (tips != null && tips != "")
         {
            try { TipsManager.getInstance().addTips(target, tips); } catch (e:Error) {}
         }
         target.addEventListener(MouseEvent.CLICK, handler);
      }

      final protected function initClickByParent(parent:DisplayObjectContainer, name:String, tips:String, handler:Function):void
      {
         initClick(parent ? parent.getChildByName(name) as InteractiveObject : null, tips, handler);
      }

      protected function cacheSceneLayers():void
      {
      }

      protected function onJoinRoom():void
      {
      }

      protected function onLeaveRoom():void
      {
      }

      /** Another player came into the room. */
      protected function onUserEnterRoom(e:PlayerManagerEvent):void
      {
      }

      /** Scenes with their own kind of player (the arenas) return a generator. */
      public function getPlayerGenerator():IPlayerGenerator
      {
         return null;
      }

      /** May my player walk to this stage point? (volcano refuses its VIP pool to non-members.) */
      public function arridable(stageX:Number, stageY:Number):Boolean
      {
         return true;
      }

      /** The 2013 path finder's grid; the rebuilt engine walks straight and stops at the obstruction. */
      public function setMapArray():void
      {
      }

      /**
       * The later scene's: the walking areas forgotten before setMapArray makes them anew (大战星空间's doors put
       * their bars in the obstruction layer); the rebuilt engine tests that layer as it walks.
       */
      public function removeWalkAres():void
      {
      }

      /**
       * Steps run around scene changes (SceneCommandStep): a command class (or one made), run with
       * runCommands(step). The rebuilt engine runs TaskSceneInited's (SceneManager); the others are kept.
       */
      public function addCommand(command:*, step:String):void
      {
         _commands.push({command: command, step: step});
         // A script loaded after its step (the quest scripts load while the room starts; SceneManager
         // replays TASK_SCENE_INITED to their listeners): run now.
         if (_ranSteps[step]) runCommands(step);
      }

      /** The steps runCommands has run in this room. */
      private var _ranSteps:Object = {};

      /** The commands added for `step`, each made (a class) and executed once. */
      public function runCommands(step:String):void
      {
         _ranSteps[step] = true;
         for each (var c:Object in _commands.concat())
         {
            if (c.step != step) continue;
            _commands.splice(_commands.indexOf(c), 1);
            try
            {
               var cmd:ISceneCommand = (c.command is Class ? new (c.command as Class)() : c.command) as ISceneCommand;
               if (cmd != null) cmd.execute({});
            }
            catch (e:Error) { RLog.error("scene command " + step, e); }
         }
      }

      /**
       * The 2013 vision service (scene lighting) is not rebuilt. Big and
       * instance scenes call these on entry; the 2013 bytecode calls them in
       * the public namespace.
       */
      public function startVisionService():void
      {
      }

      public function stopVisionService():void
      {
      }

      public function getDefaultLocation():Point
      {
         return _defaultLocation;
      }

      public function getSceneWidth():int
      {
         return _sceneWidth;
      }

      public function getSceneHeight():int
      {
         return _sceneHeight;
      }

      /** Stage point -> player layer (scene) coordinates. */
      public function localPointToScene(stagePoint:Point):Point
      {
         return playerLayer.globalToLocal(stagePoint);
      }

      /** Player layer (scene) point -> stage coordinates (命运玩偶's dolls: whether the player has reached one). */
      public function scenePointToStage(scenePoint:Point):Point
      {
         return playerLayer.localToGlobal(scenePoint);
      }

      /** Last point on the straight line from (x0, y0) to (x1, y1) before the obstruction layer. */
      public function lastFreePoint(x0:Number, y0:Number, x1:Number, y1:Number):Point
      {
         if (obStruction == null) return new Point(x1, y1);
         var free:Point = new Point(x0, y0);
         var dist:Number = Point.distance(free, new Point(x1, y1));
         var steps:int = Math.max(1, Math.ceil(dist / 6));
         // A player standing on the obstruction (placed there by a scene) may walk out of it.
         var inside:Boolean = isBlocked(x0, y0);
         for (var i:int = 1; i <= steps; i++)
         {
            var px:Number = x0 + (x1 - x0) * i / steps;
            var py:Number = y0 + (y1 - y0) * i / steps;
            if (isBlocked(px, py))
            {
               if (!inside) break;
               continue;
            }
            inside = false;
            free = new Point(px, py);
         }
         return free;
      }

      private var _pathGrid:PathGrid;

      /**
       * The way from (x0, y0) to (x1, y1) round the obstruction: waypoints,
       * the last the destination (or the free point nearest it); null when
       * there is none (or no obstruction). The grid is made on the first walk
       * in the scene and made again when the obstruction has changed under a
       * way found on it.
       */
      public function findPath(x0:Number, y0:Number, x1:Number, y1:Number):Array
      {
         if (obStruction == null) return null;
         for (var attempt:int = 0; attempt < 2; attempt++)
         {
            if (_pathGrid == null) _pathGrid = new PathGrid(_sceneWidth, _sceneHeight, isBlocked);
            var path:Array = _pathGrid.find(x0, y0, x1, y1);
            if (path == null || attempt == 1 || stillFree(x0, y0, path)) return path;
            _pathGrid = null;
         }
         return null;
      }

      /** Does each leg of the way still miss the obstruction as it is now? */
      private function stillFree(x0:Number, y0:Number, path:Array):Boolean
      {
         var px:Number = x0, py:Number = y0;
         var startInside:Boolean = isBlocked(x0, y0);
         for each (var p:Point in path)
         {
            var dist:Number = Point.distance(new Point(px, py), p);
            var steps:int = Math.max(1, Math.ceil(dist / 8));
            for (var i:int = 1; i <= steps; i++)
            {
               var blocked:Boolean = isBlocked(px + (p.x - px) * i / steps, py + (p.y - py) * i / steps);
               if (blocked && !startInside) return false;
               if (!blocked) startInside = false;
            }
            px = p.x;
            py = p.y;
         }
         return true;
      }

      /** Is this scene point on the obstruction layer? */
      public function isBlocked(x:Number, y:Number):Boolean
      {
         if (obStruction == null) return false;
         var g:Point = playerLayer.localToGlobal(new Point(x, y));
         return obStruction.hitTestPoint(g.x, g.y, true);
      }

      /** True when a mouse event belongs to one of this scene's walk targets or entrances. */
      public function isWalkTargetEvent(e:MouseEvent):Boolean
      {
         var d:DisplayObject = e.target as DisplayObject;
         while (d != null && d != this)
         {
            for each (var w:Object in _walkTargets)
            {
               if (w.clickable == d) return true;
            }
            d = d.parent;
         }
         return false;
      }

      // ───── driven by SceneManager ─────

      /** REVIVAL: the entrances added so far, {area, scene, key} or {area, action} (tests/e2e). */
      /** REVIVAL. Where the scene puts a player entering it by "default" (the 沙盒's rooms on a scene's art). */
      revival function get defaultPoint():Point
      {
         return _defaultLocation ? _defaultLocation.clone() : null;
      }

      /** REVIVAL. Where the scene puts a player coming in by key (its addInitLocation: the scene he comes from …), or null. */
      revival function initPoint(key:String):Point
      {
         var p:Point = key ? _initPoints[key] as Point : null;
         return p ? p.clone() : null;
      }

      /** REVIVAL. The keys of its entry points (tests/e2e). */
      revival function get initKeys():Array
      {
         var out:Array = [];
         for (var k:String in _initPoints) out.push(k);
         return out.sort();
      }

      revival function get entranceList():Array
      {
         return _entrances.concat();
      }

      revival function get measuresOwnWidth():Boolean
      {
         return false;
      }

      internal function locationFor(key:String):Point
      {
         var p:Point = key ? _initPoints[key] as Point : null;
         return p || _defaultLocation;
      }

      internal function enter(width:int, height:int):void
      {
         if (width <= 960 && revival::measuresOwnWidth && backGround != null)
         {
            width = Math.floor(backGround.getBounds(this).right);
         }
         else if (width > 960)
         {
            // config.xml's width can exceed the art (服装店: 1475, its art 960 wide): never scroll
            // past the art, whatever its width (the scene then stands still).
            var artRight:int = 0;
            for each (var art:DisplayObject in [backGround, foreGround, topGround])
               if (art != null && art.parent == this) artRight = Math.max(artRight, Math.floor(art.getBounds(this).right));
            if (artRight > 0 && artRight < width) width = artRight;
         }
         _sceneWidth = Math.max(width, 960);
         _sceneHeight = Math.max(height, 560);
         arrangeLayers();
         if (obStruction) obStruction.alpha = 0;
         // Some rooms carry a second layer named obstruction above the others (幻影冰宫's
         // fbaixi1): drawn in its red over the room and catching its clicks. Hidden too.
         for (var oi:int = 0; oi < numChildren; oi++)
         {
            var extra:DisplayObject = getChildAt(oi);
            if (extra.name != "obstruction" || extra == obStruction) continue;
            extra.alpha = 0;
            if (extra is InteractiveObject) InteractiveObject(extra).mouseEnabled = false;
            if (extra is DisplayObjectContainer) DisplayObjectContainer(extra).mouseChildren = false;
         }
         cacheSceneLayers();
         addEventListener(Event.ENTER_FRAME, onFrame);
         PlayerManager.getInstance().addEventListener(PlayerManagerEvent.ENTER_ROOM, onPlayerEnter);
         try { onJoinRoom(); } catch (e:Error) { RLog.error("scene: onJoinRoom", e); }
         hideIdleDoors();
         hideLaterGathers();
         _entered = true;
         follow();
      }

      internal function leave():void
      {
         if (!_entered) return;
         _entered = false;
         cancelPending();
         removeEventListener(Event.ENTER_FRAME, onFrame);
         PlayerManager.getInstance().removeEventListener(PlayerManagerEvent.ENTER_ROOM, onPlayerEnter);
         for each (var w:Object in _walkTargets)
         {
            if (w.clickable is InteractiveObject) InteractiveObject(w.clickable).removeEventListener(MouseEvent.CLICK, onWalkTargetClick);
         }
         try { onLeaveRoom(); } catch (e1:Error) { RLog.error("scene: onLeaveRoom", e1); }
         // The 2013 SceneBase had no dispose(): scenes that need one declare their own (homes: IDispose).
         try { if (this is IDispose) IDispose(this).dispose(); } catch (e2:Error) { RLog.error("scene: dispose", e2); }
      }

      /**
       * Scene art is authored with the layers at any depth (starlandcopy has
       * background above overlap); players live in overlap, so stack the
       * layers bottom-up: obstruction (invisible), background, overlap,
       * foreground, topground. Art the layers do not name keeps its place
       * among them: what lay under the background stays under it (松软蛋糕店's
       * stray green block, hidden by the background in Flash), what lay above
       * them all stays on top (蓝宝石要塞's buttons), the rest stays above the
       * named layer it lay above (星星广场's second, unnamed copy of its
       * background lies between the background and overlap, and 伢牙乐大庙会's and 地府's art
       * too: moved to the top, they hid the players and the NPCs).
       */
      private function arrangeLayers():void
      {
         var order:Array = [obStruction, backGround, container, foreGround, topGround];
         var named:Array = [backGround, container, foreGround, topGround];
         var under:Array = [];
         var above:Dictionary = new Dictionary();
         var top:Array = [];
         var bgAt:int = backGround != null && backGround.parent == this ? getChildIndex(backGround) : -1;
         var lastAt:int = -1;
         for (var j:int = 0; j < numChildren; j++) if (order.indexOf(getChildAt(j)) >= 0) lastAt = j;
         var last:DisplayObject = null;
         for (var i:int = 0; i < numChildren; i++)
         {
            var child:DisplayObject = getChildAt(i);
            if (order.indexOf(child) >= 0)
            {
               if (named.indexOf(child) >= 0) last = child;
               continue;
            }
            // Above all the layers (蓝宝石要塞's buttons): above them still.
            if (i > lastAt) top.push(child);
            else if (i < bgAt || last == null) under.push(child);
            else ((above[last] as Array) || (above[last] = [])).push(child);
         }
         var stack:Array = [];
         for each (var layer:DisplayObject in order)
         {
            if (layer == null || layer.parent != this) continue;
            if (layer == backGround) stack = stack.concat(under);
            stack.push(layer);
            if (above[layer] != null) stack = stack.concat(above[layer] as Array);
            // A layer is never a click target itself (what it holds still is):
            // art its author made click-through (mouseEnabled = false, as the
            // counter of 道具店 copy over 米娜) then lets the click reach what
            // lies below, NPCs and players included, instead of stopping at the
            // layer; a click on plain art still walks (the scene takes it).
            if (layer is InteractiveObject && layer != obStruction) InteractiveObject(layer).mouseEnabled = false;
         }
         if (bgAt < 0) stack = under.concat(stack);
         stack = stack.concat(top);
         var at:int = 0;
         for each (var d:DisplayObject in stack) setChildIndex(d, at++);
      }

      private function onPlayerEnter(e:PlayerManagerEvent):void
      {
         if (e.player != PlayerManager.getInstance().myPlayer) onUserEnterRoom(e);
      }

      // ───── walk targets and entrances ─────

      private function get me():PlayerBase
      {
         return PlayerManager.getInstance().myPlayer;
      }

      private function centreOf(d:DisplayObject):Point
      {
         var b:Rectangle = d.getBounds(d);
         return localPointToScene(d.localToGlobal(new Point(b.x + b.width / 2, b.y + b.height / 2)));
      }

      private function onWalkTargetClick(e:MouseEvent):void
      {
         if (me == null || SceneManager.getInstance().isSuspend) return;
         for each (var w:Object in _walkTargets)
         {
            if (w.clickable != e.currentTarget) continue;
            var c:Point = centreOf(w.target as DisplayObject);
            cancelPending();
            _pendingEntrance = entranceFor(w.target as DisplayObject);
            _pendingPoint = new Point(int(c.x), int(c.y));
            me.addEventListener(MovableEvent.ARRIVED, onArrived);
            me.addEventListener(MovableEvent.MOVE_BEGIN, onMoveBegin);
            // The walk this click starts may end short of the centre (a door
            // drawn over the obstruction: the nearest walkable point instead).
            _ownWalk = true;
            var path:* = me.walkTo(_pendingPoint.x, _pendingPoint.y);
            _ownWalk = false;
            if (path == null) onArrived(null);
            return;
         }
      }

      private function entranceFor(area:DisplayObject):Object
      {
         for each (var en:Object in _entrances)
         {
            if (en.area == area) return en;
         }
         return null;
      }

      /** A later click elsewhere cancels the pending entrance. */
      private function onMoveBegin(e:MovableEvent):void
      {
         if (_pendingPoint == null) return;
         if (_ownWalk)
         {
            _pendingPoint = new Point(int(e.params.x), int(e.params.y));
            return;
         }
         if (Math.abs(e.params.x - _pendingPoint.x) > 2 || Math.abs(e.params.y - _pendingPoint.y) > 2) cancelPending();
      }

      private function cancelPending():void
      {
         _pendingEntrance = null;
         _pendingPoint = null;
         if (me)
         {
            me.removeEventListener(MovableEvent.ARRIVED, onArrived);
            me.removeEventListener(MovableEvent.MOVE_BEGIN, onMoveBegin);
         }
      }

      private function onArrived(e:Event):void
      {
         var en:Object = _pendingEntrance;
         cancelPending();
         if (en == null) return;
         if (en.action is Function) en.action();
         else SceneManager.getInstance().loadScene(en.scene, en.key, false, true);
      }

      private function onFrame(e:Event):void
      {
         follow();
         PlayerManager.getInstance().sortDepths();
      }

      /** Horizontal camera for scenes wider than the 960 px stage. */
      private function follow():void
      {
         if (me == null || _sceneWidth <= 960) return;
         var tx:Number = 480 - me.x;
         x = Math.round(Math.max(960 - _sceneWidth, Math.min(0, tx)));
      }
   }
}
