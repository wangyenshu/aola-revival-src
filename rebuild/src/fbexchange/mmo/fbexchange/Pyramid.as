package mmo.fbexchange
{
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.text.TextField;

   /** 倒立金字塔's panel (FbExchangeTypes): its 初级 and 高级 奖章 (251, 252). */
   public class Pyramid extends Sprite
   {
      public var exchangePyramid_0:SimpleButton;
      public var exchangePyramid_1:SimpleButton;
      public var exchangePyramid_2:SimpleButton;
      public var exchangePyramid_3:SimpleButton;
      public var pyramidMan:SimpleButton;
      public var pyramidBook:SimpleButton;
      public var btnClose:SimpleButton;
      public var txt251:TextField;
      public var txt252:TextField;

      internal var panalManager:PanalManager;

      public function Pyramid()
      {
         super();
         panalManager = new PanalManager(this, [251, 252], {}, ["exchangePyramid_0", "exchangePyramid_1", "exchangePyramid_2", "exchangePyramid_3", "pyramidMan"], "exchangePyramid_", "pyramidBook");
      }
   }
}
