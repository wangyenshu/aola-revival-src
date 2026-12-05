package mmo.interfaces.kingtower
{
   /**
    * REVIVAL. The later interface of 王者之塔's service (kingtower/kingtowerservice; 王者之域's tile asks for it, October
    * 2013), which the 2013 interfaces lack: LaterServices loads the module (ScenePatches' 王者之域 tile asks it).
    */
   public interface IKingTowerService
   {
      function showTowerMainPanel():void;
   }
}
