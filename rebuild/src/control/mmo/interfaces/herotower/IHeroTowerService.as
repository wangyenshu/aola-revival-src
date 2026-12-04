package mmo.interfaces.herotower
{
   /**
    * REVIVAL. The later interface of the 道馆's service (herotower/herotowerservice, July 2013), which the 2013
    * interfaces lack: its 副本 entered by HeroTowerType (the room panels herotower/ext/* ask for it through
    * LaterServices, which loads the module).
    */
   public interface IHeroTowerService
   {
      function joinFb(param1:int):void;
   }
}
