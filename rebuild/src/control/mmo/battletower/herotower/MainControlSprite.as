package mmo.battletower.herotower
{
   import flash.display.Sprite;
   import mmo.revival.battletower.BattleTowerArt;

   /** REVIVAL. 英雄之塔's bar (its art file is lost: BattleTowerArt). */
   public class MainControlSprite extends Sprite
   {
      public function MainControlSprite()
      {
         super();
         BattleTowerArt.bar(this);
      }
   }
}
