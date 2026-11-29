package mmo.interfaces.corps
{
   import mmo.common.dialog.NewDialog;

   /**
    * REVIVAL. ICorpsService and ICorpsPanelService for the panels of November 2013: there is no 兵团
    * in this world (no player is in one), so its panels say so; a team is made with the bar's 组队.
    */
   public class LaterCorps implements ICorpsService, ICorpsPanelService
   {
      private static var _instance:LaterCorps;

      public static function get instance():LaterCorps
      {
         if (_instance == null) _instance = new LaterCorps();
         return _instance;
      }

      public function hadJoinCorps():Boolean
      {
         return false;
      }

      public function showCorpsTalkPanelAndSay(words:String, channel:int):void
      {
         showCorpsRecommendPanel();
      }

      public function showCorpsRecommendPanel():void
      {
         NewDialog.showFailMessage("这里还没有兵团哦！点击下方的“组队”，和小伙伴组成队伍吧！");
      }
   }
}
