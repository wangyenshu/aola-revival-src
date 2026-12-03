package mmo.occupation.newOccupation.panel.zoo
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   import mmo.common.ProgressFullSprite;
   import mmo.common.user.UserInfo;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.framework.comm.SocketClient;
   import mmo.framework.comm.SocketClientEvent;
   import mmo.framework.comm.zoo.ZooClient;
   import mmo.houseinterfaces.IHouseService;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.ServiceNames;
   import mmo.interfaces.occupation.IOccupationService;
   import mmo.occupation.newOccupation.ITaskPanel;
   
   public class McZoo extends MovieClip implements ITaskPanel
   {
      
      public var btngoZoo:SimpleButton;
      
      public var mcDonate:McDonate;
      
      private var weeklyGift:int = 492;
      
      private var privilegePanel:MovieClip;
      
      public function McZoo()
      {
         super();
         this.addEventListener(MouseEvent.CLICK,this.onClick);
      }
      
      private function onClick(param1:MouseEvent) : void
      {
         var e:MouseEvent = param1;
         if(e.target.name == "btngoZoo")
         {
            ModalDialogManager.getInstance().clearAll();
            ProgressFullSprite.show();
            ServiceContainer.instance.tryGetService(ServiceNames.HouseService,function(param1:IHouseService, param2:Object):void
            {
               ProgressFullSprite.close();
               param1.houseLoader.loadHouse(UserInfo.userName,false,2);
            });
         }
      }
      
      private function isMember(param1:int) : Boolean
      {
         var _loc3_:* = undefined;
         var _loc2_:IOccupationService = ServiceContainer.getService(IOccupationService) as IOccupationService;
         for each(_loc3_ in _loc2_.myOccupationInfo)
         {
            if(_loc3_.type == param1)
            {
               return true;
            }
         }
         return false;
      }
      
      public function setData() : void
      {
         SocketClient.instance.addEventListener(ZooClient.cmdGetMatureAnimals,this.getUserAnimals);
         ZooClient.instance.getAllMatureAnimals();
         ProgressFullSprite.show();
      }
      
      private function getUserAnimals(param1:SocketClientEvent) : void
      {
         ProgressFullSprite.close();
         SocketClient.instance.removeEventListener(ZooClient.cmdGetMatureAnimals,this.getUserAnimals);
         var _loc2_:Array = param1.params.matrues as Array;
         McDonate(this.mcDonate).setAnimals(_loc2_);
         this.initMc();
      }
      
      public function getBonus() : Boolean
      {
         return false;
      }
      
      public function initMc() : void
      {
         visible = true;
      }
   }
}

