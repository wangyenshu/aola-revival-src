package mmo.task356
{
   import flash.display.MovieClip;
   import flash.utils.getDefinitionByName;
   import mmo.common.DisplayUtil;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.movable.IMovable;
   import mmo.play.scene.FBSceneBase;
   import mmo.play.scene.SceneManager;
   import mmo.util.command.SceneSimpleCommand;
   
   public class Task360Command extends SceneSimpleCommand
   {
      
      private var player:IMovable;
      
      private var youDisappear:MovieClip;
      
      private var laAppear:MovieClip;
      
      private var scene:FBSceneBase;
      
      private var laDisappear:MovieClip;
      
      private var taskService:ITaskService;
      
      private var taskNpcService:ITaskNpcService;
      
      private var _content:Object;
      
      private var youAppear:MovieClip;
      
      public function Task360Command()
      {
         super();
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var movieClass:Class = null;
         var thisObject:Task360Command = null;
         var evt:TaskEvent = param1;
         if(evt.params.action == "83_360_labeierdisappear")
         {
            movieClass = getDefinitionByName("mmo.task356.movie2") as Class;
            this.laDisappear = MovieClip(new movieClass());
            this.laDisappear.x = 750;
            this.laDisappear.y = 300;
            this.laDisappear.addFrameScript(this.laDisappear.totalFrames - 1,function():void
            {
               DisplayUtil.stopAndRemove(laDisappear);
               taskNpcService.showSystemPanel("84_360_fbaixi2");
            });
            DisplayUtil.stopAndRemove(this.laAppear);
            this.scene.foreGround.addChild(this.laDisappear);
            this.laDisappear.gotoAndPlay(2);
         }
         thisObject = this;
         if(evt.params.action == "84_360_youlaiyadisappear")
         {
            movieClass = getDefinitionByName("mmo.task356.movie4") as Class;
            this.youDisappear = MovieClip(new movieClass());
            this.youDisappear.addFrameScript(this.youDisappear.totalFrames - 1,function():void
            {
               DisplayUtil.stopAndRemove(youDisappear);
               thisObject.succeed(this._content);
            });
            DisplayUtil.stopAndRemove(this.youAppear);
            this.scene.foreGround.addChild(this.youDisappear);
            this.youDisappear.gotoAndPlay(2);
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         }
      }
      
      override public function execute(param1:Object) : void
      {
         var movieClass:Class;
         var content:Object = param1;
         this._content = content;
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
         this.taskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.player = PlayerManager.getInstance().myPlayer as IMovable;
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene as FBSceneBase;
         movieClass = getDefinitionByName("mmo.task356.movie1") as Class;
         this.laAppear = MovieClip(new movieClass());
         this.laAppear.x = 750;
         this.laAppear.y = 300;
         this.laAppear.addFrameScript(this.laAppear.totalFrames - 1,function():void
         {
            laAppear.stop();
         });
         movieClass = getDefinitionByName("mmo.task356.movie3") as Class;
         this.youAppear = MovieClip(new movieClass());
         this.youAppear.addFrameScript(this.youAppear.totalFrames - 1,function():void
         {
            youAppear.stop();
            taskNpcService.showSystemPanel("83_360_fbaixi2");
         });
         this.scene.foreGround.addChild(this.laAppear);
         this.scene.foreGround.addChild(this.youAppear);
         this.laAppear.gotoAndPlay(2);
         this.youAppear.gotoAndPlay(2);
      }
   }
}

