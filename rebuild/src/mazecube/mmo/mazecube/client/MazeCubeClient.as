package mmo.mazecube.client
{
   import mmo.framework.comm.SocketClient;
   
   public class MazeCubeClient
   {
      
      private static var _instance:MazeCubeClient;
      
      private static var extensionName:String = "MagicCubicExtension";
      
      public static const cmdEnterMagicCubic:String = "90_1";
      
      public static const cmdGetCurrentFloorInfo:String = "90_2";
      
      public static const cmdSelectSection:String = "90_3";
      
      public static const cmdTakeEffect:String = "90_4";
      
      public static const cmdGetMaxFloor:* = "90_5";
      
      public function MazeCubeClient()
      {
         super();
      }
      
      public static function get instance() : MazeCubeClient
      {
         if(_instance == null)
         {
            _instance = new MazeCubeClient();
         }
         return _instance;
      }
      
      public function getSelectInfo(param1:int) : void
      {
         this.sendXtMessage(cmdSelectSection,{"index":param1});
      }
      
      public function getFloorInfo() : void
      {
         this.sendXtMessage(cmdGetCurrentFloorInfo,{});
      }
      
      public function enterMagicCubic(param1:int) : void
      {
         this.sendXtMessage(cmdEnterMagicCubic,{"floor":param1});
      }
      
      public function cmdTaskEffect(param1:int, param2:int) : void
      {
         this.sendXtMessage(cmdTakeEffect,{
            "index":param1,
            "raceId":param2
         });
      }
      
      private function sendXtMessage(param1:String, param2:Object) : *
      {
         SocketClient.instance.sendXtMessage(extensionName,param1,param2);
      }
      
      public function getMaxFloor() : void
      {
         this.sendXtMessage(cmdGetMaxFloor,{});
      }
   }
}

