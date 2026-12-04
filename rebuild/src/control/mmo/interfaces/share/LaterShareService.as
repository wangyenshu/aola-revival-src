package mmo.interfaces.share
{
   import mmo.common.dialog.NewDialog;

   /**
    * REVIVAL. LaterShare for the 2013 client: the web sites the later 分享 posted to are gone, so the
    * 分享 is not made (its reward not asked); a 分享 the 奥拉 asks for is told so, in the words the
    * revival gives a function not yet back (ScenePatches' soon).
    */
   public class LaterShareService implements LaterShare
   {
      private static var one:LaterShareService;

      public static function get instance():LaterShareService
      {
         return one ||= new LaterShareService();
      }

      public function showSharePanelOfActivity(data:Object):void
      {
         // The share an activity opens by itself at its end (with its reward, mcReward: 究极天天's) is
         // left unsaid; one the 奥拉 asks for (召集伙伴) is answered.
         var d:LaterShareData = data as LaterShareData;
         if (d != null && d.mcReward != null) return;
         NewDialog.showMessage("这个功能还在修复中哦！");
      }
   }
}
