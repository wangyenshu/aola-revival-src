package mmo.herotower.watertower
{
   import flash.display.SimpleButton;
   import mmo.revival.tower.TowerArt;

   /** REVIVAL. 冰晶巨塔's trainer 1, shown by a water 亚比 (73) (its art file is lost: TowerArt). */
   public class WaterTowerNpc_1 extends SimpleButton
   {
      public function WaterTowerNpc_1()
      {
         super();
         TowerArt.petButton(this, 73);
      }
   }
}
