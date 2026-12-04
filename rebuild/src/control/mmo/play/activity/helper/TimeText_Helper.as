package mmo.play.activity.helper
{
   import flash.display.MovieClip;
   import flash.text.TextField;

   /**
    * REVIVAL (aola-revival). The later engine's TimeText_Helper, as far as 酷跑星世界 uses it:
    * setShortTime(field, seconds) writes "mm:ss" (the time to the next 星星能量, ParkourMainLoveUI).
    * And setLongTimeMc(mc, seconds, hours), the time in the digit clips mcNum0, mcNum1 … of a clip,
    * left to right (骇客小黑数字迷阵's wait, numbermazepanel's _mcCDTime: mm:ss, or hh:mm:ss where it has
    * six); a digit clip's frames are 1–9 and then 0 (its tenth). RECONSTRUCTED from that clip. And
    * setLongTime(field, seconds), "hh:mm:ss".
    */
   public class TimeText_Helper
   {
      public static function setShortTime(field:TextField, seconds:int):void
      {
         if (field != null) field.text = getShortTimeString(seconds);
      }

      public static function getShortTimeString(seconds:int):String
      {
         if (seconds < 0) seconds = 0;
         return two(int(seconds / 60)) + ":" + two(seconds % 60);
      }

      public static function setLongTimeMc(mc:MovieClip, seconds:int, hours:Boolean = false):void
      {
         if (mc == null) return;
         if (seconds < 0) seconds = 0;
         var parts:Array = hours && mc.getChildByName("mcNum5") != null
            ? [int(seconds / 3600) % 100, int(seconds / 60) % 60, seconds % 60]
            : [Math.min(99, int(seconds / 60)), seconds % 60];
         var i:int = 0;
         for each (var n:int in parts)
         {
            for each (var d:int in [int(n / 10), n % 10])
            {
               var digit:MovieClip = mc.getChildByName("mcNum" + i++) as MovieClip;
               if (digit != null) digit.gotoAndStop(d == 0 ? 10 : d);
            }
         }
      }

      /** "hh:mm:ss" (光翼联盟's 炼金师熔炉: the time left of what a slot makes, up to 300 minutes). RECONSTRUCTED. */
      public static function setLongTime(field:TextField, seconds:int):void
      {
         if (seconds < 0) seconds = 0;
         if (field != null) field.text = two(int(seconds / 3600)) + ":" + two(int(seconds / 60) % 60) + ":" + two(seconds % 60);
      }

      private static function two(n:int):String
      {
         return n < 10 ? "0" + n : String(n);
      }
   }
}
