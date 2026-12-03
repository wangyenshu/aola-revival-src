package mmo.task356
{
   import flash.events.Event;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.fb.FbEvent;
   import mmo.interfaces.fb.IFbService;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.scene.FBSceneBase;
   import mmo.play.scene.SceneCommandStep;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   
   public class Task360Initialler implements IResourceInitialler
   {
      
      private var taskNpcService:ITaskNpcService;
      
      private var scene:FBSceneBase;
      
      private var taskService:ITaskService;
      
      private var fbService:IFbService;
      
      public function Task360Initialler()
      {
         super();
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
         this.taskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene as FBSceneBase;
         this.fbService = ServiceContainer.getService(IFbService) as IFbService;
      }
      
      public function dispose() : void
      {
         SceneManager.getInstance().removeEventListener(SceneManagerEvent.TASK_SCENE_INITED,this.onTaskSceneInited);
         this.fbService.removeEventListener(FbEvent.ON_KILL_ALL_MONSTER,this.onKilledAllMonster);
      }
      
      private function onKilledAllMonster(param1:FbEvent) : void
      {
         this.taskNpcService.showSystemPanel("84_360_fightend");
      }
      
      private function onTaskSceneInited(param1:Event) : void
      {
         this.taskNpcService.showSystemPanel("1_360_fbaixi2");
      }
      
      public function init() : void
      {
         if(Boolean(this.taskService.isUserTaskFinish(356)) || !this.taskService.isUserTaskDoing(360))
         {
            return;
         }
         trace("************************进入副本第二层了*****************************");
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(_loc1_ == "fbaixi2")
         {
            this.scene.addCommand(Task360Command,SceneCommandStep.TaskSceneInited);
            SceneManager.getInstance().addEventListener(SceneManagerEvent.TASK_SCENE_INITED,this.onTaskSceneInited);
            this.fbService.addEventListener(FbEvent.ON_KILL_ALL_MONSTER,this.onKilledAllMonster);
         }
      }
   }
}

