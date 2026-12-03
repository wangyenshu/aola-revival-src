package mmo.task356
{
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   
   public class Task361Initialler implements IResourceInitialler
   {
      
      private var taskService:ITaskService;
      
      private var taskNpcService:ITaskNpcService;
      
      private var scene:SceneBase;
      
      public function Task361Initialler()
      {
         super();
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
         this.taskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene;
      }
      
      public function dispose() : void
      {
      }
      
      private function onSceneInited(param1:SceneManagerEvent) : void
      {
         SceneManager.getInstance().removeEventListener(SceneManagerEvent.SCENE_RENDER,this.onSceneInited);
         this.taskNpcService.showSystemPanel("84_361_fbaixi6");
         TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":361}));
      }
      
      public function init() : void
      {
         if(Boolean(this.taskService.isUserTaskFinish(356)) || !this.taskService.isUserTaskDoing(361))
         {
            return;
         }
         trace("************************进入副本第六层了*****************************");
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(_loc1_ == "fbaixi6")
         {
            SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_RENDER,this.onSceneInited);
         }
      }
   }
}

