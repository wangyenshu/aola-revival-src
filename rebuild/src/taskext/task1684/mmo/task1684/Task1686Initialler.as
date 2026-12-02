package mmo.task1684
{
   import flash.display.MovieClip;
   import mmo.common.AlignType;
   import mmo.common.utils.panel.PanelEffect;
   import mmo.common.utils.panel.modaldialog.ModalDialogManager;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.data.UserTask;
   
   public class Task1686Initialler extends BaseInitialler
   {
      
      private const nextTaskId:int = 1687;
      
      private const sceneName:String = "ecologicalpark";
      
      private const currentTaskId:int = 1686;
      
      public function Task1686Initialler()
      {
         super();
      }
      
      private function showTask1686_1Movie() : void
      {
         var mc:MovieClip = null;
         mc = new Task1686_1() as MovieClip;
         mc.addFrameScript(mc.totalFrames - 1,function():void
         {
            ModalDialogManager.getInstance().removeModalDialog(mc);
            taskNpcService.showNpcPanel(1,1686,"ecologicalpark_1");
         });
         ModalDialogManager.getInstance().addModalDialog(mc,AlignType.NONE);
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
      
      private function initTask() : void
      {
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
      
      private function showTask1686_2Movie() : void
      {
         var mc:MovieClip = null;
         mc = new Task1686_2() as MovieClip;
         mc.addFrameScript(mc.totalFrames - 1,function():void
         {
            ModalDialogManager.getInstance().removeModalDialog(mc);
            taskNpcService.showNpcPanel(400,1686,"ecologicalpark_2");
         });
         ModalDialogManager.getInstance().addModalDialog(mc,AlignType.NONE,PanelEffect.NONE,true,0,0,true);
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var _loc2_:String = param1.params.action;
         switch(_loc2_)
         {
            case "400_1686_ecologicalpark_end":
               this.showTask1686_1Movie();
               break;
            case "1_1686_ecologicalpark_1end":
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
            this.taskNpcService.showNpcPanel(400,1686,"ecologicalpark");
            return;
         }
         if(this.nextTaskId == _loc3_)
         {
            return;
         }
      }
   }
}

