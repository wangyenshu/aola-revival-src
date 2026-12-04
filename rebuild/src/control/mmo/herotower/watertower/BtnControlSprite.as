package mmo.herotower.watertower
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import mmo.revival.tower.TowerArt;

   /**
    * REVIVAL. 冰晶巨塔's bar (its art file is lost): the floor, the 亚比 had by 交换 (mcExchange.txtExchangeTimes),
    * 换位, 交换 and 离开 (WaterButtonControl's names).
    */
   public class BtnControlSprite extends Sprite
   {
      public function BtnControlSprite()
      {
         super();
         x = 740;
         y = 8;
         addChild(TowerArt.box(210, 120));
         addChild(TowerArt.label("层数", 10, 8));
         addChild(TowerArt.text("txtLayer", 90, 8, 110));
         var ex:MovieClip = new MovieClip();
         ex.name = "mcExchange";
         ex.addChild(TowerArt.label("交换次数", 10, 30));
         ex.addChild(TowerArt.text("txtExchangeTimes", 90, 30, 110));
         addChild(ex);
         addChild(TowerArt.button("btnSwap", "换位", 10, 60));
         addChild(TowerArt.button("btnExchange", "交换", 76, 60));
         addChild(TowerArt.button("btnQuit", "离开", 142, 60));
      }
   }
}
