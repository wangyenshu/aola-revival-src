package mmo.herotower.watertower
{
   import flash.display.SimpleButton;
   import mmo.revival.tower.TowerArt;

   /** REVIVAL. 冰晶巨塔's trainer 5, shown by a water 亚比 (502) (its art file is lost: TowerArt). */
   public class WaterTowerNpc_5 extends SimpleButton
   {
      public function WaterTowerNpc_5()
      {
         super();
         TowerArt.petButton(this, 502);
      }
   }
}
