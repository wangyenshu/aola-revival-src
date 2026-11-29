package mmo.util.component.artnumber
{
   import flash.display.MovieClip;
   import flash.utils.Dictionary;

   /**
    * REVIVAL. The 2013 ArtNumberManager (util library) with the later setAlignNumbers, which 天启七星's
    * panels and 廉贞's game call: the build renames ArtNumberManager to LaterArtNumber in them.
    * setNumber is the 2013 one's. setAlignNumbers (lost): the number's digits in the first clips, the
    * others hidden, the shown ones moved to stand in the middle of the clips' row (RECONSTRUCTED).
    */
   public class LaterArtNumber
   {
      private static const homes:Dictionary = new Dictionary(true);

      public static function setNumber(clips:Array, n:int, showZeros:Boolean = true):void
      {
         ArtNumberManager.setNumber(clips, n, showZeros);
      }

      public static function setAlignNumbers(clips:Array, n:int, center:Boolean = true):void
      {
         if (clips == null || clips.length == 0) return;
         var max:int = Math.pow(10, clips.length) - 1;
         var s:String = String(Math.max(0, Math.min(max, n)));
         var i:int;
         var mc:MovieClip;
         for (i = 0; i < clips.length; i++)
         {
            mc = clips[i] as MovieClip;
            if (mc == null) continue;
            if (homes[mc] == null) homes[mc] = mc.x;
            mc.x = Number(homes[mc]);
            if (i < s.length)
            {
               var d:int = int(s.charAt(i));
               mc.gotoAndStop(d == 0 ? 10 : d);
               mc.visible = true;
            }
            else
            {
               mc.visible = false;
            }
         }
         if (!center || s.length >= clips.length || clips.length < 2) return;
         var first:MovieClip = clips[0] as MovieClip;
         var last:MovieClip = clips[clips.length - 1] as MovieClip;
         var lastShown:MovieClip = clips[s.length - 1] as MovieClip;
         if (first == null || last == null || lastShown == null) return;
         var shift:Number = ((Number(homes[last]) - Number(homes[first])) - (Number(homes[lastShown]) - Number(homes[first]))) / 2;
         for (i = 0; i < s.length; i++)
         {
            mc = clips[i] as MovieClip;
            if (mc != null) mc.x = Number(homes[mc]) + shift;
         }
      }
   }
}
