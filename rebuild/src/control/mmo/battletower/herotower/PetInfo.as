package mmo.battletower.herotower
{
   import flash.display.Sprite;
   import mmo.revival.battletower.BattleTowerArt;

   /** REVIVAL. 英雄之塔's card of a layer's 亚比 (its art file is lost: BattleTowerArt). */
   public class PetInfo extends Sprite
   {
      public function PetInfo()
      {
         super();
         BattleTowerArt.info(this);
      }
   }
}
