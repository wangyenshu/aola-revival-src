package mmo.revival.battletower
{
   import flash.display.Shape;
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import mmo.revival.tower.TowerArt;

   /**
    * REVIVAL. 勇士之塔's and 英雄之塔's pieces whose art file is lost (the classes battletower/battletowerservice takes from
    * the application domain: TowerResConfig.TOWER_SCENE_RES_INFO): drawn here, plain, with the names and children the
    * service asks for (RECONSTRUCTED looks).
    */
   public class BattleTowerArt
   {
      /**
       * The bar (MainControlSprite): the layer (txtLayer) and TowerButtonControl's buttons: 背包, 仓库 and 治疗 (the
       * activities' own words for them), the 系别 panel (the layers' "系别克制") and 离开.
       */
      public static function bar(target:Sprite):void
      {
         // Below the 任务 icon, which stays on the right.
         target.x = 790;
         target.y = 78;
         target.addChild(TowerArt.box(160, 196));
         target.addChild(TowerArt.label("层数", 12, 10));
         target.addChild(TowerArt.text("txtLayer", 60, 10, 80));
         var names:Array = ["btnPackage", "btnStore", "btnCure", "btnAttr", "btnQuit"];
         var words:Array = ["背包", "仓库", "治疗", "系别克制", "离开"];
         for (var i:int = 0; i < names.length; i++) target.addChild(TowerArt.button(names[i], words[i], 30, 36 + i * 31, 100));
      }

      /** A 亚比's card under its feet (PetInfo): txtPetName, txtLevel, and where its 系别 icons go (txtAttr1, txtAttr2). */
      public static function info(target:Sprite):void
      {
         target.mouseEnabled = false;
         var s:Shape = TowerArt.box(124, 46);
         s.x = -62;
         s.y = 4;
         target.addChild(s);
         target.addChild(TowerArt.text("txtPetName", -58, 8, 116));
         target.addChild(TowerArt.text("txtLevel", -58, 28, 56));
         target.addChild(TowerArt.text("txtAttr1", 4, 26, 22));
         target.addChild(TowerArt.text("txtAttr2", 30, 26, 22));
      }

      /** A layer's 亚比 (PetButton_<tower form>): its species' picture; a clear box first, so its bubble sits above it. */
      public static function pet(target:SimpleButton, form:int):void
      {
         TowerArt.petButton(target, form % 10000);
         var box:Sprite = new Sprite();
         box.graphics.beginFill(0, 0);
         box.graphics.drawRect(-60, -120, 120, 120);
         box.graphics.endFill();
         target.upState = box;
      }
   }
}
