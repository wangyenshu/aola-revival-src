package mmo.herotower.woodtower
{
   import flash.display.Sprite;
   import mmo.revival.tower.TowerArt;

   /**
    * REVIVAL. 幻木迷宫's bar (its art file is lost): the floor and the time, 背包, 仓库, 祝福, 离开 and the 星币 door
    * (WoodButtonControl's names).
    */
   public class BtnControlSprite extends Sprite
   {
      public function BtnControlSprite()
      {
         super();
         x = 740;
         y = 8;
         addChild(TowerArt.box(210, 150));
         addChild(TowerArt.label("层数", 10, 8));
         addChild(TowerArt.text("txtLayer", 90, 8, 110));
         addChild(TowerArt.label("用时", 10, 30));
         addChild(TowerArt.text("txtMin", 90, 30, 30));
         addChild(TowerArt.label("分", 122, 30));
         addChild(TowerArt.text("txtSec", 140, 30, 30));
         addChild(TowerArt.label("秒", 172, 30));
         addChild(TowerArt.button("btnPackage", "背包", 10, 58));
         addChild(TowerArt.button("btnStorage", "仓库", 76, 58));
         addChild(TowerArt.button("btnBuff", "祝福", 142, 58));
         addChild(TowerArt.button("btnStarCoin", "星币开门", 10, 90, 96));
         addChild(TowerArt.button("btnQuit", "离开", 120, 90));
      }
   }
}
