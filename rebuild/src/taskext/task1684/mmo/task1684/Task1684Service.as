package mmo.task1684
{
   import mmo.interfaces.task.ext.TaskExtServiceBase;
   
   public class Task1684Service extends TaskExtServiceBase
   {
      
      public function Task1684Service()
      {
         super();
         this.resInitiallerDefines = [Task1685Initialler,Task1686Initialler,Task1688Initialler,Task1689Initialler];
      }
   }
}

