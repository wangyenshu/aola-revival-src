package mmo.play.activity.helper
{
   import flash.display.MovieClip;

   /** REVIVAL. The later play.swf's SchedulerBar_Helper: a bar's frame for value of total. */
   public class SchedulerBar_Helper
   {
      public static function setScheduler(mc:MovieClip, total:int, value:int):void
      {
         var f:int = total > 0 ? value * (mc.totalFrames - 1) / total + 1 : 1;
         mc.gotoAndStop(f);
      }
   }
}
