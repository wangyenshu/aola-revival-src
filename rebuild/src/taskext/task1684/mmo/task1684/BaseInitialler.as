package mmo.task1684
{
   import flash.display.DisplayObject;
   import flash.display.MovieClip;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.ServiceNames;
   import mmo.interfaces.material.IMaterialGetPanel;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.material.item.UserItem;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.scene.SceneManager;
   
   public class BaseInitialler implements IResourceInitialler
   {
      
      protected var itemService:IItemService;
      
      protected const TASK_LEADER:int = 1684;
      
      protected var isClicking:Boolean = false;
      
      protected var taskService:ITaskService;
      
      protected var panelService:IMaterialGetPanel;
      
      protected var taskNpcService:ITaskNpcService;
      
      public function BaseInitialler()
      {
         super();
         this.taskNpcService = ServiceContainer.getService(ServiceNames.TaskNpcService) as ITaskNpcService;
         this.taskService = ServiceContainer.getService(ServiceNames.TaskService) as ITaskService;
         this.itemService = ServiceContainer.getService(ServiceNames.ItemService) as IItemService;
         this.panelService = ServiceContainer.getService(IMaterialGetPanel) as IMaterialGetPanel;
      }
      
      protected function trySetNpcVisable(param1:int, param2:Boolean) : Boolean
      {
         var _loc3_:DisplayObject = this.taskNpcService.getNpcView(param1);
         if(null != _loc3_)
         {
            _loc3_.visible = param2;
            return true;
         }
         return false;
      }
      
      protected function checkPreTaskNotFinish(param1:int) : Boolean
      {
         if(Boolean(this.taskService.isUserTaskDoing(this.TASK_LEADER)) && !this.taskService.isUserTaskFinish(param1))
         {
            return true;
         }
         return false;
      }
      
      public function dispose() : void
      {
      }
      
      protected function trySetNpcClickable(param1:int, param2:Boolean) : Boolean
      {
         var _loc3_:DisplayObject = this.taskNpcService.getNpcView(param1);
         if(null != _loc3_)
         {
            _loc3_.parent.mouseEnabled = param2;
            _loc3_.parent.mouseChildren = param2;
            return true;
         }
         return false;
      }
      
      protected function trySetMCState(param1:MovieClip, param2:Boolean, param3:Boolean) : void
      {
         param1.visible = param2;
         param1.mouseEnabled = param3;
         param1.mouseChildren = param3;
      }
      
      public function init() : void
      {
      }
      
      protected function checkFalseScene(param1:String) : Boolean
      {
         if(param1 != SceneManager.getInstance().loadedSceneInfo.sceneName)
         {
            return true;
         }
         return false;
      }
      
      protected function checkItemById(param1:int) : Boolean
      {
         var _loc2_:UserItem = this.itemService.getMyItemById(param1) as UserItem;
         if(null == _loc2_ || _loc2_.quantity == 0)
         {
            return false;
         }
         return true;
      }
   }
}

