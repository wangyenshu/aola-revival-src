package mmo.herotower.watertower
{
   import flash.display.SimpleButton;
   import mmo.revival.tower.TowerArt;

   /** REVIVAL. 冰晶巨塔's trainer 3, shown by a water 亚比 (715) (its art file is lost: TowerArt). */
   public class WaterTowerNpc_3 extends SimpleButton
   {
      public function WaterTowerNpc_3()
      {
         super();
         TowerArt.petButton(this, 715);
      }
   }
}
