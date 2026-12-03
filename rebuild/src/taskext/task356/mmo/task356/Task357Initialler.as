package mmo.task356
{
   import flash.events.EventDispatcher;
   import mmo.common.dialog.NewDialog;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.fb.FbEvent;
   import mmo.interfaces.fb.FbID;
   import mmo.interfaces.fb.IFbService;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.movable.IMovable;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   
   public class Task357Initialler implements IResourceInitialler
   {
      
      private var player:IMovable;
      
      private var scene:SceneBase;
      
      private var taskService:ITaskService;
      
      private var taskNpcService:ITaskNpcService;
      
      public function Task357Initialler()
      {
         super();
         this.player = PlayerManager.getInstance().myPlayer as IMovable;
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene;
         this.taskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
      }
      
      private function onJoinFb(param1:FbEvent) : void
      {
         (param1.target as EventDispatcher).removeEventListener(FbEvent.ENTER_FB,this.onJoinFb);
         if(param1.param.succ == false)
         {
            NewDialog.showFailMessage("你的晶币不够，不能进入幻影冰宫哦！");
            return;
         }
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":357}));
      }
      
      public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var _loc2_:IFbService = null;
         if(param1.params.action == "82_357_enterfb")
         {
            trace("************************进入副本第一层了*****************************");
            _loc2_ = ServiceContainer.getService(IFbService) as IFbService;
            _loc2_.addEventListener(FbEvent.ENTER_FB,this.onJoinFb);
            _loc2_.joinFb(FbID.Aixi,"fbaixi",0,null);
         }
      }
      
      public function init() : void
      {
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
   }
}

