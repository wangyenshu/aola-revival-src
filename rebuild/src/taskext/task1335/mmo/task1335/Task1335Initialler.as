package mmo.task1335
{
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.framework.comm.GatherClient;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.material.IMaterialGetPanel;
   import mmo.interfaces.material.MaterialTypes;
   import mmo.interfaces.material.item.UserItem;
   import mmo.interfaces.pet.fight.IPetFight;
   import mmo.interfaces.pet.fight.PetFightEvent;
   import mmo.interfaces.task.TaskEvent;
   import mmo.interfaces.task.TaskEventDispatcher;
   import mmo.interfaces.task.data.UserTask;
   import mmo.play.scene.SceneManager;
   import mmo.taskbase.BaseTaskInitialler;
   
   public class Task1335Initialler extends BaseTaskInitialler
   {
      
      // REBUILT: 幻影丛林 (jungle) is not a room of the January 2013 world (config.xml has it commented out; its
      // 星愿气球 went to 奥拉之树, to which its road led): 多克特 is caught in 奥拉之树 instead.
      private const sceneName:Array = ["starland","jungle","aolatree"];
      
      public function Task1335Initialler()
      {
         super();
      }
      
      override public function init() : void
      {
         var _loc1_:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(this.sceneName.indexOf(_loc1_) < 0)
         {
            return;
         }
         if(_loc1_ == "starland" && Boolean(taskService.isUserTaskFinish(1339)))
         {
            taskNpcService.changeNpcView(316,2);
         }
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         TaskEventDispatcher.instance.addEventListener(TaskEvent.ON_USER_TASK_FINISH,this.onTaskFinish);
      }
      
      private function onFightEnd(param1:PetFightEvent) : void
      {
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
         if(param1.raceId != 10319)
         {
            return;
         }
         if(param1.isWin)
         {
            if(taskService.isUserTaskDoing(1338))
            {
               taskNpcService.showNpcPanel(46,1338,"fightWin");
            }
            else
            {
               taskNpcService.showNpcPanel(46,1339,"fightWin");
            }
         }
         else if(taskService.isUserTaskDoing(1338))
         {
            taskNpcService.showNpcPanel(46,1338,"fightLose");
         }
         else
         {
            taskNpcService.showNpcPanel(46,1339,"fightLose");
         }
      }
      
      private function addItem(param1:int, param2:Function = null) : void
      {
         var _loc3_:IMaterialGetPanel = ServiceContainer.getService(IMaterialGetPanel) as IMaterialGetPanel;
         var _loc4_:UserItem = this.itemService.getMyItemById(param1);
         if(null == _loc4_ || _loc4_.quantity == 0)
         {
            GatherClient.instance.collectItem(param1,1);
            _loc3_.showTips(MaterialTypes.ITEM,param1,1,param2);
         }
      }
      
      private function onTaskAction(param1:TaskEvent) : void
      {
         var petId:int = 0;
         var petId2:int = 0;
         var postCard:PostCard = null;
         var evt:TaskEvent = param1;
         var actionName:String = evt.params.action;
         switch(actionName)
         {
            case "1335_nextTalk":
               taskNpcService.showNpcPanel(316,1336,"nextTalk");
               break;
            case "1338_fight":
               petId = 10319;
               this.fightWithTaskPet(petId);
               break;
            case "1338_getPaper":
               this.addItem(392,function():void
               {
                  taskNpcService.showNpcPanel(46,1339,"jungle");
               });
               break;
            case "1339_fight":
               petId2 = 10319;
               this.fightWithTaskPet(petId2);
               break;
            case "1339_runAway":
               taskNpcService.removeNpcFromScene(46);
               taskNpcService.showNpcPanel(46,1339,"nextTalk");
               break;
            case "1339_getPen":
               this.addItem(393);
               break;
            case "1341_alterBegin":
               postCard = new PostCard();
               postCard.show();
               break;
            case "Alter_fail":
               taskNpcService.showNpcPanel(1,1341,"alterLose");
               break;
            case "Alter_succeed":
               taskNpcService.showNpcPanel(316,1341,"alterFinish");
         }
      }
      
      private function fightWithTaskPet(param1:int) : void
      {
         var _loc2_:IPetFight = ServiceContainer.instance.getService(IPetFight) as IPetFight;
         CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
         _loc2_.fightWithTaskPet(param1);
      }
      
      override public function dispose() : void
      {
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_TASK_ACTION,this.onTaskAction);
         CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
         TaskEventDispatcher.instance.removeEventListener(TaskEvent.ON_USER_TASK_FINISH,this.onTaskFinish);
      }
      
      private function onTaskFinish(param1:TaskEvent) : void
      {
         var _loc2_:UserTask = param1.params.t as UserTask;
         switch(_loc2_.taskId)
         {
            case 1337:
               taskNpcService.showNpcPanel(46,1338,"jungle");
               break;
            case 1340:
               taskNpcService.showNpcPanel(316,1341,"starland");
         }
      }
   }
}

