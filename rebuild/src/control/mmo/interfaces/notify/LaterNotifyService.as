package mmo.interfaces.notify
{
   import mmo.interfaces.ServiceContainer;

   /**
    * REVIVAL. LaterNotify on the 2013 NotifyService: a notice of a countdown is left out (the 2013
    * notices have none, and the notice strip, baseservice/notifyview, is lost), and so is one of a later kind
    * (LaterMessageType); the others, and taking a notice away, go to the 2013 service.
    */
   public class LaterNotifyService implements LaterNotify
   {
      public static const instance:LaterNotifyService = new LaterNotifyService();

      private static function real():INotifyService
      {
         try
         {
            return ServiceContainer.getService(INotifyService) as INotifyService;
         }
         catch (e:Error) {}
         return null;
      }

      public function addNotifyMessage(data:Object, type:int, key:String = null, count:int = 1, cd:int = 0):void
      {
         var s:INotifyService = real();
         if (s != null && cd <= 0 && type <= LaterMessageType.LAST_2013) s.addNotifyMessage(data, type, key, count);
      }

      public function removeNotify(key:String):void
      {
         var s:INotifyService = real();
         if (s != null) s.removeNotify(key);
      }

      public function contain(key:String):Boolean
      {
         var s:INotifyService = real();
         return s != null && s.contain(key);
      }
   }
}
