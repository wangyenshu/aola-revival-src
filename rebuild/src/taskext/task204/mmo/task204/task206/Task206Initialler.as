package mmo.task204.task206
{
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.ServiceNames;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.scene.SceneManager;
   
   public class Task206Initialler implements IResourceInitialler
   {
      
      private var taskService:ITaskService;
      
      public function Task206Initialler()
      {
         super();
      }
      
      public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_ADD,this.onTaskAdded);
      }
      
      public function init() : void
      {
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         trace("~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~我来也初始化",_loc1_);
         if(_loc1_ != "spacetime")
         {
            return;
         }
         this.taskService = ServiceContainer.getService(ServiceNames.TaskService) as ITaskService;
         if(Boolean(this.taskService.isUserTaskDoing(204)) && Boolean(this.taskService.isUserTaskDoing(206)))
         {
            TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":206}));
         }
         else
         {
            TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_ADD,this.onTaskAdded);
         }
      }
      
      private function onTaskAdded(param1:TaskEvent) : void
      {
         if(param1.params.t.taskId == 206)
         {
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_ADD,this.onTaskAdded);
            TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":206}));
         }
      }
   }
}

