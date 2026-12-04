package mmo.interfaces.dailyqueue
{
   import flash.events.EventDispatcher;

   /**
    * REVIVAL. The later IDailyQueue's getCommandData, which the 2013 interface lacks: 伊乐's 六龙试炼 (December 2013,
    * activityres/activity131226/yile, GameEntranceHandler) asks it whether 伊乐 is taken along ("YileCommand") before
    * each 试炼. LaterServices hands this out for IDailyQueue to the panels whose ServiceContainer is renamed. No
    * command's data is kept here: the panel then takes 伊乐 along itself (131227DemonTrial_f), as when it was not.
    */
   public class LaterDailyQueue extends EventDispatcher implements IDailyQueue
   {
      /** The later IDailyQueue's namespace: its method the 2013 interface lacks is called in it. */
      public namespace later = "mmo.interfaces.dailyqueue:IDailyQueue";

      private static var _instance:LaterDailyQueue;

      public static function get instance():LaterDailyQueue
      {
         if (_instance == null) _instance = new LaterDailyQueue();
         return _instance;
      }

      public function init():void
      {
      }

      later function getCommandData(key:String):*
      {
         return null;
      }

      public function getCommandData(key:String):*
      {
         return null;
      }
   }
}
