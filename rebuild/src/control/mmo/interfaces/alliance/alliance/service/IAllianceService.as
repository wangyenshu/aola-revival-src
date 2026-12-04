package mmo.interfaces.alliance.alliance.service
{
   import flash.events.IEventDispatcher;
   import mmo.interfaces.alliance.alliance.data.AllianceUserData;

   /**
    * REVIVAL. The later service of 光翼联盟 (December 2013), which the 2013 interfaces lack: whether one has joined a 联盟,
    * one's 联盟, joining and 转换联盟 (answered by AllianceServiceEvent). The panels (alliance/alliancepanel, the 公会's)
    * ask for it through LaterHub; play.swf's LaterAlliance is it. ("changeAlliacne" as the panels spell it.)
    */
   public interface IAllianceService extends IEventDispatcher
   {
      function hadJoinAlliance():Boolean;

      function getMyAllianceData():AllianceUserData;

      function joinAlliance(camp:int):void;

      function changeAlliacne(camp:int):void;
   }
}
