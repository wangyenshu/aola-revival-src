package mmo.interfaces.pet.data
{
   import mmo.common.dialog.NewDialog;

   /**
    * REVIVAL. A 亚比's 战斗力 for the later panels (IPetBattleEffDataService; LaterServices hands it
    * out). The 战斗力 of 2013 was counted by the lost server (petbattleeff, March 2013) and the later
    * client's formula is lost with its service: RECONSTRUCTED as its six numbers added (体力, 攻击,
    * 防御, 特攻, 特防, 速度), as the server counts it for the panels' own numbers (apocstars.ts).
    */
   public class LaterPetBattleEff implements IPetBattleEffDataService
   {
      private static var _instance:LaterPetBattleEff;

      public static function get instance():LaterPetBattleEff
      {
         if (_instance == null) _instance = new LaterPetBattleEff();
         return _instance;
      }

      public function getPetBattleEffectiveness(info:PetBriefInfo):int
      {
         if (info == null) return 0;
         var d:PetDetailedInfo = info as PetDetailedInfo;
         if (d != null && d.max != null)
         {
            return int(d.max.hp) + int(d.max.attack) + int(d.max.defence) + int(d.max.specialAttack) + int(d.max.specialDefence) + int(d.max.speed);
         }
         // A brief view only: its 体力 and 25 a level for the other five (RECONSTRUCTED).
         return int(info.maxHp) + 25 * int(info.level);
      }

      public function getPetMaxBattleEffectiveness(info:PetBriefInfo):int
      {
         return getPetBattleEffectiveness(info);
      }

      public function getPetMaxBattleEffectivenessByRaceId(raceId:int):int
      {
         return 0;
      }

      public function showHowToRaiseBattleEffPanel(callback:Function = null):void
      {
         NewDialog.showMessage("提升亚比的等级、天赋和学习力，就能提升它的战斗力哦！");
         if (callback != null) callback();
      }
   }
}
