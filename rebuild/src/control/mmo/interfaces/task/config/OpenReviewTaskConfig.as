package mmo.interfaces.task.config
{
   /**
    * REVIVAL. The later task library's table of the quests that may be seen again (任务回顾, 2017):
    * 再见！西泽尔！ (taskext/task4410) asks it at its end. The revival has no 任务回顾: none.
    */
   public class OpenReviewTaskConfig
   {
      public static function isTaskCanReview(taskId:int):Boolean
      {
         return false;
      }
   }
}
