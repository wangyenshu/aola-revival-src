package mmo.weapontower
{
   import flash.display.Sprite;
   import mmo.revival.weapontower.WeaponTowerArt;

   /** REVIVAL. 刃之塔's bar (its art file is lost: WeaponTowerArt). */
   public class BtnControlSprite_1 extends Sprite
   {
      public function BtnControlSprite_1()
      {
         super();
         WeaponTowerArt.bar(this, 1);
      }
   }
}
