package mmo.user.login
{
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.display.Loader;
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.events.IOErrorEvent;
   import flash.events.SecurityErrorEvent;
   import flash.geom.Rectangle;
   import flash.net.URLRequest;
   import flash.system.ApplicationDomain;
   import flash.system.LoaderContext;
   import mmo.loader.scheduler.VersManager;
   import mmo.revival.RLog;

   /**
    * REVIVAL. A 形象 of 新建奥拉 (server game.ts LOOKS) in its big picture, as the 2013 avatar
    * service's album avatar draws one (AlbumAvatarProxy) before the game's services are there:
    * each piece's parts (class <clothesNo>_B of skinview/<file>) one over another by their place
    * (ClothesPartsDatas: SkinPosInfo, the lower in front), the bare head and body (6, 7) under them.
    */
   public class LookView extends Sprite
   {
      /** The bare head and body: [file, [clothesNo, place] …]. */
      private static const BASE:Array = [["a000006", [["a0000060", 12]]], ["a000010", [["a0000100", 13], ["a0000101", 20], ["a0000102", 23]]]];

      /** The 形象, as game.ts LOOKS: 酷蓝 (126–132), 粉雪 (92–96, 1599's skirt). */
      public static const LOOKS:Array = [
         [["a000126", [["a0001260", 7], ["a0001261", 26]]], ["a000127", [["a0001270", 5], ["a0001271", 27]]],
          ["a000129", [["a0001290", 10], ["a0001291", 17], ["a0001292", 21]]], ["a000130", [["a0001300", 19]]],
          ["a000131", [["a0001310", 18]]], ["a000132", [["a0001320", 11]]]],
         [["a000092", [["a0000920", 5], ["a0000921", 27]]], ["a000093", [["a0000930", 7], ["a0000931", 26]]],
          ["a000094", [["a0000940", 11]]], ["a000095", [["a0000950", 18]]],
          ["a000096", [["a0000960", 10], ["a0000961", 17], ["a0000962", 21]]], ["a001599", [["a0015990", 19]]]]];

      private var w:int;
      private var h:int;
      private var parts:Array = [];
      private var holder:Sprite;

      /** Look number look, fitted into w × h (its feet on the bottom, in the middle). */
      public function LookView(look:int, w:int, h:int)
      {
         super();
         this.w = w;
         this.h = h;
         holder = new Sprite();
         addChild(holder);
         var files:Array = BASE.concat(LOOKS[look] || LOOKS[0]);
         var waiting:int = files.length;
         for each (var f:Array in files) load(f[0], f[1], function():void { if (--waiting == 0) draw(); });
      }

      private function load(file:String, wanted:Array, then:Function):void
      {
         var ld:Loader = new Loader();
         var end:Function = function(e:Event = null):void
         {
            if (e != null && e.type == Event.COMPLETE)
            {
               var dom:ApplicationDomain = ld.contentLoaderInfo.applicationDomain;
               for each (var p:Array in wanted)
               {
                  try
                  {
                     var c:Class = dom.getDefinition(p[0] + "_B") as Class;
                     var d:DisplayObject = new c() as DisplayObject;
                     stop(d);
                     parts[p[1]] = d;
                  }
                  catch (err:Error) { RLog.error("look " + p[0], err); }
               }
            }
            else RLog.log("look: skinview/" + file + " did not load");
            then();
         };
         ld.contentLoaderInfo.addEventListener(Event.COMPLETE, end);
         ld.contentLoaderInfo.addEventListener(IOErrorEvent.IO_ERROR, end);
         ld.contentLoaderInfo.addEventListener(SecurityErrorEvent.SECURITY_ERROR, end);
         var req:URLRequest;
         try { req = VersManager.getVerURLRequest("skinview/" + file); }
         catch (e0:Error) { req = new URLRequest("skinview/" + file + ".swf"); }
         try { ld.load(req, new LoaderContext(false, new ApplicationDomain(ApplicationDomain.currentDomain))); }
         catch (e1:Error) { end(); }
      }

      /** The parts, the back first; then the whole fitted. */
      private function draw():void
      {
         for (var i:int = parts.length - 1; i >= 0; i--) if (parts[i] != null) holder.addChild(parts[i]);
         var b:Rectangle = holder.getBounds(holder);
         if (b.width < 1 || b.height < 1) return;
         var s:Number = Math.min(w / b.width, h / b.height);
         holder.scaleX = holder.scaleY = s;
         holder.x = (w - b.width * s) / 2 - b.x * s;
         holder.y = h - b.height * s - b.y * s;
      }

      private static function stop(d:DisplayObject):void
      {
         if (d is MovieClip) MovieClip(d).gotoAndStop(1);
         if (d is DisplayObjectContainer)
         {
            var c:DisplayObjectContainer = DisplayObjectContainer(d);
            for (var i:int = 0; i < c.numChildren; i++) stop(c.getChildAt(i));
         }
      }
   }
}
