package mmo.play.activityfollow
{
   /**
    * REVIVAL. The later manager of the figures that follow a player in an activity (大战星空间's floors hide
    * them and show them again): the 2013 game has none, so there is nothing to hide.
    */
   public class ActFollowPlayerManager
   {
      private static var _instance:ActFollowPlayerManager;

      public static function instance():ActFollowPlayerManager
      {
         if (_instance == null) _instance = new ActFollowPlayerManager();
         return _instance;
      }

      public function setFollowAllVisible(visible:Boolean):void
      {
      }
   }
}
