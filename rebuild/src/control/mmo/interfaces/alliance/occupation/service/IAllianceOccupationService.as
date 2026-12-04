package mmo.interfaces.alliance.occupation.service
{
   import mmo.interfaces.alliance.occupation.data.AllianceOccupationUserData;

   /**
    * REVIVAL. The later service of 光翼联盟's 公会 (December 2013), which the 2013 interfaces lack: the 公会 one has joined
    * ("hadJoinOccpation" as the panels spell it), one's level in it, and its panels (getOccupationProxy). play.swf's
    * LaterAllianceOccupation is it.
    */
   public interface IAllianceOccupationService
   {
      function hadJoinOccpation(type:int):Boolean;

      function getMyAllianceOccupationData(type:int):AllianceOccupationUserData;

      function getOccupationProxy(type:int):*;
   }
}
