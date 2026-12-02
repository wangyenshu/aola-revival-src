package mmo.mazecube
{
   import flash.display.Sprite;
   import mazecubemain_fla.Timeline_21;
   import mmo.mazecube.step.GiftBag;
   import mmo.mazecube.step.InitLevelStep;
   import mmo.mazecube.step.LevelDown;
   import mmo.mazecube.step.LevelUp;
   import mmo.mazecube.step.PureNum;
   import mmo.mazecube.step.RandomCubeStep;
   import mmo.mazecube.step.SelectTaskStep;
   import mmo.mazecube.step.SingleBlock;
   import mmo.mazecube.client.MazeCubeClient;
   import mmo.mazecube.event.MazeLocalEvent;
   
   [SWF(width="550", height="400", backgroundColor="#333333", frameRate="24")]
   public class DocClass extends Sprite
   {
      
      public function DocClass()
      {
         var _loc1_:MazeCubeClient = null;
         var _loc2_:MazeCubeService = null;
         var _loc3_:MazeLocalEvent = null;
         // REBUILT: the classes bound to the era art's symbols (rebuild/build/all.sh).
         var _b:Array = [Timeline_21, GiftBag, InitLevelStep, LevelDown, LevelUp, PureNum, RandomCubeStep, SelectTaskStep, SingleBlock];
         super();
      }
   }
}

