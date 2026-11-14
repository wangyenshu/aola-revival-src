package mmo.robot
{
   import flash.events.EventDispatcher;
   import flash.geom.Point;
   import mmo.framework.comm.RobotClient;
   import mmo.houseinterfaces.IHouseService;
   import mmo.houseinterfaces.decorate.HouseDecoratorEvent;
   import mmo.houseinterfaces.decorate.IHouseDecorator;
   import mmo.houseinterfaces.material.MaterialSketch;
   import mmo.houseinterfaces.material.MaterialView;
   import mmo.houseinterfaces.material.UserMaterialWrap;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.changeable.IChangeableObject;
   import mmo.interfaces.robot.IRobotService;
   import mmo.interfaces.robot.RobotEvent;
   import mmo.revival.RLog;

   /**
    * REBUILT robot/robotdecorator (service RobotDecorator, one of the home's decorators): the
    * HELLO that does not follow its owner stays at home. The January 2013 module is lost; the
    * later copy (2025, on later interfaces) does what this does: in one's own home (the house
    * or the garden), when the HELLO is not following, it asks for the HELLO (RobotClient.getRobot)
    * and has the HELLO put there (RobotEvent.ADDHOUSEROBOT, which init/robotmanager answers);
    * sent home (UNFOLLOW) while one is there, it comes; called to follow (FOLLOW), it goes
    * (REMOVEHOUSEROBOT). Clicking it opens its menu, whose HELLO跟随 calls it back.
    */
   public class RobotDecorator extends EventDispatcher implements IHouseDecorator
   {
      private var house:IHouseService;
      private var homeHere:Boolean;
      private var robotService:IRobotService;

      public function RobotDecorator()
      {
         super();
         try
         {
            robotService = ServiceContainer.getService("RobotDataService") as IRobotService;
            robotService.addEventListener(RobotEvent.UNFOLLOW, onUnFollow);
            robotService.addEventListener(RobotEvent.FOLLOW, onFollow);
         }
         catch (e:Error) { RLog.error("robotdecorator", e); }
      }

      private function onUnFollow(e:RobotEvent):void
      {
         if (house != null && homeHere) askRobot();
      }

      private function onFollow(e:RobotEvent):void
      {
         if (house != null && homeHere && robotService != null) robotService.dispatchEvent(new RobotEvent(RobotEvent.REMOVEHOUSEROBOT));
      }

      private function askRobot():void
      {
         if (robotService == null) return;
         robotService.addEventListener(RobotEvent.GETROBOT, onGetRobot);
         RobotClient.instance.getRobot();
      }

      private function onGetRobot(e:RobotEvent):void
      {
         robotService.removeEventListener(RobotEvent.GETROBOT, onGetRobot);
         if (house == null || !homeHere || e.params == null || int(e.params.has) != 1) return;
         robotService.dispatchEvent(new RobotEvent(RobotEvent.ADDHOUSEROBOT, e.params));
      }

      public function preDecorate(param1:IHouseService):void
      {
         house = param1;
         homeHere = false;
         try { homeHere = param1.houseLoader.isMyHouse && (param1.houseLoader.houseInfo.isInMainHouse || param1.houseLoader.houseInfo.isInGarden); }
         catch (e:Error) { RLog.error("robotdecorator: the home", e); }
         dispatchEvent(new HouseDecoratorEvent(HouseDecoratorEvent.onPreDecorated, {}));
      }

      public function decorate():void
      {
         if (homeHere && robotService != null && !robotService.getIsFollow()) askRobot();
         dispatchEvent(new HouseDecoratorEvent(HouseDecoratorEvent.onDecorated, {}));
      }

      public function resetHouse(param1:int, param2:int):void
      {
         dispatchEvent(new HouseDecoratorEvent(HouseDecoratorEvent.onResetHouse, {}));
      }

      public function getSketch(param1:UserMaterialWrap, param2:int, param3:int):MaterialSketch
      {
         return null;
      }

      public function buildView(param1:UserMaterialWrap, param2:Point):MaterialView
      {
         return null;
      }

      public function save():void
      {
         dispatchEvent(new HouseDecoratorEvent(HouseDecoratorEvent.onSaved, {}));
      }

      public function close():void
      {
         if (house != null && homeHere && robotService != null) robotService.dispatchEvent(new RobotEvent(RobotEvent.REMOVEHOUSEROBOT));
         house = null;
         homeHere = false;
      }

      public function getStorageItems():Array
      {
         return [];
      }

      public function unUse(param1:MaterialView):void
      {
      }

      public function addObject(param1:IChangeableObject):void
      {
      }

      public function removeObject(param1:IChangeableObject):void
      {
      }

      public function getObjects():Array
      {
         return [];
      }
   }
}
