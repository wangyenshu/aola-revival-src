package mmo.revival.alliance
{
   import flash.events.EventDispatcher;
   import mmo.framework.comm.ExtMap;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.interfaces.alliance.alliance.data.AllianceUserData;
   import mmo.interfaces.alliance.alliance.service.AllianceServiceEvent;
   import mmo.interfaces.alliance.alliance.service.IAllianceService;

   /**
    * REVIVAL. The later IAllianceService of 光翼联盟 (December 2013; the later client's main code, lost; the
    * alliance/allianceservice the CDN has is empty). The server keeps one's 联盟 (alliance.ts): LeagueExtension LE_13 tells
    * it at start and after a change, LE_1 joins, LE_2 is 转换联盟 (their numbers RECONSTRUCTED). The panels (renamed to
    * LaterHub) get this through LaterServices.
    *
    * LeagueExtension has no number in the 2013 ExtMap (nor in that of September 2014): install gives it 80, free in
    * both, so the panels' LE_ commands reach the server by name (it answers them as StartupExtension too).
    */
   public class LaterAlliance extends EventDispatcher implements IAllianceService
   {
      public static const instance:LaterAlliance = new LaterAlliance();
      public static const EXT:String = "LeagueExtension";
      public static const EXT_ID:int = 80;

      private var data:AllianceUserData = new AllianceUserData();
      /** 公会 levels (−1 not joined) and 熟练度, as LE_13 tells them. */
      private var occupations:Array = [-1, -1];
      private var occupationExps:Array = [0, 0];
      private var listening:Boolean = false;

      public static function install():void
      {
         try
         {
            var em:Object = ExtMap.getExtMap();
            if (em[EXT] == null) em[EXT] = EXT_ID;
         }
         catch (e:Error) {}
         instance.refresh();
      }

      /** Ask the server for one's 联盟 again (after a 公会's work changes the 贡献). */
      public function refresh():void
      {
         // Kept listening: the 公会's commands send LE_13 before their own answer when the 熟练度 or level changes, so the
         // panels read the new numbers in their answer's handler.
         if (!listening) SocketClient.instance.addEventListener("LE_13", onState);
         listening = true;
         SocketClient.instance.sendXtMessage(EXT, "LE_13", {});
      }

      private function onState(e:SocketClientEvent):void
      {
         var p:Object = e.params;
         var before:Array = occupations;
         data = new AllianceUserData();
         data.camp = int(p.c);
         data.contribute = int(p.ct);
         data.joinTime = Number(p.jt);
         if (p.ol is Array) occupations = (p.ol as Array).concat();
         if (p.oe is Array) occupationExps = (p.oe as Array).concat();
         for (var t:int = 0; t < occupations.length; t++)
         {
            if (int(before[t]) > 0 && int(occupations[t]) > int(before[t])) LaterAllianceOccupation.instance.leveledUp(t, int(occupations[t]));
         }
         dispatchEvent(new AllianceServiceEvent(AllianceServiceEvent.onAllianceDataChange, p));
      }

      public function occupationExp(type:int):int
      {
         return type >= 0 && type < occupationExps.length ? int(occupationExps[type]) : 0;
      }

      public function occupationLevel(type:int):int
      {
         return type >= 0 && type < occupations.length ? int(occupations[type]) : -1;
      }

      public function hadJoinAlliance():Boolean
      {
         return data.camp >= 0;
      }

      public function getMyAllianceData():AllianceUserData
      {
         return data;
      }

      public function joinAlliance(camp:int):void
      {
         ask("LE_1", camp, AllianceServiceEvent.onJoinAllianceComplete);
      }

      public function changeAlliacne(camp:int):void
      {
         ask("LE_2", camp, AllianceServiceEvent.onChangeAllianceComplete);
      }

      private function ask(cmd:String, camp:int, done:String):void
      {
         var self:LaterAlliance = this;
         var onAnswer:Function = function(e:SocketClientEvent):void
         {
            SocketClient.instance.removeEventListener(cmd, onAnswer);
            var r:int = int(e.params.r);
            if (r == 1)
            {
               data.camp = camp;
               data.contribute = 0;
               data.joinTime = new Date().time;
            }
            self.dispatchEvent(new AllianceServiceEvent(done, e.params));
            if (r == 1) refresh();
         };
         SocketClient.instance.addEventListener(cmd, onAnswer);
         SocketClient.instance.sendXtMessage(EXT, cmd, {"c": camp});
      }
   }
}
