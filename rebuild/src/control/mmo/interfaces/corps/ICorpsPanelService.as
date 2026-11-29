package mmo.interfaces.corps
{
   /**
    * LATER. The later interfaces' ICorpsPanelService, as far as 雷霆挑战's and 万钧挑战's 轰鸣之力
    * panel asks it (its 邀请伙伴 and 加入兵团). LaterServices hands out LaterCorps.
    */
   public interface ICorpsPanelService
   {
      function showCorpsTalkPanelAndSay(words:String, channel:int):void;
      function showCorpsRecommendPanel():void;
   }
}
