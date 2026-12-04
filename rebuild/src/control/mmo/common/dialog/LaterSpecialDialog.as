package mmo.common.dialog
{
   /**
    * REVIVAL. The later SpecialMessageDialog's 星币 message (无双神兵塔's 星币力量, weapontower/weapontoweroutsidepanel:
    * "很抱歉，你的星币余额不足"): the 2013 class has no NOT_ENOUGH_XINGBI and shows its special dialogs from a module the
    * game lacks (dialogextension), so the panel's SpecialMessageDialog is renamed to this one (rebuild/build/all.sh),
    * which shows the words as a plain failure.
    */
   public class LaterSpecialDialog
   {
      public static const NOT_ENOUGH_XINGBI:String = "notEnoughXingbi";

      public static function showSpecialMessageDialog(type:String, msg:String):void
      {
         NewDialog.showFailMessage(msg);
      }
   }
}
