package mmo.interfaces.weapontower
{
   /**
    * REVIVAL. The later interface of 无双神兵塔's service (weapontower/weapontowerservice, October 2013), which the 2013
    * interfaces lack: into 盾之塔 or 刃之塔 at a floor, and 我的亚比 (its outside panels ask for it through LaterServices,
    * which loads the module).
    */
   public interface IWeaponTowerService
   {
      function joinFb(param1:int, param2:int):void;

      function showUpgradePanel():void;
   }
}
