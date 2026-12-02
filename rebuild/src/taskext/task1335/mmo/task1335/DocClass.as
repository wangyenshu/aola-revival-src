package mmo.task1335
{
   import task1335_fla.Timeline_16;
   import task1335_fla.Timeline_20;
   import task1335_fla.Timeline_21;
   import task1335_fla.Timeline_40;
   import task1335_fla.Timeline_52;
   import flash.display.Sprite;
   
   [SWF(width="550", height="400", backgroundColor="#ffffff", frameRate="12")]
   public class DocClass extends Sprite
   {
      
      public function DocClass()
      {
         super();
      }
      
      private function compile() : void
      {
         var _loc1_:Task1335Service = null;
         // REBUILT: the era file's timeline classes, bound again to their symbols (their stop() frames).
         var _t:Array = [Timeline_16, Timeline_20, Timeline_21, Timeline_40, Timeline_52];
      }
   }
}

