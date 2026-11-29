package mmo.interfaces.pet.data
{
   /**
    * REVIVAL. The later client's service of a 亚比's 战斗力 (not in the January 2013 libraries).
    * 剑圣太白's panel for a first 亚比 under Lv100 (activity130620/taibai, TBLVBelow100Panel) types
    * a variable with it; 天启七星's panels show the star's 战斗力 with getPetBattleEffectiveness
    * (LaterPetBattleEff, handed out by LaterServices: the 2013 ServiceContainer has no such service).
    */
   public interface IPetBattleEffDataService
   {
      function getPetBattleEffectiveness(info:PetBriefInfo):int;
      function showHowToRaiseBattleEffPanel(callback:Function = null):void;
      function getPetMaxBattleEffectiveness(info:PetBriefInfo):int;
      function getPetMaxBattleEffectivenessByRaceId(raceId:int):int;
   }
}
