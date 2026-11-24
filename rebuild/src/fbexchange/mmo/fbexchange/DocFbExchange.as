package mmo.fbexchange
{
   import flash.display.Sprite;

   /**
    * REBUILT fbservice/fbexchange (aola-revival): the 奥拉战记 reward exchange of the 四大副本
    * (FbExchangeService, IFbExchangeService.showExchangePanel(FbExchangeTypes)). The 2013 file is
    * lost; this is the code of its copy of 2015 on the 2013 libraries and that copy's art, without
    * what 2015 added (the 传说 战术卡 of each panel, exchange ids 401–404: PanalManager.LATER).
    */
   public class DocFbExchange extends Sprite
   {
      public function DocFbExchange()
      {
         super();
      }

      private static function compileme():void
      {
         var c:Array = [FbExchangeService, IcePalace, Pyramid, Ant, Dinosaur];
      }
   }
}
