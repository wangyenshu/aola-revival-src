package mmo.interfaces.alliance.occupation.proxy
{
   /**
    * REVIVAL. The later 训练师公会's panels (alliance/trainer/trainerproxy's Trainer_Proxy implements it): exactly the
    * methods the class has, as the class's interface is checked when it loads.
    */
   public interface ITrainerProxy extends IOccupationProxy
   {
      function init():void;

      function showTaskPanel():void;

      function showTrainerBasePanel():void;

      function showStudyPanel():void;

      function showManualPanel():void;

      function showEdenPanel(param1:int = -1):void;

      function showSureJoinPanel():void;

      function showBonus(param1:Array, param2:Function = null):void;

      function showAddLevelMovie(param1:int):void;

      function showOrderPanel():void;

      function showNoJoinPanel():void;
   }
}
