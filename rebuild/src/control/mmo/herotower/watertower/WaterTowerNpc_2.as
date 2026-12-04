package mmo.herotower.watertower
{
   import flash.display.SimpleButton;
   import mmo.revival.tower.TowerArt;

   /** REVIVAL. 冰晶巨塔's trainer 2, shown by a water 亚比 (96) (its art file is lost: TowerArt). */
   public class WaterTowerNpc_2 extends SimpleButton
   {
      public function WaterTowerNpc_2()
      {
         super();
         TowerArt.petButton(this, 96);
      }
   }
}
