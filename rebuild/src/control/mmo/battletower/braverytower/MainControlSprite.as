package mmo.battletower.braverytower
{
   import flash.display.Sprite;
   import mmo.revival.battletower.BattleTowerArt;

   /** REVIVAL. 勇士之塔's bar (its art file is lost: BattleTowerArt). */
   public class MainControlSprite extends Sprite
   {
      public function MainControlSprite()
      {
         super();
         BattleTowerArt.bar(this);
      }
   }
}
