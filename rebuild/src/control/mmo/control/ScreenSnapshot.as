package mmo.control
{
   import flash.display.BitmapData;
   import flash.display.BitmapDataChannel;
   import flash.display.DisplayObject;
   import flash.display.DisplayObjectContainer;
   import flash.external.ExternalInterface;
   import flash.filters.ColorMatrixFilter;
   import flash.geom.Matrix;
   import flash.geom.Point;
   import flash.geom.Rectangle;
   import flash.utils.ByteArray;
   import mmo.loader.layer.LayerManager;
   import mmo.revival.RBase64;
   import mmo.revival.RLog;

   /**
    * REVIVAL. The game's screen for the page's 屏幕翻译 (web/translate.js, which reads its Chinese with
    * tesseract.js): revivalSnapshot(scale) draws what shows at scale × (the text sharper for the reading),
    * in grey, its three thirds side by side packed into the red, green and blue of one picture a third as
    * wide (one byte a pixel), zlib, base64: "width,height,base64". Not in the 2013 game.
    */
   public class ScreenSnapshot
   {
      private static const W:int = 960;
      private static const H:int = 560;
      /** The grey of a colour (its luminance, ITU-R 601). */
      private static const GREY:Array = [0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0.299, 0.587, 0.114, 0, 0, 0, 0, 0, 1, 0];

      public static function install():void
      {
         if (!ExternalInterface.available) return;
         try
         {
            ExternalInterface.addCallback("revivalSnapshot", function(scale:Number = 2):String
            {
               try { return snapshot(scale); }
               catch (e:Error) { RLog.error("snapshot", e); }
               return "";
            });
         }
         catch (e:Error)
         {
            RLog.error("snapshot", e);
         }
      }

      public static function snapshot(scale:Number = 2):String
      {
         scale = Math.max(1, Math.min(3, scale || 2));
         var w:int = Math.ceil(W * scale);
         var h:int = Math.ceil(H * scale);
         var third:int = Math.ceil(w / 3);
         var shot:BitmapData = new BitmapData(third * 3, h, false, 0xFFFFFF);
         var top:DisplayObjectContainer = LayerManager.stage;
         // What the stage holds, each as it shows (a hidden one is not drawn).
         for (var i:int = 0; top != null && i < top.numChildren; i++)
         {
            var d:DisplayObject = top.getChildAt(i);
            if (!d.visible) continue;
            var m:Matrix = d.transform.matrix.clone();
            m.scale(scale, scale);
            shot.draw(d, m, d.transform.colorTransform, d.blendMode, null, true);
         }
         shot.applyFilter(shot, shot.rect, new Point(), new ColorMatrixFilter(GREY));
         var packed:BitmapData = new BitmapData(third, h, false, 0);
         var into:Array = [BitmapDataChannel.RED, BitmapDataChannel.GREEN, BitmapDataChannel.BLUE];
         for (var k:int = 0; k < 3; k++)
            packed.copyChannel(shot, new Rectangle(k * third, 0, third, h), new Point(), BitmapDataChannel.RED, into[k]);
         shot.dispose();
         var bytes:ByteArray = packed.getPixels(packed.rect);
         packed.dispose();
         bytes.compress();
         return third * 3 + "," + h + "," + RBase64.encode(bytes);
      }
   }
}
