package mmo.task204.task208
{
   // REBUILT taskext/task204 (aola-revival), from the era file: the floors' room names of 2013 taken too.
   import mmo.common.eventdispatcher.CommonEventDispatcher;
   import mmo.interfaces.ServiceContainer;
   import mmo.interfaces.ServiceNames;
   import mmo.interfaces.pet.fight.PetFightEvent;
   import mmo.interfaces.spacetime.ISpacetimeService;
   import mmo.interfaces.task.ITaskNpcService;
   import mmo.interfaces.task.ITaskService;
   import mmo.interfaces.task.ext.IResourceInitialler;
   import mmo.play.scene.SceneManager;
   
   public class Task208Initialler implements IResourceInitialler
   {
      
      private var taskService:ITaskService;
      
      private var commonEventRemoved:Boolean = true;
      
      public function Task208Initialler()
      {
         super();
         this.commonEventRemoved = true;
      }
      
      public function dispose() : void
      {
         if(!this.commonEventRemoved)
         {
            CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
         }
      }
      
      public function init() : void
      {
         // REVIVAL: the tunnel's floors of 2013 are the rooms spacetimefb1 and spacetimefb2 (the 2011 room was spacetimefb).
         var _sn:String = SceneManager.getInstance().loadedSceneInfo.sceneName;
         if(_sn != "spacetimefb" && _sn != "spacetimefb1" && _sn != "spacetimefb2")
         {
            return;
         }
         this.commonEventRemoved = true;
         var _loc1_:ISpacetimeService = ServiceContainer.getService(ISpacetimeService) as ISpacetimeService;
         var _loc2_:ITaskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         this.taskService = ServiceContainer.getService(ServiceNames.TaskService) as ITaskService;
         trace("sceneName:  " + SceneManager.getInstance().loadedSceneInfo.sceneName);
         if(_loc1_.getCurrentUserFloor() != 1)
         {
            trace("service.getcurrentUserFloor: " + _loc1_.getCurrentUserFloor());
            return;
         }
         if(this.taskService.isUserTaskFinish(204))
         {
            return;
         }
         if(this.taskService.isUserTaskDoing(204) == false)
         {
            return;
         }
         if(this.taskService.isUserTaskDoing(207))
         {
            _loc2_.showNpcPanel(1,2080,"spacetimefb");
         }
         trace("isUserTaskDoing 208 : " + this.taskService.isUserTaskDoing(208));
         if(Boolean(this.taskService.isUserTaskDoing(207)) || Boolean(this.taskService.isUserTaskDoing(208)))
         {
            trace("add fight listener");
            CommonEventDispatcher.instance.addEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
            this.commonEventRemoved = false;
         }
      }
      
      private function onFightEnd(param1:PetFightEvent) : void
      {
         var _loc2_:ITaskNpcService = ServiceContainer.getService(ITaskNpcService) as ITaskNpcService;
         if(param1.isWin)
         {
            _loc2_.showNpcPanel(1,208,"spacetimefb");
            CommonEventDispatcher.instance.removeEventListener(PetFightEvent.FIGHT_END,this.onFightEnd);
            this.commonEventRemoved = true;
         }
      }
   }
}

