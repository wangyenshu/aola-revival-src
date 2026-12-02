package mmo.task211.task215
{
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.clothes.ClothesServiceEvent;
   import mmo.interfaces.material.clothes.IClothesService;
   import mmo.interfaces.material.clothes.UserClothes;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.play.scene.SceneManager;
   import mmo.taskbase.BaseTaskInitialler;
   
   public class Task215Initialler extends BaseTaskInitialler
   {
      
      private var clothesService:IClothesService;
      
      public function Task215Initialler()
      {
         super();
      }
      
      override public function init() : void
      {
         if(SceneManager.getInstance().loadedSceneInfo.sceneName != "clothesshop")
         {
            return;
         }
         this.clothesService = ServiceContainer.getService(IClothesService) as IClothesService;
         trace("jinjinjinjinjinjinjjjjjjjjjjjjjjjjjjjj");
         this.clothesService.addEventListener(ClothesServiceEvent.USER_CLOHES_UPDATED,this.onClothesChange);
         var _loc1_:UserClothes = this.clothesService.getMyClothesInfoById(97);
         var _loc2_:ITaskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         if(_loc1_ != null)
         {
            if(_loc1_.usedUp == 1)
            {
               TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":215}));
            }
         }
      }
      
      private function onClothesChange(param1:ClothesServiceEvent) : *
      {
         var _loc2_:UserClothes = this.clothesService.getMyClothesInfoById(97);
         var _loc3_:ITaskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         trace("listenlistenlistenlistennnnnnnnnnnnnnnnnnnnnnnn");
         if(_loc2_ != null)
         {
            if(_loc2_.usedUp == 1)
            {
               trace("hahahahahahahahahahahahhhhhhhhhhhhhhhhhh");
               TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":215}));
            }
         }
      }
      
      override public function dispose() : void
      {
         this.clothesService.removeEventListener(ClothesServiceEvent.USER_CLOHES_UPDATED,this.onClothesChange);
      }
   }
}

