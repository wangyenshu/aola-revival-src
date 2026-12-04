package mmo.interfaces.alliance.occupation.proxy
{
   import flash.display.InteractiveObject;

   /**
    * REVIVAL. The later 炼金师公会's panels (alliance/alchemist/alchemistproxy's Alchemist_Proxy implements it): exactly
    * the methods the class has.
    */
   public interface IAlchemistProxy extends IOccupationProxy
   {
      function init():void;

      function removeFodderTips(param1:InteractiveObject):void;

      function addFodderTips(param1:InteractiveObject, param2:int, param3:int, param4:int):void;

      function showTaskPanel():void;

      function showAddLevelMovie(param1:int):void;

      function showStudyPanel():void;

      function showFodderIslandPanel():void;

      function showManualPanel():void;

      function showSureJoinPanel():void;

      function showAlchemistDictionaryPanel():void;

      function showOrderPanel():void;

      function showNoJoinPanel():void;

      function showAlchemyFurnacePanel():void;
   }
}
