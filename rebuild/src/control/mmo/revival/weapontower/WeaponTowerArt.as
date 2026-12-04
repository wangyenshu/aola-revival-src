package mmo.revival.weapontower
{
   import flash.display.MovieClip;
   import flash.display.Sprite;
   import mmo.revival.tower.TowerArt;

   /**
    * REVIVAL. 无双神兵塔's floor pieces whose art file is lost (the classes weapontower/weapontowerservice takes from the
    * application domain: mmo.weapontower.BtnControlSprite_<tower>, WeaponTowerPet_<亚比>, movie.GainEnergyMovie_<tower>):
    * drawn here, plain, with the names and children the service asks for (RECONSTRUCTED looks).
    */
   public class WeaponTowerArt
   {
      /**
       * The bar (TowerButtonControl): the floor (txtLayer), its 亚比 (txtPetName and where its 系别 go, mcAttr1 and 2), the
       * challenges left (txtChallenageTimes), the tower's 充能 (mcEnergyBar: mcEnergy at frame 充能 + 1, txtEnergy), 神兵合体
       * (mcCombine: frame 2 when full), 我的亚比 (btnMyPet) and 离开 (btnQuit). The words the panels' own.
       */
      public static function bar(target:Sprite, tower:int):void
      {
         target.x = 760;
         target.y = 78;
         target.addChild(TowerArt.box(190, 250));
         target.addChild(TowerArt.label("层数", 12, 10));
         target.addChild(TowerArt.text("txtLayer", 84, 10, 90));
         target.addChild(TowerArt.label("亚比", 12, 32));
         target.addChild(TowerArt.text("txtPetName", 84, 32, 100));
         target.addChild(spot("mcAttr1", 84, 54));
         target.addChild(spot("mcAttr2", 112, 54));
         target.addChild(TowerArt.label("挑战次数", 12, 82));
         target.addChild(TowerArt.text("txtChallenageTimes", 84, 82, 90));
         target.addChild(TowerArt.label(tower == 0 ? "圣盾充能" : "帝刃充能", 12, 106));
         var bar:EnergyBar = new EnergyBar();
         bar.name = "mcEnergyBar";
         bar.x = 12;
         bar.y = 128;
         target.addChild(bar);
         var combine:CombineButton = new CombineButton();
         combine.name = "mcCombine";
         combine.x = 30;
         combine.y = 156;
         target.addChild(combine);
         target.addChild(TowerArt.button("btnMyPet", "我的亚比", 12, 212, 80));
         target.addChild(TowerArt.button("btnQuit", "离开", 104, 212, 74));
      }

      private static function spot(name:String, x:Number, y:Number):MovieClip
      {
         var m:MovieClip = new MovieClip();
         m.name = name;
         m.x = x;
         m.y = y;
         return m;
      }
   }
}

import flash.display.MovieClip;
import flash.display.Shape;
import flash.text.TextField;
import flash.text.TextFormat;
import mmo.revival.tower.TowerArt;

/** The 充能 bar: its frame the 充能 + 1 (mcEnergy.gotoAndStop), drawn as a fill of 166 points. */
class EnergyBar extends MovieClip
{
   public function EnergyBar()
   {
      var back:Shape = new Shape();
      back.graphics.lineStyle(1, 0xC99A3A);
      back.graphics.beginFill(0x222222);
      back.graphics.drawRoundRect(0, 0, 166, 16, 8, 8);
      back.graphics.endFill();
      addChild(back);
      var fill:EnergyFill = new EnergyFill();
      fill.name = "mcEnergy";
      addChild(fill);
      var t:TextField = TowerArt.text("txtEnergy", 0, -1, 166, 18, 12, 0xFFFFFF);
      var f:TextFormat = t.defaultTextFormat;
      f.align = "center";
      t.defaultTextFormat = f;
      t.mouseEnabled = false;
      addChild(t);
   }
}

class EnergyFill extends MovieClip
{
   override public function gotoAndStop(frame:Object, scene:String = null):void
   {
      var n:int = Math.max(0, Math.min(100, int(frame) - 1));
      graphics.clear();
      if (n <= 0) return;
      graphics.beginFill(0x3FC1FF);
      graphics.drawRoundRect(1, 1, 164 * n / 100, 14, 6, 6);
      graphics.endFill();
   }
}

/** 神兵合体: frame 2 lit (the 充能 full). */
class CombineButton extends MovieClip
{
   private var lit:Boolean;

   public function CombineButton()
   {
      buttonMode = true;
      mouseChildren = false;
      var t:TextField = TowerArt.text("", 0, 14, 130, 20, 14, 0x4A2A00);
      t.text = "神兵合体";
      t.mouseEnabled = false;
      addChild(t);
      draw();
   }

   override public function gotoAndStop(frame:Object, scene:String = null):void
   {
      lit = int(frame) == 2;
      draw();
   }

   private function draw():void
   {
      graphics.clear();
      graphics.lineStyle(2, 0x5A3A12);
      graphics.beginFill(lit ? 0xFFB020 : 0x999999);
      graphics.drawRoundRect(0, 0, 130, 46, 14, 14);
      graphics.endFill();
   }
}
