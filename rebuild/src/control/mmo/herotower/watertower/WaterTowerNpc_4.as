package mmo.herotower.watertower
{
   import flash.display.SimpleButton;
   import mmo.revival.tower.TowerArt;

   /** REVIVAL. 冰晶巨塔's trainer 4, shown by a water 亚比 (1213) (its art file is lost: TowerArt). */
   public class WaterTowerNpc_4 extends SimpleButton
   {
      public function WaterTowerNpc_4()
      {
         super();
         TowerArt.petButton(this, 1213);
      }
   }
}
