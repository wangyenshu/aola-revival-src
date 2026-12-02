package mmo.task204
{
   import mmo.interfaces.task.ext.TaskExtServiceBase;
   import mmo.task204.task206.Task206Initialler;
   import mmo.task204.task208.Task208Initialler;
   
   public class Task204Service extends TaskExtServiceBase
   {
      
      public function Task204Service()
      {
         super();
         this.resInitiallerDefines = [Task206Initialler,Task208Initialler];
      }
   }
}

