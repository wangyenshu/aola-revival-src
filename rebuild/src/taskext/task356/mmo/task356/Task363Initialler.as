package mmo.task356
{
   import flash.display.MovieClip;
   import flash.utils.getDefinitionByName;
   import mmo.common.DisplayUtil;
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.pet.fight.IPetFight;
   import mmo.interfaces.pet.fight.PetFightEvent;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.scene.SceneBase;
   import mmo.play.scene.SceneManager;
   import mmo.play.scene.SceneManagerEvent;
   
   public class Task363Initialler implements IResourceInitialler
   {
      
      private var etMC:MovieClip;
      
      private var dropDown:MovieClip;
      
      private var laAppear:MovieClip;
      
      private var scene:SceneBase;
      
      private var laDisappear:MovieClip;
      
      private var taskService:ITaskService;
      
      private var taskNpcService:ITaskNpcService;
      
      public function Task363Initialler()
      {
         super();
         this.taskService = ServiceContainer.getService(ITaskService) as ITaskService;
         this.taskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.scene = SceneManager.getInstance().loadedSceneInfo.scene;
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var movieClass:Class = null;
         var pfs:IPetFight = null;
         var evt:TaskEvent = param1;
         if(evt.params.action == "83_363_labeiredisappear")
         {
            movieClass = getDefinitionByName("mmo.task356.movie2") as Class;
            this.laDisappear = MovieClip(new movieClass());
            this.laDisappear.x = 400;
            this.laDisappear.y = 100;
            this.laDisappear.addFrameScript(this.laDisappear.totalFrames - 1,function():void
            {
               DisplayUtil.stopAndRemove(laDisappear);
            });
            DisplayUtil.stopAndRemove(this.laAppear);
            this.scene.foreGround.addChild(this.laDisappear);
            this.laDisappear.gotoAndPlay(2);
         }
         if(evt.params.action == "84_363_readytofight")
         {
            trace("~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~与尤莱亚开打~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~");
            CommonEventDispatcher.instance.addEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onFightFail);
            CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
            pfs = ServiceContainer.getService(IPetFight) as IPetFight;
            pfs.fightInCopy(1);
         }
      }
      
      private function onFightEnd(param1:PetFightEvent) : void
      {
         var movieClass:Class = null;
         var evt:PetFightEvent = param1;
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onFightFail);
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
         if(!evt.isWin)
         {
            if(evt.isEscape)
            {
               return;
            }
            trace("~~~~~~~~~~~~~~~~~~~~~~~你输了啊啊啊~~~~~~~~~~~~~~~~~~~~~~~~~~");
         }
         else if(evt.isWin)
         {
            trace("~~~~~~~~~~~~~~~~~~~~~~~你赢了啊啊啊~~~~~~~~~~~~~~~~~~~~~~~~~~");
            TaskEventDispatcher.instance.dispatchEvent(new TaskEvent(TaskEvent.ON_CLIENT_STEP,{"taskId":363}));
            TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
            movieClass = getDefinitionByName("mmo.task356.DropDown") as Class;
            this.dropDown = MovieClip(new movieClass());
            this.dropDown.addFrameScript(this.dropDown.totalFrames - 1,function():void
            {
               DisplayUtil.stopAndRemove(dropDown);
               SceneManager.getInstance().loadFB("fbaixi9","fbaixi","风暴核心");
            });
            this.scene.foreGround.addChild(this.dropDown);
            this.dropDown.gotoAndPlay(2);
         }
      }
      
      public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
      }
      
      private function onSceneInited(param1:SceneManagerEvent) : void
      {
         var movieClass:Class;
         var evt:SceneManagerEvent = param1;
         SceneManager.getInstance().removeEventListener(SceneManagerEvent.SCENE_INITED,this.onSceneInited);
         movieClass = getDefinitionByName("mmo.task356.movie1") as Class;
         this.laAppear = MovieClip(new movieClass());
         this.laAppear.x = 400;
         this.laAppear.y = 100;
         this.laAppear.addFrameScript(this.laAppear.totalFrames - 1,function():void
         {
            laAppear.stop();
            taskNpcService.showSystemPanel("83_363_fbaixi8");
         });
         this.scene.foreGround.addChild(this.laAppear);
         this.laAppear.gotoAndPlay(2);
      }
      
      private function onFightFail(param1:PetFightEvent) : void
      {
         trace("~~~~~~~~~~~~~~~~~~~~~~~你居然出错啊啊啊~~~~~~~~~~~~~~~~~~~~~~~~~~");
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.ENTER_FIGHT_FAIL,this.onFightFail);
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
      }
      
      public function init() : void
      {
         if(Boolean(this.taskService.isUserTaskFinish(356)) || !this.taskService.isUserTaskDoing(363))
         {
            return;
         }
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(_loc1_ == "fbaixi8")
         {
            this.etMC = this.scene.foreGround.getChildByName("et1") as MovieClip;
            this.removeET();
            SceneManager.getInstance().addEventListener(SceneManagerEvent.SCENE_INITED,this.onSceneInited);
            TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         }
      }
      
      private function removeET() : void
      {
         // REBUILT: the January 2013 冰风地带 (scene/fbaixi8) has no way out of its own (the 副本's later code drops
         // the floor to 风暴核心, as this script does after the fight): nothing to hide.
         if(this.etMC == null)
         {
            return;
         }
         this.etMC.x = -100;
         this.etMC.y = -100;
      }
   }
}

