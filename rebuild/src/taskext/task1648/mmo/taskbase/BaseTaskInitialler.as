package mmo.taskbase
{
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.ServiceNames;
   import mmo.interfaces.material.IMaterialGetPanel;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   
   public class BaseTaskInitialler implements IResourceInitialler
   {
      
      protected var itemService:IItemService;
      
      protected var taskService:ITaskService;
      
      protected var panelService:IMaterialGetPanel;
      
      protected var taskNpcService:ITaskNpcService;
      
      public function BaseTaskInitialler()
      {
         super();
         this.taskNpcService = ServiceContainer.getService(ServiceNames.TaskNpcService) as ITaskNpcService;
         this.taskService = ServiceContainer.getService(ServiceNames.TaskService) as ITaskService;
         this.itemService = ServiceContainer.getService(ServiceNames.ItemService) as IItemService;
         this.panelService = ServiceContainer.getService(IMaterialGetPanel) as IMaterialGetPanel;
      }
      
      public function init() : void
      {
         var _loc2_:SceneBase = null;
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(this.listInterestedScenes().indexOf(_loc1_) > -1)
         {
            _loc2_ = SceneManager.getInstance().loadedSceneInfo.scene;
            this.onSceneInited(_loc1_,_loc2_);
         }
      }
      
      protected function listInterestedScenes() : Array
      {
         return [];
      }
      
      protected function onSceneInited(param1:String, param2:SceneBase) : void
      {
      }
      
      public function dispose() : void
      {
      }
   }
}

