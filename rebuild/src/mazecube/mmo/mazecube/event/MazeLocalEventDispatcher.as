package mmo.mazecube.event
{
   import flash.events.EventDispatcher;
   
   public class MazeLocalEventDispatcher extends EventDispatcher
   {
      
      private static var _instance:MazeLocalEventDispatcher;
      
      public function MazeLocalEventDispatcher()
      {
         super(null);
      }
      
      public static function getInstance() : MazeLocalEventDispatcher
      {
         if(_instance == null)
         {
            _instance = new MazeLocalEventDispatcher();
         }
         return _instance;
      }
   }
}

