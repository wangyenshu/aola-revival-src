package mmo.task1684
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   import mmo.common.AlignType;
   import mmo.common.DisplayUtil;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.data.UserTask;
   import mmo.play.scene.SceneManager;
   
   public class Task1689Initialler extends BaseInitialler
   {
      
      private const nextTaskId:int = 1690;
      
      private const sceneName:String = "crossroad";
      
      private const currentTaskId:int = 1689;
      
      private var btnCat:SimpleButton = null;
      
      public function Task1689Initialler()
      {
         super();
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var _loc2_:String = param1.params.action;
         switch(_loc2_)
         {
            case "1_1689_crossroad_1end":
               this.showTask1689_1Movie();
         }
      }
      
      override public function dispose() : void
      {
         if(null != this.btnCat)
         {
            this.btnCat.removeEventListener(MouseEvent.CLICK,this.onClickCat);
            DisplayUtil.stopAndRemove(this.btnCat);
         }
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_ADD,this.onTaskStart);
      }
      
      private function onClickCat(param1:MouseEvent) : void
      {
         param1.stopImmediatePropagation();
         this.btnCat.removeEventListener(MouseEvent.CLICK,this.onClickCat);
         this.taskNpcService.showNpcPanel(1,1689,"crossroad_1");
      }
      
      private function addCat2Scene() : void
      {
         this.btnCat = new Task1688_Cat() as SimpleButton;
         this.btnCat.x = 350;
         this.btnCat.y = 400;
         SceneManager.getInstance().loadedSceneInfo.scene.container.addChild(this.btnCat);
         this.btnCat.addEventListener(MouseEvent.CLICK,this.onClickCat);
      }
      
      override public function init() : void
      {
         if(this.checkFalseScene(this.sceneName))
         {
            return;
         }
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_ADD,this.onTaskStart);
         if(this.taskService.isUserTaskDoing(this.currentTaskId))
         {
            this.initTask();
         }
      }
      
      private function initTask() : void
      {
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         this.addCat2Scene();
      }
      
      private function showTask1689_1Movie() : void
      {
         var mc:MovieClip = null;
         mc = new Task1689_1() as MovieClip;
         mc.addFrameScript(mc.totalFrames - 1,function():void
         {
            ModalDialogManager.getInstance().removeModalDialog(mc);
            taskNpcService.showNpcPanel(1,1689,"crossroad_2");
         });
         ModalDialogManager.getInstance().addModalDialog(mc,AlignType.NONE);
      }
      
      private function onTaskStart(param1:TaskEvent) : void
      {
         var _loc2_:UserTask = param1.params.t;
         var _loc3_:int = int(_loc2_.taskId);
         if(this.currentTaskId == _loc3_)
         {
            this.initTask();
            return;
         }
         if(this.nextTaskId == _loc3_)
         {
            DisplayUtil.stopAndRemove(this.btnCat);
            return;
         }
      }
   }
}

