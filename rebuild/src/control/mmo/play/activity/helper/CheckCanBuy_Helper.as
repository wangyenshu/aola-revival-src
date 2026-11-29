package mmo.play.activity.helper
{
   import mmo.common.dialog.NewDialog;
   import mmo.common.user.UserInfo;

   /**
    * LATER (2014; RECONSTRUCTED): the later engine's check before a buy with 星币 (type 0), which
    * 断海流玄武's 重新抽取 asks (activity140926/superturtle): enough, true; else says so, false.
    */
   public class CheckCanBuy_Helper
   {
      public static function check(type:int, price:int):Boolean
      {
         if (type == 0 && UserInfo.xingbi < price)
         {
            NewDialog.showFailMessage("你的星币不足哦！");
            return false;
         }
         return true;
      }
   }
}
