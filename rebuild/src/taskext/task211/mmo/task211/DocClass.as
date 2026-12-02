package mmo.task211
{
   import flash.display.Sprite;
   import task211_fla.Timeline_16;
   import task211_fla.Timeline_2;
   import task211_fla.Timeline_6;
   import task211_fla.Timeline_8;
   
   [SWF(width="550", height="400", backgroundColor="#ffffff", frameRate="2")]
   public class DocClass extends Sprite
   {
      
      public function DocClass()
      {
         super();
      }
      
      private function references() : void
      {
         var _loc1_:Task211Service = null;
         // REBUILT: the era file's timeline classes (their stop() frames), bound again to their symbols.
         var _t:Array = [Timeline_16, Timeline_2, Timeline_6, Timeline_8];
      }
   }
}

