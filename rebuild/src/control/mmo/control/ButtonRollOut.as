package mmo.control
{
   import flash.display.BitmapData;
   import flash.display.DisplayObject;
   import flash.display.SimpleButton;
   import flash.display.Stage;
   import flash.events.MouseEvent;
   import flash.geom.Matrix;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import flash.utils.Dictionary;

   /**
    * REVIVAL. A button leaves its over state when the mouse leaves its hit area, as in Flash.
    *
    * A SimpleButton is hovered while the mouse is over its hitTestState only. Ruffle keeps it hovered
    * while the mouse is over what its over state draws. A button whose over state covers the stage stays
    * over for good. 星诺守护's 太阳星诺 and 月亮星诺 (activityres/activity130328/xingnuotutelary, buttons 207
    * and 212) show their 攻略 card that way: a dark layer over the whole panel and the card, while the hit
    * area is the boss's figure. Their card stayed when the mouse moved away, and so did other bosses'.
    * Here a button the mouse came over is watched, and once the mouse is outside its hitTestState it is
    * put back to its up state (enabled off and on). Ruffle then picks what is under the mouse again,
    * and coming back over the figure shows the card again.
    *
    * The hit state is not on the display list, and Ruffle's hitTestPoint with shapeFlag answers false
    * for it, so the test is done on a drawing of it (one per button, kept while the button lives).
    */
   public class ButtonRollOut
   {
      /** Larger hit states are tested by their bounds only. */
      private static const MAX_SIDE:int = 2880;
      private static var over:Array = [];
      /** Button -> {h: its hit state, r: its bounds in its own space, bd: a drawing of it (null: bounds only)}. */
      private static var drawn:Dictionary = new Dictionary(true);

      public static function install(stage:Stage):void
      {
         if (stage == null) return;
         stage.addEventListener(MouseEvent.MOUSE_OVER, onOver, true, 0, true);
         stage.addEventListener(MouseEvent.MOUSE_MOVE, onMove, true, 0, true);
      }

      private static function onOver(e:MouseEvent):void
      {
         var b:SimpleButton = e.target as SimpleButton;
         if (b != null && b.hitTestState != null && over.indexOf(b) < 0) over.push(b);
      }

      private static function onMove(e:MouseEvent):void
      {
         for (var i:int = over.length - 1; i >= 0; i--)
         {
            var b:SimpleButton = over[i] as SimpleButton;
            if (b == null || b.stage == null || !b.visible)
            {
               over.splice(i, 1);
               continue;
            }
            if (inside(b, e.stageX, e.stageY)) continue;
            over.splice(i, 1);
            if (!b.enabled) continue;
            b.enabled = false;
            b.enabled = true;
         }
      }

      /** Is the stage point over the button's hit area? (Unknown counts as over: the button is left as it is.) */
      private static function inside(b:SimpleButton, x:Number, y:Number):Boolean
      {
         var h:DisplayObject = b.hitTestState;
         if (h == null) return true;
         try
         {
            // The point in the hit state's own space (its transform is in the button's space).
            var inv:Matrix = h.transform.matrix.clone();
            inv.invert();
            var q:Point = inv.transformPoint(b.globalToLocal(new Point(x, y)));
            var c:Object = drawn[b];
            if (c == null || c.h != h)
            {
               var r:Rectangle = h.getBounds(h);
               var bd:BitmapData = null;
               if (r.width >= 1 && r.height >= 1 && r.width <= MAX_SIDE && r.height <= MAX_SIDE)
               {
                  bd = new BitmapData(Math.ceil(r.width), Math.ceil(r.height), true, 0);
                  bd.draw(h, new Matrix(1, 0, 0, 1, -r.x, -r.y));
               }
               drawn[b] = c = {h: h, r: r, bd: bd};
            }
            var rr:Rectangle = c.r as Rectangle;
            if (!rr.contains(q.x, q.y)) return false;
            var data:BitmapData = c.bd as BitmapData;
            if (data == null) return true;
            return (data.getPixel32(int(q.x - rr.x), int(q.y - rr.y)) >>> 24) > 0;
         }
         catch (err:Error) {}
         return true;
      }
   }
}
