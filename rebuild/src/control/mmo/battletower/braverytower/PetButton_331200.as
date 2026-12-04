package mmo.battletower.braverytower
{
   import flash.display.SimpleButton;
   import mmo.revival.battletower.BattleTowerArt;

   /** REVIVAL. 勇士之塔's 亚比 331200 (its art file is lost: BattleTowerArt). */
   public class PetButton_331200 extends SimpleButton
   {
      public function PetButton_331200()
      {
         super();
         BattleTowerArt.pet(this, 331200);
      }
   }
}
