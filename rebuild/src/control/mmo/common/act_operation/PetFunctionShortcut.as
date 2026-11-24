package mmo.common.act_operation
{
   import mmo.common.dialog.NewDialog;
   import mmo.interfaces.IService;
   import mmo.interfaces.IShowPanel;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.pet.data.IPetDataService;

   /**
    * REBUILT (lost with the 2013 play.swf): the 背包, 治疗 and 仓库 buttons of the activities' panels
    * (the 道馆's 踢馆 and trials, 玩偶迷阵, 幻极's summon …), on the January 2013 services
    * (ServiceConfig NewPetPackage, PetWareHouse) and the 亚比 data's 恢复.
    */
   public class PetFunctionShortcut
   {
      public static function tryCure():void
      {
         var data:IPetDataService = ServiceContainer.getService(IPetDataService) as IPetDataService;
         if (data == null) return;
         if (data.checkPetIsEmpty())
         {
            NewDialog.showMessage("你的背包里没有亚比哦！");
            return;
         }
         if (data.checkAllPetHPIsFull() && data.checkAllPetPPIsFull())
         {
            NewDialog.showMessage("你背包里的亚比已经充满活力，不需要治疗哦！");
            return;
         }
         data.recureAllPet();
      }

      public static function openPetPackage():void
      {
         open("NewPetPackage");
      }

      public static function tryOpenPetStore():void
      {
         open("PetWareHouse");
      }

      private static function open(name:String):void
      {
         ServiceContainer.instance.tryGetService(name, function(svc:IService, o:Object = null):void
         {
            if (svc is IShowPanel) IShowPanel(svc).showPanel();
         });
      }
   }
}
