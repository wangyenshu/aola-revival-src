package mmo.task356
{
   import flash.display.MovieClip;
   import flash.events.Event;
   import flash.events.EventDispatcher;
   import flash.events.MouseEvent;
   import mmo.common.dialog.NewDialog;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.fb.FbEvent;
   import mmo.interfaces.fb.IFbService;
   import mmo.interfaces.pet.fight.IPetFight;
   import mmo.interfaces.pet.fight.PetFightEvent;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   
   public class Task364Initialler implements IResourceInitialler
   {
      
      private var scene:SceneBase;
      
      private var taskService:ITaskService;
      
      private var labeierMC:MovieClip;
      
      private var taskNpcService:ITaskNpcService;
      
      private var isFinish:Boolean;
      
      public function Task364Initialler()
      {
         super();
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
         this.taskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene;
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var pfs:IPetFight = null;
         var evt:TaskEvent = param1;
         if(evt.params.action == "83_384_labeierappear")
         {
            this.labeierMC.addFrameScript(this.labeierMC.totalFrames - 1,function():void
            {
               labeierMC.stop();
               taskNpcService.showSystemPanel("86_384_fbaixi9");
            });
            this.labeierMC.gotoAndPlay(2);
         }
         if(evt.params.action == "gotoweike")
         {
            CommonEventDispatcher.instance.dispatchEvent(new Event("TASK364FINISH"));
         }
         if(evt.params.action == "86_384_readytofight")
         {
            trace("~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~与拉贝尔开打~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~");
            CommonEventDispatcher.instance.addEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onFightFail);
            CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
            pfs = ServiceContainer.getService(IPetFight) as IPetFight;
            pfs.fightInCopy(1);
         }
         if(evt.params.action == "84_384_getandgo")
         {
            this.isFinish = true;
            TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":364}));
         }
      }
      
      private function onLeaveFb(param1:FbEvent) : void
      {
         if(!this.isFinish)
         {
            NewDialog.showFailMessage("很遗憾,您本次任务失败了!不要放弃哦,下次你一定能行的!");
            (param1.target as EventDispatcher).removeEventListener(FbEvent.LEAVE_FB,this.onLeaveFb);
         }
      }
      
      public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
      
      private function onFightEnd(param1:PetFightEvent) : void
      {
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onFightFail);
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
         if(!param1.isWin)
         {
            if(param1.isEscape)
            {
               this.labeierMC.buttonMode = true;
               this.labeierMC.addEventListener(MouseEvent.CLICK,this.onClickToFight);
               return;
            }
            trace("~~~~~~~~~~~~~~~~~~~~~~~你输了啊啊啊~~~~~~~~~~~~~~~~~~~~~~~~~~");
            this.isFinish = false;
         }
         else if(param1.isWin)
         {
            trace("~~~~~~~~~~~~~~~~~~~~~~~你赢了啊啊啊~~~~~~~~~~~~~~~~~~~~~~~~~~");
            this.labeierMC.removeEventListener(MouseEvent.CLICK,this.onClickToFight);
            this.taskNpcService.showSystemPanel("84_384_fbaixi9");
         }
      }
      
      private function onFightFail(param1:PetFightEvent) : void
      {
         trace("~~~~~~~~~~~~~~~~~~~~~~~你居然出错啊啊啊~~~~~~~~~~~~~~~~~~~~~~~~~~");
         this.labeierMC.buttonMode = true;
         this.labeierMC.addEventListener(MouseEvent.CLICK,this.onClickToFight);
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onFightFail);
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
      }
      
      public function init() : void
      {
         var _loc2_:IFbService = null;
         if(Boolean(this.taskService.isUserTaskFinish(356)) || !this.taskService.isUserTaskDoing(364))
         {
            return;
         }
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(_loc1_ == "fbaixi9")
         {
            this.labeierMC = this.scene.backGround.getChildByName("labeier") as MovieClip;
            this.taskNpcService.addNpcToScene(84,2,364,300,500);
            this.taskNpcService.showSystemPanel("83_384_fbaixi9");
            TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
            _loc2_ = ServiceContainer.getService(IFbService) as IFbService;
            _loc2_.addEventListener(FbEvent.LEAVE_FB,this.onLeaveFb);
         }
      }
      
      private function onClickToFight(param1:MouseEvent) : void
      {
         this.labeierMC.buttonMode = false;
         this.labeierMC.removeEventListener(MouseEvent.CLICK,this.onClickToFight);
         CommonEventDispatcher.instance.addEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onFightFail);
         CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
         var _loc2_:IPetFight = ServiceContainer.getService(IPetFight) as IPetFight;
         _loc2_.fightInCopy(1);
      }
   }
}

