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
   
   public class Task1688Initialler extends BaseInitialler
   {
      
      private var fp:MovieClip = null;
      
      private const nextTaskId:int = 1689;
      
      private const sceneName:String = "starland";
      
      private var mcHair:MovieClip = null;
      
      private const currentTaskId:int = 1688;
      
      public function Task1688Initialler()
      {
         super();
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var _loc2_:String = param1.params.action;
         var _loc3_:String = _loc2_;
         switch(0)
         {
         }
      }
      
      private function showFootprint() : void
      {
         this.fp = new Task1688_Footprint() as MovieClip;
         SceneManager.getInstance().loadedSceneInfo.scene.foreGround.addChild(this.fp);
      }
      
      private function showSearchHair() : void
      {
         var mc:MovieClip = null;
         mc = new Task1688_2() as MovieClip;
         mc.addFrameScript(mc.totalFrames - 1,function():void
         {
            var innerMC:MovieClip = mc.getChildByName("mc_" + mc.currentFrame) as MovieClip;
            innerMC.addFrameScript(innerMC.totalFrames - 1,function():void
            {
               mc.removeEventListener(MouseEvent.CLICK,onClickSearchHairMC);
               ModalDialogManager.getInstance().removeModalDialog(mc);
               taskNpcService.showNpcPanel(1,1688,"starland_2");
            });
         });
         ModalDialogManager.getInstance().addModalDialog(mc,AlignType.NONE);
         mc.addEventListener(MouseEvent.CLICK,this.onClickSearchHairMC);
      }
      
      private function onClickSearchHairMC(param1:MouseEvent) : void
      {
         var _loc2_:MovieClip = param1.currentTarget as MovieClip;
         var _loc3_:SimpleButton = param1.target as SimpleButton;
         if(null == _loc3_)
         {
            return;
         }
         if("btnnext" != _loc3_.name)
         {
            return;
         }
         var _loc4_:MovieClip = _loc2_.getChildByName("mc_" + _loc2_.currentFrame) as MovieClip;
         if(_loc2_.currentFrame == 1 && _loc4_.currentFrame == 1)
         {
            _loc4_.nextFrame();
            _loc4_.play();
         }
         else if(_loc4_.totalFrames == _loc4_.currentFrame)
         {
            if(_loc2_.currentFrame < _loc2_.totalFrames)
            {
               _loc2_.nextFrame();
            }
         }
      }
      
      private function onClickHair(param1:MouseEvent) : void
      {
         param1.stopImmediatePropagation();
         this.mcHair.removeEventListener(MouseEvent.CLICK,this.onClickHair);
         this.mcHair.buttonMode = false;
         DisplayUtil.stopAndRemove(this.mcHair);
         this.showSearchHair();
      }
      
      override public function dispose() : void
      {
         if(null != this.mcHair)
         {
            this.mcHair.removeEventListener(MouseEvent.CLICK,this.onClickHair);
            DisplayUtil.stopAndRemove(this.mcHair);
         }
         DisplayUtil.stopAndRemove(this.fp);
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_ADD,this.onTaskStart);
      }
      
      private function initTask() : void
      {
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         this.addHair2Scene();
      }
      
      private function addHair2Scene() : void
      {
         this.mcHair = new Task1688_Hair() as MovieClip;
         // REBUILT: 477,302 was open floor in the 2012 奥拉广场; in the 2013 room it is the stairs to the 星空餐厅,
         // where a click goes in. The hair lies on the open floor right of it.
         this.mcHair.x = 640;
         this.mcHair.y = 330;
         SceneManager.getInstance().loadedSceneInfo.scene.container.addChild(this.mcHair);
         this.mcHair.buttonMode = true;
         this.mcHair.addEventListener(MouseEvent.CLICK,this.onClickHair);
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
            this.showFootprint();
            return;
         }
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
   }
}

