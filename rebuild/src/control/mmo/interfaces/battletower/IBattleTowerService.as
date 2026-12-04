package mmo.interfaces.battletower
{
   /**
    * REVIVAL. The later interface of 勇士之塔's and 英雄之塔's service (battletower/battletowerservice, October 2013),
    * which the 2013 interfaces lack: in at a layer, or on from the layer after the best (the rooms' panels
    * battletower/ext/* ask for it through LaterServices, which loads the module).
    */
   public interface IBattleTowerService
   {
      function joinFb(param1:int, param2:int):void;

      function continueFb(param1:int):void;
   }
}
