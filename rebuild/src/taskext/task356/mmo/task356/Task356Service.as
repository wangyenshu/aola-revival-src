package mmo.task356
{
   import mmo.interfaces.task.ext.TaskExtServiceBase;
   
   public class Task356Service extends TaskExtServiceBase
   {
      
      public function Task356Service()
      {
         super();
         this.resInitiallerDefines = [Task357Initialler,Task359Initialler,Task360Initialler,Task361Initialler,Task362Initialler,Task366Initialler,Task363Initialler,Task364Initialler];
      }
   }
}

