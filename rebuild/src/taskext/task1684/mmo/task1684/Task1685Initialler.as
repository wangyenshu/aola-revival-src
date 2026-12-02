package mmo.task1684
{
   import flash.display.MovieClip;
   import flash.display.SimpleButton;
   import flash.events.MouseEvent;
   import mmo.common.AlignType;
   import mmo.common.utils.panel.PanelEffect;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.data.UserTask;
   
   public class Task1685Initialler extends BaseInitialler
   {
      
      private const nextTaskId:int = 1686;
      
      private const sceneName:String = "ecologicalpark";
      
      private const currentTaskId:int = 1685;
      
      public function Task1685Initialler()
      {
         super();
      }
      
      private function showTask1685_1Movie() : void
      {
         var mc:MovieClip = null;
         mc = new Task1685_1() as MovieClip;
         mc.addFrameScript(mc.totalFrames - 1,function():void
         {
            mc.stop();
            var _loc1_:SimpleButton = mc.getChildByName("btnclose") as SimpleButton;
            _loc1_.addEventListener(MouseEvent.CLICK,onTask1686Close);
         });
         ModalDialogManager.getInstance().addModalDialog(mc,AlignType.NONE,PanelEffect.NONE,true,0,0,true);
      }
      
      override public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_ADD,this.onTaskStart);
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
      
      private function onTask1686Close(param1:MouseEvent) : void
      {
         var _loc2_:SimpleButton = param1.currentTarget as SimpleButton;
         ModalDialogManager.getInstance().removeModalDialog(_loc2_.parent);
         this.taskNpcService.showNpcPanel(400,1685,"ecologicalpark_1");
      }
      
      private function initTask() : void
      {
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
      
      private function showTask1686_2Movie() : void
      {
         var mc:MovieClip = null;
         mc = new Task1685_2() as MovieClip;
         mc.addFrameScript(mc.totalFrames - 1,function():void
         {
            trySetNpcVisable(400,true);
            ModalDialogManager.getInstance().removeModalDialog(mc);
            TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":1685}));
         });
         ModalDialogManager.getInstance().addModalDialog(mc,AlignType.NONE);
         this.trySetNpcVisable(400,false);
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var _loc2_:String = param1.params.action;
         switch(_loc2_)
         {
            case "400_1685_ecologicalpark_end":
               this.showTask1685_1Movie();
               break;
            case "400_1685_ecologicalpark_1end":
               this.showTask1686_2Movie();
         }
      }
      
      private function onTaskStart(param1:TaskEvent) : void
      {
         var _loc2_:UserTask = param1.params.t;
         var _loc3_:int = int(_loc2_.taskId);
         if(this.currentTaskId == _loc3_)
         {
            this.initTask();
            this.taskNpcService.showNpcPanel(400,1685,"ecologicalpark");
            return;
         }
         if(this.nextTaskId == _loc3_)
         {
            return;
         }
      }
   }
}

