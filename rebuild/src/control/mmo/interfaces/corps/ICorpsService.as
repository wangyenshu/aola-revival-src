package mmo.interfaces.corps
{
   /**
    * LATER. The later interfaces' ICorpsService (兵团, of the later years), as far as 黑翼社's 雷霆挑战
    * and 万钧挑战 (activity131128) ask it: whether the player is in a 兵团 (GetTeamBuffPanel shows
    * 邀请伙伴 or 加入兵团 by it). LaterServices hands out LaterCorps.
    */
   public interface ICorpsService
   {
      function hadJoinCorps():Boolean;
   }
}
