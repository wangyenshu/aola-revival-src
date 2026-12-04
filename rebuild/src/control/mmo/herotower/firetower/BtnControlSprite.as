package mmo.herotower.firetower
{
   import flash.display.Sprite;
   import mmo.revival.tower.TowerArt;

   /**
    * REVIVAL. 火焰漩涡's bar (its art file is lost): the floor, its 亚比's level, 属性 and 积分, my 积分, the floors
    * others passed (txtTopInfos), 强化 and 离开 (FireButtonControl's names).
    */
   public class BtnControlSprite extends Sprite
   {
      public function BtnControlSprite()
      {
         super();
         x = 740;
         y = 8;
         addChild(TowerArt.box(210, 230));
         addChild(TowerArt.label("层数", 10, 8));
         addChild(TowerArt.text("txtLayer", 90, 8, 110));
         addChild(TowerArt.label("亚比等级", 10, 30));
         addChild(TowerArt.text("txtPetLv", 90, 30, 110));
         addChild(TowerArt.label("属性", 10, 52));
         addChild(TowerArt.text("txtAttr", 90, 52, 110));
         addChild(TowerArt.label("本层积分", 10, 74));
         addChild(TowerArt.text("txtFloorScore", 90, 74, 110));
         addChild(TowerArt.label("我的积分", 10, 96));
         addChild(TowerArt.text("txtScore", 90, 96, 110));
         addChild(TowerArt.text("txtTopInfos", 10, 120, 190, 66, 12, 0xFFFFFF, true));
         addChild(TowerArt.button("btnUpgrade", "强化", 22, 194));
         addChild(TowerArt.button("btnLeave", "离开", 120, 194));
      }
   }
}
