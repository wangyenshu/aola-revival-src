package mmo.revival.tower
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import flash.display.Shape;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.text.TextField;
   import flash.text.TextFieldAutoSize;
   import flash.text.TextFormat;
   import flash.geom.Rectangle;
   import mmo.loader.scheduler.ResScheduler;

   /**
    * REVIVAL. The 道馆 floors' pieces whose art file is lost (the classes herotower/herotowerservice takes from the
    * application domain: each floor's 亚比 and trainer, the bar of buttons, the 幻木迷宫's floor film): drawn here,
    * plain, with the names and the children the service asks for (RECONSTRUCTED looks).
    */
   public class TowerArt
   {
      public static const FONT:String = "宋体";

      public static function text(name:String, x:Number, y:Number, w:Number, h:Number = 20, size:int = 12, color:uint = 0xFFFFFF, html:Boolean = false):TextField
      {
         var t:TextField = new TextField();
         t.name = name;
         t.x = x;
         t.y = y;
         t.width = w;
         t.height = h;
         t.selectable = false;
         t.multiline = html;
         t.wordWrap = html;
         t.defaultTextFormat = new TextFormat(FONT, size, color, true);
         return t;
      }

      public static function label(s:String, x:Number, y:Number, color:uint = 0xFFE9A8):TextField
      {
         var t:TextField = text("", x, y, 100, 20, 12, color);
         t.autoSize = TextFieldAutoSize.LEFT;
         t.text = s;
         t.mouseEnabled = false;
         return t;
      }

      private static function face(s:String, w:Number, h:Number, fill:uint):Sprite
      {
         var sp:Sprite = new Sprite();
         sp.graphics.lineStyle(2, 0x5A3A12);
         sp.graphics.beginFill(fill);
         sp.graphics.drawRoundRect(0, 0, w, h, 12, 12);
         sp.graphics.endFill();
         var t:TextField = text("", 0, (h - 18) / 2, w, 20, 12, 0x4A2A00);
         t.defaultTextFormat = new TextFormat(FONT, 12, 0x4A2A00, true, null, null, null, null, "center");
         t.text = s;
         sp.addChild(t);
         return sp;
      }

      public static function button(name:String, s:String, x:Number, y:Number, w:Number = 64, h:Number = 26):SimpleButton
      {
         var b:SimpleButton = new SimpleButton(face(s, w, h, 0xFFD966), face(s, w, h, 0xFFE9A0), face(s, w, h, 0xF2C440), face(s, w, h, 0xFFD966));
         b.name = name;
         b.x = x;
         b.y = y;
         return b;
      }

      /** A dark box for a bar of buttons and numbers. */
      public static function box(w:Number, h:Number):Shape
      {
         var s:Shape = new Shape();
         s.graphics.lineStyle(2, 0xC99A3A);
         s.graphics.beginFill(0x000000, 0.55);
         s.graphics.drawRoundRect(0, 0, w, h, 14, 14);
         s.graphics.endFill();
         return s;
      }

      /** A button of a 亚比 (the floor's 亚比, a trainer): its big picture (peticon/peticon<race>'s _L), on its feet. */
      public static function petButton(target:SimpleButton, race:int):void
      {
         // The hit area apart: a state object the button also tests hits with is taken off the screen by Ruffle.
         var hit:Shape = new Shape();
         hit.graphics.beginFill(0, 0);
         hit.graphics.drawRect(-60, -120, 120, 120);
         hit.graphics.endFill();
         var sp:Sprite = new Sprite();
         target.upState = sp;
         target.overState = sp;
         target.downState = sp;
         target.hitTestState = hit;
         target.useHandCursor = true;
         ResScheduler.getResource("peticon/peticon" + race, function(d:*, dom:* = null):void
         {
            var pic:DisplayObject = d as DisplayObject;
            if (pic == null) return;
            var r:Rectangle = pic.getBounds(pic);
            var k:Number = Math.min(1.5, 120 / Math.max(1, r.width, r.height));
            pic.scaleX = pic.scaleY = k;
            pic.x = -(r.x + r.width / 2) * k;
            pic.y = -(r.y + r.height) * k;
            // New state objects, now that the picture is in (Ruffle shows a state as it was when given: the same
            // object given again is not drawn anew).
            var shown:Sprite = new Sprite();
            shown.addChild(pic);
            target.upState = shown;
            target.overState = shown;
            target.downState = shown;
         }, "mmo.pet.peticon" + race + "_L");
      }
   }
}
