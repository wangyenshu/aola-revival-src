package mmo.interfaces.pet.data
{
   /**
    * REVIVAL. The later client's service of a 亚比's 战斗力 (not in the January 2013 libraries):
    * 剑圣太白's panel for a first 亚比 under Lv100 (activity130620/taibai, TBLVBelow100Panel) types
    * a variable with it, and Flash does not run a method whose types it cannot find. Only the type
    * is here: no service answers it, so its 战斗力 button (btnHowTo) opens nothing.
    */
   public interface IPetBattleEffDataService
   {
      function showHowToRaiseBattleEffPanel():void;
   }
}
