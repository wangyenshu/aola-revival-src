package mmo.interfaces.pet.fight
{
   import flash.events.EventDispatcher;
   import mmo.interfaces.pet.data.PermitInfo;

   /**
    * REVIVAL. IPetRingFunctionPermit (the 擂台's limits on a 亚比's functions, of the lost fightring module)
    * for later panels that ask it of ServiceContainer.getService at once, before that module has ever been
    * loaded (永夜三巨头's MainPanel keeps it and asks nothing of it): no limits known.
    */
   public class LaterFunctionPermit extends EventDispatcher implements IPetRingFunctionPermit
   {
      private static var _instance:LaterFunctionPermit;

      public static function get instance():LaterFunctionPermit
      {
         if (_instance == null) _instance = new LaterFunctionPermit();
         return _instance;
      }

      public function getPermitInfoByFunctionId(id:int):PermitInfo
      {
         return null;
      }
   }
}
