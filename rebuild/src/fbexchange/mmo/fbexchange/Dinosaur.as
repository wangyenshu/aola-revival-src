package mmo.fbexchange
{
   import flash.display.SimpleButton;
   import flash.display.Sprite;
   import flash.text.TextField;

   /** 恐龙博物馆's panel (FbExchangeTypes): its 初级 and 高级 奖章 (311, 312). */
   public class Dinosaur extends Sprite
   {
      public var exchangeDinosaur_0:SimpleButton;
      public var exchangeDinosaur_1:SimpleButton;
      public var exchangeDinosaur_2:SimpleButton;
      public var exchangeDinosaur_3:SimpleButton;
      public var exchangeDinosaur_4:SimpleButton;
      public var littleDinosaur:SimpleButton;
      public var dinosaurBook:SimpleButton;
      public var btnClose:SimpleButton;
      public var txt311:TextField;
      public var txt312:TextField;

      internal var panalManager:PanalManager;

      public function Dinosaur()
      {
         super();
         panalManager = new PanalManager(this, [311, 312], {}, ["exchangeDinosaur_0", "exchangeDinosaur_1", "exchangeDinosaur_2", "exchangeDinosaur_3", "exchangeDinosaur_4", "littleDinosaur"], "exchangeDinosaur_", "dinosaurBook");
      }
   }
}
