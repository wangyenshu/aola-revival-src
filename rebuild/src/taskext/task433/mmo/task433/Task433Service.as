package mmo.task433
{
   import mmo.interfaces.task.ext.TaskExtServiceBase;
   import mmo.task433.task434.Task434Initialler;
   
   public class Task433Service extends TaskExtServiceBase
   {
      
      public function Task433Service()
      {
         super();
         this.resInitiallerDefines = [Task434Initialler];
      }
   }
}

