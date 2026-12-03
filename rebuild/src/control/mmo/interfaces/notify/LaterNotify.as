package mmo.interfaces.notify
{
   /**
    * REVIVAL. The later INotifyService, whose addNotifyMessage takes a fifth argument, the
    * countdown of a notice (a rest that ends: 炼狱战狮's 辛巴 resting, April 2013, "fightlion_20130418"),
    * which the 2013 NotifyService lacks (Error #1063: its four arguments). The build renames
    * INotifyService (and its methods' namespace) to LaterNotify in those panels, and ServiceContainer
    * to LaterServices, which hands out LaterNotifyService.
    */
   public interface LaterNotify
   {
      function addNotifyMessage(data:Object, type:int, key:String = null, count:int = 1, cd:int = 0):void;

      function removeNotify(key:String):void;

      function contain(key:String):Boolean;
   }
}
