package mmo.play.activity.helper
{
   /**
    * REVIVAL. The later play.swf's AntiAddition_Helper (防沉迷's checks before a fight or a 奖励): the
    * revival keeps no 防沉迷 time, so nothing stops the player (false: go on).
    */
   public class AntiAddition_Helper
   {
      public static function checkAntiFightAddiction(msg:String = null):Boolean { return false; }
      public static function checkAntiAddiction(msg:String = null):Boolean { return false; }
      public static function checkHalfAntiAddiction(msg:String = null):Boolean { return false; }
      public static function checkHalfShowConfirmDialog(okCallback:Function = null, cancelCallback:Function = null, msg:String = null):Boolean { return false; }
   }
}
