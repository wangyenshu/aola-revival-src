package mmo.interfaces.pet.petdict
{
   /**
    * LATER: the later 图鉴's service, the part 红莲羽朱雀's 挑战秘籍 asks (a recommended 亚比's head opens its
    * page). The 2013 ServiceContainer has none: those heads open nothing.
    */
   public interface IPetDictPanelService
   {
      function showPanelByRaceId(raceId:int):void;
   }
}
