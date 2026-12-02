package mmo.task211
{
   import mmo.interfaces.task.ext.TaskExtServiceBase;
   import mmo.task211.task213.Task213Initialler;
   import mmo.task211.task214.Task214Initialler;
   import mmo.task211.task215.Task215Initialler;
   
   public class Task211Service extends TaskExtServiceBase
   {
      
      public function Task211Service()
      {
         super();
         this.resInitiallerDefines = [Task213Initialler,Task214Initialler,Task215Initialler];
      }
   }
}

