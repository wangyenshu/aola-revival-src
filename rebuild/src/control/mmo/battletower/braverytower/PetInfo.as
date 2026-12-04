package mmo.battletower.braverytower
{
   import flash.display.Sprite;
   import mmo.revival.battletower.BattleTowerArt;

   /** REVIVAL. 勇士之塔's card of a layer's 亚比 (its art file is lost: BattleTowerArt). */
   public class PetInfo extends Sprite
   {
      public function PetInfo()
      {
         super();
         BattleTowerArt.info(this);
      }
   }
}
