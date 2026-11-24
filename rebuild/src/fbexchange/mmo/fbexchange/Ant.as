package mmo.fbexchange
{
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.text.TextField;

   /** 蚁族王朝's panel (FbExchangeTypes): its 初级 and 高级 奖章 (253, 254). */
   public class Ant extends Sprite
   {
      public var exchangeAnt_0:SimpleButton;
      public var exchangeAnt_1:SimpleButton;
      public var exchangeAnt_2:SimpleButton;
      public var antSoldier1:SimpleButton;
      public var antSoldier2:SimpleButton;
      public var antSoldier3:SimpleButton;
      public var antBook:SimpleButton;
      public var btnClose:SimpleButton;
      public var txt253:TextField;
      public var txt254:TextField;

      internal var panalManager:PanalManager;

      public function Ant()
      {
         super();
         panalManager = new PanalManager(this, [253, 254], {}, ["exchangeAnt_0", "exchangeAnt_1", "exchangeAnt_2", "antSoldier1", "antSoldier2", "antSoldier3"], "exchangeAnt_", "antBook");
      }
   }
}
