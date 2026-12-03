package mmo.task356
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.events.Event;
   import flash.events.MouseEvent;
   import mmo.common.DisplayUtil;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.framework.comm.GatherClient;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.ServiceNames;
   import mmo.interfaces.material.IMaterialGetPanel;
   import mmo.interfaces.material.item.IItemService;
   import mmo.interfaces.material.item.UserItem;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.player.PlayerManager;
   import mmo.play.player.movable.IMovable;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   
   public class Task362Initialler implements IResourceInitialler
   {
      
      private var player:IMovable;
      
      private var itemService:IItemService;
      
      private var token:MovieClip;
      
      private var scene:SceneBase;
      
      private var taskService:ITaskService;
      
      private var gamebtn:SimpleButton;
      
      private var taskNpcService:ITaskNpcService;
      
      public function Task362Initialler()
      {
         super();
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
         this.taskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.itemService = ServiceContainer.getService(ServiceNames.ItemService) as IItemService;
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene;
         this.player = PlayerManager.getInstance().myPlayer as IMovable;
      }
      
      public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
      
      private function onGameSuccess(param1:Event) : void
      {
         CommonEventDispatcher.instance.removeEventListener("SISESUCCEED",this.onGameSuccess);
         this.gamebtn.mouseEnabled = false;
         this.addItemtoScene();
      }
      
      private function onClickToken(param1:MouseEvent) : void
      {
         var _loc2_:UserItem = this.itemService.getMyItemById(121) as UserItem;
         if(null == _loc2_ || _loc2_.quantity < 1)
         {
            GatherClient.instance.collectItem(121,1);
         }
         DisplayUtil.stopAndRemove(this.token);
         var _loc3_:IMaterialGetPanel = ServiceContainer.getService(IMaterialGetPanel) as IMaterialGetPanel;
         _loc3_.showPanel(2,121,1);
         TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":362}));
      }
      
      public function init() : void
      {
         if(Boolean(this.taskService.isUserTaskFinish(356)) || !this.taskService.isUserTaskDoing(362))
         {
            return;
         }
         trace("************************进入副本第七层了*****************************");
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(_loc1_ == "fbaixi7")
         {
            this.gamebtn = this.scene.backGround.getChildByName("gamebtn") as SimpleButton;
            this.gamebtn.mouseEnabled = false;
            TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         }
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         if(param1.params.action == "85_362_playgame")
         {
            this.gamebtn.mouseEnabled = true;
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
            CommonEventDispatcher.instance.addEventListener("SISESUCCEED",this.onGameSuccess);
         }
      }
      
      private function addItemtoScene() : void
      {
         this.token = new Token();
         this.token.x = 450;
         this.token.y = 360;
         this.token.buttonMode = true;
         SceneManager.getInstance().loadedSceneInfo.scene.container.addChild(this.token);
         this.token.addEventListener(MouseEvent.CLICK,this.onClickToken);
         this.taskNpcService.showSystemPanel("0_362_fbaixi7");
      }
   }
}

