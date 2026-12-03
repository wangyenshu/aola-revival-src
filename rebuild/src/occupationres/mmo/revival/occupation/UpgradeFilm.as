package mmo.revival.occupation
{
   import flash.display.GradientType;
   import flash.display.MovieClip;
   import flash.display.Shape;
   import flash.display.Sprite;
   import flash.events.Event;
   import flash.filters.DropShadowFilter;
   import flash.filters.GlowFilter;
   import flash.geom.Matrix;
   import flash.text.TextField;
   import flash.text.TextFieldAutoSize;
   import flash.text.TextFormat;

   /**
    * REBUILT: a stand-in for the 亚比协会's lost 晋升 films (occupation/taskpanel3res1–5, UpgradeMovie1–5).
    * TaskPanel3 plays the film of the rank reached, waits for its last frame and then shows the
    * 晋升奖励; without the film it waited for ever. Bound to an empty sprite of FRAMES frames
    * (tools/blank_sprites.py), so the panel's frame script finds its timeline: the rank's name, in the
    * words of the 晋升奖励 panel ("晋升到…"), grows in, stays and fades. The film is loaded into an
    * ApplicationDomain of its own: it uses nothing but flash.*.
    */
   public class UpgradeFilm extends MovieClip
   {
      public static const FRAMES:int = 60;
      private static const CX:Number = 480;
      private static const CY:Number = 270;

      private var holder:Sprite = new Sprite();
      private var rays:Shape = new Shape();

      public function UpgradeFilm(title:String)
      {
         super();
         var dim:Shape = new Shape();
         dim.graphics.beginFill(0x000000, 0.35);
         dim.graphics.drawRect(0, 0, 960, 560);
         dim.graphics.endFill();
         addChild(dim);
         holder.x = CX;
         holder.y = CY;
         addChild(holder);
         for (var i:int = 0; i < 12; i++)
         {
            var a:Number = i * Math.PI / 6;
            rays.graphics.beginFill(0xFFE27A, 0.55);
            rays.graphics.moveTo(0, 0);
            rays.graphics.lineTo(Math.cos(a - 0.12) * 230, Math.sin(a - 0.12) * 230);
            rays.graphics.lineTo(Math.cos(a + 0.12) * 230, Math.sin(a + 0.12) * 230);
            rays.graphics.endFill();
         }
         holder.addChild(rays);
         var plate:Shape = new Shape();
         var m:Matrix = new Matrix();
         m.createGradientBox(360, 120, Math.PI / 2, -180, -60);
         plate.graphics.lineStyle(4, 0xFFFFFF);
         plate.graphics.beginGradientFill(GradientType.LINEAR, [0xFFD24A, 0xF07812], [1, 1], [0, 255], m);
         plate.graphics.drawRoundRect(-180, -60, 360, 120, 40, 40);
         plate.graphics.endFill();
         plate.filters = [new DropShadowFilter(3, 90, 0x6B2E00, 0.6, 8, 8)];
         holder.addChild(plate);
         var up:TextField = label(20, 0xFFFFFF);
         up.text = "晋升到";
         up.x = -up.width / 2;
         up.y = -50;
         holder.addChild(up);
         var rank:TextField = label(36, 0xFFF6C8);
         rank.text = title;
         rank.x = -rank.width / 2;
         rank.y = -20;
         holder.addChild(rank);
         addEventListener(Event.ENTER_FRAME, onFrame);
         onFrame(null);
      }

      private static function label(size:int, color:uint):TextField
      {
         var t:TextField = new TextField();
         t.defaultTextFormat = new TextFormat("SimSun", size, color, true);
         t.autoSize = TextFieldAutoSize.LEFT;
         t.selectable = false;
         t.mouseEnabled = false;
         t.filters = [new GlowFilter(0x9C4A00, 1, 4, 4, 6)];
         return t;
      }

      private function onFrame(e:Event):void
      {
         var f:int = currentFrame;
         var grow:Number = Math.min(1, f / 10);
         holder.scaleX = holder.scaleY = 0.3 + 0.7 * grow + (f < 14 ? 0.12 * Math.sin(Math.PI * Math.min(1, f / 14)) : 0);
         rays.rotation = f * 3;
         alpha = f > totalFrames - 10 ? Math.max(0, (totalFrames - f) / 10) : 1;
         if (f >= totalFrames) removeEventListener(Event.ENTER_FRAME, onFrame);
      }
   }
}
