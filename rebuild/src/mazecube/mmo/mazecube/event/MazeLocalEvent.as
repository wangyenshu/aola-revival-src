package mmo.mazecube.event
{
   import flash.events.Event;
   
   public class MazeLocalEvent extends Event
   {
      
      public static const ON_PASS_STEP:String = "onPassStep";
      
      public var params:Object;
      
      public function MazeLocalEvent(param1:String, param2:Object)
      {
         super(param1);
         this.params = param2;
      }
   }
}

