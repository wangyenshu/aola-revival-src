package mmo.task356
{
   import flash.display.MovieClip;
   import mmo.common.DisplayUtil;
   import mmo.common.member.MemberManager;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.movable.IMovable;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   
   public class Task359Initialler implements IResourceInitialler
   {
      
      private var player:IMovable;
      
      private var taskNpcService:ITaskNpcService;
      
      private var arrow:MovieClip;
      
      private var appearMC:MovieClip;
      
      private var scene:SceneBase;
      
      private var taskService:ITaskService;
      
      private var disappearMC:MovieClip;
      
      public function Task359Initialler()
      {
         super();
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
         this.taskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene;
      }
      
      public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         if(this.arrow != null)
         {
            DisplayUtil.stopAndRemove(this.arrow);
         }
      }
      
      private function appearMovieScript() : void
      {
         this.appearMC.stop();
         this.taskNpcService.showSystemPanel("83_359_fbaixi1");
      }
      
      private function disappearMovieScript() : void
      {
         this.disappearMC.stop();
         DisplayUtil.stopAndRemove(this.disappearMC);
         this.player.movability = true;
         this.showArrow();
         if(MemberManager.instance.isMember())
         {
            this.taskNpcService.showHelloPanel(-3652);
         }
         else
         {
            this.taskNpcService.showHelloPanel(-3651);
         }
         TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":359}));
      }
      
      private function playAppearMovie() : void
      {
         this.player.movability = false;
         this.appearMC.addFrameScript(this.appearMC.totalFrames - 1,this.appearMovieScript);
         this.appearMC.gotoAndPlay(2);
      }
      
      public function init() : void
      {
         if(Boolean(this.taskService.isUserTaskFinish(356)) || !this.taskService.isUserTaskDoing(359))
         {
            return;
         }
         trace("************************进入副本第一层了*****************************");
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(_loc1_ == "fbaixi1")
         {
            SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_INITED,this.onSceneInited);
            TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         }
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         if(param1.params.action == "83_359_labeierdisappear")
         {
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
            this.disappearMC = new movie2();
            this.disappearMC.x = 600;
            this.disappearMC.y = 300;
            this.disappearMC.gotoAndStop(1);
            DisplayUtil.stopAndRemove(this.appearMC);
            this.scene.foreGround.addChild(this.disappearMC);
            this.disappearMC.addFrameScript(this.disappearMC.totalFrames - 1,this.disappearMovieScript);
            this.disappearMC.gotoAndPlay(2);
         }
      }
      
      private function showArrow() : void
      {
         this.arrow = new Arrow();
         this.arrow.x = 800;
         this.arrow.y = 450;
         this.scene.foreGround.addChild(this.arrow);
         this.arrow.play();
      }
      
      private function onSceneInited(param1:SceneManagerEvent) : void
      {
         this.player = PlayerManager.getInstance().myPlayer as IMovable;
         SceneManager.getInstance().removeEventListener(SceneManagerEvent.SCENE_INITED,this.onSceneInited);
         this.appearMC = new movie1();
         this.appearMC.x = 600;
         this.appearMC.y = 300;
         this.appearMC.gotoAndStop(1);
         this.scene.foreGround.addChild(this.appearMC);
         this.playAppearMovie();
      }
   }
}

