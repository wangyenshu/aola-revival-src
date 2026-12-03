package mmo.task356
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   
   public class Task366Initialler implements IResourceInitialler
   {
      
      private var doorMC:MovieClip;
      
      private var exMC:MovieClip;
      
      private var gamebtn:SimpleButton;
      
      private var scene:SceneBase;
      
      private var taskService:ITaskService;
      
      private var taskNpcService:ITaskNpcService;
      
      public function Task366Initialler()
      {
         super();
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
         this.taskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene;
      }
      
      private function resetEx() : void
      {
         this.exMC.x = 592.55;
         this.exMC.y = 283.55;
      }
      
      public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
      
      private function doorMovieScript() : void
      {
         this.doorMC.stop();
         this.resetEx();
         TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":366}));
      }
      
      public function init() : void
      {
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(_loc1_ == "fbaixi7")
         {
            this.exMC = this.scene.foreGround.getChildByName("et1") as MovieClip;
            this.doorMC = this.scene.backGround.getChildByName("door") as MovieClip;
            this.gamebtn = this.scene.backGround.getChildByName("gamebtn") as SimpleButton;
            this.gamebtn.mouseEnabled = false;
            TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         }
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         if(param1.params.action == "85_366_opendoor")
         {
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
            this.doorMC.addFrameScript(this.doorMC.totalFrames - 2,this.doorMovieScript);
            this.doorMC.gotoAndPlay(2);
         }
      }
   }
}

