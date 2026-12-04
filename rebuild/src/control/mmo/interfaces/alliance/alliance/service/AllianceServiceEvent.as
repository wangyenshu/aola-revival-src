package mmo.interfaces.alliance.alliance.service
{
   import flash.events.Event;

   /** REVIVAL. The later IAllianceService's events: a join or a 转换联盟 answered (params.r 1 done). */
   public class AllianceServiceEvent extends Event
   {
      public static const onJoinAllianceComplete:String = "onJoinAllianceComplete";
      public static const onChangeAllianceComplete:String = "onChangeAllianceComplete";
      public static const onAllianceDataChange:String = "onAllianceDataChange";

      public var params:Object;

      public function AllianceServiceEvent(type:String, params:Object = null)
      {
         super(type);
         this.params = params != null ? params : {};
      }

      override public function clone():Event
      {
         return new AllianceServiceEvent(type, params);
      }
   }
}
