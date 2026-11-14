package mmo.petfightnew
{
   import flash.display.Shape;
   import flash.display.Sprite;
   import flash.text.TextField;
   import flash.text.TextFormatAlign;

   /**
    * REBUILT. The label under a 亚比 of a team battle (组队挑战) other than the player's own: as the
    * far 亚比's of a battle of one against one (FightPanel's vsTag), its 属性 icon, "Lv100 浮云尊者",
    * a small HP bar and its 异常状态 icons; the later battle screen labels each 亚比 of its 3v3 so.
    */
   public class SideTag extends Sprite
   {
      private var bar:Shape = new Shape();
      private var icon:Sprite = new Sprite();
      private var label:TextField;
      private var status:StatusIcons;

      public function SideTag(tip:Function, hide:Function)
      {
         super();
         mouseEnabled = false;
         icon.mouseEnabled = icon.mouseChildren = false;
         bar.x = -42;
         addChild(bar);
         icon.x = -50;
         icon.y = 20;
         addChild(icon);
         label = FightSkin.label("", 12, 0xFFFFFF, 0x1A2A40, true, TextFormatAlign.LEFT);
         label.x = -40;
         label.y = 11;
         addChild(label);
         status = new StatusIcons(tip, hide);
         status.y = 30;
         addChild(status);
      }

      public function show(text:String, attr:int, sts:Array):void
      {
         label.text = text;
         status.show(sts);
         status.x = label.x + 2;
         FightSkin.attributeIcon(icon, attr, 16);
      }

      public function drawBar(frac:Number):void
      {
         FightSkin.hpBar(bar.graphics, 84, 9, frac, false);
      }
   }
}
