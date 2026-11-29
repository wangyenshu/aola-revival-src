package mmo.map
{
   import mmo.common.dialog.NewDialog;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.Loader;
   import flash.display.Shape;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.events.IOErrorEvent;
   import flash.events.MouseEvent;
   import flash.geom.Rectangle;
   import flash.system.ApplicationDomain;
   import flash.system.LoaderContext;
   import flash.text.TextField;
   import flash.text.TextFormat;
   import flash.utils.Dictionary;
   import mmo.config.ConfigReader;
   import mmo.interfaces.IService;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.ServiceNames;
   import mmo.houseinterfaces.IHouseService;
   import mmo.framework.comm.SocketClient;
   import mmo.loader.CustomLoader;
   import mmo.loader.layer.LayerManager;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.play.scene.SceneManager;
   import mmo.revival.RLog;

   /**
    * REBUILT map/map (mmo.map.AolaMapService, opened by scenes and the control
    * bar with SimpleCustomLoader.loadSingleResource("map/map",
    * "mmo.map.AolaMapService", ...).showPanel()).
    *
    * The January 2013 map/map.swf is lost; the live one is a later redesign.
    * The artwork shown here is the world map of 30 November 2012 that 百田
    * published on its own guide page (aola.100bt.com/xinshouybdt/52097.html,
    * img2.a0bi.com/upload/old/web/1354946686227_.swf), installed as
    * map/mapguide2012.swf. Its own timeline pages between 奥拉星 and the
    * galaxies; every place on it is a button named btn_<map name>, and the
    * map names are the ones in config.xml <map> (nm -> room rm), so a click
    * goes to the same room the 2013 map sent players to. Some of its places
    * are drawn wrongly (终极神殿 with 光明道馆's picture, both named 终极道馆;
    * 云端王国 with an earlier picture): they wear the buttons of the galaxies'
    * own maps instead (map/galaxy6's and map/galaxy5's, of the same names).
    */
   public class AolaMapService extends EventDispatcher implements IShowPanel
   {
      private static const ART:String = "map/mapguide2012";
      private static const W:int = 736;
      private static const H:int = 500;

      /** The guide's buttons drawn wrongly: the galaxy map file and its page, whose button of that name they wear. */
      private static const ICONS:Object = {
         btn_huanfinal: ["map/galaxy6", "mmo.map.galaxy.Galaxy6"],
         btn_huanguang: ["map/galaxy6", "mmo.map.galaxy.Galaxy6"],
         btn_cloudstar: ["map/galaxy5", "mmo.map.galaxy.Galaxy5"]
      };
      /**
       * Patched places drawn as big as another of their galaxy (the name of its button): 终极神殿's icon
       * of 幻灵之域's own map is small beside the 道馆 of the guide, so it takes 炼火道馆's height.
       */
      private static const SIZE_AS:Object = {btn_huanfinal: "btn_huanyan"};
      /**
       * 幻灵之域's list on the guide's first page (btn5's over state: a 道馆 emblem before each name)
       * has none before 终极神殿, its last. Its emblem is galaxy6's (btn_huanfinal's picture), which is
       * drawn as the list's are: the gold wing at (0, 0) and the head at (58, 160) twips with the same
       * 3px glow; galaxy6 adds sparkles and a wide glow around it, left out here. It goes a row under
       * 命运道馆's, at that one's scale: as big as the others.
       */
      private static const LIST_BTN:String = "btn5";
      private static const LIST_ICON:Array = ["map/galaxy6", "mmo.map.galaxy.Galaxy6", "btn_huanfinal"];
      private static var _iconDomains:Object = {};
      private static var _patched:Dictionary = new Dictionary(true);

      private static var _panel:Sprite;
      private static var _art:DisplayObject;
      private static var _loader:Loader;

      public function AolaMapService()
      {
         super();
      }

      public function showPanel():void
      {
         // Closed, the panel stays inside ModalDialogManager's container: only "on stage" means open.
         if (_panel != null && _panel.stage != null) return;
         if (_panel == null) buildPanel();
         ModalDialogManager.getInstance().addModalDialog(_panel);
         if (_art == null && _loader == null) loadArt();
      }

      private function buildPanel():void
      {
         _panel = new Sprite();
         var bg:Shape = new Shape();
         bg.graphics.lineStyle(3, 0x6FC8FF);
         bg.graphics.beginFill(0x050A24);
         bg.graphics.drawRoundRect(-6, -6, W + 12, H + 12, 18, 18);
         bg.graphics.endFill();
         _panel.addChild(bg);
         var wait:TextField = new TextField();
         wait.name = "wait";
         wait.defaultTextFormat = new TextFormat("SimSun", 14, 0xFFFFFF);
         wait.selectable = false;
         wait.width = 200;
         wait.text = "正在打开地图……";
         wait.x = (W - 100) / 2;
         wait.y = H / 2 - 10;
         _panel.addChild(wait);
         _panel.addChild(closeButton());
         _panel.scrollRect = null;
      }

      private function closeButton():Sprite
      {
         var b:Sprite = new Sprite();
         b.name = "closeBtn";
         b.buttonMode = true;
         b.graphics.lineStyle(2, 0xFFFFFF);
         b.graphics.beginFill(0xD9452B);
         b.graphics.drawCircle(0, 0, 13);
         b.graphics.endFill();
         b.graphics.lineStyle(3, 0xFFFFFF);
         b.graphics.moveTo(-5, -5);
         b.graphics.lineTo(5, 5);
         b.graphics.moveTo(5, -5);
         b.graphics.lineTo(-5, 5);
         b.x = W - 4;
         b.y = 4;
         b.addEventListener(MouseEvent.CLICK, function(e:MouseEvent):void { close(); });
         return b;
      }

      private function loadArt():void
      {
         _loader = new Loader();
         // Own domain: the guide's classes (mc1..mc7, btnr) must not meet the game's.
         var ctx:LoaderContext = new LoaderContext(false, new ApplicationDomain());
         _loader.contentLoaderInfo.addEventListener(Event.COMPLETE, onArt);
         _loader.contentLoaderInfo.addEventListener(IOErrorEvent.IO_ERROR, function(e:IOErrorEvent):void
         {
            RLog.error("map", "art missing: " + ART + " " + e.text);
            _loader = null;
            var wait:TextField = _panel.getChildByName("wait") as TextField;
            if (wait) wait.text = "地图载入失败";
         });
         _loader.load(CustomLoader.getVerURLRequest(ART), ctx);
      }

      private function onArt(e:Event):void
      {
         _art = _loader;
         var wait:DisplayObject = _panel.getChildByName("wait");
         if (wait) _panel.removeChild(wait);
         _art.scrollRect = new Rectangle(0, 0, W, H);
         _panel.addChildAt(_art, 1);
         // The guide's pages build their buttons as they are turned to: each one wanted is dressed then.
         _loader.content.addEventListener(Event.ADDED, function(ev:Event):void { patchAll(ev.target as DisplayObject); }, true);
         loadIcons();
         // Capture phase: decide before the guide's own timeline handlers run.
         _panel.addEventListener(MouseEvent.CLICK, onClick, true);
      }

      /** The galaxy maps with the right pictures, each in its own domain (under the game's, for their logs). */
      private static function loadIcons():void
      {
         var urls:Object = {};
         for each (var spec:Array in ICONS) urls[spec[0]] = true;
         for (var url:String in urls)
         {
            if (_iconDomains[url] != null) continue;
            (function(u:String):void
            {
               var dom:ApplicationDomain = new ApplicationDomain(ApplicationDomain.currentDomain);
               var l:Loader = new Loader();
               l.contentLoaderInfo.addEventListener(Event.COMPLETE, function(e:Event):void
               {
                  _iconDomains[u] = dom;
                  if (_loader != null && _loader.content != null) patchAll(_loader.content);
               });
               l.contentLoaderInfo.addEventListener(IOErrorEvent.IO_ERROR, function(e:IOErrorEvent):void { RLog.error("map", "icons missing: " + u); });
               l.load(CustomLoader.getVerURLRequest(u), new LoaderContext(false, dom));
            })(url);
         }
      }

      private static function patchAll(d:DisplayObject):void
      {
         if (d is SimpleButton) patch(d as SimpleButton);
         if (d is SimpleButton && d.name == LIST_BTN) patchList(d as SimpleButton);
         var c:DisplayObjectContainer = d as DisplayObjectContainer;
         if (c == null) return;
         for (var i:int = 0; i < c.numChildren; i++) patchAll(c.getChildAt(i));
      }

      /**
       * A guide place drawn wrongly: its picture (the page's child just under its button, which is only
       * the name's label) hidden, and the button given the states of its galaxy map's own (picture and
       * label), fitted to where the two were.
       */
      private static function patch(b:SimpleButton):void
      {
         var spec:Array = ICONS[b.name] as Array;
         if (spec == null || _patched[b] || b.parent == null) return;
         var dom:ApplicationDomain = _iconDomains[spec[0]] as ApplicationDomain;
         if (dom == null || !dom.hasDefinition(spec[1])) return;
         try
         {
            var page:DisplayObjectContainer = new (dom.getDefinition(spec[1]) as Class)() as DisplayObjectContainer;
            var nb:SimpleButton = page != null ? page.getChildByName(b.name) as SimpleButton : null;
            if (nb == null) return;
            var label:Rectangle = b.upState != null ? b.upState.getBounds(b) : null;
            var fresh:Rectangle = nb.upState != null ? nb.upState.getBounds(nb.upState) : null;
            if (label == null || fresh == null || fresh.height <= 0) return;
            var at:int = b.parent.getChildIndex(b);
            var pic:DisplayObject = at > 0 ? b.parent.getChildAt(at - 1) : null;
            var old:Rectangle = pic != null ? label.union(pic.getBounds(b)) : label;
            if (pic != null) pic.visible = false;
            var k:Number = old.height / fresh.height;
            var like:SimpleButton = SIZE_AS[b.name] ? b.parent.getChildByName(SIZE_AS[b.name]) as SimpleButton : null;
            if (like != null && like.upState != null)
            {
               var li:int = like.parent.getChildIndex(like);
               var likePic:DisplayObject = li > 0 ? like.parent.getChildAt(li - 1) : null;
               var likeBox:Rectangle = like.upState.getBounds(b);
               if (likePic != null) likeBox = likeBox.union(likePic.getBounds(b));
               if (likeBox.height > 0) k = likeBox.height / fresh.height;
            }
            var place:Function = function(st:DisplayObject):DisplayObject
            {
               if (st == null) return null;
               var box:Sprite = new Sprite();
               st.scaleX = st.scaleY = k;
               st.x = old.x + old.width / 2 - (fresh.x + fresh.width / 2) * k;
               st.y = old.bottom - fresh.bottom * k;
               box.addChild(st);
               return box;
            };
            b.upState = place(nb.upState);
            b.overState = place(nb.overState);
            b.downState = place(nb.downState);
            b.hitTestState = place(nb.hitTestState);
            _patched[b] = true;
         }
         catch (err:Error)
         {
            RLog.error("map", "icon " + b.name + ": " + err.message);
         }
      }

      /**
       * 幻灵之域's list (LIST_BTN): 终极神殿's emblem added inside its over and down states, once galaxy6
       * is in (the states are kept: one moved into another sprite lost some of its parts).
       */
      private static function patchList(b:SimpleButton):void
      {
         if (_patched[b]) return;
         var dom:ApplicationDomain = _iconDomains[LIST_ICON[0]] as ApplicationDomain;
         if (dom == null || !dom.hasDefinition(LIST_ICON[1])) return;
         try
         {
            if (!addEmblem(b.overState, dom)) return;
            if (b.downState != b.overState) addEmblem(b.downState, dom);
            _patched[b] = true;
         }
         catch (err:Error)
         {
            RLog.error("map", "list icon: " + err.message);
         }
      }

      /**
       * 终极神殿's emblem put in a state of the list: placed as 命运道馆's (the lowest emblem of the
       * list's scale), one row lower (the step from 命运道馆's name to 终极神殿's, its last two names).
       */
      private static function addEmblem(state:DisplayObject, dom:ApplicationDomain):Boolean
      {
         var list:DisplayObjectContainer = state as DisplayObjectContainer;
         if (list == null) return false;
         var last:DisplayObject = null;
         var above:DisplayObject = null;
         var names:Array = [];
         for (var i:int = 0; i < list.numChildren; i++)
         {
            var c:DisplayObject = list.getChildAt(i);
            if (c is TextField) names.push(c);
            else if (c is DisplayObjectContainer && Math.abs(c.scaleX - 0.25) < 0.01)
            {
               if (last == null || c.y > last.y) { above = last; last = c; }
               else if (above == null || c.y > above.y) above = c;
            }
         }
         if (last == null) return false;
         names.sortOn("y", Array.NUMERIC | Array.DESCENDING);
         var step:Number = names.length >= 2 ? names[0].y - names[1].y : (above != null ? last.y - above.y : 0);
         if (step <= 0) return false;
         var emblem:Sprite = galaxyEmblem(dom);
         if (emblem == null) return false;
         emblem.scaleX = last.scaleX;
         emblem.scaleY = last.scaleY;
         emblem.x = last.x;
         emblem.y = last.y + step;
         list.addChild(emblem);
         return true;
      }

      /** galaxy6's 终极神殿 picture as the list draws its emblems: its last two parts, the wing and the head. */
      private static function galaxyEmblem(dom:ApplicationDomain):Sprite
      {
         var page:DisplayObjectContainer = new (dom.getDefinition(LIST_ICON[1]) as Class)() as DisplayObjectContainer;
         var nb:SimpleButton = page != null ? page.getChildByName(LIST_ICON[2]) as SimpleButton : null;
         var up:DisplayObjectContainer = nb != null ? nb.upState as DisplayObjectContainer : null;
         var pic:DisplayObjectContainer = up != null && up.numChildren > 0 ? up.getChildAt(0) as DisplayObjectContainer : null;
         if (pic == null || pic.numChildren < 2) return null;
         var head:DisplayObject = pic.getChildAt(pic.numChildren - 1);
         var wing:DisplayObject = pic.getChildAt(pic.numChildren - 2);
         if (!(wing is Shape) || !(head is DisplayObjectContainer)) return null;
         var out:Sprite = new Sprite();
         out.mouseEnabled = out.mouseChildren = false;
         out.addChild(wing);
         out.addChild(head);
         return out;
      }

      private function onClick(e:MouseEvent):void
      {
         var t:DisplayObject = e.target as DisplayObject;
         while (t != null && t != _panel && !(t is SimpleButton && t.name.indexOf("btn_") == 0))
         {
            t = t.parent;
         }
         if (t == null || t == _panel) return;
         var nm:String = t.name.substr(4);
         var room:String = roomFor(nm);
         e.stopImmediatePropagation();
         RLog.log("map: " + nm + " -> " + room);
         if (nm == "home")
         {
            close();
            goHome();
            return;
         }
         if (room == null)
         {
            NewDialog.showMessage("这个地方还没有开放哦！");
            return;
         }
         close();
         SceneManager.getInstance().loadScene(room);
      }

      /** As the 2013 arrow guide does: HouseService.houseLoader.loadHouse(my name). */
      public static function goHome():void
      {
         ServiceContainer.instance.tryGetService(ServiceNames.HouseService, function(svc:IService, o:Object):void
         {
            var house:IHouseService = svc as IHouseService;
            if (house == null || house.houseLoader == null)
            {
               NewDialog.showMessage("小屋还在修复中，敬请期待！");
               return;
            }
            house.houseLoader.loadHouse(SocketClient.instance.myUserName);
         });
      }

      /** config.xml <map><m nm rm/></map>; names that are rooms themselves pass through. */
      public static function roomFor(nm:String):String
      {
         var cfg:ConfigReader = ConfigReader.instance;
         var xml:XML = cfg.xmlDocument;
         if (xml != null)
         {
            var hit:XMLList = xml.map.m.(@nm == nm);
            if (hit.length() > 0)
            {
               var rm:String = String(hit[0].@rm);
               if (cfg.getSceneSwf(rm) != null) return rm;
            }
         }
         return cfg.getSceneSwf(nm) != null ? nm : null;
      }

      public function close():void
      {
         if (_panel != null && _panel.stage != null)
         {
            ModalDialogManager.getInstance().removeModalDialog(_panel);
         }
      }
   }
}
